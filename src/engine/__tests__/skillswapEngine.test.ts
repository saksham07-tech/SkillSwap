import { describe, expect, it } from 'vitest';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberBalance,
  getOfferAverageRating,
  getOfferOpenSlotsCount,
  isOfferFullyBooked,
  rateSession,
  verifyCreditIntegrity,
} from '../skillswapEngine';
import { createSeedState } from '../seed';

const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

describe('SkillSwap Engine', () => {
  it('seeds valid state passing credit integrity check', () => {
    const now = Date.now();
    const state = createSeedState(now);
    const check = verifyCreditIntegrity(state);
    expect(check.valid).toBe(true);
    expect(check.issues).toEqual([]);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);
    expect(getMemberBalance(state, 'm-noah')).toBe(10);
    expect(getMemberBalance(state, 'm-maya')).toBe(4);
    expect(getMemberBalance(state, 'm-arjun')).toBe(11);
    expect(getMemberBalance(state, 'm-liam')).toBe(3);
    expect(isOfferFullyBooked(state.offers.find((o) => o.id === 'OFF-5')!, now)).toBe(true);
  });

  it('blocks self-booking, taken slot, past slot, 3-booking limit, time overlap, and insufficient credits', () => {
    const now = Date.now();
    const state = createSeedState(now);

    // 1. Self-booking
    const selfRes = bookSession(state, { learnerId: 'm-maya', offerId: 'OFF-1', slotId: 'SL-2' }, now);
    expect(selfRes.ok).toBe(false);
    if (!selfRes.ok) expect(selfRes.rule).toBe('NO_SELF_BOOKING');

    // 2. Slot already taken
    const takenRes = bookSession(state, { learnerId: 'm-noah', offerId: 'OFF-1', slotId: 'SL-1' }, now);
    expect(takenRes.ok).toBe(false);
    if (!takenRes.ok) expect(takenRes.rule).toBe('SLOT_TAKEN');

    // 3. Slot in the past
    const pastRes = bookSession(state, { learnerId: 'm-noah', offerId: 'OFF-14', slotId: 'SL-40' }, now);
    expect(pastRes.ok).toBe(false);
    if (!pastRes.ok) expect(pastRes.rule).toBe('SLOT_IN_PAST');

    // 4. Max 3 active bookings (Liam already has 3 active bookings)
    const limitRes = bookSession(state, { learnerId: 'm-liam', offerId: 'OFF-12', slotId: 'SL-34' }, now);
    expect(limitRes.ok).toBe(false);
    if (!limitRes.ok) expect(limitRes.rule).toBe('MAX_ACTIVE_BOOKINGS');

    // 5. Time overlap (Maya has BK-1007 at now+1h; OFF-6 SL-16 is also at now+1h)
    const overlapRes = bookSession(state, { learnerId: 'm-maya', offerId: 'OFF-6', slotId: 'SL-16' }, now);
    expect(overlapRes.ok).toBe(false);
    if (!overlapRes.ok) expect(overlapRes.rule).toBe('TIME_OVERLAP');

    // 6. Insufficient credits (Zara has 3 credits; OFF-13 costs 5)
    const creditRes = bookSession(state, { learnerId: 'm-zara', offerId: 'OFF-13', slotId: 'SL-38' }, now);
    expect(creditRes.ok).toBe(false);
    if (!creditRes.ok) {
      expect(creditRes.rule).toBe('INSUFFICIENT_CREDITS');
      expect(creditRes.error).toContain('need 5');
      expect(creditRes.error).toContain('have 3');
    }
  });

  it('allows back-to-back sessions without overlap and deducts credits without paying mentor yet', () => {
    const now = Date.now();
    let state = createSeedState(now);
    const noahBefore = getMemberBalance(state, 'm-noah');
    const sofiaBefore = getMemberBalance(state, 'm-sofia');

    // Book OFF-12 SL-34 (cost 1)
    const res = bookSession(state, { learnerId: 'm-noah', offerId: 'OFF-12', slotId: 'SL-34' }, now);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    state = res.state;

    expect(getMemberBalance(state, 'm-noah')).toBe(noahBefore - 1);
    expect(getMemberBalance(state, 'm-sofia')).toBe(sofiaBefore);
    expect(verifyCreditIntegrity(state).valid).toBe(true);

    // Create a back-to-back offer starting exactly when SL-34 ends (+16.5h)
    const sl34 = state.offers.find((o) => o.id === 'OFF-12')!.slots.find((s) => s.id === 'SL-34')!;
    const createRes = createOffer(
      state,
      {
        mentorId: 'm-arjun',
        title: 'Back to Back Session',
        category: 'Academics',
        level: 'Beginner',
        durationMin: 30,
        cost: 2,
        slotStarts: [sl34.start + 30 * MIN_MS],
      },
      now
    );
    expect(createRes.ok).toBe(true);
    if (!createRes.ok) return;
    state = createRes.state;
    const newOffer = createRes.data!.offer;

    const backToBackBook = bookSession(
      state,
      { learnerId: 'm-noah', offerId: newOffer.id, slotId: newOffer.slots[0].id },
      now
    );
    expect(backToBackBook.ok).toBe(true);
  });

  it('enforces cancellation refund rules (>=2h full, <2h 50% floor) and frees slot', () => {
    const now = Date.now();
    let state = createSeedState(now);

    // Liam cancels BK-1005 (cost 4, +8h away -> full refund of 4) and frees OFF-5 SL-14!
    const liamBefore = getMemberBalance(state, 'm-liam');
    const fullCancel = cancelSession(state, { memberId: 'm-liam', bookingId: 'BK-1005' }, now);
    expect(fullCancel.ok).toBe(true);
    if (!fullCancel.ok) return;
    state = fullCancel.state;
    expect(fullCancel.data?.refundAmount).toBe(4);
    expect(getMemberBalance(state, 'm-liam')).toBe(liamBefore + 4);
    expect(isOfferFullyBooked(state.offers.find((o) => o.id === 'OFF-5')!, now)).toBe(false);
    expect(getOfferOpenSlotsCount(state.offers.find((o) => o.id === 'OFF-5')!, now)).toBe(1);

    // Maya cancels BK-1007 (cost 2, +1h away -> 50% of 2 = 1)
    const mayaBefore = getMemberBalance(state, 'm-maya');
    const lateCancel = cancelSession(state, { memberId: 'm-maya', bookingId: 'BK-1007' }, now);
    expect(lateCancel.ok).toBe(true);
    if (!lateCancel.ok) return;
    state = lateCancel.state;
    expect(lateCancel.data?.refundAmount).toBe(1);
    expect(getMemberBalance(state, 'm-maya')).toBe(mayaBefore + 1);

    // Liam cancels BK-1002 (cost 1, +50m away -> floor(0.5) = 0)
    const liamBeforeZero = getMemberBalance(state, 'm-liam');
    const zeroCancel = cancelSession(state, { memberId: 'm-liam', bookingId: 'BK-1002' }, now);
    expect(zeroCancel.ok).toBe(true);
    if (!zeroCancel.ok) return;
    state = zeroCancel.state;
    expect(zeroCancel.data?.refundAmount).toBe(0);
    expect(getMemberBalance(state, 'm-liam')).toBe(liamBeforeZero);

    // Cannot cancel an already Cancelled or Completed session
    const reCancel = cancelSession(state, { memberId: 'm-liam', bookingId: 'BK-1002' }, now);
    expect(reCancel.ok).toBe(false);
    const compCancel = cancelSession(state, { memberId: 'm-maya', bookingId: 'BK-1003' }, now);
    expect(compCancel.ok).toBe(false);
    expect(verifyCreditIntegrity(state).valid).toBe(true);
  });

  it('enforces mentor completion timing, payout, and single rating update', () => {
    const now = Date.now();
    let state = createSeedState(now);

    // Cannot complete future session BK-1002 (+50m)
    const earlyComplete = completeSession(state, { mentorId: 'm-maya', bookingId: 'BK-1002' }, now);
    expect(earlyComplete.ok).toBe(false);
    if (!earlyComplete.ok) expect(earlyComplete.rule).toBe('BEFORE_START_TIME');

    // Maya completes past-start session BK-1001 (cost 3)
    const mayaBefore = getMemberBalance(state, 'm-maya');
    const comp = completeSession(state, { mentorId: 'm-maya', bookingId: 'BK-1001' }, now);
    expect(comp.ok).toBe(true);
    if (!comp.ok) return;
    state = comp.state;
    expect(getMemberBalance(state, 'm-maya')).toBe(mayaBefore + 3);

    // Arjun rates BK-1001 once (rating 5 -> OFF-1 ratings [5, 4, 5, 5] => avg 4.8)
    const rate1 = rateSession(state, { learnerId: 'm-arjun', bookingId: 'BK-1001', rating: 5 });
    expect(rate1.ok).toBe(true);
    if (!rate1.ok) return;
    state = rate1.state;
    const off1 = state.offers.find((o) => o.id === 'OFF-1')!;
    expect(getOfferAverageRating(off1)).toEqual({ average: 4.8, count: 4 });

    // Second rating is blocked
    const rate2 = rateSession(state, { learnerId: 'm-arjun', bookingId: 'BK-1001', rating: 2 });
    expect(rate2.ok).toBe(false);
    if (!rate2.ok) expect(rate2.rule).toBe('ALREADY_RATED');
    expect(verifyCreditIntegrity(state).valid).toBe(true);
  });

  it('validates offer creation fields thoroughly', () => {
    const now = Date.now();
    const state = createSeedState(now);

    const invalid = createOffer(
      state,
      {
        mentorId: 'm-noah',
        title: '   ',
        category: 'InvalidCat',
        level: 'Expert',
        durationMin: 45,
        cost: 7,
        slotStarts: [],
      },
      now
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.fieldErrors?.title).toBeDefined();
      expect(invalid.fieldErrors?.category).toBeDefined();
      expect(invalid.fieldErrors?.level).toBeDefined();
      expect(invalid.fieldErrors?.durationMin).toBeDefined();
      expect(invalid.fieldErrors?.cost).toBeDefined();
      expect(invalid.fieldErrors?.slots).toBeDefined();
    }

    const pastOrOverlap = createOffer(
      state,
      {
        mentorId: 'm-noah',
        title: 'CAD Modeling Intro',
        category: 'Design',
        level: 'Beginner',
        durationMin: 60,
        cost: 2,
        slotStarts: [now - HOUR_MS, now + 2 * HOUR_MS, now + 2.5 * HOUR_MS],
      },
      now
    );
    expect(pastOrOverlap.ok).toBe(false);
    if (!pastOrOverlap.ok) {
      expect(pastOrOverlap.fieldErrors?.slot_0).toBeDefined();
      expect(pastOrOverlap.fieldErrors?.slot_2).toBeDefined();
    }
  });
});

import {
  AppState,
  Booking,
  CATEGORIES,
  Category,
  CreateOfferInput,
  DurationMin,
  EngineResult,
  LEVELS,
  Level,
  Offer,
  Slot,
} from './types';

export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getMemberBalance(state: AppState, memberId: string): number {
  const member = state.members.find((m) => m.id === memberId);
  const start = member ? member.startingCredits : STARTING_CREDITS;
  const ledgerSum = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return start + ledgerSum;
}

export function getMemberWalletBreakdown(state: AppState, memberId: string) {
  const member = state.members.find((m) => m.id === memberId);
  const startingCredits = member ? member.startingCredits : STARTING_CREDITS;
  const entries = state.ledger.filter((e) => e.memberId === memberId);

  let spent = 0;
  let refunded = 0;
  let earned = 0;

  for (const entry of entries) {
    if (entry.type === 'booking') spent += Math.abs(entry.amount);
    else if (entry.type === 'refund') refunded += entry.amount;
    else if (entry.type === 'earning') earned += entry.amount;
  }

  const balance = startingCredits - spent + refunded + earned;
  return {
    startingCredits,
    spent,
    refunded,
    earned,
    balance,
    entries,
  };
}

export function getActiveBookingsForLearner(state: AppState, learnerId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked');
}

export function getOfferOpenSlots(offer: Offer, now: number = Date.now()): Slot[] {
  return offer.slots.filter((s) => s.bookingId === null && s.start > now);
}

export function getOfferOpenSlotsCount(offer: Offer, now: number = Date.now()): number {
  return getOfferOpenSlots(offer, now).length;
}

export function isOfferFullyBooked(offer: Offer, now: number = Date.now()): boolean {
  return getOfferOpenSlotsCount(offer, now) === 0;
}

export function getOfferAverageRating(offer: Offer): { average: number | null; count: number } {
  if (!offer.ratings || offer.ratings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = offer.ratings.reduce((acc, r) => acc + r, 0);
  return {
    average: Number((sum / offer.ratings.length).toFixed(1)),
    count: offer.ratings.length,
  };
}

export function intervalsOverlap(
  startA: number,
  durationAMin: number,
  startB: number,
  durationBMin: number
): boolean {
  const endA = startA + durationAMin * 60_000;
  const endB = startB + durationBMin * 60_000;
  return startA < endB && startB < endA;
}

export function previewCancellationRefund(
  booking: Booking,
  now: number = Date.now()
): { refundAmount: number; isFullRefund: boolean; isAfterStart: boolean; timeToStartMs: number } {
  const timeToStartMs = booking.start - now;
  const isFullRefund = timeToStartMs >= TWO_HOURS_MS;
  const refundAmount = isFullRefund ? booking.cost : Math.floor(booking.cost * 0.5);
  return {
    refundAmount,
    isFullRefund,
    isAfterStart: timeToStartMs < 0,
    timeToStartMs,
  };
}

export function verifyCreditIntegrity(state: AppState): { valid: boolean; issues: string[] } {
  const issues: string[] = [];

  for (const member of state.members) {
    if (member.startingCredits !== STARTING_CREDITS) {
      issues.push(`Member ${member.name} has startingCredits=${member.startingCredits} (expected ${STARTING_CREDITS}).`);
    }
    const balance = getMemberBalance(state, member.id);
    if (balance < 0) {
      issues.push(`Member ${member.name} has negative balance (${balance}).`);
    }
  }

  for (const booking of state.bookings) {
    const relatedEntries = state.ledger.filter((e) => e.bookingId === booking.id);
    const bookingEntry = relatedEntries.find((e) => e.type === 'booking' && e.memberId === booking.learnerId);
    const refundEntry = relatedEntries.find((e) => e.type === 'refund' && e.memberId === booking.learnerId);
    const earningEntry = relatedEntries.find((e) => e.type === 'earning' && e.memberId === booking.mentorId);

    if (!bookingEntry || bookingEntry.amount !== -booking.cost) {
      issues.push(`Booking ${booking.id} missing or mismatched learner booking ledger entry.`);
    }

    if (booking.status === 'Booked') {
      if (refundEntry || earningEntry) {
        issues.push(`Booked session ${booking.id} unexpectedly has refund or earning ledger entry.`);
      }
    } else if (booking.status === 'Cancelled') {
      if (earningEntry) {
        issues.push(`Cancelled session ${booking.id} unexpectedly paid mentor.`);
      }
      if (!refundEntry || refundEntry.amount !== (booking.refundAmount ?? 0)) {
        issues.push(`Cancelled session ${booking.id} missing or mismatched refund ledger entry.`);
      }
    } else if (booking.status === 'Completed') {
      if (refundEntry) {
        issues.push(`Completed session ${booking.id} unexpectedly has refund ledger entry.`);
      }
      if (!earningEntry || earningEntry.amount !== booking.cost) {
        issues.push(`Completed session ${booking.id} missing or mismatched mentor earning entry.`);
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

export function bookSession(
  state: AppState,
  params: { learnerId: string; offerId: string; slotId: string },
  now: number = Date.now()
): EngineResult<{ booking: Booking }> {
  const { learnerId, offerId, slotId } = params;

  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member was not found.', rule: 'MEMBER_NOT_FOUND' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.', rule: 'OFFER_NOT_FOUND' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.', rule: 'SLOT_NOT_FOUND' };
  }

  // Rule 1: No self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'You cannot book your own offer.',
      rule: 'NO_SELF_BOOKING',
    };
  }

  // Rule 2: Slot available
  if (slot.bookingId !== null) {
    return {
      ok: false,
      error: 'This slot is no longer available.',
      rule: 'SLOT_TAKEN',
    };
  }

  // Rule 3: Slot in the future
  if (slot.start <= now) {
    return {
      ok: false,
      error: 'This slot has already started or passed.',
      rule: 'SLOT_IN_PAST',
    };
  }

  // Rule 4: Booking limit (max 3 active Booked sessions)
  const activeBookings = getActiveBookingsForLearner(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: 'Booking limit reached: you can have at most 3 active bookings.',
      rule: 'MAX_ACTIVE_BOOKINGS',
    };
  }

  // Rule 5: No time overlap with learner's active Booked sessions
  const overlapping = activeBookings.find((b) =>
    intervalsOverlap(slot.start, offer.durationMin, b.start, b.durationMin)
  );
  if (overlapping) {
    return {
      ok: false,
      error: `You already have a session that overlaps this time (${overlapping.offerTitle}, ${overlapping.id}).`,
      rule: 'TIME_OVERLAP',
    };
  }

  // Rule 6: Enough credits
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Not enough credits: you need ${offer.cost}, you have ${balance}.`,
      rule: 'INSUFFICIENT_CREDITS',
    };
  }

  // Atomic state update
  const bookingId = `BK-${state.nextBookingSeq}`;
  const ledgerId = `TX-${state.nextLedgerSeq}`;

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    offerTitle: offer.title,
    start: slot.start,
    durationMin: offer.durationMin,
    cost: offer.cost,
    status: 'Booked',
    createdAt: now,
  };

  const newLedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'booking' as const,
    amount: -offer.cost,
    createdAt: now,
    bookingId,
    offerTitle: offer.title,
    note: `Booked ${offer.durationMin}m session`,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((s) => (s.id === slot.id ? { ...s, bookingId } : s)),
        }
  );

  const nextState: AppState = {
    ...state,
    offers: nextOffers,
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
    nextBookingSeq: state.nextBookingSeq + 1,
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  return {
    ok: true,
    state: nextState,
    message: `Session booked! Booking ID: ${bookingId} (-${offer.cost} credit${offer.cost === 1 ? '' : 's'}).`,
    data: { booking: newBooking },
  };
}

export function cancelSession(
  state: AppState,
  params: { memberId: string; bookingId: string },
  now: number = Date.now()
): EngineResult<{ refundAmount: number; isFullRefund: boolean }> {
  const { memberId, bookingId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.', rule: 'BOOKING_NOT_FOUND' };
  }

  if (booking.learnerId !== memberId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can cancel it.',
      rule: 'NOT_BOOKING_LEARNER',
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'Completed sessions cannot be cancelled.',
      rule: 'CANNOT_CANCEL_COMPLETED',
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'This session has already been cancelled.',
      rule: 'ALREADY_CANCELLED',
    };
  }

  const { refundAmount, isFullRefund, isAfterStart } = previewCancellationRefund(booking, now);
  const ledgerId = `TX-${state.nextLedgerSeq}`;

  const note = isFullRefund
    ? 'Full refund (cancelled at least 2 hours before start)'
    : isAfterStart
      ? 'Late cancellation after start time (50% rounded down; system retains remainder)'
      : 'Late cancellation (< 2 hours before start: 50% rounded down; system retains remainder)';

  const refundEntry = {
    id: ledgerId,
    memberId: booking.learnerId,
    type: 'refund' as const,
    amount: refundAmount,
    createdAt: now,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    note,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== booking.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId && s.bookingId === booking.id ? { ...s, bookingId: null } : s
          ),
        }
  );

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id
      ? b
      : {
          ...b,
          status: 'Cancelled' as const,
          cancelledAt: now,
          refundAmount,
        }
  );

  const nextState: AppState = {
    ...state,
    offers: nextOffers,
    bookings: nextBookings,
    ledger: [refundEntry, ...state.ledger],
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  const refundText =
    refundAmount === 0
      ? '0 credits refunded (50% of 1 credit rounded down).'
      : `${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded (${isFullRefund ? '100% refund' : '50% rounded down'}).`;

  return {
    ok: true,
    state: nextState,
    message: `Booking ${booking.id} cancelled. ${refundText}`,
    data: { refundAmount, isFullRefund },
  };
}

export function completeSession(
  state: AppState,
  params: { mentorId: string; bookingId: string },
  now: number = Date.now()
): EngineResult<{ earned: number }> {
  const { mentorId, bookingId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.', rule: 'BOOKING_NOT_FOUND' };
  }

  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      error: 'Only the mentor who owns this offer can mark it Completed.',
      rule: 'NOT_OFFER_MENTOR',
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'A cancelled session cannot be completed.',
      rule: 'CANNOT_COMPLETE_CANCELLED',
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'This session is already marked Completed.',
      rule: 'ALREADY_COMPLETED',
    };
  }

  if (now < booking.start) {
    return {
      ok: false,
      error: 'Session has not started yet.',
      rule: 'BEFORE_START_TIME',
    };
  }

  const ledgerId = `TX-${state.nextLedgerSeq}`;
  const earningEntry = {
    id: ledgerId,
    memberId: mentorId,
    type: 'earning' as const,
    amount: booking.cost,
    createdAt: now,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    note: 'Earned upon marking session Completed',
  };

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id
      ? b
      : {
          ...b,
          status: 'Completed' as const,
          completedAt: now,
        }
  );

  const nextState: AppState = {
    ...state,
    bookings: nextBookings,
    ledger: [earningEntry, ...state.ledger],
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  return {
    ok: true,
    state: nextState,
    message: `Session ${booking.id} marked Completed! You earned +${booking.cost} credit${booking.cost === 1 ? '' : 's'}.`,
    data: { earned: booking.cost },
  };
}

export function rateSession(
  state: AppState,
  params: { learnerId: string; bookingId: string; rating: number }
): EngineResult<{ average: number | null }> {
  const { learnerId, bookingId, rating } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking was not found.', rule: 'BOOKING_NOT_FOUND' };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      error: 'Only the learner who booked this session can rate it.',
      rule: 'NOT_BOOKING_LEARNER',
    };
  }

  if (booking.status !== 'Completed') {
    return {
      ok: false,
      error: 'You can only rate a session after it is Completed.',
      rule: 'NOT_COMPLETED',
    };
  }

  if (booking.rating !== undefined) {
    return {
      ok: false,
      error: 'You have already rated this session.',
      rule: 'ALREADY_RATED',
    };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      ok: false,
      error: 'Rating must be an integer between 1 and 5.',
      rule: 'INVALID_RATING',
    };
  }

  const nextBookings = state.bookings.map((b) =>
    b.id !== booking.id ? b : { ...b, rating }
  );

  let updatedOffer: Offer | undefined;
  const nextOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    updatedOffer = { ...o, ratings: [...o.ratings, rating] };
    return updatedOffer;
  });

  const nextState: AppState = {
    ...state,
    bookings: nextBookings,
    offers: nextOffers,
  };

  const avg = updatedOffer ? getOfferAverageRating(updatedOffer).average : null;

  return {
    ok: true,
    state: nextState,
    message: `Thanks for rating ${booking.offerTitle} (${rating}/5 stars)!`,
    data: { average: avg },
  };
}

export function createOffer(
  state: AppState,
  input: CreateOfferInput,
  now: number = Date.now()
): EngineResult<{ offer: Offer }> {
  const fieldErrors: Record<string, string> = {};

  const mentor = state.members.find((m) => m.id === input.mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor member was not found.', rule: 'MEMBER_NOT_FOUND' };
  }

  const title = (input.title ?? '').trim();
  if (!title) {
    fieldErrors.title = 'Title is required and cannot be blank.';
  }

  if (!CATEGORIES.includes(input.category as Category)) {
    fieldErrors.category = 'Please choose a valid category.';
  }

  if (!LEVELS.includes(input.level as Level)) {
    fieldErrors.level = 'Level must be Beginner, Intermediate, or Advanced.';
  }

  if (input.durationMin !== 30 && input.durationMin !== 60) {
    fieldErrors.durationMin = 'Duration must be 30 or 60 minutes.';
  }

  const parsedCost =
    typeof input.cost === 'number'
      ? input.cost
      : input.cost === '' || input.cost === null || input.cost === undefined
        ? NaN
        : Number(input.cost);

  if (!Number.isFinite(parsedCost) || !Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 5) {
    fieldErrors.cost = 'Credit cost must be a whole number between 1 and 5.';
  }

  const validTimestamps: number[] = [];
  if (!input.slotStarts || input.slotStarts.length === 0) {
    fieldErrors.slots = 'Add at least one future time slot.';
  } else {
    const durationForOverlap = input.durationMin === 30 || input.durationMin === 60 ? input.durationMin : 60;
    for (let i = 0; i < input.slotStarts.length; i++) {
      const raw = input.slotStarts[i];
      const ts = typeof raw === 'number' ? raw : Date.parse(String(raw));
      if (!raw || Number.isNaN(ts)) {
        fieldErrors[`slot_${i}`] = `Slot ${i + 1} has an invalid date/time.`;
        fieldErrors.slots = fieldErrors.slots || 'One or more time slots are invalid.';
        continue;
      }
      if (ts <= now) {
        fieldErrors[`slot_${i}`] = `Slot ${i + 1} must be in the future.`;
        fieldErrors.slots = fieldErrors.slots || 'Slots cannot be in the past.';
        continue;
      }
      if (ts > now + SEVEN_DAYS_MS) {
        fieldErrors[`slot_${i}`] = `Slot ${i + 1} must be within the next 7 days.`;
        fieldErrors.slots = fieldErrors.slots || 'All slots must be within the next 7 days.';
        continue;
      }
      const overlapsExisting = validTimestamps.some((existingTs) =>
        intervalsOverlap(ts, durationForOverlap, existingTs, durationForOverlap)
      );
      if (overlapsExisting) {
        fieldErrors[`slot_${i}`] = `Slot ${i + 1} duplicates or overlaps another slot in this offer.`;
        fieldErrors.slots = fieldErrors.slots || 'Slots within an offer cannot overlap or duplicate.';
        continue;
      }
      validTimestamps.push(ts);
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMsg = Object.values(fieldErrors)[0];
    return {
      ok: false,
      error: firstMsg,
      rule: 'INVALID_OFFER_INPUT',
      fieldErrors,
    };
  }

  const offerId = `OFF-${state.nextOfferSeq}`;
  let slotSeq = state.nextSlotSeq;
  const slots: Slot[] = [...validTimestamps]
    .sort((a, b) => a - b)
    .map((start) => {
      const id = `SL-${slotSeq}`;
      slotSeq += 1;
      return {
        id,
        offerId,
        start,
        bookingId: null,
      };
    });

  const newOffer: Offer = {
    id: offerId,
    title,
    description: (input.description ?? '').trim() || `Peer-led ${input.durationMin}-minute ${input.level.toLowerCase()} session on ${title}.`,
    mentorId: input.mentorId,
    category: input.category as Category,
    level: input.level as Level,
    durationMin: input.durationMin as DurationMin,
    cost: parsedCost,
    ratings: [],
    slots,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferSeq: state.nextOfferSeq + 1,
    nextSlotSeq: slotSeq,
  };

  return {
    ok: true,
    state: nextState,
    message: `Offer "${newOffer.title}" published to Marketplace with ${slots.length} slot${slots.length === 1 ? '' : 's'}!`,
    data: { offer: newOffer },
  };
}

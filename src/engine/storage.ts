import { DEFAULT_ROLL_NUMBER, createSeedState } from './seed';
import { AppState } from './types';

export const STORAGE_KEY = 'skillswap_app_state_v1';

export function isValidAppState(candidate: unknown): candidate is AppState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<AppState>;
  return (
    Array.isArray(s.members) &&
    s.members.length > 0 &&
    Array.isArray(s.offers) &&
    Array.isArray(s.bookings) &&
    Array.isArray(s.ledger) &&
    typeof s.selectedMemberId === 'string' &&
    typeof s.nextBookingSeq === 'number' &&
    typeof s.nextOfferSeq === 'number' &&
    typeof s.nextSlotSeq === 'number' &&
    typeof s.nextLedgerSeq === 'number'
  );
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      saveAppState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!isValidAppState(parsed)) {
      const seeded = createSeedState();
      saveAppState(seeded);
      return seeded;
    }
    const memberExists = parsed.members.some((m) => m.id === parsed.selectedMemberId);
    return {
      ...parsed,
      selectedMemberId: memberExists ? parsed.selectedMemberId : parsed.members[0].id,
      rollNumber:
        typeof parsed.rollNumber === 'string' &&
        parsed.rollNumber.trim() &&
        parsed.rollNumber !== '2026CS1042'
          ? parsed.rollNumber
          : DEFAULT_ROLL_NUMBER,
      darkMode: Boolean(parsed.darkMode),
    };
  } catch {
    const seeded = createSeedState();
    saveAppState(seeded);
    return seeded;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  const seeded = createSeedState();
  saveAppState(seeded);
  return seeded;
}

export const CATEGORIES = [
  'Programming',
  'Languages',
  'Design',
  'Music',
  'Academics',
  'Career & Writing',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export type Level = (typeof LEVELS)[number];

export type DurationMin = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerType = 'booking' | 'refund' | 'earning';

export interface Member {
  id: string;
  name: string;
  major: string;
  avatarColor: string;
  startingCredits: number;
}

export interface Slot {
  id: string;
  offerId: string;
  start: number;
  bookingId: string | null;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  category: Category;
  level: Level;
  durationMin: DurationMin;
  cost: number;
  ratings: number[];
  slots: Slot[];
  createdAt: number;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  offerTitle: string;
  start: number;
  durationMin: DurationMin;
  cost: number;
  status: BookingStatus;
  createdAt: number;
  cancelledAt?: number;
  refundAmount?: number;
  completedAt?: number;
  rating?: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerType;
  amount: number;
  createdAt: number;
  bookingId: string;
  offerTitle: string;
  note?: string;
}

export interface AppState {
  members: Member[];
  offers: Offer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  selectedMemberId: string;
  rollNumber: string;
  darkMode: boolean;
  nextBookingSeq: number;
  nextOfferSeq: number;
  nextSlotSeq: number;
  nextLedgerSeq: number;
}

export interface EngineSuccess<T = object> {
  ok: true;
  state: AppState;
  message: string;
  data?: T;
}

export interface EngineFailure {
  ok: false;
  error: string;
  rule?: string;
  fieldErrors?: Record<string, string>;
}

export type EngineResult<T = object> = EngineSuccess<T> | EngineFailure;

export interface CreateOfferInput {
  mentorId: string;
  title: string;
  description?: string;
  category: string;
  level: string;
  durationMin: number;
  cost: number | string;
  slotStarts: (number | string)[];
}

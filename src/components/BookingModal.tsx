import { useEffect, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, Coins, X } from 'lucide-react';
import { AppState, Booking, Offer, Slot } from '../engine/types';
import {
  MAX_ACTIVE_BOOKINGS,
  getActiveBookingsForLearner,
  getMemberBalance,
  getOfferAverageRating,
} from '../engine/skillswapEngine';
import { formatRelativeTimeDelta, formatTimeRange } from '../utils/format';
import { LevelBadge, RatingDisplay, StatusBadge } from './ui';

export function BookingModal({
  offer,
  state,
  onClose,
  onConfirmBooking,
  onGoToSessions,
}: {
  offer: Offer | null;
  state: AppState;
  onClose: () => void;
  onConfirmBooking: (offerId: string, slotId: string) => { ok: boolean; error?: string; booking?: Booking };
  onGoToSessions: () => void;
}) {
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (!offer) return;
    const now = Date.now();
    const firstAvailable = [...offer.slots]
      .sort((a, b) => a.start - b.start)
      .find((s) => s.bookingId === null && s.start > now);
    setSelectedSlotId(firstAvailable?.id ?? '');
    setErrorMsg(null);
    setConfirmedBooking(null);
    // Reset only when switching to a different offer ID, not when booking updates the same offer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offer?.id]);

  if (!offer) return null;

  const now = Date.now();
  const learner = state.members.find((m) => m.id === state.selectedMemberId);
  const mentor = state.members.find((m) => m.id === offer.mentorId);
  const balance = getMemberBalance(state, state.selectedMemberId);
  const activeCount = getActiveBookingsForLearner(state, state.selectedMemberId).length;
  const { average, count } = getOfferAverageRating(offer);

  const sortedSlots = [...offer.slots].sort((a, b) => a.start - b.start);

  const getSlotStatus = (slot: Slot): 'Available' | 'Taken' | 'Past' => {
    if (slot.bookingId !== null) return 'Taken';
    if (slot.start <= now) return 'Past';
    return 'Available';
  };

  const handleSelectSlot = (slot: Slot) => {
    const status = getSlotStatus(slot);
    setSelectedSlotId(slot.id);
    if (status === 'Taken') {
      setErrorMsg('This slot is no longer available.');
    } else if (status === 'Past') {
      setErrorMsg('This slot has already started or passed.');
    } else {
      setErrorMsg(null);
    }
  };

  const handleSubmit = () => {
    if (!selectedSlotId) {
      setErrorMsg('Please select a time slot first.');
      return;
    }
    const result = onConfirmBooking(offer.id, selectedSlotId);
    if (result.ok && result.booking) {
      setErrorMsg(null);
      setConfirmedBooking(result.booking);
    } else {
      setErrorMsg(result.error || 'Booking could not be completed.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {offer.category}
              </span>
              <LevelBadge level={offer.level} />
              <RatingDisplay average={average} count={count} />
            </div>
            <h2 id="booking-modal-title" className="text-xl font-bold text-slate-900 dark:text-white">
              {offer.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Mentored by <strong className="text-slate-800 dark:text-slate-200">{mentor?.name}</strong> ·{' '}
              {offer.durationMin} minutes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Confirmation View */}
        {confirmedBooking ? (
          <div className="mt-6 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 p-5 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h3 className="mt-3 text-lg font-bold text-emerald-950 dark:text-emerald-100">Session Booked!</h3>
            <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">
              Your unique Booking ID is{' '}
              <span className="font-mono font-bold px-2 py-0.5 rounded bg-emerald-200/70 dark:bg-emerald-900">
                {confirmedBooking.id}
              </span>
            </p>
            <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
              {formatTimeRange(confirmedBooking.start, confirmedBooking.durationMin)} · {confirmedBooking.cost}{' '}
              {confirmedBooking.cost === 1 ? 'credit' : 'credits'} deducted · Remaining balance: {balance} cr
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onGoToSessions}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
              >
                View in My Sessions
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-semibold border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Cost & Balance Summary */}
            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-center">
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Session Cost
                </p>
                <p className="mt-0.5 text-sm font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                  <Coins className="w-4 h-4" />
                  {offer.cost} cr
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Your Balance ({learner?.name.split(' ')[0]})
                </p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    balance < offer.cost
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {balance} cr
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  Active Bookings
                </p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    activeCount >= MAX_ACTIVE_BOOKINGS
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {activeCount} / {MAX_ACTIVE_BOOKINGS}
                </p>
              </div>
            </div>

            {/* Slot Picker List */}
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-2.5">
                <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Select a Time Slot (next 7 days)
              </h3>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {sortedSlots.map((slot) => {
                  const status = getSlotStatus(slot);
                  const isSelected = selectedSlotId === slot.id;
                  const isAvailable = status === 'Available';

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => handleSelectSlot(slot)}
                      aria-pressed={isSelected}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/80 dark:border-indigo-400 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                          : isAvailable
                            ? 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600 bg-white dark:bg-slate-800/40'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/30 opacity-75'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {formatTimeRange(slot.start, offer.durationMin)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTimeDelta(slot.start, now)}
                        </p>
                      </div>
                      <StatusBadge status={status} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Validation Error Banner */}
            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/50 dark:border-rose-800 p-3 text-sm font-medium text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Footer Actions */}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="px-5 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
              >
                Confirm Booking ({offer.cost} cr)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

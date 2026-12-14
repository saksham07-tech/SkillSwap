import { useMemo, useState } from 'react';
import { Calendar, CalendarCheck, Coins, List, Star, XCircle } from 'lucide-react';
import { AppState, Booking } from '../engine/types';
import {
  MAX_ACTIVE_BOOKINGS,
  getActiveBookingsForLearner,
  previewCancellationRefund,
} from '../engine/skillswapEngine';
import { formatDayHeading, formatRelativeTimeDelta, formatTimeRange } from '../utils/format';
import { ConfirmDialog, EmptyState, StatusBadge } from '../components/ui';
import { PageId } from '../components/GlobalShell';

export function MySessionsPage({
  state,
  onCancelBooking,
  onRateBooking,
  onNavigate,
}: {
  state: AppState;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, rating: number) => void;
  onNavigate: (page: PageId) => void;
}) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [draftRatings, setDraftRatings] = useState<Record<string, number>>({});

  const now = Date.now();
  const memberMap = useMemo(() => new Map(state.members.map((m) => [m.id, m])), [state.members]);

  const myBookings = useMemo(() => {
    const list = state.bookings.filter((b) => b.learnerId === state.selectedMemberId);
    const statusWeight: Record<Booking['status'], number> = { Booked: 0, Completed: 1, Cancelled: 2 };
    return [...list].sort((a, b) => {
      if (statusWeight[a.status] !== statusWeight[b.status]) {
        return statusWeight[a.status] - statusWeight[b.status];
      }
      return a.start - b.start;
    });
  }, [state.bookings, state.selectedMemberId]);

  const activeCount = getActiveBookingsForLearner(state, state.selectedMemberId).length;

  // Group upcoming/active sessions by calendar day for Calendar View (FR-O2)
  const calendarDays = useMemo(() => {
    const groups = new Map<string, { heading: string; startTs: number; items: Booking[] }>();
    const sorted = [...myBookings].sort((a, b) => a.start - b.start);
    for (const b of sorted) {
      const d = new Date(b.start);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!groups.has(key)) {
        groups.set(key, {
          heading: formatDayHeading(b.start),
          startTs: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(),
          items: [],
        });
      }
      groups.get(key)!.items.push(b);
    }
    return Array.from(groups.values()).sort((a, b) => a.startTs - b.startTs);
  }, [myBookings]);

  const cancelPreview = cancelTarget ? previewCancellationRefund(cancelTarget, now) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">My Sessions</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Track your booked, completed, and cancelled sessions. Active bookings:{' '}
            <strong>
              {activeCount} / {MAX_ACTIVE_BOOKINGS}
            </strong>
          </p>
        </div>

        {/* View Toggle (FR-O2) */}
        {myBookings.length > 0 && (
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 self-start">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Calendar View
            </button>
          </div>
        )}
      </div>

      {myBookings.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="w-6 h-6" />}
          title="No sessions booked yet"
          description="You haven't booked any peer mentoring sessions yet. Browse the Skill Marketplace to find an open slot."
          actionLabel="Browse Marketplace"
          onAction={() => onNavigate('marketplace')}
        />
      ) : viewMode === 'calendar' ? (
        <div className="space-y-4">
          {calendarDays.map((day) => (
            <section
              key={day.heading}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{day.heading}</h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {day.items.map((b) => {
                  const mentor = memberMap.get(b.mentorId);
                  return (
                    <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                            {b.id}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="mt-1 font-bold text-slate-900 dark:text-slate-100">{b.offerTitle}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Mentor: {mentor?.name} · {formatTimeRange(b.start, b.durationMin)} · {b.cost} cr
                        </p>
                      </div>
                      {b.status === 'Booked' && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(b)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/50 self-start sm:self-center"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel Session
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {myBookings.map((booking) => {
            const mentor = memberMap.get(booking.mentorId);
            const selectedStars = draftRatings[booking.id] ?? 0;

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {booking.id}
                      </span>
                      <StatusBadge status={booking.status} />
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatRelativeTimeDelta(booking.start, now)}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{booking.offerTitle}</h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                      <span>
                        Mentor: <strong>{mentor?.name || 'Unknown'}</strong>
                      </span>
                      <span>{formatTimeRange(booking.start, booking.durationMin)}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                        <Coins className="w-3.5 h-3.5" />
                        {booking.cost} {booking.cost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>

                    {booking.status === 'Cancelled' && booking.refundAmount !== undefined && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pt-0.5">
                        Cancelled · Refunded {booking.refundAmount} {booking.refundAmount === 1 ? 'credit' : 'credits'}
                      </p>
                    )}
                  </div>

                  {/* Actions Area */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                    {booking.status === 'Booked' && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-rose-300 text-rose-700 bg-rose-50/50 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-300 dark:bg-rose-950/30 dark:hover:bg-rose-950/60 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel Booking
                      </button>
                    )}

                    {booking.status === 'Completed' && booking.rating === undefined && (
                      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Rate Mentor:</span>
                        <div className="flex items-center gap-1" role="group" aria-label={`Rate ${booking.offerTitle}`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setDraftRatings((prev) => ({ ...prev, [booking.id]: star }))}
                              aria-label={`${star} star${star === 1 ? '' : 's'}`}
                              className="p-0.5 hover:scale-110 transition-transform"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= selectedStars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRateBooking(booking.id, selectedStars)}
                          disabled={selectedStars === 0}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                            selectedStars > 0
                              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                              : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Submit Rating
                        </button>
                      </div>
                    )}

                    {booking.status === 'Completed' && booking.rating !== undefined && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        Rated {booking.rating}/5
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel Session Confirmation Dialog with Exact Refund Preview */}
      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel This Session?"
        confirmLabel={
          cancelPreview
            ? `Confirm Cancel (+${cancelPreview.refundAmount} cr refund)`
            : 'Confirm Cancel'
        }
        cancelLabel="Keep Session"
        variant="danger"
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            onCancelBooking(cancelTarget.id);
          }
          setCancelTarget(null);
        }}
      >
        {cancelTarget && cancelPreview && (
          <div className="space-y-3 text-sm">
            <p className="text-slate-700 dark:text-slate-300">
              You are about to cancel <strong>{cancelTarget.offerTitle}</strong> ({cancelTarget.id}).
            </p>
            <div
              className={`rounded-xl border p-3.5 ${
                cancelPreview.isFullRefund
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                  : 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200'
              }`}
            >
              <p className="font-bold">
                Refund Preview: {cancelPreview.refundAmount} of {cancelTarget.cost}{' '}
                {cancelTarget.cost === 1 ? 'credit' : 'credits'}
              </p>
              <p className="text-xs mt-1">
                {cancelPreview.isFullRefund
                  ? 'Full refund applies because start time is at least 2 hours away.'
                  : cancelPreview.isAfterStart
                    ? 'Start time has passed while still Booked: treated as < 2 hours (50% rounded down). The system retains the remainder.'
                    : 'Less than 2 hours before start: 50% refund rounded down. The system retains the non-refunded remainder.'}
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cancelling will free the time slot so another learner can book it (if still in the future).
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}

import { FormEvent, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Coins, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { AppState, CATEGORIES, CreateOfferInput, LEVELS } from '../engine/types';
import { getOfferAverageRating } from '../engine/skillswapEngine';
import { formatDateTime, formatRelativeTimeDelta, formatTimeRange, toDateTimeLocalValue } from '../utils/format';
import { EmptyState, FormField, LevelBadge, RatingDisplay, StatusBadge } from '../components/ui';

export function MentorDeskPage({
  state,
  onCreateOffer,
  onCompleteBooking,
}: {
  state: AppState;
  onCreateOffer: (input: CreateOfferInput) => { ok: boolean; fieldErrors?: Record<string, string>; error?: string };
  onCompleteBooking: (bookingId: string) => void;
}) {
  const activeMember = state.members.find((m) => m.id === state.selectedMemberId) || state.members[0];
  const memberMap = useMemo(() => new Map(state.members.map((m) => [m.id, m])), [state.members]);

  // Create Offer Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [level, setLevel] = useState<string>(LEVELS[0]);
  const [durationMin, setDurationMin] = useState<number>(30);
  const [cost, setCost] = useState<string>('2');
  const [slotInputs, setSlotInputs] = useState<string[]>(['']);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const now = Date.now();

  const myOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === state.selectedMemberId),
    [state.offers, state.selectedMemberId]
  );

  // FR-E3: Bookings made on mentor's offers, sorted by start time
  const bookingsOnMyOffers = useMemo(
    () =>
      state.bookings
        .filter((b) => b.mentorId === state.selectedMemberId)
        .sort((a, b) => a.start - b.start),
    [state.bookings, state.selectedMemberId]
  );

  const handleAddSlotRow = () => {
    setSlotInputs((prev) => [...prev, '']);
  };

  const handleQuickAddTomorrowSlot = () => {
    const base = Date.now() + (24 + slotInputs.length * 2) * 60 * 60 * 1000;
    const formatted = toDateTimeLocalValue(base);
    setSlotInputs((prev) => {
      if (prev.length === 1 && prev[0] === '') return [formatted];
      return [...prev, formatted];
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.slots;
      return next;
    });
  };

  const handleRemoveSlotRow = (idx: number) => {
    setSlotInputs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onCreateOffer({
      mentorId: state.selectedMemberId,
      title,
      description,
      category,
      level,
      durationMin,
      cost,
      slotStarts: slotInputs,
    });

    if (!res.ok) {
      setFieldErrors(res.fieldErrors || { form: res.error || 'Please fix the highlighted fields.' });
      return;
    }

    // Reset form on success
    setTitle('');
    setDescription('');
    setCategory(CATEGORIES[0]);
    setLevel(LEVELS[0]);
    setDurationMin(30);
    setCost('2');
    setSlotInputs(['']);
    setFieldErrors({});
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Mentor Desk — {activeMember.name}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Publish skill offers with future time slots and mark started sessions Completed to earn credits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Offer Form */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Create New Skill Offer</h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField id="offer-title" label="Skill Title" required error={fieldErrors.title}>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. React Hooks & State Management"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>

            <FormField id="offer-description" label="Short Description" hint="Optional overview of what learners will cover">
              <textarea
                id="offer-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Topics covered, prerequisites, or format..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField id="offer-category" label="Category" required error={fieldErrors.category}>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="offer-level" label="Level" required error={fieldErrors.level}>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField id="offer-duration" label="Duration" required error={fieldErrors.durationMin}>
                <div className="grid grid-cols-2 gap-2">
                  {[30, 60].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setDurationMin(min)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                        durationMin === min
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {min} min
                    </button>
                  ))}
                </div>
              </FormField>

              <FormField id="offer-cost" label="Credit Cost (1–5)" required error={fieldErrors.cost}>
                <input
                  id="offer-cost"
                  type="text"
                  inputMode="numeric"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="1 to 5"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </FormField>
            </div>

            {/* Dynamic Time Slots */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Time Slots (next 7 days) <span className="text-rose-600">*</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleQuickAddTomorrowSlot}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    + Quick Tomorrow Slot
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSlotRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Row
                  </button>
                </div>
              </div>

              {slotInputs.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No time slots added yet. Click &ldquo;Add Row&rdquo; above.
                </p>
              )}

              <div className="space-y-2">
                {slotInputs.map((val, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <label htmlFor={`slot-input-${idx}`} className="sr-only">
                        Time Slot {idx + 1}
                      </label>
                      <input
                        id={`slot-input-${idx}`}
                        type="datetime-local"
                        value={val}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setSlotInputs((prev) => prev.map((v, i) => (i === idx ? nextVal : v)));
                        }}
                        className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSlotRow(idx)}
                        aria-label={`Remove slot ${idx + 1}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {fieldErrors[`slot_${idx}`] && (
                      <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        {fieldErrors[`slot_${idx}`]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {fieldErrors.slots && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {fieldErrors.slots}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
            >
              Publish Offer to Marketplace
            </button>
          </form>
        </section>

        {/* Right Column: Bookings on My Offers + My Offers */}
        <div className="lg:col-span-7 space-y-6">
          {/* Bookings on My Offers */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Bookings on My Offers ({bookingsOnMyOffers.length})
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Sorted by start time</span>
            </div>

            {bookingsOnMyOffers.length === 0 ? (
              <EmptyState
                icon={<Calendar className="w-6 h-6" />}
                title="No bookings on your offers yet"
                description="Once learners book one of your open slots, their bookings will appear here so you can mark them Completed after the start time."
              />
            ) : (
              <div className="space-y-3">
                {bookingsOnMyOffers.map((booking) => {
                  const learner = memberMap.get(booking.learnerId);
                  const canComplete = booking.status === 'Booked' && now >= booking.start;

                  let disabledReason = '';
                  if (booking.status === 'Booked' && now < booking.start) {
                    disabledReason = `Cannot complete before start time (${formatDateTime(booking.start)})`;
                  } else if (booking.status === 'Cancelled') {
                    disabledReason = 'Cancelled sessions cannot be completed';
                  } else if (booking.status === 'Completed') {
                    disabledReason = `Earned +${booking.cost} credit${booking.cost === 1 ? '' : 's'}`;
                  }

                  return (
                    <div
                      key={booking.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                            {booking.id}
                          </span>
                          <StatusBadge status={booking.status} />
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {formatRelativeTimeDelta(booking.start, now)}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900 dark:text-slate-100">{booking.offerTitle}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Learner: <strong>{learner?.name || 'Unknown'}</strong> ·{' '}
                          {formatTimeRange(booking.start, booking.durationMin)} ·{' '}
                          <span className="font-semibold text-amber-700 dark:text-amber-400">{booking.cost} cr</span>
                        </p>
                      </div>

                      <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                        {booking.status === 'Booked' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onCompleteBooking(booking.id)}
                              disabled={!canComplete}
                              title={disabledReason || 'Mark session as Completed to earn credits'}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                                canComplete
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                                  : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Mark Completed
                            </button>
                            {!canComplete && (
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 text-right max-w-[220px]">
                                {disabledReason}
                              </span>
                            )}
                          </>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              booking.status === 'Completed'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {disabledReason}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* My Offers List */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              My Published Offers ({myOffers.length})
            </h2>

            {myOffers.length === 0 ? (
              <EmptyState
                icon={<GraduationCap className="w-6 h-6" />}
                title="You haven't created any offers yet"
                description="Use the form on the left to list a skill you can teach and add at least one upcoming time slot."
              />
            ) : (
              <div className="space-y-4">
                {myOffers.map((offer) => {
                  const { average, count } = getOfferAverageRating(offer);
                  const sortedSlots = [...offer.slots].sort((a, b) => a.start - b.start);
                  return (
                    <article
                      key={offer.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {offer.category}
                            </span>
                            <LevelBadge level={offer.level} />
                            <RatingDisplay average={average} count={count} />
                          </div>
                          <h3 className="font-bold text-slate-900 dark:text-slate-100">{offer.title}</h3>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {offer.durationMin}m
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                            <Coins className="w-3.5 h-3.5" />
                            {offer.cost} cr
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {sortedSlots.map((slot) => {
                          const stateLabel: 'Taken' | 'Past' | 'Available' =
                            slot.bookingId !== null ? 'Taken' : slot.start <= now ? 'Past' : 'Available';
                          return (
                            <div
                              key={slot.id}
                              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs"
                            >
                              <span className="text-slate-700 dark:text-slate-200">{formatDateTime(slot.start)}</span>
                              <StatusBadge status={stateLabel} />
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

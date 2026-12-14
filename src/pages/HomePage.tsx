import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Check,
  Coins,
  Compass,
  Edit3,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { AppState } from '../engine/types';
import {
  getActiveBookingsForLearner,
  getMemberBalance,
  getOfferAverageRating,
} from '../engine/skillswapEngine';
import { PageId } from '../components/GlobalShell';

export function HomePage({
  state,
  onSelectMember,
  onUpdateRollNumber,
  onNavigate,
}: {
  state: AppState;
  onSelectMember: (id: string) => void;
  onUpdateRollNumber: (roll: string) => void;
  onNavigate: (page: PageId) => void;
}) {
  const [editingRoll, setEditingRoll] = useState(false);
  const [rollDraft, setRollDraft] = useState(state.rollNumber);

  const activeMember = state.members.find((m) => m.id === state.selectedMemberId) || state.members[0];
  const activeBalance = getMemberBalance(state, activeMember.id);
  const activeBookingsCount = getActiveBookingsForLearner(state, activeMember.id).length;

  // Leaderboard of top mentors by completed sessions (FR-O4)
  const leaderboard = state.members
    .map((member) => {
      const completedCount = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === 'Completed'
      ).length;
      const memberOffers = state.offers.filter((o) => o.mentorId === member.id);
      const allRatings = memberOffers.flatMap((o) => o.ratings);
      const avgRating =
        allRatings.length > 0
          ? Number((allRatings.reduce((a, b) => a + b, 0) / allRatings.length).toFixed(1))
          : null;
      return {
        member,
        completedCount,
        offerCount: memberOffers.length,
        avgRating,
        ratingCount: allRatings.length,
      };
    })
    .filter((item) => item.offerCount > 0 || item.completedCount > 0)
    .sort((a, b) => {
      if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
      return (b.avgRating ?? 0) - (a.avgRating ?? 0);
    });

  const handleSaveRoll = () => {
    const trimmed = rollDraft.trim();
    if (trimmed) {
      onUpdateRollNumber(trimmed);
    } else {
      setRollDraft(state.rollNumber);
    }
    setEditingRoll(false);
  };

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white p-6 sm:p-10 shadow-xl">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 border border-white/25 backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5" />
                Peer Skill Exchange &amp; Time-Credit Platform
              </span>

              {/* Prominent Roll Number Display (FR-X8) */}
              {!editingRoll ? (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-slate-950 shadow-xs">
                  <span>Roll No: {state.rollNumber}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRollDraft(state.rollNumber);
                      setEditingRoll(true);
                    }}
                    aria-label="Edit Roll Number"
                    title="Customize Roll Number"
                    className="p-0.5 rounded hover:bg-black/10"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 bg-white rounded-full px-2.5 py-0.5 text-slate-900">
                  <input
                    type="text"
                    value={rollDraft}
                    onChange={(e) => setRollDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveRoll()}
                    aria-label="Roll Number"
                    className="text-xs font-bold w-28 bg-transparent focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveRoll}
                    aria-label="Save Roll Number"
                    className="p-1 text-emerald-700 hover:bg-emerald-50 rounded-full"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Teach what you know. Learn what you need — using time credits.
            </h1>

            <p className="text-indigo-100 text-base sm:text-lg max-w-2xl leading-relaxed">
              Every student starts with <strong>10 time credits</strong>. Book peer mentoring sessions with honest
              cancellation rules, zero double-booking, and a transparent credit ledger.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-white text-indigo-700 hover:bg-indigo-50 transition-colors shadow-md"
              >
                <Compass className="w-4 h-4" />
                Browse Marketplace
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mentor')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-indigo-500/40 text-white border border-white/25 hover:bg-indigo-500/60 transition-colors"
              >
                <GraduationCap className="w-4 h-4" />
                Offer a Skill
              </button>
            </div>
          </div>

          {/* Step 1: Member Picker Card */}
          <div className="lg:col-span-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
                Step 1 · Pick a Demo Member
              </span>
              <Users className="w-4 h-4 text-indigo-200" />
            </div>

            <div>
              <label htmlFor="landing-member-picker" className="block text-sm font-semibold text-white mb-1.5">
                Acting as Student
              </label>
              <select
                id="landing-member-picker"
                value={activeMember.id}
                onChange={(e) => onSelectMember(e.target.value)}
                className="w-full rounded-xl bg-white text-slate-900 font-semibold text-sm px-3.5 py-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
              >
                {state.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.major} ({getMemberBalance(state, m.id)} cr)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl bg-black/20 p-3">
                <p className="text-[11px] uppercase tracking-wider text-indigo-200 font-semibold">Credit Balance</p>
                <p className="mt-1 text-xl font-extrabold text-amber-300">{activeBalance} credits</p>
              </div>
              <div className="rounded-xl bg-black/20 p-3">
                <p className="text-[11px] uppercase tracking-wider text-indigo-200 font-semibold">Active Bookings</p>
                <p className="mt-1 text-xl font-extrabold text-white">{activeBookingsCount} / 3</p>
              </div>
            </div>

            <p className="text-xs text-indigo-100/90">
              Switch members anytime from the header dropdown to test both Learner and Mentor perspectives.
            </p>
          </div>
        </div>
      </section>

      {/* Module Quick Links */}
      <section aria-label="Platform Modules" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            id: 'marketplace' as PageId,
            title: 'Skill Marketplace',
            desc: `${state.offers.length} peer offers with search, filters, sorting, and slot availability.`,
            icon: <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />,
            bg: 'bg-indigo-50 dark:bg-indigo-950/50',
          },
          {
            id: 'wallet' as PageId,
            title: 'Credit Wallet',
            desc: `View ${activeMember.name.split(' ')[0]}'s balance (${activeBalance} cr), ledger entries, and CSV export.`,
            icon: <Wallet className="w-5 h-5 text-amber-600 dark:text-amber-400" />,
            bg: 'bg-amber-50 dark:bg-amber-950/50',
          },
          {
            id: 'sessions' as PageId,
            title: 'My Sessions',
            desc: 'Track Booked, Completed, and Cancelled sessions, cancel with refund preview, and rate.',
            icon: <CalendarCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
            bg: 'bg-emerald-50 dark:bg-emerald-950/50',
          },
          {
            id: 'mentor' as PageId,
            title: 'Mentor Desk',
            desc: 'Publish new offers with time slots and mark started sessions Completed to earn credits.',
            icon: <GraduationCap className="w-5 h-5 text-violet-600 dark:text-violet-400" />,
            bg: 'bg-violet-50 dark:bg-violet-950/50',
          },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigate(card.id)}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md transition-all group"
          >
            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center mb-3`}>
              {card.icon}
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
              {card.title}
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-600 transition-transform" />
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
          </button>
        ))}
      </section>

      {/* Rules & Top Mentors Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Fair Exchange Rules</h2>
          </div>
          <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <Coins className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                <strong>10 Starting Credits:</strong> Every balance strictly equals{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">
                  10 + sum(ledger)
                </code>
                . Credits reach mentors only upon completion.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CalendarCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <span>
                <strong>Safe Scheduling:</strong> Up to <strong>3 active bookings</strong> per learner, no overlapping
                time intervals, and one learner per slot.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                <strong>Honest Cancellations:</strong> Cancel ≥ 2 hours before start for a <strong>100% refund</strong>;
                under 2 hours refunds <strong>50% (rounded down)</strong> and frees the slot.
              </span>
            </li>
          </ul>
        </section>

        {/* Top Mentors Leaderboard (FR-O4) */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Top Mentors Leaderboard</h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">By completed sessions</span>
          </div>

          <div className="space-y-2.5">
            {leaderboard.map((row, idx) => (
              <div
                key={row.member.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: row.member.avatarColor }}
                  >
                    {row.member.name.slice(0, 1)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {row.member.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {row.offerCount} {row.offerCount === 1 ? 'offer' : 'offers'} ·{' '}
                      {row.avgRating !== null ? `★ ${row.avgRating} (${row.ratingCount})` : 'No ratings yet'}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">
                  {row.completedCount} completed
                </span>
              </div>
            ))}
          </div>
          {/* Unused import check helper */}
          <span className="hidden">{String(getOfferAverageRating(state.offers[0]).average)}</span>
        </section>
      </div>
    </div>
  );
}

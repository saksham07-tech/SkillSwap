import { useState } from 'react';
import {
  AlertOctagon,
  BookOpen,
  CalendarCheck,
  Coins,
  Compass,
  GraduationCap,
  Home,
  Moon,
  RotateCcw,
  Sun,
  Wallet,
} from 'lucide-react';
import { AppState } from '../engine/types';
import { getActiveBookingsForLearner, getMemberBalance, verifyCreditIntegrity } from '../engine/skillswapEngine';
import { ConfirmDialog } from './ui';

export type PageId = 'home' | 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export function GlobalShell({
  state,
  activePage,
  onNavigate,
  onSelectMember,
  onToggleDarkMode,
  onResetDemo,
  children,
}: {
  state: AppState;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onSelectMember: (memberId: string) => void;
  onToggleDarkMode: () => void;
  onResetDemo: () => void;
  children: React.ReactNode;
}) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const activeMember = state.members.find((m) => m.id === state.selectedMemberId) || state.members[0];
  const activeBalance = getMemberBalance(state, activeMember.id);
  const activeSessionCount = getActiveBookingsForLearner(state, activeMember.id).length;
  const integrity = verifyCreditIntegrity(state);

  const navItems: { id: PageId; label: string; shortLabel: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Home', shortLabel: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'marketplace', label: 'Marketplace', shortLabel: 'Market', icon: <Compass className="w-4 h-4" /> },
    { id: 'wallet', label: 'Credit Wallet', shortLabel: 'Wallet', icon: <Wallet className="w-4 h-4" /> },
    {
      id: 'sessions',
      label: 'My Sessions',
      shortLabel: 'Sessions',
      icon: <CalendarCheck className="w-4 h-4" />,
      badge: activeSessionCount > 0 ? activeSessionCount : undefined,
    },
    { id: 'mentor', label: 'Mentor Desk', shortLabel: 'Mentor', icon: <GraduationCap className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            {/* Brand & Tagline */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="flex items-center gap-2.5 text-left group"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition-colors">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                      SkillSwap
                    </span>
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800">
                      Roll No: {state.rollNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                    Teach what you know. Learn what you need.
                  </p>
                </div>
              </button>
            </div>

            {/* Controls: Member Switcher, Dark Mode, Reset Demo */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="global-member-switcher"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hidden lg:inline"
                >
                  Active Member:
                </label>
                <div className="relative flex items-center">
                  <select
                    id="global-member-switcher"
                    aria-label="Active Member Switcher"
                    value={activeMember.id}
                    onChange={(e) => onSelectMember(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium pl-3 pr-8 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {state.members.map((m) => {
                      const bal = getMemberBalance(state, m.id);
                      return (
                        <option key={m.id} value={m.id}>
                          {m.name} ({bal} cr)
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                title="View Credit Wallet"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{activeBalance} cr</span>
              </button>

              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={state.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                title={state.darkMode ? 'Light mode' : 'Dark mode'}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {state.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset Demo</span>
              </button>
            </div>
          </div>

          {/* Desktop Primary Navigation Tabs */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1 -mb-px">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                    isActive
                      ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 text-[11px] leading-none rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Integrity Reconciliation Warning (only shown if invariant fails) */}
      {!integrity.valid && (
        <div
          role="alert"
          className="bg-rose-600 text-white px-4 py-2.5 text-sm font-medium flex items-center justify-center gap-2"
        >
          <AlertOctagon className="w-4 h-4 shrink-0" />
          <span>Ledger integrity warning: {integrity.issues[0]}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>

      {/* Footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <span>SkillSwap · Peer Skill Exchange &amp; Time-Credit Platform</span>
          <span>
            Roll No: <strong className="text-slate-700 dark:text-slate-200">{state.rollNumber}</strong> · All balances
            ledger-backed
          </span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md grid grid-cols-5"
      >
        {navItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center py-2 px-1 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.icon}
              <span className="mt-1 truncate">{item.shortLabel}</span>
              {item.badge !== undefined && (
                <span className="absolute top-1.5 right-3 px-1.5 py-0.2 text-[10px] leading-tight rounded-full bg-indigo-600 text-white font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Reset Demo Confirmation Dialog */}
      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Demo Data?"
        description="This will restore all demo members, skill offers, time slots, bookings, and credit ledger entries back to the starting seed state."
        confirmLabel="Reset Demo"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetDemo();
        }}
      />
    </div>
  );
}

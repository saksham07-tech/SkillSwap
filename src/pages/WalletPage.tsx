import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Coins, Download, RefreshCw, Wallet } from 'lucide-react';
import { AppState, LedgerEntry } from '../engine/types';
import { getMemberWalletBreakdown, verifyCreditIntegrity } from '../engine/skillswapEngine';
import { formatDateTime } from '../utils/format';
import { EmptyState } from '../components/ui';
import { PageId } from '../components/GlobalShell';

export function WalletPage({
  state,
  onNavigate,
}: {
  state: AppState;
  onNavigate: (page: PageId) => void;
}) {
  const activeMember = state.members.find((m) => m.id === state.selectedMemberId) || state.members[0];
  const breakdown = getMemberWalletBreakdown(state, activeMember.id);
  const integrity = verifyCreditIntegrity(state);

  // Compute running balance chronologically (oldest -> newest), then show newest first
  const chronological = [...breakdown.entries].sort((a, b) => a.createdAt - b.createdAt);
  let running = breakdown.startingCredits;
  const rowsWithRunning: (LedgerEntry & { runningBalance: number })[] = chronological.map((entry) => {
    running += entry.amount;
    return { ...entry, runningBalance: running };
  });
  const displayRows = [...rowsWithRunning].reverse();

  const handleExportCsv = () => {
    const headers = ['Transaction ID', 'Date', 'Type', 'Signed Amount', 'Running Balance', 'Booking ID', 'Session', 'Note'];
    const lines = displayRows.map((row) => [
      row.id,
      new Date(row.createdAt).toISOString(),
      row.type,
      row.amount > 0 ? `+${row.amount}` : String(row.amount),
      String(row.runningBalance),
      row.bookingId,
      `"${row.offerTitle.replace(/"/g, '""')}"`,
      `"${(row.note || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${activeMember.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const typeBadge = (type: LedgerEntry['type']) => {
    if (type === 'booking') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
          <ArrowUpRight className="w-3 h-3" />
          Booking
        </span>
      );
    }
    if (type === 'refund') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
          <RefreshCw className="w-3 h-3" />
          Refund
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        <ArrowDownLeft className="w-3 h-3" />
        Earning
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Credit Wallet — {activeMember.name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Every credit movement is recorded immutably in your transaction ledger.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {integrity.valid && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Ledger Invariant Verified
            </span>
          )}
          {displayRows.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Prominent Balance & Breakdown Card */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950 dark:from-slate-900 dark:to-indigo-950 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">Current Available Balance</p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-amber-300 inline-flex items-center gap-2.5">
                <Coins className="w-9 h-9" />
                {breakdown.balance}
              </span>
              <span className="text-lg font-semibold text-slate-300">
                {breakdown.balance === 1 ? 'credit' : 'credits'}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Formula: {breakdown.startingCredits} starting − {breakdown.spent} spent + {breakdown.refunded} refunded +{' '}
              {breakdown.earned} earned = <strong>{breakdown.balance} credits</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">Starting</p>
              <p className="mt-1 text-lg font-bold">{breakdown.startingCredits}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-rose-200 font-semibold">Spent</p>
              <p className="mt-1 text-lg font-bold text-rose-300">−{breakdown.spent}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-sky-200 font-semibold">Refunded</p>
              <p className="mt-1 text-lg font-bold text-sky-300">+{breakdown.refunded}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold">Earned</p>
              <p className="mt-1 text-lg font-bold text-emerald-300">+{breakdown.earned}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Ledger Table / Empty State */}
      {displayRows.length === 0 ? (
        <EmptyState
          icon={<Wallet className="w-6 h-6" />}
          title="No transactions yet"
          description={`${activeMember.name} still has all ${breakdown.startingCredits} starting credits. Book a session in the Marketplace or teach a skill in Mentor Desk to start your ledger.`}
          actionLabel="Browse Marketplace"
          onAction={() => onNavigate('marketplace')}
        />
      ) : (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Transaction Ledger ({displayRows.length})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Newest first</span>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Date &amp; Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Related Session</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {displayRows.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{typeBadge(entry.type)}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {entry.offerTitle}{' '}
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          ({entry.bookingId})
                        </span>
                      </p>
                      {entry.note && <p className="text-xs text-slate-500 dark:text-slate-400">{entry.note}</p>}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-bold whitespace-nowrap ${
                        entry.amount > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : entry.amount < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                    </td>
                    <td className="py-3.5 px-5 text-right font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {entry.runningBalance} cr
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {displayRows.map((entry) => (
              <div key={entry.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  {typeBadge(entry.type)}
                  <span
                    className={`text-sm font-bold ${
                      entry.amount > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : entry.amount < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {entry.offerTitle} <span className="font-mono text-xs text-slate-500">({entry.bookingId})</span>
                </p>
                {entry.note && <p className="text-xs text-slate-500 dark:text-slate-400">{entry.note}</p>}
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{formatDateTime(entry.createdAt)}</span>
                  <span>Balance: {entry.runningBalance} cr</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

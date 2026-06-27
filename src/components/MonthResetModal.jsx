import React, { useState, useEffect, useRef } from "react";
import { Sparkles, ArrowRight, CalendarDays, Wallet, TrendingUp, RotateCcw } from "lucide-react";

/**
 * MonthResetModal
 *
 * Shown when the current calendar month differs from the stored `lastViewedMonth`,
 * or when the user is brand-new (no `lastViewedMonth` in localStorage at all).
 *
 * Props:
 *  - isOpen          {boolean}  — whether the modal should be visible
 *  - isFirstTime     {boolean}  — true when there is no prior month stored
 *  - previousMonth   {string}   — human-readable label for the previous month (e.g. "May 2026")
 *  - currentMonth    {string}   — human-readable label for the current month (e.g. "June 2026")
 *  - previousSafeToSpend {number} — the leftover Safe-to-Spend from the previous month
 *  - onConfirm       {(newBalance: number) => void} — called when the user submits the new balance
 *  - formatCurrency  {(val: number) => string}      — the app's shared currency formatter
 */
export default function MonthResetModal({
  isOpen,
  isFirstTime,
  previousMonth,
  currentMonth,
  previousSafeToSpend,
  onConfirm,
  formatCurrency,
}) {
  const [balanceInput, setBalanceInput] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef(null);

  // Reset local state and focus input whenever the modal opens
  useEffect(() => {
    if (isOpen) {
      setBalanceInput("");
      setError("");
      setIsSubmitting(false);
      // Small delay so CSS transition completes before we steal focus
      setTimeout(() => {
        inputRef.current?.focus();
      }, 350);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e?.preventDefault();
    const val = parseFloat(balanceInput);
    if (isNaN(val) || val < 0) {
      setError("Please enter a valid starting balance (0 or more).");
      return;
    }
    setIsSubmitting(true);
    // Brief visual feedback before closing
    setTimeout(() => {
      onConfirm(val);
    }, 320);
  };

  // Derive a warm colour for the cushion readout
  const cushionIsPositive = previousSafeToSpend > 0;

  return (
    /* Full-screen overlay — sits above everything (z-[60]) */
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      {/* Blurred backdrop */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm animate-fade-in" />

      {/* Bottom-sheet card */}
      <div className="relative w-full max-w-lg bg-white dark:bg-[#080d1a] border-t border-slate-200 dark:border-slate-800/60 rounded-t-3xl shadow-2xl z-10 animate-slide-up max-h-[95vh] overflow-y-auto no-scrollbar">

        {/* Drag handle */}
        <div className="w-12 h-1 bg-slate-200 dark:bg-slate-700/60 rounded-full mx-auto mt-4 mb-1" />

        {/* ── Content ── */}
        <div className="px-6 pt-4 pb-10">

          {/* ── Hero icon + month badge ── */}
          <div className="flex flex-col items-center text-center mb-8 mt-2">
            <div className="relative mb-4">
              {/* Glow ring */}
              <div className="absolute inset-0 rounded-full bg-indigo-500/20 blur-xl scale-150" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-indigo-600/30">
                {isFirstTime ? (
                  <Sparkles className="w-8 h-8 text-white" />
                ) : (
                  <RotateCcw className="w-8 h-8 text-white" />
                )}
              </div>
            </div>

            {isFirstTime ? (
              <>
                <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-50 tracking-tight leading-tight">
                  Welcome to Pocket! 👋
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs leading-relaxed">
                  Set your starting balance to begin tracking your spending for{" "}
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">{currentMonth}</span>.
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-indigo-650 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5" />
                    New Month
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-800 dark:text-slate-50 tracking-tight leading-tight">
                  {currentMonth} is here! 🗓️
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs leading-relaxed">
                  A new month, a fresh slate. Let's set your budget for{" "}
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">{currentMonth}</span>.
                </p>
              </>
            )}
          </div>

          {/* ── Previous-month summary card (only shown when not first-time) ── */}
          {!isFirstTime && (
            <div className="mb-6 rounded-2xl border border-slate-200 dark:border-slate-800/70 bg-slate-50 dark:bg-slate-900/40 overflow-hidden">
              {/* Card header */}
              <div className="px-4 pt-3.5 pb-2 border-b border-slate-200 dark:border-slate-800/60">
                <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" />
                  {previousMonth} Wrap-Up
                </span>
              </div>

              {/* Farewell message + cushion */}
              <div className="px-4 py-4 flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-snug">
                    Great job getting through {previousMonth}!
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Here's what you had left in your cushion:
                  </p>
                </div>

                {/* Cushion readout */}
                <div className="flex-shrink-0 text-right">
                  <span
                    className={`text-lg font-extrabold tabular-nums tracking-tight block ${
                      cushionIsPositive
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {formatCurrency(previousSafeToSpend)}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Safe-to-Spend
                  </span>
                </div>
              </div>

              {/* Positive cushion nudge */}
              {cushionIsPositive && (
                <div className="px-4 pb-3.5">
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400/80 bg-emerald-500/8 dark:bg-emerald-500/10 border border-emerald-500/15 rounded-xl px-3 py-2 font-medium leading-relaxed">
                    💡 You stayed within budget last month. Keep it up!
                  </p>
                </div>
              )}
              {!cushionIsPositive && (
                <div className="px-4 pb-3.5">
                  <p className="text-[11px] text-amber-700 dark:text-amber-400/80 bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/15 rounded-xl px-3 py-2 font-medium leading-relaxed">
                    💪 A new month means a fresh start — you've got this!
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── Divider ── */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800/70" />
            <span className="text-[11px] font-bold tracking-widest text-slate-400 dark:text-slate-500 uppercase">
              Set Your Budget
            </span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800/70" />
          </div>

          {/* ── Balance input form ── */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold tracking-widest text-slate-500 uppercase block mb-2 px-0.5">
                Starting Balance for {currentMonth}
              </label>

              {/* Input wrapper */}
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none">
                  <Wallet className="w-4 h-4" />
                </span>
                <input
                  ref={inputRef}
                  type="number"
                  step="0.01"
                  min="0"
                  value={balanceInput}
                  onChange={(e) => {
                    setBalanceInput(e.target.value);
                    if (error) setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSubmit(e);
                  }}
                  placeholder="e.g. 150,000"
                  className="w-full pl-11 pr-4 py-4 text-lg font-bold bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-800 dark:text-slate-50 placeholder-slate-300 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-all duration-200"
                />
              </div>

              {/* Error */}
              {error && (
                <p className="mt-2 text-xs font-semibold text-red-500 dark:text-red-400 flex items-center gap-1 px-0.5">
                  <span className="w-1 h-1 rounded-full bg-red-500 inline-block" />
                  {error}
                </p>
              )}
            </div>

            {/* Reset note */}
            <p className="text-[11px] text-slate-400 dark:text-slate-500 px-0.5 leading-relaxed">
              {isFirstTime
                ? "This sets your initial budget. You can always adjust it later from the dashboard."
                : "All single-use expenses from last month will be cleared. Recurring items remain."}
            </p>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-4 rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all duration-200 ${
                isSubmitting
                  ? "bg-indigo-400 dark:bg-indigo-500/60 scale-98 shadow-none"
                  : "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-indigo-600/30 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-[0.98]"
              }`}
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Setting up…
                </>
              ) : (
                <>
                  {isFirstTime ? "Start Tracking" : `Start ${currentMonth}`}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

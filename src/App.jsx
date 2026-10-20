import React, { useState, useEffect, useRef } from "react";
import { Plus, Settings, Calendar, Pencil, DollarSign, Wallet, Percent, ShieldAlert, Sun, Moon } from "lucide-react";
import ExpenseList from "./components/ExpenseList";
import ExpenseModal from "./components/ExpenseModal";
import MonthResetModal from "./components/MonthResetModal";

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Returns a stable "YYYY-MM" key for the given (or current) date. */
const getMonthKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

/** Returns a human-readable month label, e.g. "June 2026". */
const getMonthLabel = (date = new Date()) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);

/**
 * Determines if an expense should be counted against the CURRENT month's budget.
 *
 * Rules:
 *  - Settled items never count (cost was already permanently deducted from Starting Balance).
 *  - Legacy items without a `nextDueDate` are always included (backward-compat).
 *  - Items with a `nextDueDate` pointing to a FUTURE month are dormant and must
 *    NOT deduct from the current Safe-to-Spend — this prevents the double-deduction
 *    edge case where a recurring item settles and spawns a next-month dormant instance.
 */
const isActiveThisMonth = (expense) => {
  if (expense.settled) return false;
  if (!expense.nextDueDate) return true; // legacy / one-time items without a due date
  const due = new Date(expense.nextDueDate);
  const now = new Date();
  return (
    due.getFullYear() === now.getFullYear() &&
    due.getMonth()    === now.getMonth()
  );
};


export default function App() {
  // --- LocalStorage State Initialization ---
  const [startingBalance, setStartingBalance] = useState(() => {
    const saved = localStorage.getItem("pocket_starting_balance");
    return saved !== null ? parseFloat(saved) : 1000.0;
  });

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem("pocket_expenses");
    return saved !== null ? JSON.parse(saved) : [];
  });

  const [threshold, setThreshold] = useState(() => {
    const saved = localStorage.getItem("pocket_warning_threshold");
    return saved !== null ? parseInt(saved, 10) : 30;
  });

  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("pocket_theme");
    return saved !== null ? saved : "dark";
  });

  // --- UI State ---
  const [isAdding, setIsAdding] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [tempBalanceInput, setTempBalanceInput] = useState(startingBalance.toString());
  const [activeTab, setActiveTab] = useState("All");
  const [activeCategory, setActiveCategory] = useState("All");

  // --- Month-Reset / Onboarding Modal State ---
  const [showMonthReset, setShowMonthReset] = useState(false);
  const [isFirstTimeUser, setIsFirstTimeUser] = useState(false);
  const [previousMonthLabel, setPreviousMonthLabel] = useState("");
  const [previousSafeToSpend, setPreviousSafeToSpend] = useState(0);

  const balanceInputRef = useRef(null);

  // --- Sync to LocalStorage ---
  useEffect(() => {
    localStorage.setItem("pocket_starting_balance", startingBalance.toString());
  }, [startingBalance]);

  useEffect(() => {
    localStorage.setItem("pocket_expenses", JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem("pocket_warning_threshold", threshold.toString());
  }, [threshold]);

  useEffect(() => {
    localStorage.setItem("pocket_theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  };

  // --- Month-Change Detection (runs once on mount) ---
  useEffect(() => {
    const storedMonthKey = localStorage.getItem("pocket_last_viewed_month");
    const currentMonthKey = getMonthKey();

    if (!storedMonthKey) {
      // Brand-new user — show onboarding variant
      setIsFirstTimeUser(true);
      setPreviousMonthLabel("");
      setPreviousSafeToSpend(0);
      setShowMonthReset(true);
    } else if (storedMonthKey !== currentMonthKey) {
      // Returning user — month has rolled over
      const [prevYear, prevMonth] = storedMonthKey.split("-").map(Number);
      const prevDate = new Date(prevYear, prevMonth - 1, 1);
      setPreviousMonthLabel(getMonthLabel(prevDate));

      // Snapshot the current Safe-to-Spend BEFORE clearing anything
      const savedBalance  = parseFloat(localStorage.getItem("pocket_starting_balance") ?? "0");
      const savedExpenses = JSON.parse(localStorage.getItem("pocket_expenses") ?? "[]");

      // Use the same date-gate so dormant items from last month aren't counted
      const unchecked = savedExpenses
        .filter(isActiveThisMonth)
        .reduce((acc, e) => acc + e.cost, 0);
      setPreviousSafeToSpend(savedBalance - unchecked);

      setIsFirstTimeUser(false);
      setShowMonthReset(true);
    }
    // If storedMonthKey === currentMonthKey, nothing to do — skip the modal.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Month-Reset Confirmation Handler ---
  const handleMonthResetConfirm = (newBalance) => {
    const currentMonthKey = getMonthKey();

    /**
     * Carry-forward rules:
     *  - DROP  settled items (already processed last month).
     *  - DROP  non-recurring unsettled items (stale one-time entries).
     *  - KEEP  recurring items that are unsettled and whose `nextDueDate` falls
     *          in the current month or a future month (dormant items promoted here).
     */
    const carried = expenses.filter((e) => {
      if (e.settled)      return false; // drop completed items
      if (!e.isRecurring) return false; // drop stale one-time items
      if (!e.nextDueDate) return false; // safety: no due date → drop
      const dueKey = getMonthKey(new Date(e.nextDueDate));
      return dueKey >= currentMonthKey;  // keep current-month + future dormant
    });

    setExpenses(carried);
    localStorage.setItem("pocket_expenses", JSON.stringify(carried));

    // Set the new starting balance
    setStartingBalance(newBalance);
    localStorage.setItem("pocket_starting_balance", newBalance.toString());

    // Stamp the current month so the modal won't appear again this month
    localStorage.setItem("pocket_last_viewed_month", currentMonthKey);

    setShowMonthReset(false);
  };

  // --- Focus starting balance input on edit ---
  useEffect(() => {
    if (isEditingBalance) {
      setTempBalanceInput(startingBalance.toString());
      setTimeout(() => {
        balanceInputRef.current?.focus();
        balanceInputRef.current?.select();
      }, 50);
    }
  }, [isEditingBalance]);

  // --- Math Calculations ---
  /**
   * Safe-to-Spend = Starting Balance − cost of all ACTIVE unchecked items.
   *
   * "Active" is strictly defined by `isActiveThisMonth`:
   *  - Must be unsettled.
   *  - `nextDueDate` must fall within the current calendar month.
   *
   * This ensures dormant recurring items whose `nextDueDate` is next month
   * do NOT silently erode the current month's Safe-to-Spend balance.
   */
  const uncheckedCost = expenses
    .filter(isActiveThisMonth)
    .reduce((acc, e) => acc + e.cost, 0);

  const safeToSpend = startingBalance - uncheckedCost;

  // Safe-to-Spend ratio to trigger warning colour transitions
  const safeToSpendRatio  = startingBalance > 0 ? (safeToSpend / startingBalance) * 100 : 0;
  const isWarningActive   = safeToSpendRatio < threshold;

  // --- Date & Days Left in Month Calculations ---
  const currentDateFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month:   "long",
    day:     "numeric",
  }).format(new Date());

  const getDaysLeftInMonth = () => {
    const today        = new Date();
    const year         = today.getFullYear();
    const month        = today.getMonth();
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    const currentDay   = today.getDate();
    return Math.max(0, lastDayOfMonth - currentDay);
  };

  const daysLeft = getDaysLeftInMonth();

  // --- Core Budget Handlers ---

  /**
   * Creates a new expense.
   *
   * Extended schema fields:
   *  - `isRecurring`     — boolean flag
   *  - `intervalDays`    — cadence in days (only present when isRecurring is true)
   *  - `nextDueDate`     — ISO timestamp; set to now so the item is immediately active
   *                        in the current month's math and list.
   *  - `recurringGroupId`— UUID shared across all spawned instances of the same series,
   *                        enabling future analytics / series-level operations.
   */
  const handleAddExpense = ({ name, cost, category, isRecurring, intervalDays }) => {
    const now = new Date().toISOString();
    const newExpense = {
      id:               crypto.randomUUID(),
      name,
      cost,
      category,
      settled:          false,
      createdAt:        now,
      isRecurring:      !!isRecurring,
      intervalDays:     isRecurring ? intervalDays : undefined,
      nextDueDate:      now,                   // active immediately in the current month
      recurringGroupId: isRecurring ? crypto.randomUUID() : undefined,
    };
    setExpenses((prev) => [newExpense, ...prev]);
  };

  /**
   * Edits an existing expense's name, cost, and/or category.
   *
   * Only unsettled expenses should be editable — settled items have already
   * been permanently deducted from the Starting Balance at their original cost,
   * so allowing edits would create an inconsistency.
   */
  const handleEditExpense = ({ id, name, cost, category }) => {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id
          ? { ...e, name, cost, category }
          : e
      )
    );
  };

  const handleDeleteExpense = (id) => {
    const target = expenses.find((e) => e.id === id);
    if (!target) return;

    // If the deleted item was already checked/settled, adding its cost back is NOT required
    // because settling permanently decremented the Starting Balance.
    // If we delete an UNCHECKED item it just removes it from the list without altering balance,
    // which automatically updates Safe-to-Spend since it's no longer in the unchecked list.
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  /**
   * Toggles the settled state of an expense.
   *
   * Recurring settlement logic (checking only — unchecking is the same for all types):
   *  1. Mark the current instance as `settled` and deduct its cost from Starting Balance.
   *  2. Compute `nextDue = currentDueDate + intervalDays`.
   *  3a. If `nextDue` falls within the current calendar month → spawn a NEW unchecked
   *      instance immediately visible in the list.
   *  3b. If `nextDue` crosses into the next (or a later) month → store a DORMANT instance
   *      (settled: false, nextDueDate = nextDue). The `isActiveThisMonth` helper will
   *      exclude it from the math pipeline and the list hides it — preventing any
   *      double-deduction from the current month's Safe-to-Spend.
   *      It will be promoted to active when `handleMonthResetConfirm` runs next month.
   *
   * ⚠️  IMPORTANT — why setStartingBalance is NOT called inside setExpenses' updater:
   *  React StrictMode intentionally double-invokes functional state updaters in development
   *  to surface side-effects. Calling setStartingBalance (a side-effect) inside the
   *  setExpenses updater caused it to fire TWICE, producing a double deduction:
   *    50,000 → 49,000 → 48,000  (two separate −1,000 hits on the same action)
   *  Fix: read the expense from the `expenses` closure, compute everything upfront,
   *  then call setStartingBalance and setExpenses as sibling calls at the event-handler
   *  level — never nested inside each other's updater functions.
   */
  const handleToggleSettle = (id) => {
    // Read directly from current closure — safe for a user-interaction handler
    // (component will have re-rendered before the user can trigger a second action).
    const expense = expenses.find((e) => e.id === id);
    if (!expense) return;

    const nextSettled = !expense.settled;

    // 1. Adjust Starting Balance (sibling call, not nested inside setExpenses updater)
    if (nextSettled) {
      setStartingBalance((bal) => Math.max(0, bal - expense.cost));
    } else {
      setStartingBalance((bal) => bal + expense.cost);
    }

    // 2. Build the updated expense list
    const updated = expenses.map((e) =>
      e.id === id ? { ...e, settled: nextSettled } : e
    );

    // 3. Recurring spawn logic (only when SETTLING a recurring item)
    if (nextSettled && expense.isRecurring && expense.intervalDays && expense.nextDueDate) {
      const currentDue  = new Date(expense.nextDueDate);
      const nextDueMs   = currentDue.getTime() + expense.intervalDays * 24 * 60 * 60 * 1000;
      const nextDueDate = new Date(nextDueMs);
      const nextDueISO  = nextDueDate.toISOString();

      const now = new Date();
      const isNextMonth =
        nextDueDate.getFullYear() !== now.getFullYear() ||
        nextDueDate.getMonth()    !== now.getMonth();

      // Spawn the next instance (active if still this month, dormant if next month).
      // Dormant instances have isDormant: true and a future-month nextDueDate —
      // isActiveThisMonth() returns false for them, so they never touch Safe-to-Spend.
      const spawnedInstance = {
        id:               crypto.randomUUID(),
        name:             expense.name,
        cost:             expense.cost,
        category:         expense.category,
        settled:          false,
        createdAt:        new Date().toISOString(),
        isRecurring:      true,
        intervalDays:     expense.intervalDays,
        nextDueDate:      nextDueISO,
        recurringGroupId: expense.recurringGroupId,
        isDormant:        isNextMonth,
      };

      setExpenses([spawnedInstance, ...updated]);
      return;
    }

    // Non-recurring or unsettling: just commit the updated list
    setExpenses(updated);
  };


  const handleBalanceSubmit = (e) => {
    e?.preventDefault();
    const val = parseFloat(tempBalanceInput);
    if (!isNaN(val) && val >= 0) {
      setStartingBalance(val);
    }
    setIsEditingBalance(false);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-NG", {
      style:                "currency",
      currency:             "NGN",
      minimumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-[#05070c] dark:text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* HEADER SECTION */}
      <header className="sticky top-0 z-30 bg-slate-50/85 dark:bg-[#05070c]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-900/80 px-4 py-4 md:py-6">
        <div className="max-w-2xl mx-auto flex flex-col gap-4">

          {/* Top Status Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-tight text-slate-800 dark:text-slate-200 leading-none">Pocket</h1>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Budget Tracker</p>
              </div>
            </div>

            {/* Date and Days Left Badge */}
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">{currentDateFormatted}</span>
              <span className="text-[11px] font-bold text-indigo-650 bg-indigo-500/10 dark:text-indigo-400 dark:bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                <Calendar className="w-3.5 h-3.5" />
                {daysLeft} {daysLeft === 1 ? "day" : "days"} left
              </span>

              {/* Theme Toggle Button */}
              <button
                onClick={toggleTheme}
                className="p-1.5 rounded-lg border cursor-pointer bg-white border-slate-200 text-slate-400 hover:text-slate-650 hover:border-slate-350 dark:bg-slate-950/80 dark:border-slate-900 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:border-slate-800"
                aria-label="Toggle Theme"
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Settings Toggle Button */}
              <button
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  isSettingsOpen
                    ? "bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/40 text-indigo-600 dark:text-indigo-400"
                    : "bg-white border-slate-200 text-slate-400 hover:text-slate-650 hover:border-slate-300 dark:bg-slate-950/80 dark:border-slate-900 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:border-slate-800"
                }`}
                aria-label="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Warning Settings Panel (Collapsible) */}
          {isSettingsOpen && (
            <div className="p-4 bg-white border border-slate-200 dark:bg-slate-950/60 dark:border-slate-900 rounded-2xl flex flex-col gap-3 animate-slide-up">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-indigo-650 dark:text-indigo-400" />
                  Warning Threshold
                </span>
                <span className="text-xs font-bold text-indigo-650 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                  {threshold}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pulsing warning triggers when Safe-to-Spend is below {threshold}% of Starting Balance.
              </p>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="5"
                  max="90"
                  step="5"
                  value={threshold}
                  onChange={(e) => setThreshold(parseInt(e.target.value, 10))}
                  className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-900 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Balances Dashboard */}
          <div className="grid grid-cols-2 gap-3 mt-1">

            {/* Card 1: Starting Balance */}
            <div className="bg-white dark:bg-slate-950/30 border border-slate-200 dark:border-slate-900/60 rounded-2xl p-4 flex flex-col justify-between shadow-xs dark:shadow-none">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                  Starting Balance
                </span>
                {isEditingBalance ? (
                  <form onSubmit={handleBalanceSubmit} className="mt-1">
                    <input
                      ref={balanceInputRef}
                      type="number"
                      step="0.01"
                      min="0"
                      value={tempBalanceInput}
                      onChange={(e) => setTempBalanceInput(e.target.value)}
                      onBlur={handleBalanceSubmit}
                      className="w-full text-base md:text-lg font-bold bg-slate-50 dark:bg-slate-900 border border-indigo-500/80 rounded-lg py-0.5 px-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </form>
                ) : (
                  <button
                    onClick={() => setIsEditingBalance(true)}
                    className="group flex items-center gap-1.5 mt-1 px-1.5 py-0.5 -ml-1.5 rounded-lg hover:bg-slate-105 dark:hover:bg-slate-900/80 text-left border border-transparent hover:border-slate-200 dark:hover:border-slate-800/60 cursor-pointer w-full"
                    title="Click to edit starting balance"
                  >
                    <span className="text-base md:text-lg font-extrabold text-slate-800 dark:text-slate-100 tracking-tight select-none">
                      {formatCurrency(startingBalance)}
                    </span>
                    <Pencil className="w-3 h-3 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-400 dark:text-slate-600 mt-2">
                Settles subtract here
              </p>
            </div>

            {/* Card 2: Safe-To-Spend (Warning animations applied here) */}
            <div
              className={`rounded-2xl p-4 flex flex-col justify-between border transition-all duration-700 ease-in-out shadow-xs dark:shadow-none ${
                isWarningActive
                  ? "warning-pulse-card border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-500/5 text-red-650 dark:text-red-400"
                  : "bg-white dark:bg-slate-950/30 border-slate-200 dark:border-slate-900/60 text-slate-800 dark:text-slate-100"
              }`}
            >
              <div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest block mb-1 ${
                    isWarningActive ? "text-red-650 dark:text-red-400/80" : "text-slate-500"
                  }`}
                >
                  Safe-To-Spend
                </span>
                <span
                  className={`text-base md:text-lg font-extrabold tracking-tight block mt-1 ${
                    isWarningActive ? "text-red-600 dark:text-red-400" : "text-indigo-650 dark:text-indigo-400"
                  }`}
                >
                  {formatCurrency(safeToSpend)}
                </span>
              </div>

              {/* Ratio indicator / warning alert */}
              <div className="flex items-center gap-1.5 mt-2">
                {isWarningActive ? (
                  <span className="text-[10px] text-red-650 dark:text-red-400/90 font-semibold flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    Below {threshold}%
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500 font-medium">
                    {safeToSpendRatio.toFixed(0)}% available
                  </span>
                )}
              </div>
            </div>

          </div>
        </div>
      </header>

      {/* EXPENSE LIST SECTION */}
      <main className="flex-1 pt-6">
        <ExpenseList
          expenses={expenses}
          onToggleSettle={handleToggleSettle}
          onDeleteExpense={handleDeleteExpense}
          onEditExpense={(expense) => setEditingExpense(expense)}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
        />
      </main>

      {/* FLOATING ACTION BUTTON */}
      <button
        onClick={() => setIsAdding(true)}
        className="fixed bottom-6 right-6 z-40 bg-indigo-600 hover:bg-indigo-550 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white rounded-full p-4.5 shadow-xl shadow-indigo-600/35 hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer border border-indigo-400/20"
        title="Add new expense"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* NEW EXPENSE MODAL */}
      <ExpenseModal
        isOpen={isAdding || !!editingExpense}
        onClose={() => { setIsAdding(false); setEditingExpense(null); }}
        onAddExpense={handleAddExpense}
        onEditExpense={handleEditExpense}
        editingExpense={editingExpense}
      />

      {/* MONTH-RESET / ONBOARDING MODAL */}
      <MonthResetModal
        isOpen={showMonthReset}
        isFirstTime={isFirstTimeUser}
        previousMonth={previousMonthLabel}
        currentMonth={getMonthLabel()}
        previousSafeToSpend={previousSafeToSpend}
        onConfirm={handleMonthResetConfirm}
        formatCurrency={formatCurrency}
      />
    </div>
  );
}

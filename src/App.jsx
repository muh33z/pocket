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
      // Parse the previous month key to get a human-readable label
      const [prevYear, prevMonth] = storedMonthKey.split("-").map(Number);
      const prevDate = new Date(prevYear, prevMonth - 1, 1);
      setPreviousMonthLabel(getMonthLabel(prevDate));

      // Snapshot the current Safe-to-Spend BEFORE clearing anything
      // (state is already initialised from localStorage at this point)
      const savedBalance = parseFloat(localStorage.getItem("pocket_starting_balance") ?? "0");
      const savedExpenses = JSON.parse(localStorage.getItem("pocket_expenses") ?? "[]");
      const unchecked = savedExpenses
        .filter((e) => !e.settled)
        .reduce((acc, e) => acc + e.cost, 0);
      setPreviousSafeToSpend(savedBalance - unchecked);

      setIsFirstTimeUser(false);
      setShowMonthReset(true);
    }
    // If storedMonthKey === currentMonthKey, nothing to do — skip the modal.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --- Month-Reset Confirmation Handler ---
  const handleMonthResetConfirm = (newBalance) => {
    // 1. Remove all single-use (non-settled) expenses; keep settled items cleared too
    //    Simplest & safest: wipe the full list for the new month.
    setExpenses([]);
    localStorage.setItem("pocket_expenses", JSON.stringify([]));

    // 2. Set the new starting balance
    setStartingBalance(newBalance);
    localStorage.setItem("pocket_starting_balance", newBalance.toString());

    // 3. Stamp the current month so the modal won't appear again this month
    localStorage.setItem("pocket_last_viewed_month", getMonthKey());

    // 4. Close modal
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
  // Safe-to-Spend Balance = Starting Balance - Cost of all UNCHECKED items.
  const uncheckedCost = expenses
    .filter((e) => !e.settled)
    .reduce((acc, e) => acc + e.cost, 0);

  const safeToSpend = startingBalance - uncheckedCost;

  // Safe-to-Spend ratio to trigger warning color transitions
  const safeToSpendRatio = startingBalance > 0 ? (safeToSpend / startingBalance) * 100 : 0;
  const isWarningActive = safeToSpendRatio < threshold;

  // --- Date & Days Left in Month Calculations ---
  const currentDateFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const getDaysLeftInMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth(); // 0-indexed (e.g. June = 5)
    // Date(year, month + 1, 0) gets the last day of the current month
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    const currentDay = today.getDate();
    return Math.max(0, lastDayOfMonth - currentDay);
  };

  const daysLeft = getDaysLeftInMonth();

  // --- Core Budget Handlers ---
  const handleAddExpense = ({ name, cost, category }) => {
    const newExpense = {
      id: crypto.randomUUID(),
      name,
      cost,
      category,
      settled: false,
      createdAt: new Date().toISOString(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
  };

  const handleDeleteExpense = (id) => {
    const target = expenses.find((e) => e.id === id);
    if (!target) return;
    
    // If the deleted item was already checked/settled, adding its cost back is NOT required 
    // because settling permanently decremented the Starting Balance.
    // However, if we delete an UNCHECKED item, it just removes it from the list without altering anything,
    // which automatically updates Safe-to-Spend since it's no longer in the unchecked list.
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const handleToggleSettle = (id) => {
    setExpenses((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          const nextSettled = !e.settled;
          // When checking (settle): subtract the cost from Starting Balance
          // When unchecking (unsettle): add the cost back to Starting Balance
          if (nextSettled) {
            setStartingBalance((bal) => Math.max(0, bal - e.cost));
          } else {
            setStartingBalance((bal) => bal + e.cost);
          }
          return { ...e, settled: nextSettled };
        }
        return e;
      })
    );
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
      style: "currency",
      currency: "NGN",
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
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
        onAddExpense={handleAddExpense}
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


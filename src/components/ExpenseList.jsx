import React from "react";
import { Check, Trash2, Calendar, RefreshCw, Pencil } from "lucide-react";

const CATEGORIES = {
  Food:          { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20", dot: "bg-emerald-400" },
  Transport:     { bg: "bg-sky-500/10",     text: "text-sky-400",     border: "border-sky-500/20",     dot: "bg-sky-400"     },
  Subscriptions: { bg: "bg-indigo-500/10",  text: "text-indigo-400",  border: "border-indigo-500/20",  dot: "bg-indigo-400"  },
  School:        { bg: "bg-violet-500/10",  text: "text-violet-400",  border: "border-violet-500/20",  dot: "bg-violet-400"  },
  Snacks:        { bg: "bg-amber-500/10",   text: "text-amber-400",   border: "border-amber-500/20",   dot: "bg-amber-400"   },
  Misc:          { bg: "bg-slate-500/10",   text: "text-slate-400",   border: "border-slate-500/20",   dot: "bg-slate-400"   },
};

/**
 * Returns true if an expense should be visible in the list.
 *
 * Visibility rules:
 *  - Settled items are always shown (they represent completed history for this month).
 *  - Unsettled items without a `nextDueDate` are always shown (legacy / one-time).
 *  - Unsettled items whose `nextDueDate` falls in the CURRENT calendar month are shown.
 *  - Unsettled items whose `nextDueDate` falls in a FUTURE month are HIDDEN
 *    (they are dormant recurring instances waiting for the monthly rollover to promote them).
 */
const isVisibleThisMonth = (expense) => {
  // Settled items are always part of the visible history
  if (expense.settled) return true;
  // Legacy items or one-time items without a due date: always visible
  if (!expense.nextDueDate) return true;
  const due = new Date(expense.nextDueDate);
  const now = new Date();
  return (
    due.getFullYear() === now.getFullYear() &&
    due.getMonth()    === now.getMonth()
  );
};

export default function ExpenseList({
  expenses,
  onToggleSettle,
  onDeleteExpense,
  onEditExpense,
  activeTab,
  setActiveTab,
  activeCategory,
  setActiveCategory,
}) {
  const categoriesList = ["All", "Food", "Transport", "Subscriptions", "School", "Snacks", "Misc"];

  // Step 1: Hide dormant next-month recurring items from the current view
  const monthVisibleExpenses = expenses.filter(isVisibleThisMonth);

  // Step 2: Apply category + status tab filters on top of the date-gated list
  const filteredExpenses = monthVisibleExpenses.filter((expense) => {
    const categoryMatch = activeCategory === "All" || expense.category === activeCategory;
    const statusMatch =
      activeTab === "All" ||
      (activeTab === "Active"  && !expense.settled) ||
      (activeTab === "Settled" &&  expense.settled);
    return categoryMatch && statusMatch;
  });

  // Sort: Unsettled first (newest due-date first), then Settled (newest due-date first)
  const sortedExpenses = [...filteredExpenses].sort((a, b) => {
    if (a.settled === b.settled) {
      // Sort by nextDueDate when available, fall back to createdAt for legacy items
      const dateA = new Date(a.nextDueDate ?? a.createdAt);
      const dateB = new Date(b.nextDueDate ?? b.createdAt);
      return dateB - dateA;
    }
    return a.settled ? 1 : -1;
  });

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-NG", {
      style:                "currency",
      currency:             "NGN",
      minimumFractionDigits: 2,
    }).format(val);
  };

  const formatDueDate = (isoString) => {
    if (!isoString) return null;
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(isoString));
  };

  return (
    <div className="flex flex-col flex-1 px-4 pb-24 max-w-2xl mx-auto w-full">

      {/* Category Pills (Horizontal Scroll) */}
      <div className="mb-4">
        <label className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase block mb-2 px-1">
          Filter by Category
        </label>
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar -mx-4 px-4 mask-image">
          {categoriesList.map((cat) => {
            const isSelected = activeCategory === cat;
            const catInfo    = CATEGORIES[cat];
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer select-none transition-all duration-200 ${
                  isSelected
                    ? "bg-indigo-600 border-indigo-500 dark:bg-indigo-500 dark:border-indigo-400 text-white shadow-lg shadow-indigo-600/15 dark:shadow-indigo-500/20 scale-102 font-bold"
                    : "bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/80 text-slate-555 dark:text-slate-400 hover:text-slate-850 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {cat !== "All" && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-white" : catInfo?.dot}`} />
                  )}
                  {cat}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Filter Tabs (All, Active, Settled) */}
      <div className="flex p-0.75 bg-slate-100 dark:bg-slate-950/80 rounded-xl border border-slate-200 dark:border-slate-900 mb-6">
        {["All", "Active", "Settled"].map((tab) => {
          const isSelected = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer text-center transition-all ${
                isSelected
                  ? "bg-white text-indigo-600 shadow-sm border-b border-indigo-500/10 font-bold dark:bg-slate-900 dark:text-indigo-400 dark:border-indigo-500/30"
                  : "text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Expenses Container */}
      <div className="space-y-3">
        {sortedExpenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-950/20">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-900/50 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
              <Calendar className="w-5 h-5" />
            </div>
            <p className="text-slate-500 dark:text-slate-400 font-semibold text-sm">No expenses found</p>
            <p className="text-slate-400 dark:text-slate-650 text-xs mt-1">
              {activeCategory !== "All" || activeTab !== "All"
                ? "Try clearing your filters or add a new expense."
                : "Tap the floating action button below to add your first expense."}
            </p>
          </div>
        ) : (
          sortedExpenses.map((expense) => {
            const cat = CATEGORIES[expense.category] || CATEGORIES.Misc;
            return (
              <div
                key={expense.id}
                className={`group flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${
                  expense.settled
                    ? "bg-slate-100/65 dark:bg-slate-950/40 border-slate-100 dark:border-slate-950 opacity-60"
                    : "bg-white dark:bg-slate-900/30 border-slate-200/80 dark:border-slate-900 hover:border-slate-300 dark:hover:border-slate-800 shadow-xs dark:shadow-none"
                }`}
              >
                {/* Left Side: Checkbox & Name/Badges */}
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <button
                    onClick={() => onToggleSettle(expense.id)}
                    className={`flex-shrink-0 w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer transition-all duration-300 ${
                      expense.settled
                        ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-500 dark:text-emerald-400 scale-100"
                        : "border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 text-transparent"
                    }`}
                  >
                    <Check className={`w-3.5 h-3.5 stroke-[3] ${expense.settled ? "opacity-100 scale-100" : "opacity-0 scale-50"}`} />
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium leading-none text-slate-800 dark:text-slate-100 truncate ${
                        expense.settled ? "line-through text-slate-400 dark:text-slate-500" : ""
                      }`}
                    >
                      {expense.name}
                    </p>

                    {/* Badge Row */}
                    <div className="flex items-center flex-wrap gap-1.5 mt-1.5">

                      {/* Category Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${cat.bg} ${cat.text} ${cat.border}`}
                      >
                        <span className={`w-1 h-1 rounded-full ${cat.dot}`} />
                        {expense.category}
                      </span>

                      {/* Recurring Badge */}
                      {expense.isRecurring && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider bg-violet-500/8 dark:bg-violet-500/10 text-violet-500 dark:text-violet-400 border-violet-500/20">
                          <RefreshCw className="w-2.5 h-2.5" />
                          Every {expense.intervalDays}d
                        </span>
                      )}

                      {/* Due Date Badge (for recurring unsettled items) */}
                      {expense.isRecurring && !expense.settled && expense.nextDueDate && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border bg-slate-50 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800">
                          <Calendar className="w-2.5 h-2.5" />
                          Due {formatDueDate(expense.nextDueDate)}
                        </span>
                      )}

                      {/* Settled Badge */}
                      {expense.settled && (
                        <span className="text-[10px] text-emerald-500 dark:text-emerald-400 font-semibold uppercase tracking-wider bg-emerald-500/5 px-1.5 py-0.5 rounded border border-emerald-500/10">
                          Settled
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side: Cost & Delete Button */}
                <div className="flex items-center gap-2 pl-3">
                  <p
                    className={`text-sm font-semibold text-right tabular-nums whitespace-nowrap ${
                      expense.settled ? "text-slate-400 dark:text-slate-500 line-through" : "text-slate-850 dark:text-slate-100"
                    }`}
                  >
                    {formatCurrency(expense.cost)}
                  </p>
                  {!expense.settled && (
                    <button
                      onClick={() => onEditExpense(expense)}
                      className="p-2 rounded-lg bg-slate-100/50 hover:bg-indigo-50 hover:text-indigo-500 text-slate-400 dark:bg-slate-950/20 dark:text-slate-500 dark:hover:text-indigo-400 border border-transparent dark:hover:border-indigo-950/40 dark:hover:bg-indigo-950/10 cursor-pointer transition-all duration-200"
                      title="Edit expense"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteExpense(expense.id)}
                    className="p-2 rounded-lg bg-slate-100/50 hover:bg-red-50 hover:text-red-500 text-slate-400 dark:bg-slate-950/20 dark:text-slate-500 dark:hover:text-red-400 border border-transparent dark:hover:border-red-950/40 dark:hover:bg-red-950/10 cursor-pointer transition-all duration-200"
                    title="Delete expense"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

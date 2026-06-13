import React, { useState, useEffect, useRef } from "react";
import { X, DollarSign, Tag, FileText } from "lucide-react";

const CATEGORIES = {
  Food: { label: "Food", dot: "bg-emerald-400", active: "bg-emerald-500/10 border-emerald-500 text-emerald-400" },
  Transport: { label: "Transport", dot: "bg-sky-400", active: "bg-sky-500/10 border-sky-500 text-sky-400" },
  Subscriptions: { label: "Subscriptions", dot: "bg-indigo-400", active: "bg-indigo-500/10 border-indigo-500 text-indigo-400" },
  School: { label: "School", dot: "bg-violet-400", active: "bg-violet-500/10 border-violet-500 text-violet-400" },
  Snacks: { label: "Snacks", dot: "bg-amber-400", active: "bg-amber-500/10 border-amber-500 text-amber-400" },
  Misc: { label: "Misc", dot: "bg-slate-400", active: "bg-slate-500/10 border-slate-500 text-slate-400" },
};

export default function ExpenseModal({ isOpen, onClose, onAddExpense }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [category, setCategory] = useState("Misc");
  const [error, setError] = useState("");

  const nameInputRef = useRef(null);

  // Focus the input when the modal opens
  useEffect(() => {
    if (isOpen) {
      setName("");
      setCost("");
      setCategory("Misc");
      setError("");
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter an expense name.");
      return;
    }
    const costNum = parseFloat(cost);
    if (isNaN(costNum) || costNum <= 0) {
      setError("Please enter a valid cost greater than 0.");
      return;
    }

    onAddExpense({
      name: name.trim(),
      cost: costNum,
      category,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Bottom Sheet Drawer */}
      <div className="relative w-full max-w-lg bg-white dark:bg-[#0a0f1d] border-t border-slate-200 dark:border-slate-900 rounded-t-3xl p-6 shadow-2xl z-10 animate-slide-up max-h-[92vh] overflow-y-auto no-scrollbar pb-8">
        
        {/* Drag Handle Indicator */}
        <div className="w-12 h-1 bg-slate-200 dark:bg-slate-800 rounded-full mx-auto mb-6" />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-slate-850 dark:text-slate-100 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
            New Expense
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Expense Name */}
          <div>
            <label className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase block mb-2 px-1">
              Expense Name
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3.5 text-slate-400 dark:text-slate-500">
                <FileText className="w-4 h-4" />
              </span>
              <input
                ref={nameInputRef}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Subscriptions, grocery, coffee..."
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-900 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
              />
            </div>
          </div>

          {/* Cost */}
          <div>
            <label className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase block mb-2 px-1">
              Cost ($)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3.5 text-slate-400 dark:text-slate-500">
                <DollarSign className="w-4 h-4" />
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-900 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>

          {/* Categories */}
          <div>
            <label className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase block mb-2 px-1">
              Category
            </label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(CATEGORIES).map(([key, value]) => {
                const isActive = category === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`py-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer transition-all duration-200 ${
                      isActive
                        ? value.active + " scale-102 font-bold shadow-lg shadow-black/5 dark:shadow-black/20"
                        : "bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-900 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:border-slate-350 dark:hover:border-slate-800"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isActive ? "bg-current" : value.dot}`} />
                    {value.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-xl border border-slate-200 dark:border-slate-900 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-650 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/15 dark:shadow-indigo-600/20 cursor-pointer"
            >
              Save Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

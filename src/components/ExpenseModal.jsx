import React, { useState, useEffect, useRef } from "react";
import { X, DollarSign, FileText, RefreshCw } from "lucide-react";

const CATEGORIES = {
  Food:          { label: "Food",          dot: "bg-emerald-400", active: "bg-emerald-500/10 border-emerald-500 text-emerald-400" },
  Transport:     { label: "Transport",     dot: "bg-sky-400",     active: "bg-sky-500/10 border-sky-500 text-sky-400" },
  Subscriptions: { label: "Subscriptions", dot: "bg-indigo-400",  active: "bg-indigo-500/10 border-indigo-500 text-indigo-400" },
  School:        { label: "School",        dot: "bg-violet-400",  active: "bg-violet-500/10 border-violet-500 text-violet-400" },
  Snacks:        { label: "Snacks",        dot: "bg-amber-400",   active: "bg-amber-500/10 border-amber-500 text-amber-400" },
  Misc:          { label: "Misc",          dot: "bg-slate-400",   active: "bg-slate-500/10 border-slate-500 text-slate-400" },
};

const INTERVAL_PRESETS = [
  { label: "Weekly",    days: 7  },
  { label: "Bi-weekly", days: 14 },
  { label: "Monthly",   days: 30 },
];

export default function ExpenseModal({ isOpen, onClose, onAddExpense, onEditExpense, editingExpense }) {
  const isEditing = !!editingExpense;
  const [name,        setName]        = useState("");
  const [cost,        setCost]        = useState("");
  const [category,    setCategory]    = useState("Misc");
  const [isRecurring, setIsRecurring] = useState(false);
  const [intervalDays, setIntervalDays] = useState(7);
  const [customDays,  setCustomDays]  = useState("");
  const [useCustom,   setUseCustom]   = useState(false);
  const [error,       setError]       = useState("");

  const nameInputRef   = useRef(null);
  const customDaysRef  = useRef(null);

  // Reset / pre-fill state when the modal opens and auto-focus name
  useEffect(() => {
    if (isOpen) {
      if (editingExpense) {
        // Edit mode: pre-fill from existing expense
        setName(editingExpense.name || "");
        setCost(editingExpense.cost?.toString() || "");
        setCategory(editingExpense.category || "Misc");
        setIsRecurring(!!editingExpense.isRecurring);
        if (editingExpense.isRecurring && editingExpense.intervalDays) {
          const preset = INTERVAL_PRESETS.find(p => p.days === editingExpense.intervalDays);
          if (preset) {
            setIntervalDays(preset.days);
            setUseCustom(false);
            setCustomDays("");
          } else {
            setUseCustom(true);
            setCustomDays(editingExpense.intervalDays.toString());
          }
        } else {
          setIntervalDays(7);
          setCustomDays("");
          setUseCustom(false);
        }
      } else {
        // Add mode: blank slate
        setName("");
        setCost("");
        setCategory("Misc");
        setIsRecurring(false);
        setIntervalDays(7);
        setCustomDays("");
        setUseCustom(false);
      }
      setError("");
      setTimeout(() => { nameInputRef.current?.focus(); }, 100);
    }
  }, [isOpen, editingExpense]);

  // Focus the custom input whenever it becomes visible
  useEffect(() => {
    if (useCustom) {
      setTimeout(() => { customDaysRef.current?.focus(); }, 50);
    }
  }, [useCustom]);

  if (!isOpen) return null;

  // Resolve the effective intervalDays value
  const effectiveInterval = useCustom
    ? (parseInt(customDays, 10) || 0)
    : intervalDays;

  const handlePresetClick = (days) => {
    setIntervalDays(days);
    setUseCustom(false);
    setCustomDays("");
  };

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
    if (isRecurring && (!effectiveInterval || effectiveInterval < 1)) {
      setError("Please enter a valid repeat interval (at least 1 day).");
      return;
    }

    if (isEditing) {
      onEditExpense({
        id:          editingExpense.id,
        name:        name.trim(),
        cost:        costNum,
        category,
      });
    } else {
      onAddExpense({
        name:        name.trim(),
        cost:        costNum,
        category,
        isRecurring,
        intervalDays: isRecurring ? effectiveInterval : undefined,
      });
    }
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
            <span className={`w-2 h-2 rounded-full ${isEditing ? 'bg-amber-500' : 'bg-indigo-500'} animate-ping`} />
            {isEditing ? 'Edit Expense' : 'New Expense'}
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
              Cost (₦)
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

          {/* ── Recurring Toggle ── */}
          <div className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
            isRecurring
              ? "border-indigo-500/40 bg-indigo-500/5 dark:bg-indigo-500/8"
              : "border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-slate-950/40"
          }`}>

            {/* Toggle Row */}
            <button
              type="button"
              onClick={() => setIsRecurring((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3.5 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw className={`w-4 h-4 transition-colors duration-200 ${isRecurring ? "text-indigo-500 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500"}`} />
                <div className="text-left">
                  <p className={`text-xs font-semibold transition-colors duration-200 ${isRecurring ? "text-indigo-600 dark:text-indigo-400" : "text-slate-600 dark:text-slate-300"}`}>
                    Recurring Expense
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                    Auto-repeats on a set schedule
                  </p>
                </div>
              </div>

              {/* Pill Switch */}
              <div className={`relative w-10 h-5.5 rounded-full transition-all duration-300 flex-shrink-0 ${
                isRecurring ? "bg-indigo-500" : "bg-slate-200 dark:bg-slate-800"
              }`}>
                <span className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow-sm transition-all duration-300 ${
                  isRecurring ? "left-[calc(100%-1.25rem)]" : "left-0.5"
                }`} />
              </div>
            </button>

            {/* Interval Picker — slides in when recurring is on */}
            {isRecurring && (
              <div className="px-4 pb-4 border-t border-indigo-500/20 pt-3 animate-slide-up space-y-3">
                <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  Repeat every…
                </p>

                {/* Preset Pills */}
                <div className="flex gap-2">
                  {INTERVAL_PRESETS.map(({ label, days }) => {
                    const isActive = !useCustom && intervalDays === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        onClick={() => handlePresetClick(days)}
                        className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer ${
                          isActive
                            ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/20"
                            : "bg-white dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400"
                        }`}
                      >
                        {label}
                        <span className={`block text-[9px] font-medium mt-0.5 ${isActive ? "text-indigo-200" : "text-slate-400 dark:text-slate-500"}`}>
                          {days}d
                        </span>
                      </button>
                    );
                  })}

                  {/* Custom Button */}
                  <button
                    type="button"
                    onClick={() => setUseCustom(true)}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer ${
                      useCustom
                        ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/20"
                        : "bg-white dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-700 hover:text-indigo-600 dark:hover:text-indigo-400"
                    }`}
                  >
                    Custom
                    <span className={`block text-[9px] font-medium mt-0.5 ${useCustom ? "text-indigo-200" : "text-slate-400 dark:text-slate-500"}`}>
                      any
                    </span>
                  </button>
                </div>

                {/* Custom day input */}
                {useCustom && (
                  <div className="flex items-center gap-2">
                    <input
                      ref={customDaysRef}
                      type="number"
                      min="1"
                      max="365"
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value)}
                      placeholder="e.g. 10"
                      className="w-full py-2.5 px-3 bg-white dark:bg-slate-950/80 border border-indigo-500/40 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">days</span>
                  </div>
                )}

                {/* Summary line */}
                <p className="text-[11px] text-indigo-600/80 dark:text-indigo-400/70 font-medium">
                  {effectiveInterval > 0
                    ? `This expense will recur every ${effectiveInterval} day${effectiveInterval !== 1 ? "s" : ""}.`
                    : "Enter a valid number of days above."}
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-xl border border-slate-200 dark:border-slate-900 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-650 dark:text-slate-300 text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`flex-1 py-3.5 rounded-xl text-white text-sm font-semibold shadow-lg cursor-pointer ${
                isEditing
                  ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/15 dark:shadow-amber-600/20'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/15 dark:shadow-indigo-600/20'
              }`}
            >
              {isEditing ? 'Save Changes' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

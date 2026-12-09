# Pocket — Offline Budget Tracker

A minimalist, offline-first monthly budget tracker built with React, Vite, and Tailwind CSS. Instead of complex spreadsheets or bank syncs, Pocket focuses on one number: how much money you actually have left to spend this month after accounting for upcoming planned expenses.

---

## How Safe-to-Spend Works

Pocket separates your **Starting Balance** from your **Spendable** (Safe-to-Spend) amount:

- **Starting Balance**: Your budget pool for the month (editable inline from the dashboard or set during monthly setup).
- **Spendable (Safe-to-Spend)**: Calculated as:
  ```text
  Spendable = Starting Balance − Sum of active unsettled expenses for the current month
  ```
- **Settling an Expense**: Checking off an expense marks it as **Settled** and permanently deducts its cost from your **Starting Balance** (keeping your **Spendable** figure accurate). Unchecking it restores the amount.
- **Deleting an Expense**: Removing an unsettled expense frees that amount back into **Spendable**; removing an already-settled item leaves the **Starting Balance** as-is.

---

## Features

- **Real-Time Safe-to-Spend & Low-Balance Alerts**
  - Displays your current **Spendable** amount and available percentage against your Starting Balance.
  - Configurable **Warning Threshold** slider (`5%`–`90%`, default `30%`) in Settings that triggers a pulsing red alert card when funds drop below your threshold.
- **Expense Tracking & Filtering**
  - Bottom-sheet modal to add or edit unsettled expenses.
  - Six built-in categories: `Food`, `Transport`, `Subscriptions`, `School`, `Snacks`, and `Misc`.
  - Horizontal category filter pills and status tabs (`All`, `Active`, `Settled`), sorted with unsettled items first.
- **Recurring Expenses with Smart Month Gating**
  - Mark any expense as recurring using presets (**Weekly** / `7d`, **Bi-weekly** / `14d`, **Monthly** / `30d`) or a **Custom** day interval (`1–365` days).
  - Settling a recurring expense automatically schedules the next instance (`currentDueDate + intervalDays`):
    - If the next due date falls in the **current month**, it appears immediately as a new active expense.
    - If the next due date falls in a **future month**, it is stored as a **dormant** instance—hidden from the list and excluded from the current month's Safe-to-Spend calculation to prevent double-deduction.
- **Automatic Monthly Rollover & Onboarding**
  - Detects when a new calendar month begins (or on first launch) and opens a rollover/onboarding sheet.
  - Shows a wrap-up of your leftover Safe-to-Spend cushion from the previous month before letting you set the new month's Starting Balance.
  - Clears completed items and stale one-time expenses from the prior month while carrying forward active or dormant recurring expenses.
- **Offline-First PWA & Local Persistence**
  - All data is stored locally in `localStorage`—no backend or account required.
  - Includes a Web App Manifest (`public/manifest.json`) and Service Worker (`public/sw.js`) for installability and offline support.
- **Dark & Light Themes**
  - Defaults to dark mode with a header toggle and persistent theme preference.
  - Displays the current date and days remaining in the month.
  - Currency formatted in Nigerian Naira (`NGN` / `₦` via `en-NG`).

---

## Tech Stack

- **Framework**: React 19 (`react`, `react-dom`)
- **Build Tool**: Vite 8 (`@vitejs/plugin-react`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) + custom keyframe animations
- **Icons**: `lucide-react`
- **Typography**: Plus Jakarta Sans (Google Fonts)
- **Linting**: ESLint 10 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

---

## Project Structure

```text
pocket/
├── index.html                        # App entry HTML, PWA meta tags, and Service Worker registration
├── vite.config.js                    # Vite + React + Tailwind v4 plugin configuration
├── public/
│   ├── manifest.json                 # PWA manifest (standalone portrait mode)
│   ├── sw.js                         # Service worker with cache-first / background-refresh strategy
│   └── icon.png / favicon.svg        # App icons
└── src/
    ├── main.jsx                      # React root mount
    ├── index.css                     # Tailwind v4 import, dark mode variant, and custom animations
    ├── App.jsx                       # Core state, localStorage sync, Safe-to-Spend math, recurring & rollover logic
    └── components/
        ├── ExpenseList.jsx           # Category pills, status tabs, sorting, and expense cards
        ├── ExpenseModal.jsx          # Bottom-sheet drawer for adding/editing expenses & recurring intervals
        └── MonthResetModal.jsx       # Onboarding and monthly rollover wrap-up modal
```

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended) and npm

### Installation & Development

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd pocket
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Build the production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the codebase |

---

## Local Storage Keys

Pocket persists all user state in the browser under the following `localStorage` keys:

| Key | Purpose |
| :--- | :--- |
| `pocket_starting_balance` | Current monthly starting balance |
| `pocket_expenses` | Array of expense objects (active, settled, and dormant recurring instances) |
| `pocket_warning_threshold` | Low-balance warning threshold percentage (`5`–`90`) |
| `pocket_theme` | Active theme (`"dark"` or `"light"`) |
| `pocket_last_viewed_month` | Last active month (`YYYY-MM`) used to trigger monthly rollover |

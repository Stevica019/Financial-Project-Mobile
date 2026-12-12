# Mobile app: features to carry over

The mobile app is a React Native (Expo) version of the web app. It talks to the same Laravel API and must offer every feature the web app has. The backend stays as it is and remains the source of truth for all financial rules (see [Project.md](Project.md)). The app shows data and sends requests; it never calculates balances, budgets or reports itself.

Tick each item when it works on a phone.

## Before you start

- **Token login.** The web app signs in with Sanctum session cookies, which don't suit a native app. Add login/register endpoints that return a Sanctum token, and a logout that deletes it. All other `/api` routes already accept `Authorization: Bearer <token>`. *Done 2026-12-12 in the backend (`/api/mobile/*`, tested) on branch `mobile-api-and-deploy`, not merged yet. The Activity tab lists everything from `GET /api/activity`; choose Type = Transfer for transfers only.*
- **Money.** The API sends and receives amounts as decimal strings such as `"12.50"` (dot separator, at most 2 decimals, up to 12 whole digits). Keep them as strings and never do money arithmetic with floating-point numbers. Floating point is only for chart sizes and percentages.
- **Dates.** Dates are `YYYY-MM-DD` and months are `YYYY-MM`. "Today" and month boundaries follow the timezone in the user's Settings, not the phone's.

## 1. Sign-in and session

- [ ] Register with name, email, password and password confirmation. Passwords need at least 12 characters and at most 72 UTF-8 bytes.
- [ ] Log in and log out.
- [ ] Restore the session when the app starts (token kept in secure storage).
- [ ] Return to the login screen whenever the API answers 401.
- [ ] Clear messages for too many attempts (429), invalid fields (422) and connection problems.

## 2. Settings

- [ ] Profile shows name and email (read-only).
- [ ] Choose currency (EUR, RSD, USD, GBP, CHF, CAD, AUD) and timezone. The phone's timezone is only a suggestion the user confirms.
- [ ] New and existing users must complete settings before creating accounts.
- [ ] Currency locks permanently after the first account is created, and can't change while savings goals exist. Show the server's message when a change is refused.
- [ ] Appearance: System, Light or Dark, stored on the device. System follows the phone's setting.

## 3. Overview

- [ ] Total balance and balance per account, including archived accounts.
- [ ] Summary month picker (defaults to the current month) for monthly income, expenses and net cash flow.
- [ ] Latest 10 entries and transfers across all dates.
- [ ] Budget progress for the selected month.
- [ ] Progress of active savings goals.
- [ ] Shortcuts: record income or expense, make a transfer, view an account's history.
- [ ] Pull to refresh, and reload when the screen is opened again.

## 4. Accounts

- [ ] List accounts with type, opening balance, opening date and current balance.
- [ ] Account types: cash, checking, savings, credit, digital wallet, other.
- [ ] Create and edit: name, type, opening balance (may be zero or negative), opening date, optional description.
- [ ] Archive and unarchive. Archived accounts keep their history and allow corrections but take no new activity. Archiving pauses the account's recurring rules; unarchiving does not resume them.
- [ ] Delete unused accounts (the server refuses accounts that are in use).
- [ ] Account history: entries and transfers together, with each transfer marked incoming or outgoing. Same search, filters, sorting, paging and CSV export as Transactions.

## 5. Categories

- [ ] Default income and expense categories are created at registration. The user can rename or delete them.
- [ ] Create, edit and delete custom categories. Names are unique per type, ignoring case.
- [ ] Categories in use can't be deleted or change type.

## 6. Transactions (income and expenses)

- [ ] Create, edit and delete. Fields: type, account, matching category, positive amount, date (from the account's opening date up to today), description (required, up to 255 characters), notes (optional, up to 5000).
- [ ] Search descriptions and notes.
- [ ] Filter by account, category, type, date range and amount range, with Apply and Reset.
- [ ] Sort by date, amount or description, ascending or descending.
- [ ] Server-side paging: 20 per page by default, up to 100. On mobile, load the next page when the user scrolls to the end of the list.
- [ ] Editing or deleting keeps the active filters.
- [ ] Export the filtered list as CSV.

## 7. Transfers

- [ ] Create, edit and delete transfers between two different accounts. Fields: amount, date (on or after both opening dates, not after today), optional description.
- [ ] New source or destination accounts must be active. An archived account may stay in place when editing.
- [ ] Search descriptions, filter by either account, date range and amount range, sort and page.
- [ ] Export as CSV.

## 8. Budgets

- [ ] Choose a month, then create, edit and delete one limit per expense category.
- [ ] Show spent, remaining (can be negative) and percentage used. There is no rollover.

## 9. Recurring rules

- [ ] Create, edit and delete income or expense rules: account, category, amount, description, frequency (daily, weekly, monthly, yearly), start date, optional end date.
- [ ] Pause and resume.
- [ ] Show the next execution date.
- [ ] The backend scheduler creates the entries; the app only manages the rules.

## 10. Savings goals

- [ ] Create, edit and delete (with confirmation): name, target, saved amount, optional target date and description.
- [ ] Status chosen by the user: active, completed or cancelled. It can be changed back.
- [ ] Progress bar. The percentage may go over 100%.
- [ ] Explain on screen that goals don't move money or change balances.

## 11. Reports

- [ ] Choose a month and show income, expenses, net cash flow and the change from the previous month.
- [ ] Spending by category with amounts and shares.
- [ ] Trend chart for 6 or 12 months, showing income, expenses or net cash flow. Tapping a bar shows its exact value, and the chart's data can also be viewed as a list.
- [ ] Refresh.

## 12. CSV import and export

- [ ] Download a blank template and an export of all activity, then save or share the file from the phone.
- [ ] Show the account and category IDs the file needs.
- [ ] Pick a CSV file from the phone (up to 2 MB and 1000 records), preview the count, the first 20 rows and any row errors, then confirm.
- [ ] Duplicate rows are skipped by the server, and the same file can't be imported twice. A preview expires after 30 minutes.

## 13. Every screen

- [ ] Loading, empty, error-with-retry and validation states.
- [ ] Field errors returned by the server (422) appear next to the right field.
- [ ] Confirmation before deleting anything.
- [ ] Looks right in light and dark mode.

## Stays on the backend

- All calculations (balances, budget usage, reports), validation and ownership checks.
- Recurring processing by the scheduler.
- Demo seed data. The seeded demo user can sign in to the mobile app too.

## Not included (same as the web app)

Password recovery, email verification, notifications, multiple currencies and bank integrations.

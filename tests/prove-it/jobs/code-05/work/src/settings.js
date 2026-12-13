// The house rules in one place. Amounts are in cents.

export const LOAN_DAYS = { machine: 7, default: 14 };
export const MAX_RENEWALS = 2;
export const MAX_TOOLS_AT_HOME = 4;
export const MACHINE_AGE = 18;

export const HOLD_DAYS = 3;
export const MAX_RESERVATIONS = 3;

export const LATE_FEE = { machine: 200, default: 50 };
export const MAX_LATE_FEE = 2000;
export const BLOCKED_FROM = 1500;

// Days after the due date on which a member gets a reminder.
export const OVERDUE_REMINDERS = [1, 7, 14];

export function forCategory(setting, tool) {
  return setting[tool.category] ?? setting.default;
}

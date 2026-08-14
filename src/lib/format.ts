// No currency convention exists anywhere else in the app yet (amounts render
// as raw numbers, e.g. BudgetList/GoalList). This introduces one, isolated
// here so it's a one-line change if the business ever needs a different
// currency than USD.
const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatCurrency = (amount: number): string => currencyFormatter.format(amount);

export const formatCompactCurrency = (amount: number): string => {
  if (Math.abs(amount) < 1000) return formatCurrency(amount);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
};

/**
 * Transfermarkt publishes values in EUR; the app is USD-only. We convert with one fixed
 * rate, applied at data-build time (see docs/adr/0003). Update it with each data load.
 */
export const EUR_TO_USD = 1.15;

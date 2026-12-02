/** Logs uncaught UI errors. Plug a monitoring service (e.g. Sentry) in here if you use one. */
export function reportError(error: unknown, context?: Record<string, unknown>) {
  console.error("[app error]", error, context ?? {});
}

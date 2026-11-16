export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Warm the IANA RDAP bootstrap so the first search doesn't pay for it.
    const { engine } = await import("@/lib/lookup");
    engine.warmup().catch(() => {});

    // Delete logs older than the configured retention (GDPR storage limitation).
    const { scheduleRetention } = await import("@/lib/retention");
    scheduleRetention();
  }
}

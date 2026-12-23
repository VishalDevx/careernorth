/**
 * The demo account lets anyone sign in with any email and no password. Handy
 * on localhost; in production it would hand out free, unlimited use of the AI
 * key, so it is off there unless ENABLE_DEMO_ACCOUNT=true.
 */
export function demoEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ENABLE_DEMO_ACCOUNT === "true";
}

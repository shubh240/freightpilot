/**
 * Makes user text safe to use inside a MongoDB $regex.
 * Without it, a search like ".*" matches everything, and patterns like "(a+)+$"
 * can freeze the database (ReDoS attack).
 */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

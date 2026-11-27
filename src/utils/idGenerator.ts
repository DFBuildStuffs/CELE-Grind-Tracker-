/**
 * Collision-proof unique ID generator using crypto.randomUUID() with
 * timestamp + high-entropy random alphanumeric fallback.
 * Maintains backward compatibility with existing numeric or legacy string IDs.
 */
export function generateUniqueId(prefix?: string): string {
  let uniquePart = '';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    uniquePart = crypto.randomUUID();
  } else {
    const ts = Date.now().toString(36);
    const randA = Math.random().toString(36).slice(2, 10);
    const randB = Math.random().toString(36).slice(2, 8);
    uniquePart = `${ts}-${randA}-${randB}`;
  }
  return prefix ? `${prefix}-${uniquePart}` : uniquePart;
}

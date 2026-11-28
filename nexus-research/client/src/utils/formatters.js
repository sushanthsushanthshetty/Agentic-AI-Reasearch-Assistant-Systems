export function formatDate(d) { try { return new Date(d).toLocaleDateString(); } catch (e) { return ''; } }
export function formatCount(n) { return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n ?? 0); }

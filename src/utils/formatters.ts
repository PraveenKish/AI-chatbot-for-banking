export function formatCurrency(amount: number, showSign = false): string {
  const abs = Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (amount < 0) return `-₹${abs}`;
  if (showSign && amount > 0) return `+₹${abs}`;
  return `₹${abs}`;
}

export function getOrCreateSessionId(): string {
  const key = 'rosan_bank_in_session_id';
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const created = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, created);
    return created;
  } catch {
    return `sess_${Date.now().toString(36)}`;
  }
}

export function formatTimeNow(): string {
  return (
    new Date().toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

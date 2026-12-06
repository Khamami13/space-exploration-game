// The discovery log: every finding the pilot makes, in mission order.
// The HUD shows the newest entries; the victory screen shows the whole log.
export function createLog() {
  return [];
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function addLog(log, time, text, kind) {
  log.push({ time, text, kind: kind || 'info' });
  if (log.length > 60) log.splice(0, log.length - 60);
  return log[log.length - 1];
}

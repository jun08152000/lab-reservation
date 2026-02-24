// lib/weekKey.ts
// KST 기준 "가장 최근 일요일"을 week_key로 사용 (YYYY-MM-DD)
export function getWeekKeyKST(date = new Date()): string {
  const kstMs = date.getTime() + 9 * 60 * 60 * 1000;
  const kst = new Date(kstMs);

  // getUTCDay(): 0=Sun..6=Sat
  const day = kst.getUTCDay();

  const start = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - day);

  const y = start.getUTCFullYear();
  const m = String(start.getUTCMonth() + 1).padStart(2, "0");
  const d = String(start.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
/**
 * Get timer duration in seconds based on problem rating
 * @param {number} rating - Codeforces problem difficulty rating
 * @returns {number} duration in seconds
 */
export function getTimerDuration(rating) {
  const r = Number(rating) || 0;
  if (r < 800) return 10 * 60;
  if (r >= 800 && r <= 999) return 12 * 60;
  if (r >= 1000 && r <= 1199) return 15 * 60;
  if (r >= 1200 && r <= 1399) return 20 * 60;
  if (r >= 1400 && r <= 1599) return 25 * 60;
  if (r >= 1600 && r <= 1799) return 30 * 60;
  if (r >= 1800 && r <= 1999) return 40 * 60;
  if (r >= 2000 && r <= 2199) return 50 * 60;
  if (r >= 2200 && r <= 2399) return 60 * 60;
  return 75 * 60; // 2400+
}

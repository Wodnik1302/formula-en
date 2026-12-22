const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/**
 * quality: 'again' | 'hard' | 'good' | 'easy'
 */
export function scheduleSrs(existing, quality, now = Date.now()) {
  const prev = existing || {
    reps: 0,
    intervalDays: 0,
    ease: 2.5,
    lapses: 0,
    dueAt: now,
  };

  let { reps, intervalDays, ease, lapses } = prev;
  let dueAt = now;

  if (quality === 'again') {
    reps = 0;
    intervalDays = 0;
    lapses += 1;
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    dueAt = now + 10 * MINUTE_MS;
  } else if (quality === 'hard') {
    reps = Math.max(1, reps);
    intervalDays = intervalDays === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    ease = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
    dueAt = now + intervalDays * DAY_MS;
  } else if (quality === 'good') {
    reps += 1;
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = 3;
    else intervalDays = Math.max(2, Math.round(intervalDays * ease));
    dueAt = now + intervalDays * DAY_MS;
  } else if (quality === 'easy') {
    reps += 1;
    if (reps === 1) intervalDays = 4;
    else if (reps === 2) intervalDays = 7;
    else intervalDays = Math.max(4, Math.round(intervalDays * ease * 1.3));
    ease = Math.min(3.0, Number((ease + 0.15).toFixed(2)));
    dueAt = now + intervalDays * DAY_MS;
  }

  return {
    reps,
    intervalDays,
    ease,
    lapses,
    dueAt,
    lastReviewedAt: now,
    lastQuality: quality,
  };
}

export function isCardDue(srsEntry, now = Date.now()) {
  if (!srsEntry) return false;
  return srsEntry.dueAt <= now;
}

export function formatNextInterval(existing, quality) {
  const next = scheduleSrs(existing, quality, 0);
  if (quality === 'again') return '10 мин';
  if (next.intervalDays === 1) return '1 дн.';
  if (next.intervalDays < 30) return `${next.intervalDays} дн.`;
  const months = Math.round(next.intervalDays / 30);
  return `${months} мес.`;
}

export function formatDueLabel(srsEntry, now = Date.now()) {
  if (!srsEntry) return 'Новая';
  const diff = srsEntry.dueAt - now;
  if (diff <= 0) return 'Пора повторить';
  const hours = Math.ceil(diff / (60 * 60 * 1000));
  if (hours < 24) return `через ${hours} ч.`;
  const days = Math.ceil(diff / DAY_MS);
  return `через ${days} дн.`;
}

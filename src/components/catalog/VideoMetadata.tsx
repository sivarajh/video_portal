import { CircleCheck } from 'lucide-react';
import type { Video } from '@/models';
import { config } from '@/app/config';
import { useProgress } from '@/features/watch-history/useHistory';
import { cx, daysUntil, formatDuration, relativeDays } from '@/utils';
import s from './VideoMetadata.module.css';

export type Badge = { text: string; tone: 'accent' | 'new' | 'warn' };
/** The single most useful label for a card. */
export function badgeFor(v: Video, now = Date.now()): Badge | null {
  if (v.assignment) return { text: 'Required', tone: 'accent' };
  if (v.expiresAt && daysUntil(v.expiresAt, now) <= config.expiringSoonDays) return { text: 'Leaving soon', tone: 'warn' };
  if (now - Date.parse(v.publishedAt) < config.newBadgeDays * 86_400_000) return { text: 'New', tone: 'new' };
  return null;
}
export function BadgeLabel({ badge, className }: { badge: Badge; className?: string }) { return <span className={cx(s.badge, s[badge.tone], className)}>{badge.text}</span>; }

export function VideoMetadata({ video, showCategory = true, className }: { video: Video; showCategory?: boolean; className?: string }) {
  const progress = useProgress(video.id);
  const badge = badgeFor(video);
  return (
    <div className={cx(s.row, className)}>
      {badge && <BadgeLabel badge={badge} />}
      {progress?.completed && <span className={s.done}><CircleCheck aria-hidden />Completed</span>}
      {video.assignment && !progress?.completed && <span className={s.due}>Due {relativeDays(video.assignment.dueAt)}</span>}
      <span>{formatDuration(video.durationSeconds)}</span>
      {showCategory && <span>{video.categories[0]}</span>}
    </div>
  );
}

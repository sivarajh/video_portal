import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Chapter, TimelineThumbnail } from '@/models';
import { config } from '@/app/config';
import { usePlayer, usePlayerState, usePlayerTime } from '@/features/playback/hooks';
import { clamp, formatTimecode, spokenTime } from '@/utils';
import s from './Timeline.module.css';

export function thumbnailAt(list: TimelineThumbnail[], t: number): TimelineThumbnail | undefined {
  let lo = 0, hi = list.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (list[mid]!.startSeconds <= t) lo = mid; else hi = mid - 1; }
  return list[lo];
}

export function Timeline({ chapters, thumbnails, onScrub }: { chapters: Chapter[]; thumbnails: TimelineThumbnail[]; onScrub: (on: boolean) => void }) {
  const c = usePlayer();
  const time = usePlayerTime();
  const duration = usePlayerState((p) => p.duration);
  const bar = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ t: number; x: number; width: number } | null>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const now = scrub ?? time.current;
  const frac = (t: number) => (duration ? clamp(t / duration, 0, 1) : 0);
  const at = (e: PointerEvent) => { const r = bar.current!.getBoundingClientRect(); const x = clamp(e.clientX - r.left, 0, r.width); return { t: (x / r.width) * duration, x, width: r.width }; };
  const step = config.player.seekStepSeconds;
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: now + step, ArrowUp: now + step, ArrowLeft: now - step, ArrowDown: now - step, PageUp: now + step * 6, PageDown: now - step * 6, Home: 0, End: duration - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); e.stopPropagation();
    c.seek(to);
  };
  const marks = chapters.length ? chapters : [{ id: 'all', title: '', startSeconds: 0 }];
  const segments = marks.map((m, i) => ({ ...m, end: marks[i + 1]?.startSeconds ?? duration }));
  const chapter = hover && chapters.findLast((x) => x.startSeconds <= hover.t);
  const thumb = hover && thumbnailAt(thumbnails, hover.t);
  const half = thumb ? 82 : 60;
  return (
    <div
      ref={bar} className={s.root} role="slider" tabIndex={0} aria-label="Seek" aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={Math.round(now)} aria-valuetext={`${spokenTime(now)} of ${spokenTime(duration)}`}
      data-scrubbing={scrub !== null} onKeyDown={onKeyDown}
      onPointerDown={(e) => { if (e.button || !duration) return; e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); setScrub(p.t); setHover(p); onScrub(true); }}
      onPointerMove={(e) => { if (!duration) return; const p = at(e); setHover(p); if (scrub !== null) setScrub(p.t); }}
      onPointerUp={(e) => { if (scrub === null) return; c.seek(at(e).t); setScrub(null); onScrub(false); if (e.pointerType !== 'mouse') setHover(null); }}
      onPointerCancel={() => { setScrub(null); setHover(null); onScrub(false); }}
      onPointerLeave={() => { if (scrub === null) setHover(null); }}
    >
      <div className={s.track}>
        {segments.map((g) => {
          const len = Math.max(0.001, g.end - g.startSeconds), fill = (t: number) => ({ transform: `scaleX(${clamp((t - g.startSeconds) / len, 0, 1)})` });
          return (
            <span key={g.id} className={s.segment} style={{ flexGrow: len }}>
              <span className={s.buffered} style={fill(time.buffered)} />{hover && <span className={s.ghost} style={fill(hover.t)} />}<span className={s.played} style={fill(now)} />
            </span>
          );
        })}
      </div>
      <span className={s.knob} style={{ left: `${frac(now) * 100}%` }} />
      {hover && (
        <div className={s.tip} data-seek-tip style={{ transform: `translateX(${clamp(hover.x, half, hover.width - half)}px) translateX(-50%)` }} aria-hidden>
          {thumb && <span className={s.thumb} style={{ width: thumb.width, height: thumb.height, backgroundImage: `url(${thumb.url})`, backgroundPosition: `-${thumb.x}px -${thumb.y}px` }} />}
          <span>{chapter && <strong>{chapter.title}</strong>}{formatTimecode(hover.t)}</span>
        </div>
      )}
    </div>
  );
}
export function TimeRemaining() {
  const { current } = usePlayerTime();
  const duration = usePlayerState((p) => p.duration);
  return <span className={s.remaining} aria-hidden>{duration ? formatTimecode(duration - current) : '–:––'}</span>;
}

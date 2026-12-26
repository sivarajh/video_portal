import { Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { Video } from '@/models';
import { config } from '@/app/config';
import { Button } from '@/components/common/Button';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { transition } from '@/styles/motion';
import { formatDuration } from '@/utils';
import s from './VideoPlayer.module.css';

/** Shown when a title ends. With autoplay off, or once cancelled, it waits. */
export function NextVideoOverlay({ next, autoplay, onPlay, onReplay }: { next?: Video; autoplay: boolean; onPlay: () => void; onReplay: () => void }) {
  const [left, setLeft] = useState<number>(config.player.autoplayCountdownSeconds);
  const [running, setRunning] = useState(autoplay && !!next);
  useEffect(() => {
    if (!running) return;
    if (left <= 0) { onPlay(); return; }
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [running, left, onPlay]);
  return (
    <motion.div className={s.next} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={transition('page')} role="region" aria-label="Up next">
      {next ? (
        <div className={s.nextCard}>
          <div className={s.nextThumb}><ProgressiveImage src={next.thumbnailUrl} sources={next.thumbnailSources} sizes="420px" placeholder={next.placeholder} /></div>
          <div className={s.nextText}>
            <p aria-live="polite">{running ? `Next title in ${left}` : 'Up next'}</p>
            <h2>{next.title}</h2>
            <span>{formatDuration(next.durationSeconds)}</span>
            <div><Button autoFocus icon={<Play fill="currentColor" aria-hidden />} onClick={onPlay}>Play now</Button>
              {running ? <Button variant="secondary" onClick={() => setRunning(false)}>Cancel</Button> : <Button variant="secondary" onClick={onReplay}>Watch again</Button>}</div>
          </div>
        </div>
      ) : <Button onClick={onReplay}>Watch again</Button>}
    </motion.div>
  );
}

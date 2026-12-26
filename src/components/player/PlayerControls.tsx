import { Gauge, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, SkipBack, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { Chapter, Video } from '@/models';
import { config } from '@/app/config';
import { IconButton } from '@/components/common/IconButton';
import { usePlayer, usePlayerState, usePlayerTime } from '@/features/playback/hooks';
import { CaptionSelector } from './CaptionSelector';
import { PlayerMenu } from './PlayerMenu';
import { QualitySelector } from './QualitySelector';
import { Timeline, TimeRemaining } from './Timeline';
import { VolumeControl } from './VolumeControl';
import s from './PlayerControls.module.css';

type Menu = 'speed' | 'captions' | 'quality' | null;
interface Props {
  title: string; chapters: Chapter[]; next?: Video; previous?: Video; captions: string | null; fullscreen: boolean;
  /** Undefined where the browser has no picture-in-picture. */
  onPip?: () => void;
  onSeek: (delta: number) => void; onToggle: () => void; onCaptions: (l: string | null) => void; onRate: (r: number) => void; onVolume: (v: number) => void;
  onFullscreen: () => void; onGo: (v: Video) => void; onBusy: (busy: boolean) => void;
}
export function PlayerControls(p: Props) {
  const playing = usePlayerState((x) => x.playing), rate = usePlayerState((x) => x.rate), grant = usePlayerState((x) => x.grant);
  const c = usePlayer();
  const [menu, setMenu] = useState<Menu>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const { onBusy } = p;
  useEffect(() => onBusy(menu !== null || scrubbing), [menu, scrubbing, onBusy]);
  const toggleSpeed = useCallback((o: boolean) => setMenu(o ? 'speed' : null), []);
  const toggleCaptions = useCallback((o: boolean) => setMenu(o ? 'captions' : null), []);
  const toggleQuality = useCallback((o: boolean) => setMenu(o ? 'quality' : null), []);
  const step = config.player.seekStepSeconds;
  return (
    <div className={s.root}>
      <div className={s.timeRow}><Timeline chapters={p.chapters} thumbnails={grant?.thumbnails ?? []} onScrub={setScrubbing} /><TimeRemaining /></div>
      <div className={s.bar}>
        <div className={s.group}>
          <IconButton variant="bare" size="lg" tooltip={false} label={playing ? 'Pause' : 'Play'} onClick={p.onToggle}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</IconButton>
          <IconButton variant="bare" size="lg" className={s.seekButton} label={`Back ${step} seconds`} onClick={() => p.onSeek(-step)}><RotateCcw /><b aria-hidden>{step}</b></IconButton>
          <IconButton variant="bare" size="lg" className={s.seekButton} label={`Forward ${step} seconds`} onClick={() => p.onSeek(step)}><RotateCw /><b aria-hidden>{step}</b></IconButton>
          <VolumeControl onCommit={p.onVolume} />
        </div>
        <div className={s.caption}><strong>{p.title}</strong><ChapterName chapters={p.chapters} /></div>
        <div className={s.group}>
          {p.previous && <IconButton variant="bare" size="lg" className={s.optional} label={`Previous: ${p.previous.title}`} onClick={() => p.onGo(p.previous!)}><SkipBack fill="currentColor" /></IconButton>}
          {p.next && <IconButton variant="bare" size="lg" className={s.optional} label={`Next: ${p.next.title}`} onClick={() => p.onGo(p.next!)}><SkipForward fill="currentColor" /></IconButton>}
          <PlayerMenu id="speed-menu" label="Speed" icon={<Gauge />} open={menu === 'speed'} onToggle={toggleSpeed} value={rate} onSelect={(r) => { c.setRate(r); p.onRate(r); }} options={config.player.rates.map((r) => ({ value: r as number, label: r === 1 ? 'Normal' : `${r}×` }))} />
          <CaptionSelector tracks={grant?.captions ?? []} value={p.captions} open={menu === 'captions'} onToggle={toggleCaptions} onSelect={p.onCaptions} />
          <QualitySelector open={menu === 'quality'} onToggle={toggleQuality} />
          {p.onPip && <IconButton variant="bare" size="lg" className={s.optional} label="Picture in picture" onClick={p.onPip}><PictureInPicture2 /></IconButton>}
          <IconButton variant="bare" size="lg" label={p.fullscreen ? 'Exit full screen' : 'Full screen'} onClick={p.onFullscreen}>{p.fullscreen ? <Minimize /> : <Maximize />}</IconButton>
        </div>
      </div>
    </div>
  );
}
function ChapterName({ chapters }: { chapters: Chapter[] }) {
  const { current } = usePlayerTime();
  return <span>{chapters.findLast((c) => c.startSeconds <= current)?.title}</span>;
}

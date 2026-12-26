import { Info, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { Video } from '@/models';
import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { resumePosition } from '@/features/watch-history/progress';
import { useProgress } from '@/features/watch-history/useHistory';
import { useOpenDetails, usePlay } from '@/hooks/useNavigation';
import type { HeroPhase } from './useHeroPreview';
import s from './HeroBanner.module.css';

export function HeroActions({ video }: { video: Video }) {
  const play = usePlay();
  const openDetails = useOpenDetails();
  const resume = resumePosition(useProgress(video.id)) > 0;
  return (
    <div className={s.actions}>
      <Button size="lg" icon={<Play fill="currentColor" aria-hidden />} onClick={() => play(video.id)}>{resume ? 'Resume' : 'Play'}</Button>
      <Button size="lg" variant="secondary" icon={<Info aria-hidden />} onClick={(e) => openDetails(video, e.currentTarget)}>More Info</Button>
    </div>
  );
}
export function HeroPlaybackControls({ phase, muted, onToggle, onMute }: { phase: HeroPhase; muted: boolean; onToggle: () => void; onMute: () => void }) {
  const playing = phase === 'playing';
  const label = playing ? 'Pause preview' : phase === 'ended' ? 'Replay preview' : 'Play preview';
  return (
    <>
      {playing && <IconButton label={muted ? 'Unmute preview' : 'Mute preview'} onClick={onMute}>{muted ? <VolumeX /> : <Volume2 />}</IconButton>}
      <IconButton label={label} onClick={onToggle}>{playing ? <Pause /> : phase === 'ended' ? <RotateCcw /> : <Play />}</IconButton>
    </>
  );
}

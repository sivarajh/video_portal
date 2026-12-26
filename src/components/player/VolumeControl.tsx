import { Volume1, Volume2, VolumeX } from 'lucide-react';
import { IconButton } from '@/components/common/IconButton';
import { usePlayer, usePlayerState } from '@/features/playback/hooks';
import s from './PlayerControls.module.css';

export function VolumeControl({ onCommit }: { onCommit: (v: number) => void }) {
  const c = usePlayer();
  const volume = usePlayerState((p) => p.volume), muted = usePlayerState((p) => p.muted);
  const level = muted ? 0 : volume;
  return (
    <div className={s.volume}>
      <IconButton variant="bare" size="lg" tooltip={false} label={muted ? 'Unmute' : 'Mute'} onClick={() => c.toggleMute()}>{level === 0 ? <VolumeX /> : level < 0.5 ? <Volume1 /> : <Volume2 />}</IconButton>
      <input className={s.slider} type="range" min={0} max={1} step={0.05} value={level} aria-label="Volume" aria-valuetext={`${Math.round(level * 100)}%`} style={{ '--v': `${level * 100}%` } as React.CSSProperties}
        onChange={(e) => c.setVolume(Number(e.target.value))} onPointerUp={() => onCommit(c.getState().volume)} onKeyUp={() => onCommit(c.getState().volume)} onKeyDown={(e) => e.stopPropagation()} />
    </div>
  );
}

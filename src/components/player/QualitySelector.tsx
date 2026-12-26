import { Settings2 } from 'lucide-react';
import { usePlayer, usePlayerState } from '@/features/playback/hooks';
import { PlayerMenu } from './PlayerMenu';
export function QualitySelector({ open, onToggle }: { open: boolean; onToggle: (o: boolean) => void }) {
  const c = usePlayer();
  const levels = usePlayerState((p) => p.levels), quality = usePlayerState((p) => p.quality), active = usePlayerState((p) => p.activeLevel);
  if (levels.length < 2) return null;
  const current = levels.find((l) => l.id === active);
  return <PlayerMenu id="quality-menu" label="Quality" icon={<Settings2 />} open={open} onToggle={onToggle} value={quality} onSelect={(q) => c.setQuality(q)}
    options={[{ value: null, label: 'Auto', hint: quality === null && current ? `${current.height}p` : undefined }, ...[...levels].sort((a, b) => b.height - a.height).map((l) => ({ value: l.id, label: `${l.height}p` }))]} />;
}

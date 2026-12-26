import { Captions } from 'lucide-react';
import type { CaptionTrack } from '@/models';
import { PlayerMenu } from './PlayerMenu';
export function CaptionSelector({ tracks, value, open, onToggle, onSelect }: { tracks: CaptionTrack[]; value: string | null; open: boolean; onToggle: (o: boolean) => void; onSelect: (l: string | null) => void }) {
  if (!tracks.length) return null;
  return <PlayerMenu id="captions-menu" label="Captions" icon={<Captions />} open={open} onToggle={onToggle} value={value} onSelect={onSelect} options={[{ value: null, label: 'Off' }, ...tracks.map((t) => ({ value: t.language, label: t.label }))]} />;
}

import s from './ProgressBar.module.css';
export function ProgressBar({ value, label, className }: { value: number; label?: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <span className={`${s.track} ${className ?? ''}`} {...(label ? { role: 'progressbar', 'aria-label': label, 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 } : { 'aria-hidden': true })}>
      <span className={s.fill} style={{ transform: `scaleX(${pct / 100})` }} />
    </span>
  );
}

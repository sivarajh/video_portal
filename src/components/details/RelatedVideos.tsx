import type { Video } from '@/models';
import { ProgressiveImage } from '@/components/common/ProgressiveImage';
import { WatchlistButton } from '@/components/common/TitleActions';
import { TitleArt } from '@/components/catalog/TitleArt';
import { useOpenDetails } from '@/hooks/useNavigation';
import { formatDuration } from '@/utils';
import s from './RelatedVideos.module.css';

export function RelatedVideos({ videos }: { videos: Video[] }) {
  const open = useOpenDetails();
  if (!videos.length) return null;
  return (
    <section className={s.section} aria-labelledby="related">
      <h3 id="related">More like this</h3>
      <ul className={s.grid}>{videos.map((v) => (
        <li key={v.id} className={s.item}>
          <button type="button" className={s.thumb} aria-label={`Details for ${v.title}`} onClick={() => open(v)}>
            <ProgressiveImage src={v.thumbnailUrl} sources={v.thumbnailSources} sizes="(min-width: 768px) 290px, 45vw" placeholder={v.placeholder} />
            <span className={s.shade} /><TitleArt id={v.id} title={v.title} size="card" className={s.title} />
          </button>
          <div className={s.body}>
            <div className={s.row}><span>{formatDuration(v.durationSeconds)}<br />{v.categories[0]}</span><WatchlistButton video={v} /></div>
            <p>{v.description}</p>
          </div>
        </li>
      ))}</ul>
    </section>
  );
}

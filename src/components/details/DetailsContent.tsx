import { ExternalLink, FileText, Presentation } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { Resource, Video, VideoDetails } from '@/models';
import { Skeleton } from '@/components/common/Skeleton';
import { VideoMetadata } from '@/components/catalog/VideoMetadata';
import { usePlay } from '@/hooks/useNavigation';
import { useServices } from '@/services';
import { prefersReducedMotion, transition } from '@/styles/motion';
import { formatDate, formatTimecode, spokenTime } from '@/utils';
import { EpisodeList } from './EpisodeList';
import { RelatedVideos } from './RelatedVideos';
import s from './VideoDetailsModal.module.css';

/** Supporting content arrives in a slight stagger after the media lands. */
function Stagger({ order, children }: { order: number; children: ReactNode }) {
  return <motion.div initial={prefersReducedMotion() ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={transition('modalOpen', 'out', 90 + order * 50)}>{children}</motion.div>;
}

export function DetailsContent({ video, details }: { video?: Video; details?: VideoDetails }) {
  if (!video) return <div className={s.content}><Skeleton style={{ height: 20, width: '40%' }} /><Skeleton style={{ height: 64, marginTop: 14 }} /><Skeleton style={{ height: 220, marginTop: 34 }} /></div>;
  return (
    <div className={s.content}>
      <Stagger order={0}>
        <div className={s.summary}>
          <div>
            <VideoMetadata video={video} showCategory={false} className={s.meta} />
            <p className={s.description}>{video.description}</p>
          </div>
          <dl className={s.facts}>
            {video.speaker && <div><dt>With</dt><dd>{video.speaker}<span>{video.speakerRole}</span></dd></div>}
            <div><dt>Topics</dt><dd>{[...video.categories, ...video.tags].join(', ')}</dd></div>
            <div><dt>Published</dt><dd>{formatDate(video.publishedAt)}</dd></div>
            {video.expiresAt && <div><dt>Available until</dt><dd>{formatDate(video.expiresAt)}</dd></div>}
          </dl>
        </div>
      </Stagger>
      {!details ? <Skeleton style={{ height: 240, marginTop: 40 }} /> : (
        <>
          <Stagger order={1}><Chapters details={details} /></Stagger>
          {details.series && <Stagger order={2}><EpisodeList series={details.series} currentId={details.id} /></Stagger>}
          {details.resources.length > 0 && <Stagger order={3}><Resources videoId={details.id} items={details.resources} /></Stagger>}
          <Stagger order={3}><RelatedVideos videos={details.related} /></Stagger>
        </>
      )}
    </div>
  );
}

function Chapters({ details }: { details: VideoDetails }) {
  const play = usePlay();
  if (!details.chapters.length) return null;
  return (
    <section className={s.section} aria-labelledby="chapters">
      <h3 id="chapters">Chapters</h3>
      <ol className={s.chapters}>{details.chapters.map((c) => (
        <li key={c.id}><button type="button" onClick={() => play(details.id, c.startSeconds)}><span>{c.title}</span><time aria-label={`starts at ${spokenTime(c.startSeconds)}`}>{formatTimecode(c.startSeconds)}</time></button></li>
      ))}</ol>
    </section>
  );
}
const icons = { pdf: FileText, worksheet: FileText, slides: Presentation, link: ExternalLink };
function Resources({ videoId, items }: { videoId: string; items: Resource[] }) {
  const { telemetry } = useServices();
  return (
    <section className={s.section} aria-labelledby="resources">
      <h3 id="resources">Learning resources</h3>
      <ul className={s.resources}>{items.map((r) => {
        const Icon = icons[r.kind];
        return <li key={r.id}><a href={r.url} target="_blank" rel="noreferrer" onClick={() => telemetry.audit({ type: 'resource.opened', videoId, at: new Date().toISOString(), detail: { resource: r.id } })}><Icon aria-hidden /><span>{r.title}{r.sizeLabel && <small>{r.sizeLabel}</small>}</span></a></li>;
      })}</ul>
    </section>
  );
}

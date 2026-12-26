import { Check, Plus, ThumbsUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Video } from '@/models';
import { useLiked } from '@/features/session/useSession';
import { useInWatchlist, useToggleWatchlist } from '@/features/watchlist/useWatchlist';
import { transition } from '@/styles/motion';
import { IconButton } from './IconButton';
import s from './TitleActions.module.css';

type Size = 'sm' | 'md' | 'lg';
export function WatchlistButton({ video, size }: { video: Video; size?: Size }) {
  const added = useInWatchlist(video.id);
  const { mutate } = useToggleWatchlist();
  return (
    <IconButton label={added ? 'Remove from My List' : 'Add to My List'} aria-pressed={added} size={size} onClick={() => mutate({ video, add: !added })}>
      <span className={s.swap}>
        <AnimatePresence initial={false}>
          <motion.span key={String(added)} initial={{ opacity: 0, rotate: -90, scale: 0.5 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 90, scale: 0.5 }} transition={transition('menu')}>
            {added ? <Check /> : <Plus />}
          </motion.span>
        </AnimatePresence>
      </span>
    </IconButton>
  );
}
export function LikeButton({ video, size }: { video: Video; size?: Size }) {
  const [liked, toggle] = useLiked(video.id);
  return (
    <IconButton label={liked ? 'Unlike' : 'Like'} aria-pressed={liked} size={size} onClick={toggle}>
      <motion.span className={s.like} animate={{ rotate: liked ? [0, -16, 0] : 0 }} transition={transition('cardExpand')}><ThumbsUp fill={liked ? 'currentColor' : 'none'} /></motion.span>
    </IconButton>
  );
}

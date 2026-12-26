export interface Chapter { id: string; title: string; startSeconds: number }
export interface Resource { id: string; title: string; kind: 'pdf' | 'link' | 'slides' | 'worksheet'; url: string; sizeLabel?: string }
export interface ImageSource { url: string; width: number }

export interface Video {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  /** Responsive candidates for `srcset`. */
  thumbnailSources?: ImageSource[];
  /** Tiny inline image shown while the thumbnail loads. */
  placeholder?: string;
  heroImageUrl?: string;
  heroImageSources?: ImageSource[];
  /** CSS object-position for cropped hero art. */
  heroFocus?: string;
  previewUrl?: string;
  /** Where in the title the preview clip begins, so playback can carry on from it. Omit for trailers and montages. */
  previewStartSeconds?: number;
  heroPreviewUrl?: string;
  /** Present only when the title is directly playable; otherwise ask PlaybackAuthorizationService. */
  playbackUrl?: string;
  durationSeconds: number;
  categories: string[];
  tags: string[];
  publishedAt: string;
  expiresAt?: string;
  speaker?: string;
  speakerRole?: string;
  progressSeconds?: number;
  completed?: boolean;
  inWatchlist?: boolean;
  isRequired?: boolean;
  assignment?: Assignment;
}

export interface VideoDetails extends Video {
  chapters: Chapter[];
  resources: Resource[];
  related: Video[];
  /** The learning path this title belongs to, as an ordered list of episodes. */
  series?: { id: string; title: string; episodes: Video[] };
}

export interface Assignment { dueAt: string; assignedBy: string }

export interface RailDescriptor { id: string; title: string; type: RailType; exploreHref?: string }
export type RailType =
  | 'continue-watching' | 'recommended' | 'trending' | 'recent' | 'popular' | 'watchlist'
  | 'category' | 'required' | 'because-you-watched' | 'learning-paths';
export interface ContentRail extends RailDescriptor { videos: Video[] }

export interface Category { id: string; name: string; count: number; imageUrl: string; placeholder?: string }
export interface LearningPath { id: string; title: string; description: string; videos: Video[]; assignment?: Assignment }

export interface WatchProgress {
  videoId: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}
export type WatchHistory = Record<string, WatchProgress>;

/** Idempotent: servers keep the update with the highest (clientUpdatedAt, sequence) per video. */
export interface ProgressUpdate {
  updateId: string;
  sessionId: string;
  sequence: number;
  videoId: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  clientUpdatedAt: string;
  reason: 'interval' | 'pause' | 'seek' | 'ended' | 'hidden' | 'exit';
}

export type StreamFormat = 'hls' | 'dash' | 'progressive';
export interface CaptionTrack { id: string; label: string; language: string; url: string }
export interface TimelineThumbnail { startSeconds: number; url: string; x: number; y: number; width: number; height: number }
/** Returned by the server after checking entitlement. URLs are short-lived and must not be stored or logged. */
export interface PlaybackGrant {
  videoId: string;
  format: StreamFormat;
  manifestUrl: string;
  expiresAt: string;
  captions: CaptionTrack[];
  thumbnails: TimelineThumbnail[];
}

export interface PageResult<T> { items: T[]; total: number; nextCursor?: string }
export type SortOrder = 'recommended' | 'newest' | 'title' | 'shortest';
export interface CatalogQuery { category?: string; sort?: SortOrder; cursor?: string; limit?: number }

export interface UserPreferences {
  autoplayPreviews: boolean;
  autoplayNext: boolean;
  dataSaver: boolean;
  captionsLanguage: string | null;
  playbackRate: number;
  volume: number;
  likedIds: string[];
}

export interface TenantBranding { id: string; productName: string; accentColor: string; logoUrl?: string }
export interface FeatureFlags {
  hoverPreviews: boolean; heroAutoplay: boolean; learningPaths: boolean; pictureInPicture: boolean;
}
export interface Session {
  user: { id: string; name: string; email: string; initials: string; roles: string[] };
  tenant: TenantBranding;
  features: FeatureFlags;
  signOutUrl?: string;
}
export interface Notification { id: string; kind: 'assignment' | 'new' | 'expiring'; title: string; body: string; createdAt: string; read: boolean; videoId?: string }

export interface AuditEvent {
  type: 'playback.started' | 'playback.completed' | 'playback.denied' | 'playback.failed' | 'resource.opened' | 'watchlist.changed';
  videoId?: string;
  at: string;
  detail?: Record<string, string | number | boolean>;
}

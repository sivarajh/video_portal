import type {
  AuditEvent, CatalogQuery, Category, ContentRail, LearningPath, Notification, PageResult, PlaybackGrant, ProgressUpdate,
  RailDescriptor, Session, UserPreferences, Video, VideoDetails, WatchHistory, WatchProgress,
} from '@/models';

/**
 * Everything the UI may ask of a backend. UI code depends on these interfaces only.
 * Implementations: `services/http` (production) and `mocks` (local). The server decides what the
 * signed-in user may see and play; the client never filters for access.
 */
type Opt = { signal?: AbortSignal };

export interface SessionService {
  /** Resolves the SSO session. Rejects with ServiceError('unauthenticated') when there is none. */
  getSession(o?: Opt): Promise<Session>;
  getNotifications(o?: Opt): Promise<Notification[]>;
  markNotificationsRead(ids: string[]): Promise<void>;
}
export interface CatalogService {
  getVideos(q: CatalogQuery, o?: Opt): Promise<PageResult<Video>>;
  getVideosByIds(ids: string[], o?: Opt): Promise<Video[]>;
  getCategories(o?: Opt): Promise<Category[]>;
  getLearningPaths(o?: Opt): Promise<LearningPath[]>;
}
export interface FeaturedService { getFeatured(o?: Opt): Promise<Video[]> }
export interface RecommendationService {
  /** Ordered rails for the home page, without their videos. */
  getHomeRails(o?: Opt): Promise<RailDescriptor[]>;
  getRail(id: string, o?: Opt): Promise<ContentRail>;
}
export interface SearchService { search(query: string, o?: Opt): Promise<Video[]> }
export interface VideoDetailsService { getDetails(id: string, o?: Opt): Promise<VideoDetails> }
export interface WatchHistoryService {
  getHistory(o?: Opt): Promise<WatchHistory>;
  saveProgress(update: ProgressUpdate): Promise<WatchProgress>;
  /** Must survive page unload (sendBeacon / keepalive). Returns false when it could not be queued. */
  saveProgressOnExit(update: ProgressUpdate): boolean;
  remove(videoId: string): Promise<void>;
}
export interface WatchlistService {
  getWatchlist(o?: Opt): Promise<string[]>;
  add(videoId: string): Promise<void>;
  remove(videoId: string): Promise<void>;
}
export interface PlaybackAuthorizationService { authorize(videoId: string, o?: Opt): Promise<PlaybackGrant> }
export interface PreferencesService {
  getPreferences(o?: Opt): Promise<UserPreferences>;
  updatePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences>;
}
export interface TelemetryService { audit(event: AuditEvent): void }

export interface Services {
  session: SessionService;
  catalog: CatalogService;
  featured: FeaturedService;
  recommendations: RecommendationService;
  search: SearchService;
  details: VideoDetailsService;
  history: WatchHistoryService;
  watchlist: WatchlistService;
  playback: PlaybackAuthorizationService;
  preferences: PreferencesService;
  telemetry: TelemetryService;
}

export type ServiceErrorCode = 'unauthenticated' | 'forbidden' | 'not-found' | 'expired' | 'unavailable';
export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  constructor(code: ServiceErrorCode, message: string) {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
  }
}
export const isRetryable = (e: unknown) => !(e instanceof ServiceError) || e.code === 'unavailable';

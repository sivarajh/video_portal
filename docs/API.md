# API contracts

TypeScript is the source of truth: entities in `src/models/index.ts`, services in `src/services/contracts.ts`.
`src/services/http/index.ts` already calls the endpoints below. Set `VITE_API_MODE=http` and `VITE_API_BASE_URL` to use them.

Authentication is the existing SSO session cookie (`credentials: 'include'`). No token is held in JavaScript.
Errors map by status: 401 `unauthenticated`, 403 `forbidden`, 404 `not-found`, 410 `expired`, anything else `unavailable` (retried up to twice).

| Service | Request | Returns |
| --- | --- | --- |
| session | `GET /session` | `Session`: user, roles, tenant branding, feature flags |
| | `GET /notifications` | `Notification[]` |
| | `POST /notifications/read` `{ids}` | 204 |
| catalog | `GET /videos?category&sort&cursor&limit` | `PageResult<Video>` |
| | `GET /videos/batch?ids=a,b` | `Video[]`, in the order asked |
| | `GET /categories` | `Category[]` |
| | `GET /learning-paths` | `LearningPath[]` |
| featured | `GET /featured` | `Video[]` |
| recommendations | `GET /rails` | `RailDescriptor[]`, in display order |
| | `GET /rails/:id` | `ContentRail` |
| search | `GET /search?q` | `Video[]`, ranked, at most 48 (`config.search.maxResults`) |
| details | `GET /videos/:id` | `VideoDetails` |
| history | `GET /me/history` | `Record<videoId, WatchProgress>` |
| | `PUT /me/history/:id` `ProgressUpdate` | `WatchProgress` |
| | `POST /me/history/:id` `ProgressUpdate` | 204. Same handler as PUT; `sendBeacon` can only POST |
| | `DELETE /me/history/:id` | 204 |
| watchlist | `GET /me/watchlist` | `string[]`, oldest first |
| | `PUT` / `DELETE /me/watchlist/:id` | 204, idempotent |
| playback | `POST /videos/:id/playback-grants` | `PlaybackGrant` |
| preferences | `GET` / `PATCH /me/preferences` | `UserPreferences` |
| telemetry | `POST /audit-events` `{events}` | 204, batched every 5 s and on page hide |

## Rules the server must keep

- **Entitlement.** Filter every list by role and entitlement, and check again when granting playback. The client shows what it is given and never hides titles as a form of access control.
- **Playback grants.** `manifestUrl` is short-lived and signed, including its segments. The player asks for a new grant 60 s before `expiresAt` (or after two thirds of a shorter lifetime) and after network failures. Do not log grants.
- **Progress is idempotent.** Keep the update with the highest `(clientUpdatedAt, sequence)` per user and video, and ignore the rest. Repeats, late arrivals and several devices are then safe. If device clocks cannot be trusted, stamp on arrival and use `sessionId` + `sequence` within a session.
- **Completion.** The client reports `completed` using `config.progress`. For mandatory training, recompute it on the server before recording it.
- **Retention.** History, audit and preferences retention are server policies; the client keeps only unsent progress (`localStorage`, latest per title) and recent searches.

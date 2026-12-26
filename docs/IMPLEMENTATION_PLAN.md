# Implementation plan

## Repository findings

The repository was empty (no commits), so there are no conventions, APIs or business logic to preserve.
The brief's greenfield stack applies: React + TypeScript + Vite, CSS Modules, Motion, React Router,
TanStack Query, Zustand, Lucide, HTML5 video with hls.js / dash.js, Vitest + RTL, Playwright.

## Decisions

| Area | Decision | Why |
| --- | --- | --- |
| Data boundary | UI → hooks (`features/*`) → `services/contracts.ts` → `services/http` or `mocks` | Mocks are swapped by one env var; UI never imports a mock |
| Server state | TanStack Query | Caching, cancellation, optimistic updates and rollback |
| Shared UI state | Zustand (toasts, modal origin, audio, preferences mirror) | Small, no provider re-renders |
| Hover preview | One `PreviewPlaybackManager` state machine + one overlay in a portal | A single owner makes "only one preview" structural |
| Rails | Native scroll container + tweened paging | Native touch momentum and trackpad, controlled easing on arrows |
| Details modal | `?title=<id>` search param over any page | Back button, deep links and scroll position come for free |
| Player | Lazy route; `StreamEngine` adapters for HLS, DASH and progressive | dash.js / hls.js load only when their format is played |
| Motion | `styles/motion.ts` is the source; CSS variables are generated from it | One place to tune timings |
| Media | Shader-authored original footage, rendered by `scripts/media` | No third-party licences |

## Component hierarchy

```
Providers (query client, services, session)
└─ Router
   ├─ AppLayout
   │  ├─ Header (nav, SearchBar, NotificationMenu, ProfileMenu) / MobileTabBar
   │  ├─ Page: Home | Browse | Categories | MyList | ContinueWatching | LearningPaths | Search
   │  │  ├─ HeroBanner → HeroVideo, HeroActions
   │  │  └─ ContentRail → RailNavigation, VideoCard → ProgressBar
   │  ├─ VideoPreviewOverlay  (portal, single instance)
   │  ├─ VideoDetailsModal    (portal, single instance) → EpisodeList, RelatedVideos
   │  └─ Toaster
   └─ PlayerLayout
      └─ VideoPlayer → PlayerControls (Timeline, VolumeControl, menus), CaptionLayer, NextVideoOverlay
```

## Order of work

1. Media pipeline and tokens. 2. Contracts, mock services, HTTP services. 3. Shell and navigation.
4. Hero, rails, cards. 5. Preview manager and overlay. 6. Details modal. 7. Player and progress.
8. Search and pages. 9. Unit, integration and E2E tests. 10. Visual validation, performance, docs.

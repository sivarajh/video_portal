# Architecture

## Layers

```
pages / components      presentation; no fetch, no business rules
features/*              business logic and state per domain (hooks, managers)
services/contracts.ts   the only interface to a backend
services/http | mocks   interchangeable implementations, each its own chunk
services/playback       streaming engines (HLS, DASH, native) behind one interface
styles                  tokens.css, motion.ts, breakpoints.ts
```

`loadServices()` in `src/services/index.ts` is the single switch between mock and HTTP.

## Where state lives

| State | Owner |
| --- | --- |
| Server data, watchlist, history, preferences | TanStack Query |
| Current page, open title, search text, filters | URL |
| Toasts, preview audio, modal origin | Zustand (`store/ui.ts`) |
| Expanded preview and hero arbitration | `PreviewPlaybackManager` |
| Playback | `PlayerController` (state and time are separate stores) |

## Preview playback

```
IDLE → HOVER_PENDING → EXPANDING → PREVIEW_READY ⇄ PLAYING
  ↑         │              └────────────┴──────────┴→ COLLAPSING
  └─────────┴──────────────────────────────────────────────┘
```

Transitions are listed in one table, and an illegal one is ignored. The manager holds one session and one `<video>`, so two previews cannot exist.
A card waiting its turn is held separately as `pending`, so moving to a neighbour neither restarts its delay nor interrupts the closing card.
Media gets a `src` only after expansion; closing removes it and calls `load()`, which frees the decoder and stops the download.
The hero registers `suspend` / `resume`. Previews, and any `hold()` (the details modal), suspend it.

The overlay is laid out once at its final size and animated with `transform` and `clip-path` only. It starts exactly over the card, and collapse starts from the current pose, so interrupting it does not jump.
It is positioned in document coordinates, so it stays with its card during page scroll.

### From preview to player

Play on a tile, or in the details view, carries on from the second the preview reached. `usePlay` passes that position in navigation state, and saved progress takes priority over it.
The frame on screen grows into the player (`features/preview/bridge.ts`) and stays until the stream shows its own picture. The player's code and title details are fetched while the preview plays; authorisation still waits for Play.
This needs `previewStartSeconds` on the title: where the clip begins. Without it, for trailers and montages, playback starts at the beginning.

## Rails

The scroll container is native, so touch momentum and trackpads behave as users expect. Arrows run one `scrollLeft` tween, because browsers do not allow a custom curve or duration for `scrollTo`.
Another press retargets that tween. A touch or wheel event cancels it.

## Details modal

Open state is `?title=<id>`. The dialog grows from the card's rectangle and returns to wherever that card is on close, falling back to scale and fade when it is off screen.
Moving between titles inside the modal replaces history, so one Back always closes it.

## Player

`PlayerController` authorises, picks an engine, renews grants and recovers. Network failure asks for a fresh grant twice with backoff before showing an error; a denied title is never retried.
`ProgressTracker` decides when to save. Failed saves go to an outbox holding the newest update per title, sent on the next start or when the network returns.

## Extending

- **Tenant branding and flags** come with `GET /session` and are applied in `app/Providers.tsx`.
- **New rail:** return it from `GET /rails`. No client change is needed unless it needs a new card variant.
- **Timings:** change `styles/motion.ts`. CSS variables are generated from it.
- **New stream format:** implement `StreamEngine` and add it to `createEngine`.

## Dependencies

| Package | Use | Licence |
| --- | --- | --- |
| react, react-dom, react-router | UI and routing | MIT |
| @tanstack/react-query, zustand | state | MIT |
| motion | exit transitions and preview animation | MIT |
| lucide-react | icons | ISC |
| hls.js / dashjs | streaming, loaded on first use | Apache-2.0 / BSD-3-Clause |
| @fontsource Inter, Bebas Neue, Instrument Serif | self-hosted fonts | OFL-1.1 |

Nothing is loaded from a third-party host at runtime.

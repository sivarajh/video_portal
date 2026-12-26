# Kinora

An internal video portal: a cinematic home page, hover previews, a full player, and learning paths with required training.
All artwork, footage and sound were generated for this project (`scripts/media`). No third-party media is used.

![Home](docs/screenshots/desktop-home.jpg)

| Hover preview | Details | Player |
| --- | --- | --- |
| ![](docs/screenshots/desktop-preview-center.jpg) | ![](docs/screenshots/desktop-details.jpg) | ![](docs/screenshots/desktop-player.jpg) |

More sizes are in `docs/screenshots`.

## Run it

Needs Node 22.22 or later.

```bash
npm ci
```

```bash
npm run dev
```

Open http://127.0.0.1:5173. It starts on mock services, so no backend or credentials are needed.

| Command | Does |
| --- | --- |
| `npm run build` / `npm run preview` | Production build, served on port 4173 |
| `npm test` | Unit and component tests |
| `npm run e2e` | Playwright, against the production build. First run needs `npx playwright install chromium` |
| `npm run perf`, `npm run screenshots` | Measure or capture a running `npm run preview` |
| `npm run media:generate` | Rebuild media. Needs ffmpeg; the output is committed, so this is rarely needed |

Settings are in `.env.example`. `VITE_API_MODE=http` switches to the real API.

To see failure states, set `localStorage['kinora.mock.settings']`, for example `{"latency":2000}` or `{"fail":["watchlist.add"]}`, and reload.

## Where things are

- [Architecture](docs/ARCHITECTURE.md): layers, state, preview and player design, dependencies
- [API contracts](docs/API.md): endpoints and rules the server must keep
- [Status](docs/STATUS.md): measurements, what was and was not verified, limitations, backend work left
- [Audit](docs/AUDIT.md): visual and interaction review, with before and after results
- Design tokens: `src/styles/tokens.css`. Animation timings: `src/styles/motion.ts`. Product settings: `src/app/config.ts`
- Mock data and services: `src/mocks`

## Keyboard

Cards: arrows move along a rail, Down enters the preview, Enter opens, Escape closes.
Player: Space or K play, 0-9 jump to that tenth, < and > speed, J/L or arrows seek 10 s, Up/Down volume, M mute, F full screen, C captions, N/P next and previous, I picture in picture, Esc back.

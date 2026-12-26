# Status

## Measurements

Production build in headless Chromium on a 4-core Linux container without a GPU, mock services, `npm run perf`.
These are lab results; confirm them on managed devices and the corporate network.

| Measure | Target | Result |
| --- | --- | --- |
| LCP, 10 Mbps and 4x slower CPU (4 runs of the script, each a median of 3) | ≤ 2.5 s | 1.60 to 1.84 s |
| LCP, unthrottled (4 single runs) | ≤ 2.5 s | 0.29 to 0.76 s |
| CLS, load and scroll | ≤ 0.1 | 0.0003 |
| Slowest interaction in a scripted session, unthrottled | INP ≤ 200 ms | 120 to 144 ms |
| Frames over 34 ms while paging a rail | none | 0 of 83 |
| Frames over 34 ms across 5 preview open/close cycles | none | 0 of 350 |
| Heap after 5, then 20 previews | flat | 7.8 MB, 8.2 MB |
| DOM nodes after 5, then 20 previews | flat | 1858, 1858 |

The page transfers 676 KB on that load, counting media fetched while scrolling. hls.js (180 KB gzip) and dash.js (241 KB gzip) load on demand: hls.js when a preview plays or a title needs it, dash.js only when a title needs it.

**5,000 titles in Browse.** Wheel-scrolling hard for about 15 s loaded 3,066 cards. 68 of 962 frames took over 34 ms, the longest 133 ms, and the heap reached 38 MB.
Off-screen cards skip rendering (`content-visibility`) but stay in the DOM. Virtualise the grid if people really scroll thousands of titles.

## Verified

- 72 unit and component tests, and 42 Playwright tests covering all 14 requested scenarios.
- Layout with no sideways overflow at all eight requested viewports, plus screenshots reviewed by eye.
- No axe WCAG A/AA violations on nine pages and the open preview. No console errors in any E2E test.
- HLS and MPEG-DASH playback, quality switching, resume, and renewal of an expiring URL mid-playback.

## Not verified

- Safari, iOS, Firefox and Edge. Only Chromium was available. Native HLS on Safari is implemented but has never run.
- Physical devices, real touch hardware, and use with a screen reader. axe cannot find every accessibility problem.
- Picture in picture and full screen, which headless Chromium does not exercise properly.
- `services/http` against a real server. It is type-checked only.
- Long playback sessions, and real network loss during playback.

## Limitations

- Each title opens on its own footage for 6.4 s, then all titles share 16 generated scenes with ambient sound and placeholder captions, so nobody speaks.
- Mock access checks and signed URLs show the flow. They run in the browser and protect nothing.
- Mock data, including history, lives in this browser's `localStorage`.
- Renewing a playback URL reloads the stream at the same position, which can cause a brief pause.
- Required training does not block skipping ahead. Decide whether policy needs that, then enforce it on the server.
- DRM is not included.
- Search returns the best 48 matches without paging.

## Backend work left

1. Implement [the API](API.md) behind existing SSO, on the same origin or with credentialed CORS.
2. Filter by role on the server, and authorise every playback grant there.
3. Sign manifests and segments, with short expiry. If the CDN signs by cookie or header, adapt `services/playback`.
4. Store progress idempotently, and confirm required-training completion on the server.
5. Feed audit events to the existing audit store, with an agreed retention period.
6. Supply real renditions, captions, thumbnail sprites and short preview clips. Send `previewStartSeconds` when a clip is cut from the title, so Play can continue from it.
7. Set a content security policy. Playback needs `worker-src blob:` and `media-src blob:`, plus the CDN in `connect-src`.
8. Clear the dependencies listed in [Architecture](ARCHITECTURE.md) with your open-source review.

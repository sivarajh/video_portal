# Visual and interaction audit

Before and after, both production builds in headless Chromium with mock services. Timings are medians of 3 unless noted.

| Area | Before | After |
| --- | --- | --- |
| Second carousel click mid-scroll | Speed fell from 72 px/frame to 0, then restarted | Keeps its speed (84, 85, 84 px/frame) and lands exactly |
| Closing the details view while it opens | Jumped from about 680 px to 960 px wide, then shrank | Shrinks from its current size |
| Browser Back to a scrolled page | Returned to the top | Returns to the same position |
| Slow scroll with the pointer resting on the page | Opened 4 previews | Opens none until the page is still |
| Hero title after switching slides | Did not settle: its offset was `NaNpx` | Settles above the buttons on every title |
| Hero slide change | Old picture cut out | Pictures crossfade over 700 ms |
| Hero details during playback | Shrank with the title to about 10 px | Stay full size |
| Preview in a 390 px window | 245 px wide, controls clipped | At least 300 px, everything fits |
| Dune artwork (5 titles, including the Heat hero) | Bright holes along the ridges | Ridges are solid |
| Loading placeholders | Heavy blocks flashing together | Shaped like the content, with one staggered sweep; rails fade in |
| Categories at 1200 px and wider | 3 columns with a gap in the last row | 4 by 2 |
| Changing page for the first time | Blank until the code arrived | Page code is fetched ahead, except with data saver on |
| Play to stream | 869 ms | about 750 ms |
| Hover to moving picture | 798 ms, of which 700 ms is the specified delay and expansion | about 775 ms |
| LCP, 10 Mbps and 4x slower CPU (median of 7, alternating builds) | 1.78 s | 1.69 s, within noise |

Every timing in the original specification is unchanged. A carousel press that interrupts another still takes 500 ms, but follows a curve that starts at the current speed.

Checked and left alone: layout stability, rail spacing and card counts, preview movement between neighbouring cards, focus outlines and tab order, and the return from the player.

Comparison images, before on the left: [hero](screenshots/audit/hero-artwork-and-title.jpg), [loading](screenshots/audit/loading.jpg), [categories](screenshots/audit/categories.jpg).
The open limitations are in [STATUS.md](STATUS.md).

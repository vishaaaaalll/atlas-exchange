# Delivery checkpoint · 26 December 2026

Baseline checks before publication. No credentials included. The Pages workflow targets the Atlas Exchange Worker by default and allows a VITE_WS_URL override.

## Completed checks

- Clean npm ci, TypeScript check, Vite production build and Cloudflare Wrangler deploy dry run with the static asset and Room bindings. A nonfatal bundler warning concerns the Lucide use-client directive in the client-only bundle.
- Nine Node tests passed. Two suites simulated complete computer games with every table size from two through six, both 20-round and elimination matches. Other checks exercise controlled dice, travel, salary, card destinations and payments, rent, jail, triple doubles, transaction rejection, auction bidding, offers, counters, houses, hotels, sale, mortgage, release, debt rescue and final rankings.
- Before balancing, long computer games could accumulate money indefinitely. Added rising dues in elimination mode and reran all five table sizes. In the final recorded engine run they ended in 116, 178, 225, 300 and 360 regular turns respectively. Random results vary.
- Live WebSocket integration using the local Cloudflare runtime tested guest projection, out-of-turn rejection, back-to-back duplicate requests at the same revision, host migration, rejection of late joins and reconnection using the original seat secret.
- Two independent Chromium processes used desktop 1440×940 and touch-emulated 390×844 views. Created a room, joined via invitation, readied, rolled, bought an available city, refreshed with ownership preserved, passed play, rolled by touch and inspected a deed. Repeated the two-browser flow with the production bundle and local Worker assets. Reviewed desktop, portrait and landscape screenshots.
- Standalone practice opened with networking disabled on a landscape 844×390 emulated touch viewport. Verified roll, leave and resume after fixing an empty-state exception.
- The execution environment required local loopback binding and a temporary Node adapter for unavailable network-interface enumeration. Browser tests used Chromium 158 from @sparticuz/chromium with Python Playwright. Neither workaround is needed on an ordinary laptop.

## Remaining validation

No physical phone, Safari, cross-internet latency test, production deployment, multi-day alarm observation, load test or external security review. Browser checks cover interactive turns and recovery. Complete matches were run at the engine layer. Native page zoom is enabled. Tiny city labels are best inspected by tapping a tile or expanding the board. Compare against a readable physical leaflet before offering an edition-specific rules preset.

## Full-board update

The revised engine passed 11 tests covering all 22 printed dice outcomes, multi-player collection and debt settlement, salaries, auctions, rent, trades, development, liquidation and complete games with 2–6 seats. Chromium tests on a local Worker verified the desktop and touch layouts, lobby messages, bidirectional simulated microphones, mute status, guest readiness, host start, purchase, refresh and mobile turn. These checks used synthetic audio and do not measure sound quality on a physical device.

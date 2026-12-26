# Evidence and design decisions · 26 December 2026

## Identification

The user photo shows the JMD Creation listing below a separate Little Berry advertisement. The pictured box reads International Business. The deep-blue board has a square perimeter of illustrated destinations, coloured bands, printed tables in the middle, a folded rule leaflet, small building pieces, bright pawns, dice, banknotes and separate cards. The globe dominates the packaging. The small print in the photo cannot support a literal transcription. The centre in this adaptation moves the globe onto the board and puts the rules in an accessible panel.

[Matching JMD Creation retail family](https://www.flipkart.com/jmd-creation-international-business-money-assets-board-game/p/itmfd453524f74ff) and [another JMD listing](https://www.flipkart.com/jmd-creation-goal-ug-international-business-board-game-kids-toys-games-bonanza-game-money-party-fun-games-accessories/p/itmb8909d451d3fa) are leads, not proof of the precise SKU. The second description lists six pawns, two dice, 24 houses, 26 property cards, four passports and four credit cards plus money and rules in English and Hindi. Counting components does not determine supported player counts, payout schedules or what those cards do.

[Ekta comparison](https://boardgames.in/games/ekta-international-business) and [Toys Box comparison](https://www.toysbox.co.in/products.php?action=view_product&prod_code=786%2F308) show why it is unsafe to combine identically titled editions. [Gameplay tutorial](https://www.youtube.com/watch?v=7kHQDrS7taY) and [second demonstration](https://www.youtube.com/watch?v=ehoGNdkDorA) surfaced in video searches. Only the listings were available for assessment. No frame-by-frame match, unboxing tied to this SKU or readable publisher rulebook was verified. No specific departure from Monopoly can be attributed reliably to this JMD print.

## Revised edition from the second supplied photo

The later full-resolution 1586 × 992 board supersedes the initial box reference. The board is rendered from the supplied WebP, with 36 interactive areas aligned to its unequal rectangular spaces. Use atlas.mjs for the full order, printed dollar figures and dice tables. Special transfers follow the total of the landing roll. UNO 9 charges $50 per house or $100 per hotel. A surrendered passport remains marked, without imposing an unprinted penalty. A direct UNO 8 transfer does not earn a lap payout.

Assumed prices in dollars are Mexico 3000, USA 5000, Japan 4500, Italy 3500, Brazil 3000, Switzerland 4500, Airways 8500, Germany 4000, Canada 4000, Egypt 3000 and Iran 3000. These eleven prices are missing from the image. The other fifteen are legible. A property marked HOUSE PRICE uses one of these substitutes. The physical deed backs and leaflet are still unavailable. All rent and development schedules, groups, starting balances, duties, auctions, lap conventions for direct transfers, jail release, treatment of insolvency, timers and victory rules are house rules. The first version's city route and random decks are retired.

## Assets

The full board photograph was provided by the requester for this adaptation. No third-party reuse licence is claimed. The reusable [Taj Mahal photograph by Simon Steinberger, CC0](https://commons.wikimedia.org/wiki/File:Taj-Mahal_CC0.jpg) was considered during earlier research. Sound feedback uses synthesized oscillator tones. Font and package notices are in public/NOTICE.txt.

## Infrastructure comparison

[Supabase Realtime limits](https://supabase.com/docs/guides/realtime/limits) and [billing](https://supabase.com/docs/guides/realtime/pricing) describe Free quotas including two million messages per month. Fanout matters with full snapshots. [Cloudflare Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) lists 100,000 requests and 13,000 GB-seconds per day, with SQLite limits including five million rows read and 100,000 written daily. Incoming WebSocket messages count at 20 to 1 for request billing. Worker and storage limits also apply. Limits are shared, may change and are not a performance guarantee. Free limits can interrupt service. Check the dashboard before launch. A single room coordinator can serialize decisions and retain private deck order without giving browsers any database role.

See [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), [migrations](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) and [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

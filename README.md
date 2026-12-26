# Atlas Exchange · International Business

[Play International Business](https://vishaaaaalll.github.io/atlas-exchange/) with two to six players. Review RESEARCH.md before treating any rule as a physical-edition rule.

## Play immediately

Build with npm run offline and open AtlasPractice.html in Chrome or Edge on a computer, enter a name, select a pawn and choose Practice. The companion HTML is self-contained. It runs a 20-round computer match, including auctions and trades, without a server. Open it in a browser that allows local storage and JavaScript. Preview panes and some phone file viewers block scripts. Leaving preserves one practice save in that browser. Starting another practice game replaces it.

## Fastest route to internet multiplayer

Use **one** deployment option. No paid subscriptions or registry tokens are needed by the source. Sign into an existing Cloudflare Workers Free account. If asked to upgrade or provide billing details, stop and check account eligibility. Use Node.js 24 and npm. Extract the ZIP and open a terminal in the folder with package.json.

```sh
npm ci
npm test
npx wrangler login
npm run publish-game
```

The final command builds the front end and deploys both static assets and the room Worker under a single workers.dev address. On first use you may need to choose a workers.dev subdomain in the dashboard. If the worker name already exists in your account, choose a fresh name in wrangler.toml before publishing. Save the printed HTTPS URL. Use that URL on each device. The Worker checks the same origin for this mode. A dry run is available with `npm run publish-game -- --dry-run`. Do not alternate deployments under the same Worker name without understanding that the API-only option removes the static site binding.

## GitHub Pages plus separate multiplayer backend

1. Install Git, Node 24 and npm. Create a new empty GitHub repository called atlas-exchange. Choose a public repo for free Pages if comfortable publishing the code and assets. For private use, check Pages eligibility first or keep the repository private and use the one-account deployment above. Do not upload room saves.
2. Under Settings → Pages choose GitHub Actions as the publishing source. Note the site origin, normally https://YOUR-USERNAME.github.io without the repository path.
3. From the extracted directory run the following with the actual origin. Wrangler handles authentication locally. Its v1 migration creates the SQLite-backed Room namespace. No separate SQL service is required.
```sh
npm ci
npm run check
npm test
npx wrangler login
npm run deploy -- --var ORIGIN:https://YOUR-USERNAME.github.io
```
4. Copy the resulting workers.dev URL and change https to wss. In GitHub Settings → Secrets and variables → Actions → Variables create a repository variable called VITE_WS_URL. Use a value like `wss://atlas-exchange.YOUR-SUBDOMAIN.workers.dev` without a trailing slash. This value is public. Never use a credential here.
5. In the project root, substitute the real GitHub username. The archive includes hidden files, especially .github/workflows/pages.yml.
```sh
git init -b main
git add .
git commit -m "Launch Atlas Exchange"
git remote add origin https://github.com/YOUR-USERNAME/atlas-exchange.git
git push -u origin main
```
6. Open Actions → Publish Atlas. When it succeeds use the deployment URL in the job summary, normally https://YOUR-USERNAME.github.io/atlas-exchange/. Rerun the workflow after changing variables. Repeat the Worker deploy command with the origin for backend changes. Avoid deploying incompatible client and server changes while games are active.

## Start and reconnect

Create room, copy the invite beside the room code, share privately and have guests choose unused names and pawns. Guests select Ready up. The host can add computers, remove lobby seats, switch auctions, set a timer and choose match length before starting. After start no new seats are available. Reopen the invite in the same browser profile and origin to return. Clearing site data loses the guest key. Anyone with the code can join an open lobby. Room credentials are per browser, so use separate profiles for testing. If a seat disconnects the host role moves to a connected human. After 60 seconds the server permits a computer move on behalf of an offline seat. Return to take control again. With no connected clients the room pauses until someone returns. A room expires after seven days without activity. The optional timer applies to each decision, with automatic moves triggered by a connected client and checked against server time. It is not an independent scheduler for empty rooms.

## Room voice and messages

Create a room, share the invite link or the eight-character code and wait for friends to ready up. The host starts play. Text chat is available before and during play. Each participant must separately tap Join voice and allow mic access. Mute stops sending and keeps playback on. The red phone icon leaves the call. Use a secure browser tab and headphones. Voice is opt-in after each reconnection. The room server relays audio without storing it. The relay is protected by WSS, not end-to-end encryption. Voice traffic consumes Worker quota. Each active microphone sends about 10 frames per second at 32 KB/s, forwarded once per other listening socket.

## Rules and controls

- From Start, roll two dice and move clockwise. Collect $1,500 per lap. Doubles repeat after End turn. Three consecutive doubles send you to jail. Pay $500 or roll doubles to leave. A third miss costs $500 and ends the turn. Visiting is free.
- With $15,000 starting cash, buy open countries, transport or utility deeds or decline. Auctions start at $100, increase by at least $100 and end when only the high bidder remains. If nobody bids, the bank retains the city.
- Tap a property for its deed, rent steps and set. Unmortgaged complete sets double undeveloped rent. Build evenly for four houses and then a hotel. Sell from the highest level at half cost. Buildings must be cleared from the whole group before mortgage or transfer. Mortgages pay 50% and cost 55% to release. M marks a mortgage.
- The active player may trade on roll and end steps. Positive cash is paid to the other party and negative cash requests payment. Both parties see offers. An accepted deal is atomic. Bots accept favourable deals only. The log shows the amount from the proposer's perspective.
- Travelling Duty and Custom Duty cost $1,200 each. Resort and Party House are rest stops on ordinary landings. For UNO and Chance use the dice sum that landed you on the space, without drawing or rerolling. Tap those spaces for the printed schedule. UNO 7 marks your passport submitted. UNO 8 goes directly to Party House and collects $200 from each opponent. Chance 7 collects $100 per owned deed from each opponent. If this pushes a player below zero they resolve debt before play resumes. Rent is credited in full, with the bank covering uncollectable losses. A debtor must liquidate available assets or declare bankruptcy if recovery is impossible. Eliminated assets revert to the bank.
- Unlimited matches add $50 dues at the beginning of each regular turn in table round 26, rising by $50 each round. A table round is the initial seat count in regular turns. Doubles are part of the same turn. Last solvent player wins. Short matches use 10 or 20 rounds without dues. Solvent seats rank by cash plus deed value less mortgage principal plus building cost, ties by seat order. Eliminations rank in reverse order.
- Use native pinch zoom, the expand control and tap-to-inspect on small screens. Use the sound button to mute. Chat supports reactions. The activity panel retains 120 recent events and chat retains 50 messages.

## Local development and checks

Run npm ci, then `npm run server` in one terminal and `npm run dev` in another. Open http://localhost:5173. For LAN testing use `npm run server -- --ip 0.0.0.0` on a trusted private network only and visit http://YOUR-LAN-IP:5173. Production should use HTTPS and WSS. See .env.example. Production builds without VITE_WS_URL intentionally expose practice only.

- `npm run check` checks TypeScript. `npm test` exercises game logic and full simulations. `node tests/socket.mjs` uses a running local Worker, without an ORIGIN restriction.
- Install Python Playwright with `python -m pip install playwright` and `python -m playwright install chromium`. Run `python tests/browser.py` against both local servers. The screenshot destinations use /tmp on Linux. Set CHROMIUM for an alternate browser binary. Run `npm run offline` with VITE_WS_URL unset to rebuild the standalone HTML, then `python tests/offline.py`.
- atlas.mjs contains data, engine.mjs the move reducer, worker.mjs the access policy and persistence, client.ts the network adapter, Board.tsx the board and main.tsx the panels. Keep secrets in local Wrangler auth or the provider secret store. See SECURITY.md and TESTING.md.

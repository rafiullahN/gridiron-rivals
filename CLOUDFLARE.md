# Gridiron Rivals for Cloudflare

Use Workers Builds for this branch. It serves the game and all room endpoints at one address. The original Render deployment can keep using main.

1. In Workers & Pages, open your existing Hello World Worker. Under Settings → Build, connect the GitHub repository. Choose the cloudflare branch as production. Leave the root at the repository root. Disable builds for other branches.
2. Set the build command to `node prepare.cjs YOUR-WORKER-NAME`. Replace YOUR-WORKER-NAME with the exact Worker name only, without the domain. Example for a Worker called turf-bowl: `node prepare.cjs turf-bowl`.
3. Set the deploy command to `npx wrangler@4 deploy`. Save and run the build. The configuration creates the LEAGUE binding and the League SQLite class on first deployment. No API keys belong in the code.
4. Open the Worker URL. The old Pages URL still points at the static build. Check /rooms on the Worker URL. An empty list [] is normal when no rooms are open.
5. Create a room on one device. Open the same Worker address on another device and join the four-digit code. Choose separate teams and ready both players.

## Optional local workflow

Use Node 22 or newer. From the repository root run:

    node room-test.mjs
    node prepare.cjs YOUR-WORKER-NAME
    npx wrangler@4 dev

For a live test of your own deployed Worker run `node room-test.mjs https://YOUR-WORKER-URL`. This opens a temporary public room, joins it and closes it. Test before sharing the address.

The classroom lobby runs a 60 Hz simulation with up to 30 snapshots per second, capped at 16 rooms. Room state is temporary and can reset on redeploy or runtime restart. HTTP polling consumes requests faster than WebSockets. Monitor account usage. No change to the existing match rules or name-based ratings.

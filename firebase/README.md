# Gridiron Rivals — Firebase multiplayer
This directory is a separate Firebase version of the original game. The Render version is unchanged.

The room creator runs the simulation. Firebase Realtime Database stores the open-room directory, guest input events and the guest's game snapshots. The local two-player mode is unchanged. Anonymous Firebase authentication separates individual browser sessions. Four-digit room codes are for casual games, not competitive or private authentication. The directory contains only room metadata, no personal names. Each room's match data is readable only by its participants; only the host writes simulation frames. The host is trusted and must keep their tab open. Rooms close on disconnect, or after two hours.

## Build and deploy
Install dependencies with `npm ci`. Run `npm run build`, then deploy with `npx -y firebase-tools@latest deploy --project apclass-a2d6d --only hosting,database,auth`. The JSON web configuration contains public Firebase SDK identifiers only. No account credentials or tokens are stored here. Use the Firebase project's standard free plan. Do not upgrade billing without the account owner's authorization.

## Tests
- `npm test`: isolated host simulation.
- `npx -y firebase-tools@14 emulators:exec --only database,auth --project demo-gridiron 'sh emulator-test.sh'`: two simulated players, syntax and access-rule checks. This older CLI version is used for the local Java 21 emulator only.
- `node smoke-live.mjs`: brief authenticated room test against the configured live database. The test closes the room afterward.

Use the game only on devices and networks where it is approved.

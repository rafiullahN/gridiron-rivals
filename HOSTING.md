# Gridiron Rivals • Online

Two players, two browser tabs or two Chromebooks. The server needs Node.js 22 or newer. Players only need the website. This is a small classroom project with public rooms. Keep it on an approved, limited-access host. There are no accounts or private room passwords.

## Try it on one computer

1. Unzip the folder. Open a terminal in the folder that contains package.json.
2. Run `npm install`, then `npm start`.
3. Open http://localhost:3000 in two tabs. Leave the terminal running. Press Ctrl+C to stop it.
4. In the first tab, click **Online multiplayer** and **Create Room**. In the other, click **Online multiplayer** and select the four-digit room or enter its number. Select different teams, then both click **Ready**.
5. For the automated checks, run `npm test` after installation. The tests start their own temporary server.

The existing team-select screen still starts a local game. For local-only play you can open index.html next to online.js without running a server. Localhost on a friend's Chromebook points to their own device.

## Put it on one website for both Chromebooks

Use a school-approved Node.js web service. A static HTML host alone cannot run the match server. One example is [Render Web Services](https://render.com/docs/web-services).

1. Put the contents of this folder in a repository you control using an approved development environment. Keep package.json in the repository root or select this folder as the service root.
2. In Render, create a **Web Service**, connect that repository, and select Node. Set the build command to `npm install` and the start command to `npm start`. Use one running instance in a nearby region. Review access and cost before deploying.
3. Share the generated HTTPS website address with your friend. Both players need the same address. No extra port or software is needed on either Chromebook.
4. Check that the lobby reports a connection on each device. Try a kickoff and a pass before the class demonstration.

The server uses the host's PORT, with 3000 as the local default. Rooms live in memory and disappear on restart, redeployment or sleep. Multiple independent instances would split the room list. This package has no database, analytics or external media requests. The hosting provider may keep request logs.

## Play

- Online, either player can use **WASD** or **arrows** for picks and movement, **G/L** to snap, pass, kick, jump, stiff-arm or dive, **Q/P** to switch defender and **H** or **/** to sprint. Change targets with up/down. Local controls stay separate.
- Offense chooses first. Defense then gets its own four cards. The offense snaps once both have selected. A held direction may choose a play automatically. The diagrams mirror with the direction of attack.
- Use your top corner on the starting screen before pressing Ready. Names lock during play. Blank restores the selected team's name. Only the name changes. Do not enter personal details.
- Escape pauses the match for both players. Both click Resume. At halftime both click Start second half. Teams switch ends and the team without possession kicks. Online halves use the two-minute default. A tied game continues for one 60-second overtime period. If still tied, the game ends in a draw.
- A room number is public, not a password. Anyone with access to the site can join an open room. A full room disappears from the list. Leave through Pause. Closing a tab can leave its room reserved for up to 30 seconds.

## Network notes

The server decides the clock, collisions, catches, random outcomes and scores at 60 simulation steps per second. It sends up to 30 snapshots per second. Clients smooth positions between updates. A player's inputs are tied to a random seat token. Play selections and routes are omitted from the opponent's snapshots.

The page tries a same-site secure WebSocket on HTTPS and falls back to same-site HTTP long polling over HTTPS. Polling may be slower. Brief connection loss can pause the match and the open tab retries. Refreshing the page loses the seat. If both transports are unavailable, ask school IT whether the approved host permits real-time traffic. Local play remains available. Another game working on the network does not establish permission or compatibility for this host.

References include [WebSockets on Render](https://render.com/docs/websocket), [transport design](https://socket.io/docs/v4/how-it-works/) and [ws](https://github.com/websockets/ws). The implementation uses ws and native fetch.

## Files

- index.html contains the original local simulation, field, animation and menu code.
- online.js handles names, rooms, input and snapshot rendering.
- engine.js contains the server copy of the rules. Keep future gameplay edits in sync with index.html.
- server.js manages rooms, seat ownership, network connections and timeouts.
- test.js runs match and network tests.

# NEON RELAY Worldwide Multiplayer

## Run locally
Requires Node.js 18+. Run `npm install`, then `npm start`, then open http://localhost:3000. Open two browser tabs to test multiplayer.

## Deploy
Push these files to GitHub, then create a Render Web Service using Build Command `npm install` and Start Command `npm start`. Choose a free instance if available. Render free services may sleep when idle. The leaderboard is in memory and resets when the server restarts.

## Notes
This starter uses Socket.IO for live room-based movement. It is not yet a persistent global leaderboard, secured private-room system, mobile touch-control version, or YouTube Live Chat integration. Three.js is loaded from a CDN, so internet is required.

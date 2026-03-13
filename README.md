# Kabaddi Live Scoreboard (React + Vite frontend, Express + Postgres backend)

Features:
- Room system (create/join by Room ID).
- Mobile-friendly Admin panel to set team names, add/subtract scores (+1, +1.5, -1), swap sides, set match type, toggle visibility.
- OBS-ready Overlay (1920×1080, transparent) with SSE real-time updates.
- Tech: React + Vite, Express, PostgreSQL, Drizzle ORM.

Quick start (local):

1. Start PostgreSQL
   - Default connection string used by the server: postgres://postgres:postgres@localhost:5432/kabaddi
   - Adjust `DATABASE_URL` env var if needed.

2. Server
   - cd server
   - npm install
   - npm run dev
   - Server runs on http://localhost:4000

   The server will create the `rooms` table automatically (see src/server.ts ensureSchema).

3. Client
   - cd client
   - npm install
   - npm run dev
   - Client runs on http://localhost:5173

4. Workflow
   - Open http://localhost:5173
   - Create a room (or paste an ID)
   - Open Admin (mobile friendly) at /admin/:roomId and control the match
   - Open Overlay at /overlay/:roomId — add this to OBS as a Browser Source with width=1920 height=1080 and Transparent background checked.

Notes:
- SSE endpoint: GET /api/rooms/:id/stream
- Admin actions: POST /api/rooms/:id/action with body { type, payload }
- This is a minimal reference implementation; add authentication and production hardening as needed.
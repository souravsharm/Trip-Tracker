# Deploy and troubleshoot Trip Tracker on Render

For an existing service, preserve DATABASE_URL and the existing database. Do not reseed or delete user data. Back up before any manual schema change. Only initialize a new database with setup.sql.

- Runtime: Node 22.x (package.json engines; check for a conflicting NODE_VERSION override).
- Build: npm install --no-audit --no-fund && npm run check && npm test
- Start: npm start
- Environment: DATABASE_URL from your PostgreSQL provider (include its recommended TLS parameters), NODE_ENV=production.
- Health check path: /healthz (process liveness). Check /readyz separately for database connectivity; a database outage should not force repeated app restarts.

Deploy the tested main branch. Verify the logs show the listener starting, /healthz and /readyz return HTTP 200, and the dashboard loads. Create a disposable demo member and check add, duplicate add, switch, remove, and reload. If the database is down, requests return HTTP 503 and later requests can recover when connectivity returns. Missing DATABASE_URL is an intentional startup failure; check the environment rather than silencing alerts. Render free instances can still sleep and Neon may still have availability or quota limits. A public demo is shared, not authenticated. Do not use it for private records.

If failures recur, inspect the Render Logs and Events for the precise stack trace or exit reason; do not publish credentials. Check the database's current status and connection string, memory limits, runtime version and deployment settings. Roll back to the previous known-good deploy if necessary.

# Trip Tracker

A shared travel dashboard for tracking visited countries and territories for multiple members. Built with Node.js, Express, PostgreSQL, EJS and an SVG world map.

[Live demo](https://trip-tracker-rydl.onrender.com/)

## Features

- Browser-specific member selection and personalized map colors.
- 247 bundled destinations, searchable by country name, code or common alias; ambiguous input prompts for clarification.
- Duplicate-safe additions, per-member removal and a visited destination list. Small territories without an SVG shape still appear in the list.
- PostgreSQL pooling, bounded timeouts, graceful shutdown, liveness and readiness endpoints.

## Run locally

Use Node.js 22 and a PostgreSQL database. For a **new empty database only**, initialize the tables with `psql "$DATABASE_URL" -f setup.sql`. Existing installations with the users and visited_countries tables need no data migration. Copy `.env.example` to `.env` and set the connection URL (keep it private). Then run:

```sh
npm install
npm test
npm start
```

Open http://localhost:3000. See [deployment notes](DEPLOYMENT_GUIDE.md).

## Data and privacy

This is a public shared demo: member selection is not authentication, and anyone with access can edit shared profiles' visits. Do not store private travel data or expose a personal database to the public. An authenticated multi-tenant implementation would require a separate authorization design. The previous global deletion route is disabled. The bundled catalog does not require the old countries database table or a restricted seed.

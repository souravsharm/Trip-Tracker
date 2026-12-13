import express from 'express';
import { fileURLToPath } from 'node:url';
import { catalog, findCountry } from './catalog.js';

const colors = new Set(['red','green','yellow','olive','orange','teal','indigo','blue','violet','purple','pink','powderblue']);
const safeColor = value => colors.has(value) ? value : 'teal';
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const selected = req => Number((req.headers.cookie || '').match(/(?:^|;\s*)trip_member=(\d+)(?:;|$)/)?.[1]);
const choose = (res, id) => res.cookie('trip_member', String(id), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 86400000 });

export function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.set('views', fileURLToPath(new URL('./views', import.meta.url)));
  app.use(express.urlencoded({ extended: false, limit: '8kb' }));
  app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));
  app.get('/readyz', asyncRoute(async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ status: 'ready' });
  }));
  // Reject browser cross-site form submissions. This is a shared demo, not authentication.
  app.use((req, res, next) => {
    if (req.method === 'POST' && req.get('sec-fetch-site') === 'cross-site') return res.status(403).send('Cross-site submission rejected.');
    next();
  });
  async function members(req) {
    const { rows } = await db.query('SELECT id, name, color FROM users ORDER BY id');
    const users = rows.map(u => ({ ...u, color: safeColor(u.color) }));
    return { users, active: users.find(u => u.id === selected(req)) || users[0] };
  }
  async function dashboard(req, res, error, status = 200) {
    const { users, active } = await members(req);
    const rows = active ? (await db.query('SELECT DISTINCT country_code FROM visited_countries WHERE user_id = $1', [active.id])).rows : [];
    const codes = [...new Set(rows.map(row => String(row.country_code).trim()).filter(code => /^[A-Z]{2}$/.test(code)))].sort();
    const visited = codes.map(code => catalog.find(c => c.code === code) || { code, name: code }).sort((a,b) => a.name.localeCompare(b.name));
    return res.status(status).render('index.ejs', { countries: codes, visited, catalog, total: codes.length, users, activeId: active?.id, color: active?.color || 'teal', error });
  }
  app.get('/', asyncRoute((req, res) => dashboard(req, res)));
  app.get('/new', (_req, res) => res.render('new.ejs', { error: null }));
  app.post('/user', asyncRoute(async (req, res) => {
    if (req.body.add) return res.redirect(303, '/new');
    const { users } = await members(req);
    const user = users.find(u => String(u.id) === req.body.user);
    if (!user) return dashboard(req, res, 'Choose an existing member.', 400);
    choose(res, user.id);
    res.redirect(303, '/');
  }));
  app.post('/new', asyncRoute(async (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const color = req.body.color;
    if (!name || name.length > 15 || !colors.has(color)) return res.status(400).render('new.ejs', { error: 'Enter a name of 1–15 characters and select a color.' });
    const result = await db.query('INSERT INTO users (name, color) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING RETURNING id', [name, color]);
    if (!result.rows.length) return res.status(409).render('new.ejs', { error: 'That name is already in use.' });
    choose(res, result.rows[0].id);
    res.redirect(303, '/');
  }));
  app.post('/add', asyncRoute(async (req, res) => {
    const { active } = await members(req);
    if (!active) return res.redirect(303, '/new');
    const match = findCountry(req.body.country);
    if (!match.country) return dashboard(req, res, match.error, 400);
    // Lock per member during insertion, preserving compatibility with the existing schema.
    const client = await db.connect();
    let broken;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [active.id]);
      await client.query('INSERT INTO visited_countries (country_code, user_id) SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM visited_countries WHERE country_code = $1 AND user_id = $2)', [match.country.code, active.id]);
      await client.query('COMMIT');
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch (rollbackError) { broken = rollbackError; }
      throw error;
    } finally { client.release(broken); }
    res.redirect(303, '/');
  }));
  app.post('/remove', asyncRoute(async (req, res) => {
    const { active } = await members(req);
    const code = req.body.code;
    if (!active || typeof code !== 'string' || !/^[A-Z]{2}$/.test(code)) return dashboard(req, res, 'Invalid destination.', 400);
    await db.query('DELETE FROM visited_countries WHERE user_id = $1 AND country_code = $2', [active.id, code]);
    res.redirect(303, '/');
  }));
  // Never clear everybody's data through an unauthenticated GET request.
  app.all('/deleteall', (_req, res) => res.status(405).send('Bulk deletion is disabled.'));
  app.use((_req, res) => res.status(404).send('Page not found.'));
  app.use((error, req, res, next) => {
    console.error('Request failed', { method: req.method, path: req.path, code: error.code || error.name });
    if (res.headersSent) return next(error);
    if (error.status === 413 || error.status === 400) return res.status(error.status).send('Invalid request.');
    res.set('Retry-After', '10');
    if (req.path === '/readyz') return res.status(503).json({ status: 'unavailable' });
    res.status(503).send('<!doctype html><html lang="en"><meta charset="utf-8"><title>Trip Tracker unavailable</title><h1>Trip Tracker is temporarily unavailable</h1><p>Please try again shortly. If you were saving a destination, check your list before retrying.</p><a href="/">Return to dashboard</a></html>');
  });
  return app;
}

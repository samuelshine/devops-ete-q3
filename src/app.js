const os = require('os');
const path = require('path');
const express = require('express');

const SPECIES = ['cat', 'dog', 'other'];

function createApp(store, env = process.env) {
  const app = express();
  const version = env.APP_VERSION || require('../package.json').version;
  app.use(express.json());

  app.get('/healthz', (req, res) => res.json({ status: 'ok' }));
  app.get('/api/status', async (req, res) => {
    const db = await store.ping().then(() => 'connected', () => 'unreachable');
    res.status(db === 'connected' ? 200 : 503).json({ version, host: os.hostname(), storage: store.kind, db });
  });

  app.get('/api/names', async (req, res, next) => {
    try { res.json(await store.list(req.query.sort)); } catch (e) { next(e); }
  });

  app.post('/api/names', async (req, res, next) => {
    const name = String((req.body && req.body.name) || '').trim();
    const species = SPECIES.includes(req.body && req.body.species) ? req.body.species : 'other';
    if (!/^[\p{L}][\p{L} '-]{0,23}$/u.test(name)) return res.status(400).json({ error: 'Use 1 to 24 letters, starting with a letter.' });
    try {
      const n = await store.add(name, species);
      if (!n) return res.status(409).json({ error: `${name} is already on the board. Upvote it instead.` });
      res.status(201).json(n);
    } catch (e) { next(e); }
  });

  app.post('/api/names/:id/vote', async (req, res, next) => {
    try {
      const n = await store.vote(req.params.id);
      if (!n) return res.status(404).json({ error: 'That name is not on the board.' });
      res.json(n);
    } catch (e) { next(e); }
  });

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use((err, req, res, _next) => res.status(503).json({ error: 'The name database is not answering. Try again in a few seconds.' }));
  return app;
}

module.exports = { createApp };

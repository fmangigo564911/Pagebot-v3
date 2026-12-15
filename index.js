const { createHmac, timingSafeEqual } = require('node:crypto');
const path = require('node:path');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { waitUntil } = require('@vercel/functions');
const config = require('./config');
const { handleMessage } = require('./handlers/handle');
const { handlePostback } = require('./handlers/postback');
const { generate } = require('./handlers/gemini');

const app = express();
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/webhook', (req, res) => {
  if (!config.verifyToken) return res.sendStatus(503);
  const { 'hub.mode': mode, 'hub.verify_token': token, 'hub.challenge': challenge } = req.query;
  if (mode !== 'subscribe' || token !== config.verifyToken) return res.sendStatus(403);
  if (typeof challenge !== 'string' || !challenge) return res.sendStatus(400);
  res.type('text/plain').send(challenge);
});

const recent = new Map();
async function processEvents(entries) {
  for (const entry of entries) {
    if (!Array.isArray(entry?.messaging)) continue;
    for (const event of entry.messaging) {
      if (!event?.sender?.id || event.message?.is_echo) continue;
      const mid = event.message?.mid || event.postback?.mid;
      if (mid && recent.get(mid) > Date.now()) continue;
      if (mid) {
        if (recent.size >= 5000) recent.delete(recent.keys().next().value);
        recent.set(mid, Date.now() + 300000);
      }
      try {
        if (event.message) await handleMessage(event, config.pageAccessToken);
        else if (event.postback) await handlePostback(event, config.pageAccessToken);
      } catch {
        recent.delete(mid);
        console.error('Messenger event delivery failed.');
      }
    }
  }
}

app.post('/webhook', express.raw({ type: 'application/json', limit: '1mb', inflate: false }), (req, res) => {
  if (!config.appSecret || !config.pageAccessToken) return res.sendStatus(503);
  if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);
  const header = req.get('x-hub-signature-256') || '';
  const digest = createHmac('sha256', config.appSecret).update(req.body).digest();
  if (!/^sha256=[a-f0-9]{64}$/i.test(header) ||
      !timingSafeEqual(digest, Buffer.from(header.slice(7), 'hex'))) return res.sendStatus(403);
  let body;
  try {
    body = JSON.parse(req.body.toString('utf8'));
  } catch {
    return res.sendStatus(400);
  }
  if (body?.object !== 'page') return res.sendStatus(404);
  if (!Array.isArray(body.entry)) return res.sendStatus(400);
  const pending = processEvents(body.entry).catch(() => console.error('Page event processing failed.'));
  if (process.env.VERCEL) waitUntil(pending);
  res.status(200).send('EVENT_RECEIVED');
});

const chatLimit = rateLimit({ windowMs: 60000, limit: 15, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Try again in a minute.' }
});

app.post('/api/chat', chatLimit, express.json({ limit: '32kb' }), async (req, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt || prompt.length > 4000) {
    return res.status(400).json({ error: 'Enter a prompt of 1 to 4,000 characters.' });
  }
  if (!config.geminiKey) return res.status(503).json({ error: 'Chat is not configured on this server.' });
  try {
    res.json({ text: await generate(prompt) });
  } catch {
    res.status(502).json({ error: 'Gemini could not answer. Please try again later.' });
  }
});

app.use((err, req, res, next) => {
  const status = [400, 413, 415].includes(err.status) ? err.status : 500;
  res.status(status).json({ error: status === 500 ? 'Server error.' : 'Invalid request body.' });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => console.log(`Pagebot listening on port ${server.address().port}`));
}

module.exports = app;

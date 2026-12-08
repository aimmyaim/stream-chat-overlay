'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { WebSocketServer, WebSocket } = require('ws');

const { loadConfig, saveConfig, normalizeConfig } = require('./config');
const TwitchChat = require('./twitch');
const TikTokChat = require('./tiktok');

const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

let config = loadConfig();
const port = config.port;

const status = {
  twitch: { state: 'idle', detail: '' },
  tiktok: {}
};
const viewers = {
  tiktok: {}
};

function log(...args) {
  const time = new Date().toLocaleTimeString('en-US', { hour12: false });
  console.log(`[${time}]`, ...args);
}

function publicConfig() {
  const copy = JSON.parse(JSON.stringify(config));
  copy.tiktok.signApiKeySet = Boolean(copy.tiktok.signApiKey);
  copy.tiktok.signApiKey = '';
  return copy;
}

const twitchChat = new TwitchChat();
const tiktokChat = new TikTokChat();

/* ---------------------------------------------------------------- HTTP --- */

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (_) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'Content-Length': data.length
    });
    res.end(data);
  });
}

function servePublic(res, name) {
  const filePath = path.resolve(PUBLIC_DIR, name);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  serveFile(res, filePath);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (_) {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (req.method === 'GET' && (pathname === '/' || pathname === '/control')) {
    servePublic(res, 'control.html');
    return;
  }
  if (req.method === 'GET' && pathname === '/overlay') {
    servePublic(res, 'overlay.html');
    return;
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    sendJson(res, 200, {
      config: publicConfig(),
      status,
      viewers,
      port
    });
    return;
  }

  if (pathname === '/api/config' && req.method === 'POST') {
    try {
      const body = await readJson(req);
      const input = body && typeof body === 'object' ? body : {};

      if (input.tiktok && typeof input.tiktok === 'object') {
        const tiktok = { ...input.tiktok };
        if (tiktok.signApiKey === undefined) {
          delete tiktok.signApiKey;
        } else if (tiktok.signApiKey === null) {
          tiktok.signApiKey = '';
        } else if (typeof tiktok.signApiKey === 'string' && tiktok.signApiKey.trim() === '' && config.tiktok.signApiKey) {
          delete tiktok.signApiKey;
        }
        input.tiktok = tiktok;
      }

      applyConfig(input);
      sendJson(res, 200, { ok: true, config: publicConfig() });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/test' && req.method === 'POST') {
    try {
      const body = await readJson(req);
      const platform = body.platform === 'tiktok' ? 'tiktok' : 'twitch';
      broadcast({ type: 'chat', message: makeTestMessage(platform) });
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/clear' && req.method === 'POST') {
    broadcast({ type: 'clear' });
    sendJson(res, 200, { ok: true });
    return;
  }

  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { ok: false, error: 'Unknown endpoint' });
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    const name = pathname.replace(/^\/+/, '');
    if (!name) {
      servePublic(res, 'control.html');
      return;
    }
    servePublic(res, name);
    return;
  }

  res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Method not allowed');
});

/* --------------------------------------------------------------- WS hub --- */

const wss = new WebSocketServer({ server, path: '/ws' });

// The WebSocket server forwards HTTP server errors (such as EADDRINUSE) to
// its own 'error' event. Keep a listener here so that forwarding does not
// become an uncaught exception before the HTTP server's error handler runs.
wss.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') return;
  log('WebSocket error:', err && err.message ? err.message : err);
});

function send(ws, payload) {
  if (ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch (_) {
    /* ignore */
  }
}

function broadcast(payload) {
  const data = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState !== WebSocket.OPEN) continue;
    try {
      client.send(data);
    } catch (_) {
      /* ignore */
    }
  }
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });
  send(ws, {
    type: 'hello',
    config: publicConfig(),
    status,
    viewers,
    port
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch (_) {
      /* ignore */
    }
  }
}, 30000).unref();

/* -------------------------------------------------------------- sources --- */

twitchChat.on('status', (payload) => {
  status.twitch = { state: payload.state, detail: payload.detail || '' };
  broadcast({ type: 'status', status });
});

twitchChat.on('log', (message) => log(message));
twitchChat.on('chat', (message) => broadcast({ type: 'chat', message }));
twitchChat.on('event', (event) => broadcast({ type: 'event', event }));
twitchChat.on('remove', (payload) => broadcast({ type: 'remove', ...payload }));
twitchChat.on('clearUser', (payload) => broadcast({ type: 'clearUser', ...payload }));
twitchChat.on('clear', (payload) => broadcast({ type: 'clear', ...payload }));

tiktokChat.on('log', (message) => log(message));
tiktokChat.on('chat', (message) => broadcast({ type: 'chat', message }));
tiktokChat.on('event', (event) => broadcast({ type: 'event', event }));

tiktokChat.on('status', (payload) => {
  if (payload.state === 'removed') {
    delete status.tiktok[payload.channel];
    delete viewers.tiktok[payload.channel];
    broadcast({ type: 'status', status });
    broadcast({ type: 'viewers', viewers });
    return;
  }
  status.tiktok[payload.channel] = { state: payload.state, detail: payload.detail || '' };
  broadcast({ type: 'status', status });
});

tiktokChat.on('viewers', (payload) => {
  if (!payload || !payload.channel) return;
  viewers.tiktok[payload.channel] = payload.count;
  broadcast({ type: 'viewers', viewers });
});

/* --------------------------------------------------------------- config --- */

function applyConfig(input) {
  const previous = config;
  const next = normalizeConfig(input, previous);

  config = next;
  saveConfig(config);
  broadcast({ type: 'config', config: publicConfig() });

  const twitchChanged = previous.twitch.channels.join('\u0000') !== config.twitch.channels.join('\u0000');
  const tiktokChanged =
    previous.tiktok.usernames.join('\u0000') !== config.tiktok.usernames.join('\u0000') ||
    previous.tiktok.signApiKey !== config.tiktok.signApiKey;

  if (twitchChanged) {
    log(`Twitch channels: ${config.twitch.channels.length ? config.twitch.channels.map((c) => '#' + c).join(', ') : 'none'}`);
    twitchChat.start(config.twitch.channels);
  }

  if (tiktokChanged) {
    log(`TikTok users: ${config.tiktok.usernames.length ? config.tiktok.usernames.map((u) => '@' + u).join(', ') : 'none'}`);
    tiktokChat.start(config.tiktok.usernames, config.tiktok.signApiKey);
  }
}

/* ----------------------------------------------------------- test data --- */

const TEST_USERS = {
  twitch: [
    { name: 'pixelpanda', displayName: 'PixelPanda', color: '#ff7ac6' },
    { name: 'novaknight', displayName: 'NovaKnight', color: '#5ad1ff' },
    { name: 'glitchgoblin', displayName: 'GlitchGoblin', color: '#b6ff6a' }
  ],
  tiktok: [
    { name: 'luna.live', displayName: 'Luna 🌙', color: null },
    { name: 'kaiplays', displayName: 'Kai', color: null },
    { name: 'minty.m', displayName: 'minty', color: null }
  ]
};

function makeTestMessage(platform) {
  const users = TEST_USERS[platform];
  const user = users[Math.floor(Math.random() * users.length)];
  const ts = Date.now();

  if (platform === 'twitch') {
    return {
      id: `test-tw-${ts}`,
      platform: 'twitch',
      channel: config.twitch.channels[0] || 'test',
      user: { ...user, roles: ['SUB'] },
      segments: [
        { type: 'text', text: 'this overlay is looking good ' },
        { type: 'emote', id: '25', name: 'Kappa' }
      ],
      text: 'this overlay is looking good Kappa',
      ts
    };
  }

  return {
    id: `test-tt-${ts}`,
    platform: 'tiktok',
    channel: config.tiktok.usernames[0] || 'test',
    user: { ...user, roles: [] },
    segments: [{ type: 'text', text: 'hey chat, the overlay works!' }],
    text: 'hey chat, the overlay works!',
    ts
  };
}

/* -------------------------------------------------------------- startup --- */

function openControlPanel() {
  const url = `http://127.0.0.1:${port}/control`;
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch (_) {
    /* ignore */
  }
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    log(`Port ${port} is already in use.`);
    log('Close the other copy of the overlay, or change "port" in server/config.json.');
    process.exit(1);
  }
  log('Server error:', err.message);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  console.log('');
  console.log('  Stream Chat Overlay');
  console.log(`  Control panel : http://127.0.0.1:${port}/control`);
  console.log(`  OBS overlay   : http://127.0.0.1:${port}/overlay`);
  console.log('');

  log(`Twitch: ${config.twitch.channels.length ? config.twitch.channels.map((c) => '#' + c).join(', ') : 'no channels configured'}`);
  log(`TikTok: ${config.tiktok.usernames.length ? config.tiktok.usernames.map((u) => '@' + u).join(', ') : 'no users configured'}`);

  twitchChat.start(config.twitch.channels);
  tiktokChat.start(config.tiktok.usernames, config.tiktok.signApiKey);

  if (!process.argv.includes('--no-open')) openControlPanel();
});

process.on('uncaughtException', (err) => {
  log('Uncaught error:', err && err.stack ? err.stack : err);
});

process.on('unhandledRejection', (err) => {
  log('Unhandled rejection:', err && err.stack ? err.stack : err);
});

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  log('Shutting down...');
  try {
    twitchChat.stop();
    tiktokChat.stop();
  } catch (_) {
    /* ignore */
  }
  for (const ws of wss.clients) {
    try {
      ws.close();
    } catch (_) {
      /* ignore */
    }
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

'use strict';
// Foghorn server. No npm install needed: Node 18+ and this folder are enough.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Room, GameError } = require('./game');
const qrcode = require('./vendor/qrcode');

const PORT = Number(process.env.PORT) || 1001;
const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
const ROOM_IDLE_MS = 6 * 60 * 60 * 1000;
const MAX_ROOMS = 200;
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so no accidental words

const rooms = new Map(); // code -> { room, streams:Set<{res, player}> }

// ---------- addresses ----------
function lanAddress() {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const virtual = /vethernet|virtual|vmware|vbox|docker|br-|wsl|tailscale|zerotier|utun|tun|tap/i;
  const found = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs) {
      if ((a.family === 'IPv4' || a.family === 4) && !a.internal && !a.address.startsWith('169.254.')) {
        let score = virtual.test(name) ? 10 : 0;
        if (!a.address.startsWith('192.168.')) score += a.address.startsWith('10.') ? 1 : 2;
        found.push({ ip: a.address, score });
      }
    }
  }
  found.sort((a, b) => a.score - b.score);
  return found.length ? found[0].ip : 'localhost';
}

// The address phones should use. If the TV reached us by network address, phones can use the same one.
function baseUrl(req) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const host = String(req.headers.host || '');
  if (!/^[a-z0-9.\-]+(:\d+)?$/i.test(host) || /^(localhost|127\.)/i.test(host)) return `http://${lanAddress()}:${PORT}`;
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  return `${proto}://${host}`;
}

// ---------- rooms ----------
function createRoom() {
  if (rooms.size >= MAX_ROOMS) throw new GameError('The server is full. Try again later.');
  let code;
  do { code = Array.from({ length: 4 }, () => CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)]).join(''); } while (rooms.has(code));
  const entry = { streams: new Set() };
  entry.room = new Room(code, () => broadcast(entry));
  rooms.set(code, entry);
  return entry;
}

function send(stream, room) {
  stream.res.write(`data: ${JSON.stringify(room.view(stream.player))}\n\n`);
}

function broadcast(entry) {
  for (const s of entry.streams) {
    if (s.player && !entry.room.players.includes(s.player)) { // removed by the host
      s.res.write('event: removed\ndata: {}\n\n');
      s.res.end();
      entry.streams.delete(s);
    } else send(s, entry.room);
  }
}

setInterval(() => {
  for (const [code, entry] of rooms) {
    for (const s of entry.streams) s.res.write(': ping\n\n');
    if (!entry.streams.size && Date.now() - entry.room.touched > ROOM_IDLE_MS) {
      entry.room.destroy();
      rooms.delete(code);
    }
  }
}, 15000).unref();

// ---------- http ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const PUBLIC = path.join(__dirname, 'public');
const assets = new Map(); // only files that exist at startup can be served
(function scan(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) scan(full);
    else assets.set('/' + path.relative(PUBLIC, full).split(path.sep).join('/'), full);
  }
})(PUBLIC);

function file(res, name) {
  const full = assets.get(name);
  if (!full) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(full)] || 'application/octet-stream',
    'Cache-Control': full.endsWith('.woff2') ? 'max-age=86400' : 'no-cache',
  });
  fs.createReadStream(full).pipe(res);
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 20000) { reject(new GameError('Too much data.')); req.destroy(); } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        if (!body || typeof body !== 'object') throw new Error();
        resolve(body);
      } catch (e) { reject(new GameError('Bad request.')); }
    });
    req.on('error', reject);
  });
}

const findRoom = (code) => rooms.get(String(code || '').toUpperCase());

function openStream(req, res, url) {
  const entry = findRoom(url.searchParams.get('room'));
  if (!entry) return json(res, 404, { error: 'That room has closed.' });
  let player = null;
  if (url.searchParams.get('role') !== 'tv') {
    player = entry.room.byToken(url.searchParams.get('token'));
    if (!player) return json(res, 403, { error: 'Join again.' });
  }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 1500\n\n');
  const stream = { res, player };
  entry.streams.add(stream);
  if (player) entry.room.connect(player);
  else send(stream, entry.room);
  req.on('close', () => {
    entry.streams.delete(stream);
    if (player) entry.room.disconnect(player);
  });
}

async function api(req, res, route) {
  const body = await readBody(req);
  if (route === '/api/create') {
    const entry = findRoom(body.want) || createRoom();
    const code = entry.room.code;
    return json(res, 200, { code, base: baseUrl(req), url: `${baseUrl(req)}/j/${code}` });
  }
  if (route === '/api/nearby') {
    // At home the app can offer the open room by itself. Never on a public server, where codes should stay private.
    const host = String(req.headers.host || '');
    const local = !PUBLIC_URL && !req.headers['x-forwarded-for'] && /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
    const open = [...rooms.values()].filter((e) => [...e.streams].some((s) => !s.player));
    return json(res, 200, { rooms: local ? open.slice(0, 4).map((e) => ({ code: e.room.code, players: e.room.players.length })) : [] });
  }
  const entry = findRoom(body.room);
  if (!entry) return json(res, 404, { error: 'No room with that code. Check the TV.' });
  if (route === '/api/check') return json(res, 200, { ok: true, known: !!entry.room.byToken(body.token) });
  if (route === '/api/join') {
    const known = entry.room.byToken(body.token);
    const p = known || entry.room.join(body.name, body.logo);
    return json(res, 200, { token: p.token });
  }
  if (route === '/api/act') {
    const p = entry.room.byToken(body.token);
    if (!p) return json(res, 403, { error: 'Join again.' });
    entry.room.act(p, body);
    return json(res, 200, { ok: true });
  }
  return json(res, 404, { error: 'Not found' });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (req.method === 'POST') {
    api(req, res, p).catch((e) => {
      if (!(e instanceof GameError)) console.error(e);
      if (!res.headersSent) json(res, 400, { error: e instanceof GameError ? e.message : 'Something went wrong.' });
    });
    return;
  }
  if (p === '/events') return openStream(req, res, url);
  if (p === '/tv') return file(res, '/tv.html');
  if (p === '/' || /^\/j\/[a-z]{4}$/i.test(p)) return file(res, '/play.html');
  if (p === '/health') return json(res, 200, { ok: true });
  if (p === '/qr.svg') {
    if (!findRoom(url.searchParams.get('room'))) return json(res, 404, { error: 'No room' });
    const qr = qrcode(0, 'M');
    qr.addData(`${baseUrl(req)}/j/${url.searchParams.get('room').toUpperCase()}`);
    qr.make();
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' });
    return res.end(qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true }));
  }
  file(res, p);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} is already in use. Close the other program, or set PORT to another number.`);
  else if (e.code === 'EACCES') console.error(`This system needs admin rights for port ${PORT}. Run it with sudo, or pick a higher port: PORT=3001 node server.js`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  const base = PUBLIC_URL || `http://${lanAddress()}:${PORT}`;
  console.log(`\n  FOGHORN is running\n\n  On the TV, open:   ${base}/tv\n  On this computer:  http://localhost:${PORT}/tv\n\n  Players scan the QR code on the TV. Leave this window open while you play.\n`);
});

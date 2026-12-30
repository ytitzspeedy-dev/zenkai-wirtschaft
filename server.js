'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { promisify } = require('node:util');

const pbkdf2 = promisify(crypto.pbkdf2);
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const COOKIE_NAME = 'zenkai_session';
const SESSION_TTL = 12 * 60 * 60 * 1000;
const PASSWORD_ITERATIONS = 310000;
const MAX_BODY_BYTES = 16 * 1024;
const sessions = new Map();
const loginFailures = new Map();
const adminModeFailures = new Map();
let users = [];
let writeQueue = Promise.resolve();

function loadEnvFile() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || Object.prototype.hasOwnProperty.call(process.env, match[1])) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

function validUsername(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9._-]{3,32}$/.test(value);
}

function validPassword(value) {
  return typeof value === 'string' && value.length >= 12 && value.length <= 256;
}

function validPasswordHash(value) {
  if (typeof value !== 'string') return false;
  const [algorithm, iterations, salt, hash] = value.split('$');
  if (algorithm !== 'pbkdf2' || !/^\d+$/.test(iterations)) return false;
  const iterationCount = Number(iterations);
  return iterationCount >= 100000 && iterationCount <= 1000000 &&
    Buffer.from(salt || '', 'base64').length === 16 &&
    Buffer.from(hash || '', 'base64').length === 64;
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = await pbkdf2(password, salt, PASSWORD_ITERATIONS, 64, 'sha512');
  return `pbkdf2$${PASSWORD_ITERATIONS}$${salt.toString('base64')}$${derived.toString('base64')}`;
}

async function verifyPassword(password, encoded) {
  const [algorithm, iterations, salt, expected] = String(encoded).split('$');
  if (algorithm !== 'pbkdf2' || !/^\d+$/.test(iterations) || !salt || !expected) return false;
  const expectedBytes = Buffer.from(expected, 'base64');
  const actual = await pbkdf2(password, Buffer.from(salt, 'base64'), Number(iterations), expectedBytes.length, 'sha512');
  return actual.length === expectedBytes.length && crypto.timingSafeEqual(actual, expectedBytes);
}

async function persistUsers() {
  const snapshot = JSON.stringify(users, null, 2);
  const operation = writeQueue.then(async () => {
    await fs.promises.mkdir(DATA_DIR, { recursive: true });
    const temporary = `${USERS_FILE}.${crypto.randomBytes(8).toString('hex')}.tmp`;
    try {
      await fs.promises.writeFile(temporary, snapshot, { mode: 0o600 });
      await fs.promises.rename(temporary, USERS_FILE);
    } catch (error) {
      await fs.promises.unlink(temporary).catch(() => {});
      throw error;
    }
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

async function initializeUsers() {
  let fileData;
  try {
    fileData = await fs.promises.readFile(USERS_FILE, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  if (fileData !== undefined) {
    users = JSON.parse(fileData);
    if (!Array.isArray(users) || users.some(user =>
      !user || !validUsername(user.username) || !['user', 'admin'].includes(user.role) ||
      !validPasswordHash(user.passwordHash) || typeof user.createdAt !== 'string')) {
      throw new Error(`Ungültige Kontendatei: ${USERS_FILE}`);
    }
  }

  if (users.length) return;
  const username = process.env.BOOTSTRAP_ADMIN_USERNAME;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!validUsername(username) || !validPassword(password)) {
    throw new Error('Erstes Startkonto fehlt. Setze BOOTSTRAP_ADMIN_USERNAME und ein Passwort mit mindestens 12 Zeichen.');
  }
  users = [{
    username: username.toLowerCase(),
    role: 'admin',
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString()
  }];
  await persistUsers();
  console.log(`Erstes Admin-Konto „${username.toLowerCase()}“ wurde angelegt.`);
}

function sendJson(response, status, data, headers = {}) {
  const body = JSON.stringify(data);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  response.end(body);
}

function sendError(response, status, error) {
  sendJson(response, status, { error });
}

function getSession(request) {
  const cookie = request.headers.cookie || '';
  const token = cookie.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE_NAME}=`))?.slice(COOKIE_NAME.length + 1);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  session.expiresAt = Date.now() + SESSION_TTL;
  return { token, session };
}

function setSessionCookie(response, token, request) {
  const secure = isSecureRequest(request) ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL / 1000}${secure}`);
}

function clearSessionCookie(response, request) {
  const secure = isSecureRequest(request) ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
}

function sameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin || !request.headers.host) return false;
  try {
    const parsed = new URL(origin);
    const protocol = isSecureRequest(request) ? 'https:' : 'http:';
    return parsed.host === request.headers.host && parsed.protocol === protocol;
  } catch {
    return false;
  }
}

function isSecureRequest(request) {
  return Boolean(request.socket.encrypted) ||
    (process.env.TRUST_PROXY === '1' && request.headers['x-forwarded-proto'] === 'https');
}

async function readJson(request) {
  const contentType = request.headers['content-type'] || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    const error = new Error('JSON wird erwartet.');
    error.status = 415;
    throw error;
  }
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      const error = new Error('Anfrage ist zu groß.');
      error.status = 413;
      throw error;
    }
  }
  try {
    const parsed = JSON.parse(body);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Object erwartet.');
    return parsed;
  } catch {
    const error = new Error('Ungültige JSON-Anfrage.');
    error.status = 400;
    throw error;
  }
}

function publicUser(user) {
  return { username: user.username, role: user.role, createdAt: user.createdAt };
}

function requireAdminMode(session) {
  return session && session.adminMode === true;
}

function staticResponse(request, response, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!relative || relative.split(/[\\/]/).some(part => !part || part.startsWith('.')) ||
      ['data', 'tests'].includes(relative.split(/[\\/]/)[0]) ||
      ['server.js', 'package.json', 'README.md'].includes(relative)) {
    return sendError(response, 404, 'Nicht gefunden.');
  }
  const file = path.resolve(ROOT, relative);
  if (!file.startsWith(`${ROOT}${path.sep}`)) return sendError(response, 404, 'Nicht gefunden.');
  const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  };
  const type = contentTypes[path.extname(file).toLowerCase()];
  if (!type) return sendError(response, 404, 'Nicht gefunden.');

  fs.promises.readFile(file).then(contents => {
    if (request.method === 'HEAD') {
      response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return response.end();
    }
    response.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Frame-Options': 'SAMEORIGIN'
    });
    response.end(contents);
  }).catch(error => {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') return sendError(response, 404, 'Nicht gefunden.');
    console.error('Datei konnte nicht gelesen werden:', error);
    sendError(response, 500, 'Datei konnte nicht geladen werden.');
  });
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const current = getSession(request);

  if (pathname.startsWith('/api/')) {
    if (request.method === 'GET' && pathname === '/api/session') {
      return sendJson(response, 200, current ? {
        authenticated: true,
        username: current.session.username,
        role: current.session.role,
        adminMode: current.session.adminMode
      } : { authenticated: false });
    }

    if (request.method === 'GET' && pathname === '/api/admin/users') {
      if (!requireAdminMode(current?.session)) return sendError(response, current ? 403 : 401, current ? 'Adminmodus erforderlich.' : 'Bitte zuerst anmelden.');
      return sendJson(response, 200, { users: users.map(publicUser) });
    }

    if (request.method !== 'POST') return sendError(response, 405, 'Methode nicht erlaubt.');
    if (!sameOrigin(request)) return sendError(response, 403, 'Ungültige Herkunft der Anfrage.');
    const body = await readJson(request);

    if (pathname === '/api/login') {
      const key = request.socket.remoteAddress || 'unknown';
      const failure = loginFailures.get(key);
      if (failure && failure.until > Date.now() && failure.count >= 10) {
        return sendError(response, 429, 'Zu viele Fehlversuche. Bitte später erneut versuchen.');
      }
      const username = typeof body.username === 'string' ? body.username.toLowerCase() : '';
      const user = users.find(candidate => candidate.username === username);
      const password = typeof body.password === 'string' ? body.password : '';
      const authenticated = password.length <= 256 && await verifyPassword(password, user?.passwordHash || dummyPasswordHash);
      const expectedRole = body.loginAs === 'admin' ? 'admin' : body.loginAs === 'user' ? 'user' : '';
      if (!authenticated || !user || !expectedRole || (expectedRole === 'admin' && user.role !== 'admin')) {
        const next = failure && failure.until > Date.now()
          ? { count: failure.count + 1, until: failure.until }
          : { count: 1, until: Date.now() + 15 * 60 * 1000 };
        loginFailures.set(key, next);
        return sendError(response, 401, 'Benutzername oder Passwort ist falsch.');
      }
      loginFailures.delete(key);
      if (current) sessions.delete(current.token);
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, {
        username: user.username,
        role: user.role,
        adminMode: expectedRole === 'admin',
        expiresAt: Date.now() + SESSION_TTL
      });
      setSessionCookie(response, token, request);
      return sendJson(response, 200, {
        authenticated: true,
        username: user.username,
        role: user.role,
        adminMode: expectedRole === 'admin'
      });
    }

    if (pathname === '/api/logout') {
      if (current) sessions.delete(current.token);
      clearSessionCookie(response, request);
      return sendJson(response, 200, { authenticated: false });
    }

    if (!current) return sendError(response, 401, 'Bitte zuerst anmelden.');

    if (pathname === '/api/admin-mode') {
      const key = `${request.socket.remoteAddress || 'unknown'}:${current.session.username}`;
      const failure = adminModeFailures.get(key);
      if (failure && failure.until > Date.now() && failure.count >= 10) {
        return sendError(response, 429, 'Zu viele Fehlversuche. Bitte später erneut versuchen.');
      }
      if (typeof body.password !== 'string' || !constantTimeTextEqual(body.password, adminModePassword)) {
        adminModeFailures.set(key, failure && failure.until > Date.now()
          ? { count: failure.count + 1, until: failure.until }
          : { count: 1, until: Date.now() + 15 * 60 * 1000 });
        return sendError(response, 403, 'Admin-Passwort ist falsch.');
      }
      adminModeFailures.delete(key);
      current.session.adminMode = true;
      return sendJson(response, 200, { adminMode: true });
    }

    if (pathname === '/api/admin-mode/exit') {
      current.session.adminMode = false;
      return sendJson(response, 200, { adminMode: false });
    }

    if (pathname === '/api/admin/users') {
      if (!requireAdminMode(current.session)) return sendError(response, 403, 'Adminmodus erforderlich.');
      if (request.method === 'POST') {
        const usernameInput = body.username;
        const password = body.password;
        const role = body.role;
        if (!validUsername(usernameInput)) return sendError(response, 400, 'Der Benutzername muss 3 bis 32 Zeichen lang sein und darf nur Buchstaben, Zahlen, Punkt, Bindestrich oder Unterstrich enthalten.');
        if (!validPassword(password)) return sendError(response, 400, 'Das Passwort muss mindestens 12 Zeichen lang sein.');
        if (!['user', 'admin'].includes(role)) return sendError(response, 400, 'Ungültige Rolle.');
        const username = usernameInput.toLowerCase();
        if (users.some(user => user.username === username)) return sendError(response, 409, 'Dieser Benutzername ist bereits vergeben.');
        const user = {
          username,
          role,
          passwordHash: await hashPassword(password),
          createdAt: new Date().toISOString()
        };
        users.push(user);
        try {
          await persistUsers();
        } catch (error) {
          users = users.filter(candidate => candidate !== user);
          throw error;
        }
        return sendJson(response, 201, { user: publicUser(user) });
      }
    }

    return sendError(response, 404, 'API-Endpunkt nicht gefunden.');
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return sendError(response, 405, 'Methode nicht erlaubt.');
  if (pathname === '/login.html') return staticResponse(request, response, pathname);
  if (path.extname(pathname).toLowerCase() !== '.html') return staticResponse(request, response, pathname);
  if (!current) {
    response.writeHead(303, { Location: '/login.html', 'Cache-Control': 'no-store' });
    return response.end();
  }
  if (pathname === '/admin.html' && !requireAdminMode(current.session)) {
    response.writeHead(303, { Location: '/wirtschaftrechner.html', 'Cache-Control': 'no-store' });
    return response.end();
  }
  return staticResponse(request, response, pathname);
}

function constantTimeTextEqual(first, second) {
  const firstHash = crypto.createHash('sha256').update(first).digest();
  const secondHash = crypto.createHash('sha256').update(second).digest();
  return crypto.timingSafeEqual(firstHash, secondHash);
}

loadEnvFile();
const adminModePassword = process.env.ADMIN_MODE_PASSWORD;
if (!validPassword(adminModePassword)) {
  console.error('ADMIN_MODE_PASSWORD fehlt oder ist zu kurz (mindestens 12 Zeichen). Lege eine .env-Datei an.');
  process.exit(1);
}
const dummyPasswordHash = `pbkdf2$${PASSWORD_ITERATIONS}$${crypto.randomBytes(16).toString('base64')}$${crypto.randomBytes(64).toString('base64')}`;

initializeUsers().then(() => {
  const server = http.createServer((request, response) => {
    handleRequest(request, response).catch(error => {
      console.error('Anfrage fehlgeschlagen:', error);
      if (!response.headersSent) sendError(response, error.status || 500, error.status ? error.message : 'Interner Serverfehler.');
      else response.destroy();
    });
  });
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT muss eine Zahl zwischen 0 und 65535 sein.');
  server.listen(port, host, () => {
    const address = server.address();
    console.log(`Zenkai Wirtschaft läuft auf http://${host}:${address.port}`);
  });
}).catch(error => {
  console.error('Serverstart fehlgeschlagen:', error.message);
  process.exit(1);
});

'use strict';

const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

test('login, admin gate, admin-mode password and account creation', async t => {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zenkai-auth-'));
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: {
      ...process.env,
      DATA_DIR: dataDir,
      HOST: '127.0.0.1',
      PORT: '0',
      ADMIN_MODE_PASSWORD: 'Adminwechsel-Secret-2026',
      BOOTSTRAP_ADMIN_USERNAME: 'rootadmin',
      BOOTSTRAP_ADMIN_PASSWORD: 'Startkonto-Secret-2026'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  server.stdout.setEncoding('utf8');
  server.stdout.on('data', chunk => { output += chunk; });
  server.stderr.setEncoding('utf8');
  server.stderr.on('data', chunk => { output += chunk; });

  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const stopped = once(server, 'exit');
      server.kill();
      await stopped;
    }
    await fs.rm(dataDir, { recursive: true, force: true });
  });

  const ready = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Serverstart dauerte zu lange: ${output}`)), 15000);
    server.on('error', error => {
      clearTimeout(timeout);
      reject(error);
    });
    server.on('exit', code => {
      clearTimeout(timeout);
      reject(new Error(`Server wurde vorzeitig beendet (${code}): ${output}`));
    });
    server.stdout.on('data', () => {
      const match = output.match(/läuft auf (http:\/\/127\.0\.0\.1:\d+)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
  });
  const base = await ready;
  const send = (url, body, cookie) => fetch(`${base}${url}`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'Content-Type': 'application/json',
      Origin: base,
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: JSON.stringify(body)
  });

  const page = await fetch(`${base}/admin.html`, { redirect: 'manual' });
  assert.equal(page.status, 303);
  assert.equal(page.headers.get('location'), '/login.html');
  assert.equal((await fetch(`${base}/style.css`)).status, 200);
  assert.equal((await fetch(`${base}/auth.js`)).status, 200);
  assert.equal((await fetch(`${base}/api/admin/users`)).status, 401);

  const adminLogin = await send('/api/login', {
    username: 'rootadmin',
    password: 'Startkonto-Secret-2026',
    loginAs: 'admin'
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers.get('set-cookie').split(';')[0];
  const adminList = await fetch(`${base}/api/admin/users`, { headers: { Cookie: adminCookie } });
  assert.equal(adminList.status, 200);
  const listedUsers = (await adminList.json()).users;
  assert.deepEqual(listedUsers.map(user => user.username), ['rootadmin']);
  assert.equal(Object.hasOwn(listedUsers[0], 'passwordHash'), false);

  const createUser = await send('/api/admin/users', {
    username: 'wirtschaft-user',
    password: 'Benutzerkonto-Secret-2026',
    role: 'user'
  }, adminCookie);
  assert.equal(createUser.status, 201);
  assert.equal((await send('/api/admin/users', {
    username: 'WIRTSCHAFT-USER',
    password: 'Anderes-Passwort-2026',
    role: 'user'
  }, adminCookie)).status, 409);

  const userLogin = await send('/api/login', {
    username: 'wirtschaft-user',
    password: 'Benutzerkonto-Secret-2026',
    loginAs: 'user'
  });
  assert.equal(userLogin.status, 200);
  const userCookie = userLogin.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(`${base}/api/admin/users`, { headers: { Cookie: userCookie } })).status, 403);
  assert.equal((await send('/api/admin-mode', { password: 'falsches Passwort' }, userCookie)).status, 403);
  assert.equal((await send('/api/admin-mode', { password: 'Adminwechsel-Secret-2026' }, userCookie)).status, 200);
  assert.equal((await fetch(`${base}/api/admin/users`, { headers: { Cookie: userCookie } })).status, 200);
});

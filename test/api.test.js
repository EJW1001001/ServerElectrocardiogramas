// Integration tests for the HTTP API using synthetic data only.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ekg-test-'));
Object.assign(process.env, {
  NODE_ENV: 'test',
  AUTH_PROVIDER: 'local',
  FTP_ENABLED: 'false',
  SESSION_SECRET: 'test-session-secret-'.padEnd(48, 'x'),
  DB_PATH: path.join(tmp, 'ekg.db'),
  STORAGE_DIR: path.join(tmp, 'inbox')
});

const app = require('../server');
const db = require('../db/database');

let server;
let base;
const PASSWORD = 'synthetic-pass-123';

before(async () => {
  db.db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run('tester', PASSWORD);
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  db.db.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

async function login(password = PASSWORD) {
  return fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'tester', password })
  });
}

function pdfForm(name) {
  const form = new FormData();
  form.append('files', new Blob(['%PDF-1.4\n% synthetic test file\n'], { type: 'application/pdf' }), name);
  return form;
}

test('health endpoint is public', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.strictEqual(res.status, 200);
});

test('API routes require authentication (including upload)', async () => {
  assert.strictEqual((await fetch(`${base}/api/files`)).status, 401);
  assert.strictEqual((await fetch(`${base}/api/config/ftp`)).status, 401);
  const upload = await fetch(`${base}/api/files/upload`, { method: 'POST', body: pdfForm('X000000000N0001_20260101080000.pdf') });
  assert.strictEqual(upload.status, 401);
});

test('login rejects a wrong password and returns a session token otherwise', async () => {
  assert.strictEqual((await login('wrong')).status, 401);
  const res = await login();
  assert.strictEqual(res.status, 200);
  const body = await res.json();
  assert.ok(body.token && !body.token.includes(PASSWORD));
});

test('upload, list, download and rename stay inside the storage directory', async () => {
  const { token } = await (await login()).json();
  const auth = { Authorization: `Bearer ${token}` };

  // A crafted name with path traversal is reduced to its base name
  const up = await fetch(`${base}/api/files/upload`, {
    method: 'POST', headers: auth, body: pdfForm('../../X000000000N0001_20260101080000.pdf')
  });
  assert.strictEqual(up.status, 200);
  const [record] = (await up.json()).files;
  assert.strictEqual(record.patient_id, 'X000000000N0001');
  assert.ok(record.filepath.startsWith(path.join(tmp, 'inbox') + path.sep));

  // Non-PDF uploads are rejected
  const bad = await fetch(`${base}/api/files/upload`, { method: 'POST', headers: auth, body: pdfForm('script.sh') });
  assert.strictEqual(bad.status, 400);

  const list = await (await fetch(`${base}/api/files`, { headers: auth })).json();
  assert.strictEqual(list.total, 1);

  // Token in the query string works for GET (PDF viewer / download links)
  const dl = await fetch(`${base}/api/files/${record.id}/download?token=${token}`);
  assert.strictEqual(dl.status, 200);
  assert.strictEqual(dl.headers.get('content-type'), 'application/pdf');

  const traversal = await fetch(`${base}/api/files/${record.id}/rename`, {
    method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: '../../escaped.pdf' })
  });
  assert.strictEqual(traversal.status, 400);

  const ok = await fetch(`${base}/api/files/${record.id}/rename`, {
    method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: 'renamed.pdf' })
  });
  assert.strictEqual(ok.status, 200);
  assert.ok(fs.existsSync(path.join(tmp, 'inbox', 'X000000000N0001', 'renamed.pdf')));
});

test('a tampered session token is rejected', async () => {
  const { token } = await (await login()).json();
  const tampered = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA');
  const res = await fetch(`${base}/api/files`, { headers: { Authorization: `Bearer ${tampered}` } });
  assert.strictEqual(res.status, 401);
});

test('access log redacts session tokens', () => {
  const logFile = require('../config').LOG_FILE;
  const content = fs.readFileSync(logFile, 'utf8');
  assert.ok(!/token=[A-Za-z0-9_-]{10,}/.test(content));
});

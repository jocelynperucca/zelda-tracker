import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { useServer, call, newUser, pool, sleep } from './helpers.js';

useServer();

describe('register', () => {
  it('requires username, email and password', async () => {
    const r = await call('POST', '/auth/register', { body: { username: 'a' } });
    assert.equal(r.status, 400);
  });
  it('rejects passwords under 8 characters and bad emails', async () => {
    assert.equal((await call('POST', '/auth/register', { body: { username: 'shorty', email: 's@x.com', password: 'short' } })).status, 400);
    assert.equal((await call('POST', '/auth/register', { body: { username: 'noat', email: 'no-at-sign', password: 'password123' } })).status, 400);
  });
  it('creates an account and returns a token', async () => {
    const r = await call('POST', '/auth/register', { body: { username: 'auth_alice', email: 'Alice@Example.com', password: 'password123' } });
    assert.equal(r.status, 201);
    assert.ok(r.body.token);
    assert.equal(r.body.user.username, 'auth_alice');
  });
  it('says which field is taken (409)', async () => {
    const dupName = await call('POST', '/auth/register', { body: { username: 'auth_alice', email: 'other@example.com', password: 'password123' } });
    assert.equal(dupName.status, 409);
    assert.match(dupName.body.message, /username/);
    const dupEmail = await call('POST', '/auth/register', { body: { username: 'auth_alice2', email: 'alice@example.com', password: 'password123' } });
    assert.equal(dupEmail.status, 409);
    assert.match(dupEmail.body.message, /email/);
  });
  it('stores only a bcrypt hash, never the password', async () => {
    const { rows } = await pool.query("SELECT password_hash FROM users WHERE username = 'auth_alice'");
    assert.notEqual(rows[0].password_hash, 'password123');
    assert.match(rows[0].password_hash, /^\$2[aby]\$10\$/);
  });
});

describe('login', () => {
  it('works with the username or the email (any case)', async () => {
    assert.equal((await call('POST', '/auth/login', { body: { username: 'auth_alice', password: 'password123' } })).status, 200);
    assert.equal((await call('POST', '/auth/login', { body: { username: 'ALICE@example.com', password: 'password123' } })).status, 200);
  });
  it('gives the same error for a wrong password and an unknown user', async () => {
    const wrongPw = await call('POST', '/auth/login', { body: { username: 'auth_alice', password: 'nope-nope' } });
    const noUser = await call('POST', '/auth/login', { body: { username: 'nobody_here', password: 'nope-nope' } });
    assert.equal(wrongPw.status, 401);
    assert.equal(noUser.status, 401);
    assert.equal(wrongPw.body.message, noUser.body.message);
  });
});

describe('protected routes', () => {
  it('need a valid token', async () => {
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('GET', '/auth/me', { token: 'not.a.token' })).status, 401);
    const { token } = await newUser('auth_bob');
    const me = await call('GET', '/auth/me', { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.username, 'auth_bob');
  });
  it("reject a token whose account was deleted", async () => {
    const { token, user } = await newUser('auth_gone');
    await pool.query('DELETE FROM users WHERE id = $1', [user.id]);
    assert.equal((await call('GET', '/games', { token })).status, 401);
  });
});

describe('change password', () => {
  it('needs the right current password (403, so the app does not log you out)', async () => {
    const { token } = await newUser('auth_carol', 'oldpass123');
    const r = await call('POST', '/auth/change-password', { token, body: { currentPassword: 'WRONG', newPassword: 'newpass456' } });
    assert.equal(r.status, 403);
  });
  it('rejects a short new password or the same password', async () => {
    const { token } = await call('POST', '/auth/login', { body: { username: 'auth_carol', password: 'oldpass123' } }).then((r) => r.body);
    assert.equal((await call('POST', '/auth/change-password', { token, body: { currentPassword: 'oldpass123', newPassword: 'short' } })).status, 400);
    assert.equal((await call('POST', '/auth/change-password', { token, body: { currentPassword: 'oldpass123', newPassword: 'oldpass123' } })).status, 400);
  });
  it('switches the password: the old one stops working, the new one logs in', async () => {
    const { token } = await call('POST', '/auth/login', { body: { username: 'auth_carol', password: 'oldpass123' } }).then((r) => r.body);
    const r = await call('POST', '/auth/change-password', { token, body: { currentPassword: 'oldpass123', newPassword: 'newpass456' } });
    assert.equal(r.status, 200);
    assert.equal((await call('POST', '/auth/login', { body: { username: 'auth_carol', password: 'oldpass123' } })).status, 401);
    assert.equal((await call('POST', '/auth/login', { body: { username: 'auth_carol', password: 'newpass456' } })).status, 200);
  });
});

describe('sign out everywhere', () => {
  // Token times are in whole seconds, so wait just over a second between
  // logging in and signing out, as two real devices would.
  it('changing the password signs out other devices but keeps this one', async () => {
    const { token: phone } = await newUser('auth_dave', 'davepass123');
    const { token: laptop } = (await call('POST', '/auth/login', { body: { username: 'auth_dave', password: 'davepass123' } })).body;
    await sleep(1100);
    const r = await call('POST', '/auth/change-password', { token: laptop, body: { currentPassword: 'davepass123', newPassword: 'davepass456' } });
    assert.equal(r.status, 200);
    assert.ok(r.body.token, 'returns a fresh token for this device');
    assert.equal((await call('GET', '/auth/me', { token: phone })).status, 401, 'other device is signed out');
    assert.equal((await call('GET', '/auth/me', { token: laptop })).status, 401, 'the old token on this device is replaced');
    assert.equal((await call('GET', '/auth/me', { token: r.body.token })).status, 200, 'the fresh token works');
  });
  it('"Sign out other devices" does the same without changing the password', async () => {
    const { token: phone } = await newUser('auth_erin', 'erinpass123');
    const { token: laptop } = (await call('POST', '/auth/login', { body: { username: 'auth_erin', password: 'erinpass123' } })).body;
    await sleep(1100);
    const r = await call('POST', '/auth/sign-out-others', { token: laptop });
    assert.equal(r.status, 200);
    assert.equal((await call('GET', '/games', { token: phone })).status, 401);
    assert.equal((await call('GET', '/games', { token: r.body.token })).status, 200);
    // logging in again afterwards works as normal
    const again = await call('POST', '/auth/login', { body: { username: 'auth_erin', password: 'erinpass123' } });
    assert.equal((await call('GET', '/games', { token: again.body.token })).status, 200);
  });
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { boundPort } from './helpers.mjs';
import { librarySlice, swapSlice } from '../coach/core/library.js';
import { ANFIT_GYM_PRESET } from '../coach/core/gym-preset.js';

const API = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET = 'a'.repeat(64);
const sign = (uid, sv = 0) => {
  const payload = `${uid}:${Date.now() + 3600_000}:${sv}:b`;
  const mac = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${mac}`;
};

test('AnFit Gym preset: assigned rollout, admin assignment, open policy, and lock', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-preset-'));
  fs.writeFileSync(path.join(dataDir, 'secret'), SECRET, { mode: 0o600 });
  fs.writeFileSync(path.join(dataDir, 'db.json'), JSON.stringify({
    users: [
      { id: 'u_admin', name: 'Admin', admin: true, owner: true, created: new Date().toISOString() },
      { id: 'u_member', name: 'Member', created: new Date().toISOString() }
    ],
    creds: [], subs: [], invites: []
  }));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: API, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: '0', DATA_DIR: dataDir, ORIGIN: 'http://localhost:8080', RP_ID: 'localhost' }
  });
  let errLog = '';
  child.stderr.on('data', d => { errLog += d; });
  t.after(() => { try { child.kill(); } catch {} fs.rmSync(dataDir, { recursive: true, force: true }); });
  const port = await boundPort(child, () => errLog);
  const base = `http://127.0.0.1:${port}`;
  const req = (p, { method = 'GET', uid = null, body = null } = {}) => fetch(base + p, {
    method,
    headers: {
      ...(uid ? { Authorization: `Bearer ${sign(uid)}` } : {}),
      ...(body != null ? { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' } : {})
    },
    ...(body != null ? { body: JSON.stringify(body) } : {})
  }).then(async r => ({ status: r.status, body: await r.json() }));

  // Default policy is 'assigned': anonymous & unassigned users do not see gym_preset.
  const anonCfg = await req('/api/config');
  assert.equal(anonCfg.status, 200);
  assert.equal(anonCfg.body.gym_preset, undefined);

  const memberCfg0 = await req('/api/config', { uid: 'u_member' });
  assert.equal(memberCfg0.status, 200);
  assert.equal(memberCfg0.body.gym_preset, undefined);

  // Non-admin cannot toggle gym preset endpoints.
  const denied1 = await req('/api/admin/user/gym-preset', { method: 'POST', uid: 'u_member', body: { id: 'u_member', enabled: true } });
  assert.equal(denied1.status, 403);
  const denied2 = await req('/api/admin/gym-preset', { method: 'POST', uid: 'u_member', body: { policy: 'open' } });
  assert.equal(denied2.status, 403);

  // Admin enables AnFit Gym for u_member.
  const enableRes = await req('/api/admin/user/gym-preset', { method: 'POST', uid: 'u_admin', body: { id: 'u_member', enabled: true } });
  assert.equal(enableRes.status, 200);
  assert.equal(enableRes.body.gymPreset, true);

  const memberCfg1 = await req('/api/config', { uid: 'u_member' });
  assert.equal(memberCfg1.body.gym_preset.id, ANFIT_GYM_PRESET.id);
  assert.equal(memberCfg1.body.gym_preset.name, 'AnFit Gym');
  assert.equal(memberCfg1.body.gym_preset.locked, false);
  assert.ok(memberCfg1.body.gym_preset.machines.includes('triceps-machine'));
  assert.ok(memberCfg1.body.gym_preset.machines.includes('leg-extension'));
  assert.ok(memberCfg1.body.gym_preset.machines.includes('leg-curl'));
  assert.ok(!memberCfg1.body.gym_preset.machines.includes('hack-squat'));

  // Admin itself was not assigned yet, so admin still sees undefined until assigned or policy opens.
  const adminCfg0 = await req('/api/config', { uid: 'u_admin' });
  assert.equal(adminCfg0.body.gym_preset, undefined);

  // Admin opens rollout to everyone and locks mode.
  const openRes = await req('/api/admin/gym-preset', { method: 'POST', uid: 'u_admin', body: { policy: 'open', locked: true } });
  assert.equal(openRes.status, 200);
  assert.equal(openRes.body.policy, 'open');
  assert.equal(openRes.body.locked, true);

  const adminCfg1 = await req('/api/config', { uid: 'u_admin' });
  assert.equal(adminCfg1.body.gym_preset.id, 'anfit-gym');
  assert.equal(adminCfg1.body.gym_preset.locked, true);
});

test('Coach library filters out preset excludeIds when gym profile is active', () => {
  const S = {
    equipFilterOn: true,
    activeEquipId: ANFIT_GYM_PRESET.id,
    equipProfiles: [{
      id: ANFIT_GYM_PRESET.id,
      name: ANFIT_GYM_PRESET.name,
      equipment: [...ANFIT_GYM_PRESET.equipment],
      machines: [...ANFIT_GYM_PRESET.machines],
      excludeIds: [...ANFIT_GYM_PRESET.excludeIds]
    }]
  };
  const slice = librarySlice(S, ANFIT_GYM_PRESET.equipment, { max: 500 });
  const ids = new Set(slice.map(e => e.id));
  for (const exId of ANFIT_GYM_PRESET.excludeIds) {
    assert.equal(ids.has(exId), false, `excluded id ${exId} must not appear in coach slice`);
  }
  const swaps = swapSlice(S, ANFIT_GYM_PRESET.equipment, '3666', { max: 36 });
  for (const exId of ANFIT_GYM_PRESET.excludeIds) {
    assert.equal(swaps.some(e => e.id === exId), false, `excluded id ${exId} must not appear in swap slice`);
  }
});

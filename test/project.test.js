import assert from 'node:assert/strict';
import test from 'node:test';
import { parseProject, projectKey, PROTOTYPE_ID } from '../src/project.js';

const faceTextures = { 'lower-hull:top': 'data:image/png;base64,iVBORw0KGgo=' };
const makerProject = {
  schemaVersion: 2,
  blueprintVersion: 1,
  projectId: 'test-project',
  blueprintId: 't34-85',
  modifiedAt: '2026-12-04T00:00:00.000Z',
  parts: { tracks: true, 'upper-hull': true, turret: true, barrel: false },
  turretYaw: 30,
  barrelPitch: 10,
  faceTextures: { 'turret:side-1-0': faceTextures['lower-hull:top'] }
};

test('keeps the identity and paint of a Gate 0 backup', () => {
  const migrated = parseProject({ schemaVersion: 1, blueprintId: PROTOTYPE_ID, projectId: 'tank-surface-study', faceTextures });
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.projectId, 'tank-surface-study');
  assert.deepEqual(migrated.faceTextures, faceTextures);
  assert.equal(projectKey(PROTOTYPE_ID), 'digital-hobbyverse-gate0-project-v1');
});

test('round-trips maker state and allocates independent local keys', () => {
  assert.deepEqual(parseProject(JSON.parse(JSON.stringify(makerProject))), makerProject);
  assert.notEqual(projectKey('t34-85'), projectKey('t14-armata'));
});

test('rejects incompatible versions, impossible assembly and malformed data', () => {
  for (const invalid of [
    { schemaVersion: 1 },
    { blueprintVersion: 2 },
    { blueprintId: 'unknown' },
    { turretYaw: 181 },
    { barrelPitch: '8' },
    { parts: { ...makerProject.parts, 'upper-hull': false } },
    { faceTextures: [] },
    { faceTextures: { 'turret:top': 'https://example.com/texture.png' } },
    { faceTextures: { 'turret:top': 'data:image/png;base64,garbage' } }
  ]) {
    assert.throws(() => parseProject({ ...makerProject, ...invalid }));
  }
});

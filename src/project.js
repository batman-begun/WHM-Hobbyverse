export const PROTOTYPE_ID = 'prototype-tank-01';
export const PART_IDS = ['tracks', 'upper-hull', 'turret', 'barrel'];
export const BLUEPRINT_IDS = [PROTOTYPE_ID, 't34-85', 't14-armata'];
export const MAX_BACKUP_BYTES = 8 * 1024 * 1024;

const validNumber = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const pngUrl = /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/;

export function projectKey(blueprintId) {
  return blueprintId === PROTOTYPE_ID
    ? 'digital-hobbyverse-gate0-project-v1'
    : `hobbyverse-project-${blueprintId}`;
}

export function parseProject(value) {
  if (!isRecord(value) || !BLUEPRINT_IDS.includes(value.blueprintId)
    || !isRecord(value.faceTextures) || typeof value.projectId !== 'string'
    || value.projectId.length === 0 || value.projectId.length > 100
    || Object.keys(value.faceTextures).length > 150
    || Object.entries(value.faceTextures).some(([key, url]) => (
      !/^[a-z0-9-]+:[a-z0-9-]+$/.test(key) || typeof url !== 'string' || !pngUrl.test(url)
    ))) {
    throw new Error('Invalid project');
  }
  const legacy = value.schemaVersion === 1 && value.blueprintId === PROTOTYPE_ID;
  const parts = value.blueprintId === PROTOTYPE_ID ? [] : PART_IDS;
  if (!legacy && (value.schemaVersion !== 2 || value.blueprintVersion !== 1
    || !isRecord(value.parts) || Object.keys(value.parts).length !== parts.length
    || parts.some((key) => typeof value.parts[key] !== 'boolean')
    || (value.parts.turret && !value.parts['upper-hull'])
    || (value.parts.barrel && !value.parts.turret)
    || !validNumber(value.turretYaw, -180, 180) || !validNumber(value.barrelPitch, -5, 15))) {
    throw new Error('Unsupported project version or assembly');
  }
  return {
    schemaVersion: 2,
    blueprintVersion: 1,
    projectId: value.projectId,
    blueprintId: value.blueprintId,
    modifiedAt: typeof value.modifiedAt === 'string' ? value.modifiedAt : '',
    parts: legacy ? {} : value.parts,
    turretYaw: legacy ? 0 : value.turretYaw,
    barrelPitch: legacy ? 0 : value.barrelPitch,
    faceTextures: value.faceTextures
  };
}

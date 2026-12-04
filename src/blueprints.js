import * as THREE from 'three';

export function buildPrototype({ model, makeMaterial, addPaintableBox }) {
  const trackMaterial = makeMaterial('#343a37', 0.9, 0.1);
  const rubberMaterial = makeMaterial('#242927', 0.94, 0.02);
  const steelMaterial = makeMaterial('#505750', 0.56, 0.22);
  const detailMaterial = makeMaterial('#4b554c', 0.68, 0.08);

  const trackBody = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.42, 4.14), trackMaterial);
  trackBody.position.set(0, 0.48, 0);
  trackBody.castShadow = true;
  trackBody.receiveShadow = true;
  model.add(trackBody);

  for (const side of [-1, 1]) {
    for (let index = 0; index < 6; index += 1) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.17, 24), rubberMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 1.535, 0.47, -1.52 + index * 0.61);
      wheel.castShadow = true;
      wheel.receiveShadow = true;
      model.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 20), steelMaterial);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(side * 1.63, 0.47, -1.52 + index * 0.61);
      model.add(hub);
    }

    const returnRoller = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 3.4), trackMaterial);
    returnRoller.position.set(side * 1.47, 0.77, 0);
    model.add(returnRoller);
  }

  addPaintableBox(model, 'lower-hull', 2.42, 0.58, 3.78, {
    position: [0, 0.93, -0.02],
    color: '#697261'
  });

  const upperDeck = addPaintableBox(model, 'upper-hull', 2.04, 0.3, 2.86, {
    position: [0, 1.32, -0.18],
    color: '#7a826d'
  });
  upperDeck.rotation.x = -0.025;

  addPaintableBox(model, 'front-glacis', 2.08, 0.14, 0.82, {
    position: [0, 1.26, 1.51],
    rotation: [-0.34, 0, 0],
    color: '#7a826d'
  });

  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 0.75), detailMaterial);
  rearDeck.position.set(0, 1.22, -1.62);
  rearDeck.castShadow = true;
  model.add(rearDeck);

  const fenderMaterial = makeMaterial('#697261', 0.8, 0.02);
  for (const side of [-1, 1]) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 3.75), fenderMaterial);
    fender.position.set(side * 1.48, 0.91, -0.04);
    fender.castShadow = true;
    model.add(fender);
  }

  const turretPivot = new THREE.Group();
  turretPivot.name = 'rotating-turret';
  turretPivot.position.set(0, 1.54, -0.23);
  model.add(turretPivot);

  addPaintableBox(turretPivot, 'turret', 1.68, 0.65, 1.8, {
    position: [0, 0.28, 0],
    color: '#737b68'
  });

  const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 48), steelMaterial);
  turretRing.position.set(0, 0.04, 0);
  turretPivot.add(turretRing);

  const mantlet = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), detailMaterial);
  mantlet.scale.set(1.12, 0.8, 0.8);
  mantlet.position.set(0, 0.33, 0.82);
  mantlet.castShadow = true;
  turretPivot.add(mantlet);

  const barrel = new THREE.Group();
  barrel.name = 'barrel-elevation';
  barrel.position.set(0, 0.33, 0.98);
  turretPivot.add(barrel);
  const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 1.9, 20), steelMaterial);
  cannon.rotation.x = Math.PI / 2;
  cannon.position.z = 0.88;
  cannon.castShadow = true;
  barrel.add(cannon);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 20), rubberMaterial);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.z = 1.82;
  barrel.add(muzzle);

  const hatchMaterial = makeMaterial('#596254', 0.8, 0.04);
  for (const offset of [-0.39, 0.39]) {
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 32), hatchMaterial);
    hatch.position.set(offset, 0.63, -0.2);
    hatch.castShadow = true;
    turretPivot.add(hatch);
  }

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 1.05, 8), steelMaterial);
  antenna.position.set(-0.62, 0.94, -0.55);
  antenna.rotation.z = -0.07;
  turretPivot.add(antenna);

  const rearLight = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.07), makeMaterial('#be6248', 0.4, 0.02));
  rearLight.position.set(0.68, 1.1, -2.0);
  model.add(rearLight);

  return { parts: {}, turret: turretPivot, barrel };
}


export const BLUEPRINTS = {
  'prototype-tank-01': { title: 'Phôi thử nghiệm', subtitle: 'Mô hình Gate 0' },
  't34-85': {
    title: 'T-34/85', subtitle: 'Nhà máy số 112 · cuối 1944',
    hull: { bottom: [1.2, 2.08], top: [1.24, 1.73], y: [0.62, 1.26] },
    turret: { radii: [[0.78, 0.86], [0.93, 0.98], [0.64, 0.73]], heights: [0.04, 0.35, 0.71], sides: 14 },
    z: 0.32, wheels: 5, travel: 1.62, wheelRadius: 0.34, trackX: 1.13, trackWidth: 0.37,
    color: '#637253', accent: '#79845d', steel: '#454841', barrelLength: 1.72
  },
  't14-armata': {
    title: 'T-14 Armata', subtitle: 'Ngoại hình duyệt binh · 2015',
    hull: { bottom: [1.24, 2.24], top: [1.47, 1.91], y: [0.58, 1.29] },
    turret: { radii: [[0.72, 0.91], [1.02, 1.12], [0.66, 0.78]], heights: [0.03, 0.33, 0.59], sides: 8 },
    z: -0.34, wheels: 7, travel: 1.8, wheelRadius: 0.265, trackX: 1.34, trackWidth: 0.42,
    color: '#536050', accent: '#6d765f', steel: '#3f4640', barrelLength: 2.36
  }
};

const vector = (point) => new THREE.Vector3(...point);
const radians = THREE.MathUtils.degToRad;

function addPanel(group, partId, name, corners, outside, material, addPaintSurface) {
  const normal = vector(corners[1]).sub(vector(corners[0]))
    .cross(vector(corners[2]).sub(vector(corners[0]))).normalize();
  const reverse = normal.dot(vector(outside)) < 0;
  if (reverse) normal.negate();
  const indices = [];
  for (let i = 1; i + 1 < corners.length; i += 1) {
    indices.push(0, ...(reverse ? [i + 1, i] : [i, i + 1]));
  }
  const quad = corners.length === 4;
  const xs = corners.map(([x]) => x);
  const zs = corners.map(([, , z]) => z);
  const minX = Math.min(...xs);
  const minZ = Math.min(...zs);
  const width = quad ? vector(corners[0]).distanceTo(vector(corners[1])) : Math.max(...xs) - minX;
  const height = quad ? vector(corners[0]).distanceTo(vector(corners[3])) : Math.max(...zs) - minZ;
  const uv = quad
    ? [0, 0, 1, 0, 1, 1, 0, 1]
    : corners.flatMap(([x, , z]) => [(x - minX) / width, (z - minZ) / height]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const panel = new THREE.Mesh(geometry, material);
  panel.castShadow = true;
  panel.receiveShadow = true;
  group.add(panel);
  const paint = addPaintSurface(group, partId, name, geometry, width, height);
  paint.position.copy(normal.multiplyScalar(0.002));
}

function addShell(group, id, rings, material, addPaintSurface) {
  for (let row = 1; row < rings.length; row += 1) {
    const lower = rings[row - 1];
    const upper = rings[row];
    for (let i = 0; i < lower.length; i += 1) {
      const next = (i + 1) % lower.length;
      const outside = [lower[i][0] + lower[next][0], 0, lower[i][2] + lower[next][2]];
      addPanel(group, id, `side-${row}-${i}`,
        [lower[i], lower[next], upper[next], upper[i]], outside, material, addPaintSurface);
    }
  }
  addPanel(group, id, 'top', rings.at(-1), [0, 1, 0], material, addPaintSurface);
}

function hullRing([width, length], y) {
  return [[-width, y, -length], [width, y, -length], [width, y, length], [-width, y, length]];
}

function turretRings({ radii, heights, sides }) {
  return radii.map(([radiusX, radiusZ], row) => Array.from({ length: sides }, (_, i) => {
    const angle = (i + 0.5) * Math.PI * 2 / sides;
    return [Math.cos(angle) * radiusX, heights[row], Math.sin(angle) * radiusZ];
  }));
}

function detail(parent, geometry, material, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function groupAt(parent, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function addTracks(parent, spec, modern, makeMaterial) {
  const tracks = groupAt(parent);
  const belt = makeMaterial('#303531');
  const rubber = makeMaterial('#272a27');
  const hub = makeMaterial(spec.color);
  const { wheelRadius, travel, trackX, trackWidth } = spec;
  const radius = wheelRadius + 0.055;
  const shape = new THREE.Shape();
  shape.moveTo(-travel, radius);
  shape.lineTo(travel, radius);
  shape.absarc(travel, 0, radius, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(-travel, -radius);
  shape.absarc(-travel, 0, radius, -Math.PI / 2, -Math.PI * 1.5, true);
  const track = new THREE.ExtrudeGeometry(shape, { depth: trackWidth, bevelEnabled: false, curveSegments: 8 });
  track.translate(0, 0, -trackWidth / 2);
  const height = radius + 0.04;
  for (const sign of [-1, 1]) {
    const x = trackX * sign;
    const outside = x + sign * (trackWidth / 2 + 0.005);
    detail(tracks, track, belt, [x, height, 0], [0, -Math.PI / 2, 0]);
    for (let i = 0; i < spec.wheels; i += 1) {
      const z = THREE.MathUtils.lerp(-travel + 0.22, travel - 0.22, i / (spec.wheels - 1));
      const wheelSize = modern ? wheelRadius * 0.77 : wheelRadius * 0.8;
      detail(tracks, new THREE.CylinderGeometry(wheelSize, wheelSize, 0.055, 18), rubber,
        [outside, height - 0.055, z], [0, 0, Math.PI / 2]);
      detail(tracks, new THREE.CylinderGeometry(wheelSize * 0.67, wheelSize * 0.67, 0.075, 14), hub,
        [outside + sign * 0.022, height - 0.055, z], [0, 0, Math.PI / 2]);
    }
    for (const z of [-travel, travel]) {
      detail(tracks, new THREE.CylinderGeometry(wheelRadius * 0.61, wheelRadius * 0.61, 0.055, 18), hub,
        [outside, height + 0.095, z], [0, 0, Math.PI / 2]);
    }
    for (let i = 0; i < 22; i += 1) {
      const z = THREE.MathUtils.lerp(-travel, travel, i / 21);
      detail(tracks, new THREE.BoxGeometry(trackWidth + 0.02, 0.018, 0.04), rubber,
        [x, height + radius + 0.005, z]);
    }
  }
  return tracks;
}

export function buildBlueprint(id, tools) {
  if (id === 'prototype-tank-01') return buildPrototype(tools);
  const { model, makeMaterial, addPaintableBox, addPaintSurface } = tools;
  const spec = BLUEPRINTS[id];
  const modern = id === 't14-armata';
  const hullColor = makeMaterial(spec.color);
  const turretColor = makeMaterial(spec.accent);
  const steel = makeMaterial(spec.steel, 0.64, 0.12);
  const tracks = addTracks(model, spec, modern, makeMaterial);
  const chassis = addPaintableBox(model, 'chassis', 2.04, 0.39, spec.hull.bottom[1] * 1.79,
    { position: [0, 0.51, 0], color: spec.color });
  chassis.name = 'chassis';

  const upperHull = groupAt(model);
  addShell(upperHull, 'upper-hull', [
    hullRing(spec.hull.bottom, spec.hull.y[0]),
    hullRing(spec.hull.top, spec.hull.y[1])
  ], hullColor, addPaintSurface);

  for (const side of [-1, 1]) {
    if (modern) {
      for (let i = 0; i < 4; i += 1) {
        addPaintableBox(upperHull, `skirt-${side === 1 ? 'r' : 'l'}-${i}`, 0.15, 0.32, 0.88,
          { position: [side * 1.51, 0.86, -1.32 + i * 0.9], color: spec.accent });
      }
    } else {
      detail(upperHull, new THREE.BoxGeometry(0.23, 0.055, 3.62), hullColor, [side * 1.27, 0.86, 0]);
      detail(upperHull, new THREE.CylinderGeometry(0.115, 0.115, 0.65, 14), turretColor,
        [side * 1.27, 1.01, -1.12], [Math.PI / 2, 0, 0]);
    }
  }
  for (let i = -2; i <= 2; i += 1) {
    detail(upperHull, new THREE.BoxGeometry(0.68, 0.028, 0.035), steel, [0, 1.3, -1.34 + i * 0.09]);
  }

  const turret = groupAt(upperHull, 0, spec.hull.y[1], spec.z);
  addShell(turret, 'turret', turretRings(spec.turret), turretColor, addPaintSurface);
  const roof = spec.turret.heights.at(-1);
  if (modern) {
    detail(turret, new THREE.BoxGeometry(0.2, 0.18, 0.18), steel, [-0.26, roof + 0.09, 0.11]);
    detail(turret, new THREE.BoxGeometry(0.28, 0.1, 0.3), hullColor, [0.28, roof + 0.05, -0.31]);
  } else {
    detail(turret, new THREE.CylinderGeometry(0.18, 0.2, 0.14, 24), turretColor, [-0.29, roof + 0.07, -0.22]);
    detail(turret, new THREE.CylinderGeometry(0.19, 0.19, 0.05, 24), hullColor, [0.27, roof + 0.025, -0.28]);
  }
  const barrel = groupAt(turret, 0, 0.35, modern ? 0.85 : 0.76);
  detail(barrel, new THREE.BoxGeometry(modern ? 0.38 : 0.3, 0.27, 0.28), turretColor, [0, 0, 0]);
  detail(barrel, new THREE.CylinderGeometry(0.051, 0.077, spec.barrelLength, 16), steel,
    [0, 0, spec.barrelLength / 2], [radians(90), 0, 0]);
  if (modern) {
    detail(barrel, new THREE.CylinderGeometry(0.096, 0.096, 0.62, 16), hullColor, [0, 0, 0.98], [radians(90), 0, 0]);
  }
  return { parts: { tracks, 'upper-hull': upperHull, turret, barrel }, turret, barrel };
}

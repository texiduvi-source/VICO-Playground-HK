import * as THREE from 'three';

export interface StreetZoneChunk {
  id: string;
  label: string;
  centerX: number;
  centerZ: number;
  radius: number;
  group: THREE.Group;
}

export interface StreetExpansionResult {
  group: THREE.Group;
  chunks: StreetZoneChunk[];
  updateStreaming: (playerX: number, playerZ: number, forceShowAll?: boolean) => string;
}

interface StreetSegmentSpec {
  cx: number;
  cy: number;
  cz: number;
  len: number;
  width: number;
  horizontal: boolean;
  includeProps?: boolean;
}

interface ShelterSpec {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface TowerSpec {
  x: number;
  yBase: number;
  z: number;
  w: number;
  d: number;
  h: number;
  bodyColor: string;
  accentColor: string;
  podiumH?: number;
}

interface DeckSpec {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  color?: string;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function createChunkBuilder(
  asphaltMat: THREE.MeshStandardMaterial,
  shared: {
    sidewalkMat: THREE.MeshStandardMaterial;
    stripeMat: THREE.MeshStandardMaterial;
    yellowLineMat: THREE.MeshStandardMaterial;
    metalMat: THREE.MeshStandardMaterial;
    planterMat: THREE.MeshStandardMaterial;
    foliageMat: THREE.MeshStandardMaterial;
    trunkMat: THREE.MeshStandardMaterial;
    lampGlowMat: THREE.MeshStandardMaterial;
    binOrangeMat: THREE.MeshStandardMaterial;
    glassShelterMat: THREE.MeshPhysicalMaterial;
    concreteDeckMat: THREE.MeshStandardMaterial;
    buildingWindowMat: THREE.MeshStandardMaterial;
    unitBox: THREE.BoxGeometry;
    unitPlane: THREE.PlaneGeometry;
    poleGeo: THREE.CylinderGeometry;
    lampHeadGeo: THREE.BoxGeometry;
    lampArmGeo: THREE.BoxGeometry;
    planterGeo: THREE.BoxGeometry;
    shrubGeo: THREE.DodecahedronGeometry;
    binGeo: THREE.CylinderGeometry;
    trunkGeo: THREE.CylinderGeometry;
    canopyGeo: THREE.DodecahedronGeometry;
  }
) {
  return (specs: {
    decks?: DeckSpec[];
    streets: StreetSegmentSpec[];
    shelters?: ShelterSpec[];
    towers?: TowerSpec[];
    treeRows?: Array<{ x1: number; z1: number; x2: number; z2: number; y: number; count: number }>;
  }): THREE.Group => {
    const target = new THREE.Group();

    const sidewalkTransforms: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
    const dashTransforms: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
    const yellowTransforms: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
    const poleTransforms: Array<{ x: number; y: number; z: number }> = [];
    const armTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = [];
    const headTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = [];
    const planterTransforms: Array<{ x: number; y: number; z: number }> = [];
    const shrubTransforms: Array<{ x: number; y: number; z: number; s: number }> = [];
    const binTransforms: Array<{ x: number; y: number; z: number }> = [];
    const trunkTransforms: Array<{ x: number; y: number; z: number; hScale: number }> = [];
    const canopyTransforms: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];

    if (specs.decks) {
      for (const dk of specs.decks) {
        const deckMat = dk.color
          ? new THREE.MeshStandardMaterial({ color: dk.color, roughness: 0.88 })
          : shared.concreteDeckMat;
        const deckMesh = new THREE.Mesh(shared.unitBox, deckMat);
        deckMesh.scale.set(dk.w, 0.72, dk.d);
        deckMesh.position.set(dk.x, dk.y, dk.z);
        deckMesh.receiveShadow = true;
        target.add(deckMesh);
      }
    }

    for (const seg of specs.streets) {
      const roadW = seg.horizontal ? seg.len : seg.width;
      const roadD = seg.horizontal ? seg.width : seg.len;
      const road = new THREE.Mesh(shared.unitBox, asphaltMat);
      road.scale.set(roadW, 0.08, roadD);
      road.position.set(seg.cx, seg.cy, seg.cz);
      road.receiveShadow = true;
      target.add(road);

      for (const side of [-1, 1]) {
        sidewalkTransforms.push({
          x: seg.horizontal ? seg.cx : seg.cx + side * (seg.width * 0.5 + 1.05),
          y: seg.cy + 0.06,
          z: seg.horizontal ? seg.cz + side * (seg.width * 0.5 + 1.05) : seg.cz,
          sx: seg.horizontal ? seg.len : 2.1,
          sy: 0.16,
          sz: seg.horizontal ? 2.1 : seg.len,
        });
        yellowTransforms.push({
          x: seg.horizontal ? seg.cx : seg.cx + side * (seg.width * 0.48),
          y: seg.cy + 0.052,
          z: seg.horizontal ? seg.cz + side * (seg.width * 0.48) : seg.cz,
          sx: seg.horizontal ? seg.len : 0.18,
          sz: seg.horizontal ? 0.18 : seg.len,
        });
      }

      const dashCount = Math.max(2, Math.floor(seg.len / 8));
      for (let i = 0; i < dashCount; i++) {
        const offset = -seg.len * 0.45 + (i / Math.max(1, dashCount - 1)) * (seg.len * 0.9);
        dashTransforms.push({
          x: seg.horizontal ? seg.cx + offset : seg.cx,
          y: seg.cy + 0.058,
          z: seg.horizontal ? seg.cz : seg.cz + offset,
          sx: seg.horizontal ? 3.2 : 0.28,
          sz: seg.horizontal ? 0.28 : 3.2,
        });
      }

      if (seg.includeProps !== false) {
        const propSteps = Math.max(2, Math.floor(seg.len / 30));
        for (let p = 0; p < propSteps; p++) {
          const off = -seg.len * 0.42 + (p / Math.max(1, propSteps - 1)) * (seg.len * 0.84);
          const sideSign = p % 2 === 0 ? 1 : -1;
          const px = seg.horizontal ? seg.cx + off : seg.cx + sideSign * (seg.width * 0.5 + 1.25);
          const pz = seg.horizontal ? seg.cz + sideSign * (seg.width * 0.5 + 1.25) : seg.cz + off;
          const rotY = seg.horizontal
            ? sideSign === 1
              ? Math.PI
              : 0
            : sideSign === 1
            ? -Math.PI / 2
            : Math.PI / 2;

          poleTransforms.push({ x: px, y: seg.cy + 2.6, z: pz });
          const armOffX = Math.sin(rotY) * 0.55;
          const armOffZ = Math.cos(rotY) * 0.55;
          armTransforms.push({ x: px + armOffX, y: seg.cy + 5.18, z: pz + armOffZ, rotY });
          headTransforms.push({ x: px + armOffX * 1.85, y: seg.cy + 5.16, z: pz + armOffZ * 1.85, rotY });

          const plX = px + (seg.horizontal ? 2.2 : 0);
          const plZ = pz + (seg.horizontal ? 0 : 2.2);
          planterTransforms.push({ x: plX, y: seg.cy + 0.35, z: plZ });
          shrubTransforms.push({ x: plX, y: seg.cy + 0.9, z: plZ, s: 0.9 + ((p * 37) % 10) * 0.025 });

          if (p % 2 === 0) {
            binTransforms.push({
              x: px - (seg.horizontal ? 1.9 : 0),
              y: seg.cy + 0.5,
              z: pz - (seg.horizontal ? 0 : 1.9),
            });
          }
        }
      }
    }

    if (specs.treeRows) {
      for (const row of specs.treeRows) {
        for (let i = 0; i < row.count; i++) {
          const t = row.count === 1 ? 0.5 : i / (row.count - 1);
          const tx = THREE.MathUtils.lerp(row.x1, row.x2, t);
          const tz = THREE.MathUtils.lerp(row.z1, row.z2, t);
          const scaleSeed = 0.85 + (((i * 29 + Math.abs(Math.round(tx + tz))) % 15) / 100) * 2.1;
          trunkTransforms.push({ x: tx, y: row.y + 1.45 * scaleSeed, z: tz, hScale: scaleSeed });
          canopyTransforms.push({
            x: tx,
            y: row.y + 3.1 * scaleSeed,
            z: tz,
            sx: 1.55 * scaleSeed,
            sy: 1.25 * scaleSeed,
            sz: 1.55 * scaleSeed,
          });
        }
      }
    }

    const addInstancedBoxes = (
      items: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }>,
      mat: THREE.Material
    ): void => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(shared.unitBox, mat, items.length);
      inst.receiveShadow = true;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        _dummy.position.set(it.x, it.y, it.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(it.sx, it.sy, it.sz);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      target.add(inst);
    };

    const addInstancedStripes = (
      items: Array<{ x: number; y: number; z: number; sx: number; sz: number }>,
      mat: THREE.Material
    ): void => {
      if (items.length === 0) return;
      const inst = new THREE.InstancedMesh(shared.unitPlane, mat, items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        _dummy.position.set(it.x, it.y, it.z);
        _dummy.rotation.set(-Math.PI / 2, 0, 0);
        _dummy.scale.set(it.sx, it.sz, 1);
        _dummy.updateMatrix();
        inst.setMatrixAt(i, _dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      target.add(inst);
    };

    addInstancedBoxes(sidewalkTransforms, shared.sidewalkMat);
    addInstancedStripes(dashTransforms, shared.stripeMat);
    addInstancedStripes(yellowTransforms, shared.yellowLineMat);

    if (poleTransforms.length > 0) {
      const poles = new THREE.InstancedMesh(shared.poleGeo, shared.metalMat, poleTransforms.length);
      for (let i = 0; i < poleTransforms.length; i++) {
        const p = poleTransforms[i];
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        poles.setMatrixAt(i, _dummy.matrix);
      }
      poles.instanceMatrix.needsUpdate = true;
      poles.computeBoundingSphere();
      target.add(poles);
    }

    if (armTransforms.length > 0) {
      const arms = new THREE.InstancedMesh(shared.lampArmGeo, shared.metalMat, armTransforms.length);
      const heads = new THREE.InstancedMesh(shared.lampHeadGeo, shared.lampGlowMat, headTransforms.length);
      for (let i = 0; i < armTransforms.length; i++) {
        const a = armTransforms[i];
        _dummy.position.set(a.x, a.y, a.z);
        _dummy.rotation.set(0, a.rotY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        arms.setMatrixAt(i, _dummy.matrix);

        const h = headTransforms[i];
        _dummy.position.set(h.x, h.y, h.z);
        _dummy.rotation.set(0, h.rotY, 0);
        _dummy.updateMatrix();
        heads.setMatrixAt(i, _dummy.matrix);
      }
      arms.instanceMatrix.needsUpdate = true;
      arms.computeBoundingSphere();
      heads.instanceMatrix.needsUpdate = true;
      heads.computeBoundingSphere();
      target.add(arms, heads);
    }

    if (planterTransforms.length > 0) {
      const planters = new THREE.InstancedMesh(shared.planterGeo, shared.planterMat, planterTransforms.length);
      const shrubs = new THREE.InstancedMesh(shared.shrubGeo, shared.foliageMat, shrubTransforms.length);
      for (let i = 0; i < planterTransforms.length; i++) {
        const p = planterTransforms[i];
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        planters.setMatrixAt(i, _dummy.matrix);

        const s = shrubTransforms[i];
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.scale.setScalar(s.s);
        _dummy.updateMatrix();
        shrubs.setMatrixAt(i, _dummy.matrix);
        _color.setHSL(0.36 + (i % 5) * 0.012, 0.58, 0.28 + (i % 4) * 0.03);
        shrubs.setColorAt(i, _color);
      }
      planters.instanceMatrix.needsUpdate = true;
      planters.computeBoundingSphere();
      shrubs.instanceMatrix.needsUpdate = true;
      if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
      shrubs.computeBoundingSphere();
      target.add(planters, shrubs);
    }

    if (binTransforms.length > 0) {
      const bins = new THREE.InstancedMesh(shared.binGeo, shared.binOrangeMat, binTransforms.length);
      for (let i = 0; i < binTransforms.length; i++) {
        const b = binTransforms[i];
        _dummy.position.set(b.x, b.y, b.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        bins.setMatrixAt(i, _dummy.matrix);
      }
      bins.instanceMatrix.needsUpdate = true;
      bins.computeBoundingSphere();
      target.add(bins);
    }

    if (trunkTransforms.length > 0) {
      const trunks = new THREE.InstancedMesh(shared.trunkGeo, shared.trunkMat, trunkTransforms.length);
      const canopies = new THREE.InstancedMesh(shared.canopyGeo, shared.foliageMat, canopyTransforms.length);
      for (let i = 0; i < trunkTransforms.length; i++) {
        const tr = trunkTransforms[i];
        _dummy.position.set(tr.x, tr.y, tr.z);
        _dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
        _dummy.scale.set(1, tr.hScale, 1);
        _dummy.updateMatrix();
        trunks.setMatrixAt(i, _dummy.matrix);

        const ca = canopyTransforms[i];
        _dummy.position.set(ca.x, ca.y, ca.z);
        _dummy.scale.set(ca.sx, ca.sy, ca.sz);
        _dummy.updateMatrix();
        canopies.setMatrixAt(i, _dummy.matrix);
        _color.setHSL(0.34 + (i % 6) * 0.014, 0.52, 0.25 + (i % 4) * 0.035);
        canopies.setColorAt(i, _color);
      }
      trunks.instanceMatrix.needsUpdate = true;
      trunks.computeBoundingSphere();
      canopies.instanceMatrix.needsUpdate = true;
      if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
      canopies.computeBoundingSphere();
      target.add(trunks, canopies);
    }

    if (specs.shelters) {
      for (const shSpec of specs.shelters) {
        const sh = new THREE.Group();
        sh.position.set(shSpec.x, shSpec.y, shSpec.z);
        sh.rotation.y = shSpec.yaw;
        const roof = new THREE.Mesh(shared.unitBox, shared.metalMat);
        roof.scale.set(4.6, 0.16, 1.85);
        roof.position.set(0, 2.55, 0);
        const backGlass = new THREE.Mesh(shared.unitBox, shared.glassShelterMat);
        backGlass.scale.set(4.4, 2.35, 0.08);
        backGlass.position.set(0, 1.32, -0.82);
        const sideL = new THREE.Mesh(shared.unitBox, shared.glassShelterMat);
        sideL.scale.set(0.08, 2.35, 1.6);
        sideL.position.set(-2.22, 1.32, -0.05);
        const sideR = new THREE.Mesh(shared.unitBox, shared.glassShelterMat);
        sideR.scale.set(0.08, 2.35, 1.6);
        sideR.position.set(2.22, 1.32, -0.05);
        const bench = new THREE.Mesh(shared.unitBox, shared.metalMat);
        bench.scale.set(3.2, 0.12, 0.55);
        bench.position.set(0, 0.52, -0.45);
        const ledStrip = new THREE.Mesh(shared.unitBox, shared.lampGlowMat);
        ledStrip.scale.set(3.8, 0.14, 0.1);
        ledStrip.position.set(0, 2.38, 0.65);
        const totem = new THREE.Mesh(shared.poleGeo, shared.binOrangeMat);
        totem.scale.set(1.0, 0.56, 1.0);
        totem.position.set(2.8, 1.45, 0.45);
        sh.add(roof, backGlass, sideL, sideR, bench, ledStrip, totem);
        target.add(sh);
      }
    }

    if (specs.towers) {
      for (const tw of specs.towers) {
        const g = new THREE.Group();
        const podiumH = tw.podiumH ?? 5.5;
        const bodyMat = new THREE.MeshStandardMaterial({
          color: tw.bodyColor,
          roughness: 0.42,
          metalness: 0.35,
        });
        const accentMat = new THREE.MeshStandardMaterial({
          color: tw.accentColor,
          emissive: tw.accentColor,
          emissiveIntensity: 0.48,
          roughness: 0.25,
          metalness: 0.6,
        });
        const podium = new THREE.Mesh(shared.unitBox, shared.planterMat);
        podium.scale.set(tw.w + 2.4, podiumH, tw.d + 2.4);
        podium.position.set(tw.x, tw.yBase + podiumH * 0.5, tw.z);

        const body = new THREE.Mesh(shared.unitBox, bodyMat);
        body.scale.set(tw.w, tw.h, tw.d);
        body.position.set(tw.x, tw.yBase + podiumH + tw.h * 0.5, tw.z);

        const glassBand = new THREE.Mesh(shared.unitBox, shared.buildingWindowMat);
        glassBand.scale.set(tw.w + 0.16, tw.h * 0.86, tw.d + 0.16);
        glassBand.position.set(tw.x, tw.yBase + podiumH + tw.h * 0.52, tw.z);

        const crown = new THREE.Mesh(shared.unitBox, shared.metalMat);
        crown.scale.set(tw.w * 0.84, 2.2, tw.d * 0.84);
        crown.position.set(tw.x, tw.yBase + podiumH + tw.h + 1.1, tw.z);

        const neonRim = new THREE.Mesh(shared.unitBox, accentMat);
        neonRim.scale.set(tw.w + 0.35, 0.45, tw.d + 0.35);
        neonRim.position.set(tw.x, tw.yBase + podiumH + tw.h - 0.6, tw.z);

        g.add(podium, body, glassBand, crown, neonRim);
        target.add(g);
      }
    }

    return target;
  };
}

export function buildExpandedStreetsAndDetails(
  asphaltMat: THREE.MeshStandardMaterial
): StreetExpansionResult {
  const group = new THREE.Group();

  const shared = {
    sidewalkMat: new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 }),
    stripeMat: new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    yellowLineMat: new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    metalMat: new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.75 }),
    planterMat: new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.82 }),
    foliageMat: new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 }),
    trunkMat: new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.95 }),
    lampGlowMat: new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fde047',
      emissiveIntensity: 1.35,
    }),
    binOrangeMat: new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.55 }),
    glassShelterMat: new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      roughness: 0.08,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    concreteDeckMat: new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.86 }),
    buildingWindowMat: new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.16,
      metalness: 0.85,
      transparent: true,
      opacity: 0.48,
    }),
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    unitPlane: new THREE.PlaneGeometry(1, 1),
    poleGeo: new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6),
    lampHeadGeo: new THREE.BoxGeometry(0.65, 0.12, 0.35),
    lampArmGeo: new THREE.BoxGeometry(0.1, 0.1, 1.15),
    planterGeo: new THREE.BoxGeometry(1.1, 0.55, 1.1),
    shrubGeo: new THREE.DodecahedronGeometry(0.56, 0),
    binGeo: new THREE.CylinderGeometry(0.24, 0.22, 0.85, 8),
    trunkGeo: new THREE.CylinderGeometry(0.18, 0.28, 2.9, 6),
    canopyGeo: new THREE.DodecahedronGeometry(1.0, 0),
  };

  const buildChunk = createChunkBuilder(asphaltMat, shared);

  // Zone 1: TST East, Hung Hom Bay & BYD Dealership Boulevard Expansion
  const tstEastGroup = buildChunk({
    decks: [
      { x: 222, y: -0.34, z: -28, w: 162, d: 158, color: '#cbd5e1' },
      { x: 235, y: -0.32, z: 38, w: 118, d: 28, color: '#94a3b8' },
    ],
    streets: [
      { cx: 196, cy: 0.04, cz: 16, len: 192, width: 10.5, horizontal: true },
      { cx: 212, cy: 0.04, cz: -34, len: 126, width: 9.8, horizontal: false },
      { cx: 204, cy: 0.04, cz: -44, len: 178, width: 9.5, horizontal: true },
      { cx: 268, cy: 0.04, cz: -28, len: 132, width: 10.0, horizontal: false },
      { cx: 218, cy: 0.04, cz: -88, len: 148, width: 9.2, horizontal: true },
      { cx: 292, cy: 0.04, cz: 8, len: 102, width: 9.2, horizontal: false },
    ],
    shelters: [
      { x: 146, y: 0.14, z: 22.8, yaw: Math.PI },
      { x: 184, y: 0.14, z: 22.8, yaw: Math.PI },
      { x: 250, y: 0.14, z: 22.8, yaw: Math.PI },
      { x: 260, y: 0.14, z: -36.5, yaw: Math.PI },
    ],
    towers: [
      { x: 242, yBase: 0, z: -64, w: 18, d: 16, h: 46, bodyColor: '#334155', accentColor: '#38bdf8' },
      { x: 242, yBase: 0, z: -18, w: 20, d: 16, h: 38, bodyColor: '#475569', accentColor: '#fbbf24' },
      { x: 288, yBase: 0, z: -64, w: 16, d: 16, h: 52, bodyColor: '#1e293b', accentColor: '#34d399' },
      { x: 184, yBase: 0, z: -68, w: 22, d: 14, h: 32, bodyColor: '#64748b', accentColor: '#f43f5e' },
    ],
    treeRows: [
      { x1: 158, z1: 36, x2: 286, z2: 36, y: 0.08, count: 10 },
      { x1: 260, z1: -76, x2: 260, z2: 4, y: 0.08, count: 7 },
    ],
  });
  group.add(tstEastGroup);

  // Zone 2: TST West, West Kowloon Cultural Promenade & Ro-Ro Pier Access
  const tstWestGroup = buildChunk({
    decks: [
      { x: -228, y: -0.34, z: -18, w: 168, d: 150, color: '#cbd5e1' },
      { x: -192, y: -0.05, z: 52, w: 32, d: 24 },
      { x: -264, y: -0.3, z: 46, w: 72, d: 28, color: '#94a3b8' },
    ],
    streets: [
      { cx: -198, cy: 0.04, cz: 24, len: 168, width: 10.4, horizontal: true },
      { cx: -192, cy: 0.04, cz: 46, len: 60, width: 11.0, horizontal: false, includeProps: false },
      { cx: -242, cy: 0.04, cz: -26, len: 126, width: 10.0, horizontal: false },
      { cx: -214, cy: 0.04, cz: -38, len: 146, width: 9.6, horizontal: true },
      { cx: -282, cy: 0.04, cz: -14, len: 114, width: 9.4, horizontal: false },
      { cx: -218, cy: 0.04, cz: -78, len: 138, width: 9.2, horizontal: true },
    ],
    shelters: [
      { x: -152, y: 0.14, z: 30.8, yaw: Math.PI },
      { x: -226, y: 0.14, z: 30.8, yaw: Math.PI },
      { x: -252, y: 0.14, z: -31, yaw: Math.PI / 2 },
    ],
    towers: [
      { x: -216, yBase: 0, z: -6, w: 18, d: 16, h: 48, bodyColor: '#1e293b', accentColor: '#22d3ee' },
      { x: -262, yBase: 0, z: -56, w: 18, d: 16, h: 64, bodyColor: '#0f172a', accentColor: '#a855f7' },
      { x: -216, yBase: 0, z: -58, w: 20, d: 14, h: 42, bodyColor: '#334155', accentColor: '#f59e0b' },
      { x: -264, yBase: 0, z: -6, w: 16, d: 16, h: 36, bodyColor: '#475569', accentColor: '#38bdf8' },
    ],
    treeRows: [
      { x1: -292, z1: 38, x2: -178, z2: 38, y: 0.08, count: 9 },
      { x1: -232, z1: -72, x2: -232, z2: 14, y: 0.08, count: 7 },
    ],
  });
  group.add(tstWestGroup);

  // Zone 3: TST North · Jordan / Nathan Rd Extension & Temple Street Grid
  const tstNorthGroup = buildChunk({
    decks: [{ x: 0, y: -0.34, z: -212, w: 276, d: 118, color: '#cbd5e1' }],
    streets: [
      { cx: 0, cy: 0.04, cz: -172, len: 256, width: 10.6, horizontal: true },
      { cx: 0, cy: 0.04, cz: -218, len: 256, width: 9.8, horizontal: true },
      { cx: 0, cy: 0.04, cz: -256, len: 248, width: 9.4, horizontal: true },
      { cx: -86, cy: 0.04, cz: -214, len: 102, width: 9.5, horizontal: false },
      { cx: -22, cy: 0.04, cz: -214, len: 102, width: 11.2, horizontal: false },
      { cx: 46, cy: 0.04, cz: -214, len: 102, width: 9.5, horizontal: false },
      { cx: 104, cy: 0.04, cz: -214, len: 102, width: 9.2, horizontal: false },
    ],
    shelters: [
      { x: -14, y: 0.14, z: -182, yaw: -Math.PI / 2 },
      { x: -30, y: 0.14, z: -232, yaw: Math.PI / 2 },
      { x: 38, y: 0.14, z: -179, yaw: Math.PI },
    ],
    towers: [
      { x: -56, yBase: 0, z: -195, w: 22, d: 16, h: 34, bodyColor: '#475569', accentColor: '#f43f5e' },
      { x: 12, yBase: 0, z: -195, w: 20, d: 16, h: 42, bodyColor: '#334155', accentColor: '#fbbf24' },
      { x: 76, yBase: 0, z: -195, w: 18, d: 16, h: 46, bodyColor: '#1e293b', accentColor: '#38bdf8' },
      { x: -56, yBase: 0, z: -238, w: 20, d: 16, h: 38, bodyColor: '#64748b', accentColor: '#22c55e' },
      { x: 14, yBase: 0, z: -238, w: 22, d: 16, h: 48, bodyColor: '#1e293b', accentColor: '#ec4899' },
      { x: 76, yBase: 0, z: -238, w: 20, d: 16, h: 36, bodyColor: '#334155', accentColor: '#f97316' },
    ],
    treeRows: [
      { x1: -116, z1: -164, x2: 112, z2: -164, y: 0.08, count: 14 },
      { x1: -12, z1: -250, x2: -12, z2: -180, y: 0.08, count: 6 },
    ],
  });
  group.add(tstNorthGroup);

  // Zone 4: Hong Kong Island West · Sheung Wan, Sai Ying Pun & Kennedy Town Extension
  const hkIslandWestGroup = buildChunk({
    decks: [
      { x: -214, y: -0.15, z: 268, w: 204, d: 212, color: '#cbd5e1' },
      { x: -214, y: -0.14, z: 164, w: 192, d: 20, color: '#94a3b8' },
    ],
    streets: [
      { cx: -206, cy: 0.22, cz: 194, len: 184, width: 10.2, horizontal: true },
      { cx: -206, cy: 0.22, cz: 232, len: 188, width: 10.2, horizontal: true },
      { cx: -206, cy: 0.22, cz: 274, len: 184, width: 9.8, horizontal: true },
      { cx: -206, cy: 0.22, cz: 318, len: 176, width: 9.5, horizontal: true },
      { cx: -144, cy: 0.22, cz: 256, len: 142, width: 9.6, horizontal: false },
      { cx: -202, cy: 0.22, cz: 256, len: 142, width: 9.8, horizontal: false },
      { cx: -264, cy: 0.22, cz: 256, len: 142, width: 9.8, horizontal: false },
    ],
    shelters: [
      { x: -132, y: 0.3, z: 239, yaw: Math.PI },
      { x: -186, y: 0.3, z: 201, yaw: Math.PI },
      { x: -242, y: 0.3, z: 281, yaw: Math.PI },
      { x: -268, y: 0.3, z: 239, yaw: Math.PI / 2 },
    ],
    towers: [
      { x: -172, yBase: 0.2, z: 214, w: 18, d: 14, h: 48, bodyColor: '#334155', accentColor: '#38bdf8' },
      { x: -232, yBase: 0.2, z: 214, w: 18, d: 14, h: 56, bodyColor: '#1e293b', accentColor: '#f59e0b' },
      { x: -286, yBase: 0.2, z: 214, w: 16, d: 14, h: 40, bodyColor: '#475569', accentColor: '#22d3ee' },
      { x: -172, yBase: 0.2, z: 252, w: 20, d: 15, h: 42, bodyColor: '#64748b', accentColor: '#fb7185' },
      { x: -232, yBase: 0.2, z: 252, w: 18, d: 15, h: 62, bodyColor: '#0f172a', accentColor: '#34d399' },
      { x: -286, yBase: 0.2, z: 294, w: 18, d: 15, h: 52, bodyColor: '#334155', accentColor: '#facc15' },
      { x: -232, yBase: 0.2, z: 296, w: 20, d: 14, h: 44, bodyColor: '#475569', accentColor: '#a855f7' },
    ],
    treeRows: [
      { x1: -298, z1: 166, x2: -128, z2: 166, y: 0.22, count: 11 },
      { x1: -292, z1: 332, x2: -138, z2: 332, y: 0.22, count: 10 },
    ],
  });
  group.add(hkIslandWestGroup);

  // Zone 5: Hong Kong Island East · North Point, Quarry Bay, Tai Koo & Shau Kei Wan Extension
  const hkIslandEastGroup = buildChunk({
    decks: [
      { x: 348, y: -0.15, z: 264, w: 194, d: 206, color: '#cbd5e1' },
      { x: 348, y: -0.14, z: 164, w: 182, d: 20, color: '#94a3b8' },
    ],
    streets: [
      { cx: 344, cy: 0.22, cz: 192, len: 178, width: 10.2, horizontal: true },
      { cx: 344, cy: 0.22, cz: 224, len: 182, width: 10.0, horizontal: true },
      { cx: 344, cy: 0.22, cz: 268, len: 180, width: 9.8, horizontal: true },
      { cx: 344, cy: 0.22, cz: 314, len: 172, width: 9.5, horizontal: true },
      { cx: 294, cy: 0.22, cz: 254, len: 142, width: 9.6, horizontal: false },
      { cx: 348, cy: 0.22, cz: 254, len: 142, width: 9.8, horizontal: false },
      { cx: 404, cy: 0.22, cz: 254, len: 142, width: 9.6, horizontal: false },
    ],
    shelters: [
      { x: 258, y: 0.3, z: 231, yaw: Math.PI },
      { x: 320, y: 0.3, z: 199, yaw: Math.PI },
      { x: 374, y: 0.3, z: 275, yaw: Math.PI },
      { x: 408, y: 0.3, z: 232, yaw: -Math.PI / 2 },
    ],
    towers: [
      { x: 320, yBase: 0.2, z: 208, w: 18, d: 14, h: 52, bodyColor: '#1e293b', accentColor: '#38bdf8' },
      { x: 376, yBase: 0.2, z: 208, w: 20, d: 14, h: 58, bodyColor: '#334155', accentColor: '#34d399' },
      { x: 422, yBase: 0.2, z: 208, w: 16, d: 14, h: 44, bodyColor: '#475569', accentColor: '#f59e0b' },
      { x: 320, yBase: 0.2, z: 246, w: 20, d: 16, h: 46, bodyColor: '#64748b', accentColor: '#f43f5e' },
      { x: 376, yBase: 0.2, z: 246, w: 18, d: 16, h: 64, bodyColor: '#0f172a', accentColor: '#22d3ee' },
      { x: 320, yBase: 0.2, z: 292, w: 18, d: 15, h: 48, bodyColor: '#334155', accentColor: '#fde047' },
      { x: 376, yBase: 0.2, z: 292, w: 18, d: 15, h: 42, bodyColor: '#1e293b', accentColor: '#a855f7' },
    ],
    treeRows: [
      { x1: 268, z1: 166, x2: 428, z2: 166, y: 0.22, count: 11 },
      { x1: 274, z1: 328, x2: 424, z2: 328, y: 0.22, count: 10 },
    ],
  });
  group.add(hkIslandEastGroup);

  // Zone 6: Hong Kong Island Mid-Levels & Happy Valley Upper Terrace Boulevard
  const hkMidLevelsGroup = buildChunk({
    decks: [{ x: 32, y: -0.15, z: 404, w: 392, d: 106, color: '#94a3b8' }],
    streets: [
      { cx: 32, cy: 0.22, cz: 378, len: 368, width: 10.2, horizontal: true },
      { cx: 32, cy: 0.22, cz: 428, len: 344, width: 9.8, horizontal: true },
      { cx: -116, cy: 0.22, cz: 402, len: 68, width: 9.4, horizontal: false },
      { cx: -12, cy: 0.22, cz: 402, len: 68, width: 9.8, horizontal: false },
      { cx: 92, cy: 0.22, cz: 402, len: 68, width: 9.4, horizontal: false },
      { cx: 188, cy: 0.22, cz: 402, len: 68, width: 9.2, horizontal: false },
    ],
    shelters: [
      { x: -64, y: 0.3, z: 385, yaw: Math.PI },
      { x: 42, y: 0.3, z: 385, yaw: Math.PI },
      { x: 142, y: 0.3, z: 385, yaw: Math.PI },
    ],
    towers: [
      { x: -78, yBase: 0.2, z: 404, w: 22, d: 14, h: 48, bodyColor: '#e2e8f0', accentColor: '#38bdf8' },
      { x: 24, yBase: 0.2, z: 404, w: 20, d: 14, h: 56, bodyColor: '#cbd5e1', accentColor: '#f59e0b' },
      { x: 132, yBase: 0.2, z: 404, w: 22, d: 14, h: 44, bodyColor: '#cbd5e1', accentColor: '#10b981' },
      { x: -38, yBase: 0.2, z: 444, w: 20, d: 12, h: 36, bodyColor: '#94a3b8', accentColor: '#fde047' },
      { x: 76, yBase: 0.2, z: 444, w: 20, d: 12, h: 40, bodyColor: '#94a3b8', accentColor: '#38bdf8' },
    ],
    treeRows: [
      { x1: -146, z1: 368, x2: 208, z2: 368, y: 0.22, count: 18 },
      { x1: -136, z1: 438, x2: 196, z2: 438, y: 0.22, count: 16 },
    ],
  });
  group.add(hkMidLevelsGroup);

  const chunks: StreetZoneChunk[] = [
    { id: 'tst_east_byd', label: 'TST East · Hung Hom & Concesionario BYD', centerX: 222, centerZ: -20, radius: 220, group: tstEastGroup },
    { id: 'tst_west_roro', label: 'West Kowloon · Muelle BYD Explorer Ro-Ro', centerX: -224, centerZ: 0, radius: 230, group: tstWestGroup },
    { id: 'tst_north_jordan', label: 'Jordan · Nathan Rd Norte & Temple St', centerX: 0, centerZ: -214, radius: 240, group: tstNorthGroup },
    { id: 'hk_island_west', label: 'HK Island West · Sheung Wan & Kennedy Town', centerX: -214, centerZ: 262, radius: 245, group: hkIslandWestGroup },
    { id: 'hk_island_east', label: 'HK Island East · Quarry Bay & Tai Koo', centerX: 344, centerZ: 258, radius: 250, group: hkIslandEastGroup },
    { id: 'hk_mid_levels', label: 'Mid-Levels · Conduit & Happy Valley', centerX: 32, centerZ: 404, radius: 265, group: hkMidLevelsGroup },
  ];

  const updateStreaming = (playerX: number, playerZ: number, forceShowAll = false): string => {
    let activeZoneLabel = 'Tsim Sha Tsui · Victoria Harbour';
    let closest = Infinity;
    for (const chunk of chunks) {
      const dist = Math.hypot(playerX - chunk.centerX, playerZ - chunk.centerZ);
      chunk.group.visible = forceShowAll || dist <= chunk.radius;
      if (dist < closest && dist < 115) {
        closest = dist;
        activeZoneLabel = chunk.label;
      }
    }
    return activeZoneLabel;
  };

  return { group, chunks, updateStreaming };
}

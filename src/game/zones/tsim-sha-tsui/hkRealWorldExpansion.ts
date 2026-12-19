import * as THREE from 'three';
import {
  createBilingualSignTexture,
  createBuildingFacadeTexture,
  createCanvasTexture,
  createCrystalGlassMaterial,
  createPbrSurfaceMaterial,
} from '../../materials';

import { ElevatorContextInfo } from '../../types';

export interface ExpansionCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface ExpansionRooftop {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  roofY: number;
}

export interface ExpansionEscalatorZone {
  id: string;
  minX: number;
  maxX: number;
  startZ: number;
  endZ: number;
  startY: number;
  endY: number;
  dirZ: number;
  steps: THREE.Mesh[];
}

export interface WalkableMallRegion {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  groundY: number;
  f2Y: number;
  atriumVoid: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface IndoorNpcSpawnSpec {
  id: string;
  name: string;
  occupation: string;
  landmark: string;
  x: number;
  y: number;
  z: number;
  walkRadius: number;
  staticPose?: boolean;
  isFemaleExec?: boolean;
  shirtColor: string;
  handItem?: 'phone' | 'coffee' | 'bag' | 'none';
}

export interface HkExpansionContext {
  root: THREE.Group;
  colliders: ExpansionCollider[];
  neonMaterials: THREE.MeshStandardMaterial[];
  crystalMaterials: THREE.MeshStandardMaterial[];
  rooftops: ExpansionRooftop[];
  escalators: ExpansionEscalatorZone[];
  floatingMapBadges: THREE.Group[];
  maxAnisotropy: number;
  isSoftwareGl: boolean;
  promenadeMat: THREE.MeshStandardMaterial;
  asphaltMat: THREE.MeshStandardMaterial;
  sidewalkMat: THREE.MeshStandardMaterial;
  graniteMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  railMat: THREE.MeshStandardMaterial;
  stripeMat: THREE.MeshStandardMaterial;
  createBuildingElevator: (
    id: string,
    buildingName: string,
    ex: number,
    ez: number,
    maxShaftHeight: number,
    floors: ElevatorContextInfo['floors']
  ) => void;
  addIndoorShopper: (spec: IndoorNpcSpawnSpec) => void;
}

export interface HkExpansionRuntime {
  northPointTramGroup: THREE.Group;
  peakTramGroup: THREE.Group;
  fountainRings: THREE.Mesh[];
  walkableMalls: WalkableMallRegion[];
  updateLedAds: (elapsed: number, nightFactor: number) => void;
}

export function buildHkRealWorldExpansion(ctx: HkExpansionContext): HkExpansionRuntime {
  const {
    root,
    colliders,
    neonMaterials,
    crystalMaterials,
    rooftops,
    escalators,
    floatingMapBadges,
    maxAnisotropy,
    isSoftwareGl,
    promenadeMat,
    asphaltMat,
    sidewalkMat,
    graniteMat,
    brickMat,
    railMat,
    stripeMat,
    createBuildingElevator,
    addIndoorShopper,
  } = ctx;

  const group = new THREE.Group();
  root.add(group);

  const darkSlateMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.48, metalness: 0.35 });
  const hkRoadMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.78 });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 });
  const creamColonialMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.62 });
  const roofGreenMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.52 });
  const tealDomeMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.38, metalness: 0.25 });
  const goldAccentMat = new THREE.MeshPhysicalMaterial({
    color: '#f59e0b',
    metalness: 0.86,
    roughness: 0.22,
    clearcoat: 0.6,
  });
  const concreteViaductMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.68, metalness: 0.18 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 });
  const poolMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.12, metalness: 0.68 });
  const roofDeckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });
  const roofRailMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.25,
    metalness: 0.6,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.74 });

  const addBadge = (bx: number, by: number, bz: number, emoji: string, label: string, bg: string) => {
    const tex = createCanvasTexture(128, 128, (c, w, h) => {
      c.fillStyle = bg;
      c.beginPath();
      c.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = '#ffffff';
      c.font = 'bold 46px sans-serif';
      c.textAlign = 'center';
      c.fillText(emoji, w / 2, 66);
      c.font = 'bold 17px sans-serif';
      c.fillText(label.slice(0, 10), w / 2, 98);
    });
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, by, bz);
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
    );
    bGrp.add(disc);
    group.add(bGrp);
    floatingMapBadges.push(bGrp);
  };

  const addSignBoard = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    zh: string,
    en: string,
    bg: string,
    fg: string,
    border: string,
    ry = 0
  ) => {
    const tex = createBilingualSignTexture(zh, en, bg, fg, border, maxAnisotropy);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: 0.62,
    });
    neonMaterials.push(mat);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.28), mat);
    board.position.set(x, y, z);
    board.rotation.y = ry;
    group.add(board);
    return board;
  };

  const addStreetPostSign = (x: number, yBase: number, z: number, zh: string, en: string, ry = 0) => {
    const tex = createBilingualSignTexture(zh, en, '#f8fafc', '#0f172a', '#0284c7', maxAnisotropy);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8), railMat);
    pole.position.set(x, yBase + 1.5, z);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.76, 0.08), new THREE.MeshStandardMaterial({ map: tex }));
    board.position.set(x, yBase + 2.85, z);
    board.rotation.y = ry;
    group.add(pole, board);
  };

  const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.24 });
  const lobbyGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.14,
  });
  neonMaterials.push(lobbyGlowMat);

  const addEntranceDoor = (x: number, yBase: number, z: number, ry = 0, w = 3.4) => {
    const dg = new THREE.Group();
    dg.position.set(x, yBase, z);
    dg.rotation.y = ry;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, 2.9, 0.22), lobbyGlowMat);
    glass.position.y = 1.48;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 3.05, 0.28), doorFrameMat);
    frame.position.y = 1.52;
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.85, 0.32), darkSlateMat);
    divider.position.y = 1.45;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 0.24, 1.8), darkSlateMat);
    canopy.position.set(0, 3.35, 0.82);
    dg.add(frame, glass, divider, canopy);
    group.add(dg);
  };

  const addSkyscraper = (spec: {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    base: string;
    lit: string;
    zh: string;
    en: string;
    neonColor: string;
    isHkSide: boolean;
    elevatorOffset?: { dx: number; dz: number };
  }) => {
    const tex = createBuildingFacadeTexture(spec.base, spec.lit, 0.86, maxAnisotropy);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: spec.lit,
      emissiveIntensity: 0.24,
      roughness: 0.36,
      metalness: 0.38,
    });
    const crystal = createCrystalGlassMaterial(
      spec.isHkSide ? '#7dd3fc' : '#bae6fd',
      '#0ea5e9',
      0.18,
      0.26
    );
    crystalMaterials.push(crystal);
    neonMaterials.push(mat);

    const baseY = spec.isHkSide ? 0.2 : 0;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 1.6, 5.2, spec.d + 1.4), darkSlateMat);
    podium.position.set(spec.x, baseY + 2.6, spec.z);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, spec.d), mat);
    tower.position.set(spec.x, baseY + spec.h / 2, spec.z);
    tower.castShadow = !isSoftwareGl && spec.w >= 20;
    tower.receiveShadow = true;
    const skin = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.14, spec.h - 4.5, spec.d + 0.14), crystal);
    skin.position.set(spec.x, baseY + spec.h / 2 + 2.0, spec.z);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.72, 2.8, spec.d * 0.72), darkSlateMat);
    crown.position.set(spec.x, baseY + spec.h + 1.4, spec.z);
    const crownRim = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.76, 0.45, spec.d * 0.76),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: spec.neonColor,
        emissiveIntensity: 0.65,
      })
    );
    crownRim.position.set(spec.x, baseY + spec.h + 2.8, spec.z);

    const signZ = spec.isHkSide ? spec.z - spec.d / 2 - 0.85 : spec.z + spec.d / 2 + 0.85;
    addEntranceDoor(spec.x, baseY, signZ, spec.isHkSide ? Math.PI : 0, Math.min(4.2, spec.w * 0.24));
    addSignBoard(
      spec.x,
      baseY + 7.2,
      signZ,
      Math.min(spec.w * 0.85, 9.6),
      1.95,
      spec.zh,
      spec.en,
      '#090d16',
      spec.neonColor,
      spec.neonColor,
      spec.isHkSide ? Math.PI : 0
    );

    const roofPad = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.6, 0.18, spec.d - 0.6), roofDeckMat);
    roofPad.position.set(spec.x, baseY + spec.h + 0.09, spec.z);
    const parapetL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.9, spec.d), roofRailMat);
    parapetL.position.set(spec.x - spec.w / 2 + 0.2, baseY + spec.h + 0.5, spec.z);
    const parapetR = parapetL.clone();
    parapetR.position.x = spec.x + spec.w / 2 - 0.2;

    group.add(podium, tower, skin, crown, crownRim, roofPad, parapetL, parapetR);

    colliders.push({
      minX: spec.x - spec.w / 2 - 0.8,
      maxX: spec.x + spec.w / 2 + 0.8,
      minZ: spec.z - spec.d / 2 - 0.7,
      maxZ: spec.z + spec.d / 2 + 0.7,
      minY: baseY,
      maxY: baseY + spec.h,
    });
    const roofY = baseY + spec.h + 0.18;
    rooftops.push({
      id: spec.id,
      name: `Azotea · ${spec.en}`,
      minX: spec.x - spec.w / 2 + 0.4,
      maxX: spec.x + spec.w / 2 - 0.4,
      minZ: spec.z - spec.d / 2 + 0.4,
      maxZ: spec.z + spec.d / 2 - 0.4,
      roofY,
    });

    // Attach 7-stop panoramic elevator + roof bridge to every skyscraper
    const offX = spec.elevatorOffset ? spec.elevatorOffset.dx : spec.isHkSide ? -spec.w / 2 - 2.4 : spec.w / 2 + 2.4;
    const offZ = spec.elevatorOffset ? spec.elevatorOffset.dz : 0;
    const ex = spec.x + offX;
    const ez = spec.z + offZ;
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(Math.abs(offX) > spec.w / 2 ? 4.4 : 3.8, 0.28, Math.abs(offZ) > spec.d / 2 ? 4.4 : 3.8),
      roofDeckMat
    );
    bridge.position.set(
      (ex + THREE.MathUtils.clamp(ex, spec.x - spec.w / 2, spec.x + spec.w / 2)) / 2,
      roofY - 0.12,
      (ez + THREE.MathUtils.clamp(ez, spec.z - spec.d / 2, spec.z + spec.d / 2)) / 2
    );
    group.add(bridge);

    const floorStep = (spec.h - 2) / 5.5;
    createBuildingElevator(`elev_${spec.id}`, spec.en, ex, ez, roofY + 2.8, [
      { floor: 0, label: 'Planta Calle (G)', desc: 'Puerta Cristal y Vestíbulo', heightY: baseY + 0.05 },
      { floor: 1, label: 'Piso 1 (1F · Oficinas)', desc: 'Recepción y Despachos 101–103', heightY: Number((baseY + floorStep * 1).toFixed(1)) },
      { floor: 2, label: 'Piso 2 (2F · Sala Ejecutiva)', desc: 'Sala de Juntas y Oficinas 201–203', heightY: Number((baseY + floorStep * 2).toFixed(1)) },
      { floor: 3, label: 'Piso 3 (3F · Estudio Tech)', desc: 'Oficinas Doble Monitor 301–303', heightY: Number((baseY + floorStep * 3).toFixed(1)) },
      { floor: 4, label: 'Piso 4 (4F · Habitaciones)', desc: 'Suites Residenciales y Hotel 401–403', heightY: Number((baseY + floorStep * 4).toFixed(1)) },
      { floor: 5, label: 'Piso 5 (5F · Penthouse)', desc: 'Ático Oficina + Dormitorio VIP', heightY: Number((baseY + floorStep * 5).toFixed(1)) },
      { floor: 6, label: `Azotea (${spec.h}m · Top)`, desc: 'Mirador Panorámico Hong Kong', heightY: roofY },
    ]);
  };

  // ============================================================================
  // PART 1: TSIM SHA TSUI & KOWLOON REAL-WORLD EXPANSION (WEST OCEAN TERMINAL -> EAST HUNG HOM)
  // ============================================================================

  // 1A. Extended TST East, West & North Road Network (Kimberley Rd, Kowloon Park Dr, Cheong Wan Rd, Hung Hom)
  for (const [rz, rw] of [
    [10.5, 13],
    [-45.5, 11],
    [-88, 11],
    [-126, 11],
    [-164, 11],
    [-184, 10.5],
  ] as [number, number][]) {
    const westExt = new THREE.Mesh(new THREE.BoxGeometry(56, 0.045, rw), asphaltMat);
    westExt.position.set(-182, 0.012, rz);
    westExt.receiveShadow = true;
    const eastExt = new THREE.Mesh(new THREE.BoxGeometry(92, 0.045, rw), asphaltMat);
    eastExt.position.set(190, 0.012, rz);
    eastExt.receiveShadow = true;
    group.add(westExt, eastExt);
  }
  const kimberleyCentral = new THREE.Mesh(new THREE.BoxGeometry(272, 0.045, 10.5), asphaltMat);
  kimberleyCentral.position.set(14, 0.012, -184);
  kimberleyCentral.receiveShadow = true;
  group.add(kimberleyCentral);

  for (const rx of [-184, -152, 156, 202, 228]) {
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.05, 212), asphaltMat);
    nsRoad.position.set(rx, 0.015, -88);
    nsRoad.receiveShadow = true;
    group.add(nsRoad);
  }

  // TST North & East Expanded Sidewalk Blocks
  for (const [sx, sz, sw, sd] of [
    [125, -18, 52, 42],
    [125, -67, 52, 31],
    [125, -107, 52, 27],
    [125, -145, 52, 27],
    [179, -18, 36, 42],
    [179, -67, 36, 31],
    [179, -107, 36, 27],
    [179, -145, 36, 27],
    [-168, -67, 24, 31],
    [-168, -107, 24, 27],
    [-168, -145, 24, 27],
    [-40, -174, 150, 12],
    [115, -174, 140, 12],
    [240, -88, 16, 200],
  ] as [number, number, number, number][]) {
    const swMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.14, sd), sidewalkMat);
    swMesh.position.set(sx, -0.05, sz);
    swMesh.receiveShadow = true;
    group.add(swMesh);
  }
  addStreetPostSign(-36, 0, -177, '金巴利道 · 諾士佛臺', 'KIMBERLEY RD · KOWLOON', 0);
  addStreetPostSign(-146, 0, -40, '九龍公園徑 · 廣東道', 'KOWLOON PARK DR', Math.PI / 2);
  addStreetPostSign(222, 0, -36, '暢運道 · 紅磡站', 'CHEONG WAN RD · HUNG HOM', -Math.PI / 2);

  // TST East Promenade & Hung Hom Waterfront Extension (X = 145..242, Z = 17..44)
  const tstEastProm = new THREE.Mesh(new THREE.BoxGeometry(98, 0.4, 27), promenadeMat);
  tstEastProm.position.set(194, -0.2, 30.5);
  tstEastProm.receiveShadow = true;
  group.add(tstEastProm);

  const addTstRail = (x1: number, x2: number, z: number) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.95, 0.28), railMat);
    bar.position.set((x1 + x2) / 2, 0.47, z);
    group.add(bar);
    colliders.push({ minX: x1, maxX: x2, minZ: z - 0.3, maxZ: z + 0.3, minY: -1, maxY: 2 });
  };
  addTstRail(144, 187, 43.8);
  addTstRail(203, 217, 43.8);
  addTstRail(-198, -162, 43.8);

  // 1B. Ocean Terminal / Harbour City Pier (海港城 · 海運大廈) West of Star Ferry Pier (X = -152, Z = 43..64)
  const oceanPierDeck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.55, 22), promenadeMat);
  oceanPierDeck.position.set(-152, -0.15, 53);
  oceanPierDeck.receiveShadow = true;
  const otHall = new THREE.Mesh(new THREE.BoxGeometry(15, 5.2, 13), warmStoneMat);
  otHall.position.set(-152, 2.6, 51);
  otHall.castShadow = true;
  const otRoofDeck = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.35, 14.5), woodMat);
  otRoofDeck.position.set(-152, 5.35, 51);
  const otGlass = createCrystalGlassMaterial('#7dd3fc', '#0ea5e9', 0.2, 0.45);
  crystalMaterials.push(otGlass);
  const otObsRing = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.4, 13.2), otGlass);
  otObsRing.position.set(-152, 4.1, 51);
  group.add(oceanPierDeck, otHall, otRoofDeck, otObsRing);
  addSignBoard(-152, 6.2, 58.2, 11.5, 1.5, '海運大廈 · 海港城', 'OCEAN TERMINAL · HARBOUR CITY', '#0f172a', '#fde047', '#38bdf8', 0);
  colliders.push({ minX: -159.5, maxX: -144.5, minZ: 44.5, maxZ: 57.5, minY: 0, maxY: 6 });
  addBadge(-152, 7.6, 58, '🛳️', 'HARBOUR CTY', '#0284c7');

  // Harbour City Canton Road Luxury Towers (X = -115, Z = -66 & -108)
  addSkyscraper({
    id: 'b_harbour_city_gw',
    x: -115,
    z: -66,
    w: 20,
    d: 20,
    h: 48,
    base: '#0f172a',
    lit: '#bae6fd',
    zh: '港威大廈 · 海港城',
    en: 'GATEWAY · HARBOUR CITY',
    neonColor: '#38bdf8',
    isHkSide: false,
  });
  addSkyscraper({
    id: 'b_marco_polo_hk',
    x: -115,
    z: -108,
    w: 18,
    d: 18,
    h: 42,
    base: '#1e293b',
    lit: '#fde68a',
    zh: '馬哥孛羅香港酒店',
    en: 'MARCO POLO HONG KONG',
    neonColor: '#f59e0b',
    isHkSide: false,
  });

  // 1C. 1881 Heritage (Former Marine Police HQ) at Canton Rd & Salisbury Rd NW corner (X = -114, Z = -5)
  const heritage1881 = new THREE.Group();
  heritage1881.position.set(-114, 0, -5);
  const hPlatform = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 11), graniteMat);
  hPlatform.position.y = 0.7;
  const hMain = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.4, 8.2), warmStoneMat);
  hMain.position.y = 4.1;
  hMain.castShadow = true;
  for (let cx = -5.4; cx <= 5.4; cx += 2.7) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.2, 10), creamColonialMat);
    col.position.set(cx, 4.0, 4.4);
    heritage1881.add(col);
  }
  const timeBallTower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.5, 3.2), warmStoneMat);
  timeBallTower.position.set(4.5, 7.5, -1.2);
  const timeBallDome = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), roofGreenMat);
  timeBallDome.position.set(4.5, 11.2, -1.2);
  const timeBallMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.0, 8), goldAccentMat);
  timeBallMast.position.set(4.5, 13.5, -1.2);
  const timeBall = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), goldAccentMat);
  timeBall.position.set(4.5, 14.3, -1.2);
  heritage1881.add(hPlatform, hMain, timeBallTower, timeBallDome, timeBallMast, timeBall);
  group.add(heritage1881);
  addEntranceDoor(-114, 0, 0.45, 0, 3.6);
  addSignBoard(-114, 7.2, -0.5, 7.8, 1.3, '1881 HERITAGE', 'FORMER MARINE POLICE HQ', '#1c1917', '#fef08a', '#d97706', 0);
  colliders.push({ minX: -122, maxX: -106, minZ: -10.5, maxZ: 0.5, minY: 0, maxY: 12 });

  // Peninsula Forecourt Decorative Marble Planter Urns (X = -76 & -56, Z = -10.5, keeping doorway open!)
  for (const fx of [-76.5, -55.5]) {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.55, 16), warmStoneMat);
    basin.position.set(fx, 0.28, -10.5);
    const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.45, 0.9, 12), goldAccentMat);
    urn.position.set(fx, 0.9, -10.5);
    group.add(basin, urn);
  }

  // 1D. Kowloon Mosque & Islamic Centre (九龍清真寺) at Nathan Rd & Haiphong Rd NW Corner (X = -21, Z = -142)
  const mosqueGrp = new THREE.Group();
  mosqueGrp.position.set(-21, 0, -142);
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28, metalness: 0.1 });
  const mosqueBase = new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.1, 15.5), graniteMat);
  mosqueBase.position.y = 0.55;
  const mosqueHall = new THREE.Mesh(new THREE.BoxGeometry(13.5, 7.2, 13.5), marbleMat);
  mosqueHall.position.y = 4.7;
  mosqueHall.castShadow = true;
  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), marbleMat);
  mainDome.position.y = 8.2;
  const crescentFinial = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.6, 8), goldAccentMat);
  crescentFinial.position.y = 12.6;
  for (const mx of [-5.8, 5.8]) {
    for (const mz of [-5.8, 5.8]) {
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 11.2, 10), marbleMat);
      minaret.position.set(mx, 6.2, mz);
      const mCap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 10), tealDomeMat);
      mCap.position.set(mx, 12.6, mz);
      mosqueGrp.add(minaret, mCap);
    }
  }
  mosqueGrp.add(mosqueBase, mosqueHall, mainDome, crescentFinial);
  group.add(mosqueGrp);
  addEntranceDoor(-21, 1.1, -135.1, 0, 3.2);
  addSignBoard(-21, 6.6, -134.8, 7.6, 1.25, '九龍清真寺', 'KOWLOON MOSQUE · HAIPHONG RD', '#064e3b', '#f8fafc', '#34d399', 0);
  colliders.push({ minX: -28.8, maxX: -13.2, minZ: -149.8, maxZ: -134.2, minY: 0, maxY: 13 });

  // 1E. Kowloon Park (九龍公園) Sculpture Walk & Bird Lake North of Haiphong Rd (X = -82..-34, Z = -156..-133)
  const kParkLawn = new THREE.Mesh(new THREE.BoxGeometry(48, 0.14, 22), lawnMat);
  kParkLawn.position.set(-58, 0.05, -145);
  kParkLawn.receiveShadow = true;
  const kBirdLake = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 9), poolMat);
  kBirdLake.position.set(-64, 0.09, -145);
  const kPavilionBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.4, 8), graniteMat);
  kPavilionBase.position.set(-44, 0.25, -145);
  const kPavilionRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 8), roofGreenMat);
  kPavilionRoof.position.set(-44, 4.2, -145);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 8), woodMat);
    post.position.set(-44 + Math.cos(a) * 2.5, 1.9, -145 + Math.sin(a) * 2.5);
    group.add(post);
  }
  group.add(kParkLawn, kBirdLake, kPavilionBase, kPavilionRoof);
  addSignBoard(-58, 3.8, -133.5, 6.8, 1.15, '九龍公園', 'KOWLOON PARK · SCULPTURE WALK', '#14532d', '#fef08a', '#22c55e', 0);

  // 1F. Nathan Rd East Real Towers: Chungking Mansions (重慶大廈), iSQUARE & The Mira HK
  addSkyscraper({
    id: 'b_chungking_mansions',
    x: 47,
    z: -66,
    w: 14,
    d: 18,
    h: 34,
    base: '#334155',
    lit: '#fde68a',
    zh: '重慶大廈 · 彌敦道',
    en: 'CHUNGKING MANSIONS',
    neonColor: '#f97316',
    isHkSide: false,
    elevatorOffset: { dx: -9.4, dz: 0 },
  });
  addSkyscraper({
    id: 'b_isquare_nathan',
    x: 22,
    z: -108,
    w: 22,
    d: 18,
    h: 52,
    base: '#0c4a6e',
    lit: '#bae6fd',
    zh: '國際廣場 · iSQUARE',
    en: 'iSQUARE · NATHAN RD',
    neonColor: '#38bdf8',
    isHkSide: false,
    elevatorOffset: { dx: 0, dz: 11.4 },
  });
  addSkyscraper({
    id: 'b_the_mira_hk',
    x: 21,
    z: -146,
    w: 18,
    d: 18,
    h: 40,
    base: '#1e1b4b',
    lit: '#e0f2fe',
    zh: '美麗華廣場 · THE MIRA',
    en: 'THE MIRA HONG KONG',
    neonColor: '#ec4899',
    isHkSide: false,
  });

  // 1G. Tsim Sha Tsui East Real Landmarks (Science Museum, History Museum, Centenary Garden, Empire Centre, Kowloon Shangri-La, Hung Hom Pier)
  const sciMuseumGrp = new THREE.Group();
  sciMuseumGrp.position.set(114, 0, -108);
  const sciBody = new THREE.Mesh(new THREE.BoxGeometry(22, 14, 18), brickMat);
  sciBody.position.y = 7;
  sciBody.castShadow = true;
  const sciDome = new THREE.Mesh(new THREE.SphereGeometry(5.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), poolMat);
  sciDome.position.set(0, 14, 0);
  sciMuseumGrp.add(sciBody, sciDome);
  group.add(sciMuseumGrp);
  addSignBoard(114, 6.2, -98.2, 9.2, 1.5, '香港科學館 · 歷史館', 'HK SCIENCE & HISTORY MUSEUM', '#0f172a', '#38bdf8', '#f8fafc', 0);
  colliders.push({ minX: 103, maxX: 125, minZ: -117, maxZ: -99, minY: 0, maxY: 16 });

  addSkyscraper({
    id: 'b_hk_museum_history',
    x: 114,
    z: -146,
    w: 22,
    d: 18,
    h: 22,
    base: '#7c2d12',
    lit: '#fef08a',
    zh: '香港歷史博物館',
    en: 'HK MUSEUM OF HISTORY',
    neonColor: '#f59e0b',
    isHkSide: false,
  });

  // Urban Council Centenary Garden Fountain Plaza (X = 114, Z = -66)
  const centGarden = new THREE.Mesh(new THREE.BoxGeometry(24, 0.14, 20), lawnMat);
  centGarden.position.set(114, 0.05, -66);
  const centPool = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.22, 24), poolMat);
  centPool.position.set(114, 0.14, -66);
  const centJet = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 2.8, 12), warmStoneMat);
  centJet.position.set(114, 1.4, -66);
  group.add(centGarden, centPool, centJet);
  addSignBoard(114, 3.6, -55.5, 7.6, 1.2, '百週年紀念公園', 'CENTENARY GARDEN · TST E', '#064e3b', '#fef08a', '#34d399', 0);

  // Empire Centre & Kowloon Shangri-La (X = 114, Z = -22 & X = 176, Z = -22)
  addSkyscraper({
    id: 'b_kowloon_shangrila',
    x: 114,
    z: -22,
    w: 22,
    d: 22,
    h: 44,
    base: '#1e293b',
    lit: '#fde68a',
    zh: '九龍香格里拉 · 帝國中心',
    en: 'SHANGRI-LA · EMPIRE CENTRE',
    neonColor: '#fbbf24',
    isHkSide: false,
  });
  addSkyscraper({
    id: 'b_tst_east_regal',
    x: 176,
    z: -22,
    w: 22,
    d: 22,
    h: 40,
    base: '#0f172a',
    lit: '#bae6fd',
    zh: '尖東廣場 · 富豪九龍',
    en: 'TST EAST · REGAL KOWLOON',
    neonColor: '#38bdf8',
    isHkSide: false,
  });
  addSkyscraper({
    id: 'b_hunghom_coliseum',
    x: 176,
    z: -66,
    w: 24,
    d: 20,
    h: 28,
    base: '#312e81',
    lit: '#e0f2fe',
    zh: '紅磡體育館 · 都會',
    en: 'HUNG HOM COLISEUM',
    neonColor: '#a855f7',
    isHkSide: false,
  });

  // Hung Hom Ferry Pier (紅磡渡輪碼頭 · North Point Ferry Cross-Harbour Berth) at X = 195, Z = 50
  const hhPierDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.55, 16), promenadeMat);
  hhPierDeck.position.set(195, -0.15, 50);
  const hhPierRoof = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.45, 12.5), roofGreenMat);
  hhPierRoof.position.set(195, 4.4, 48);
  const hhPierWall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.6, 8.5), warmStoneMat);
  hhPierWall.position.set(195, 2.0, 46);
  group.add(hhPierDeck, hhPierRoof, hhPierWall);
  addSignBoard(195, 5.2, 41.2, 10.5, 1.5, '紅磡碼頭 · 往北角', 'HUNG HOM PIER ↔ NORTH POINT', '#14532d', '#fef08a', '#f8fafc', 0);
  colliders.push({ minX: 187.5, maxX: 202.5, minZ: 41.5, maxZ: 50.5, minY: 0, maxY: 5 });
  addBadge(195, 6.8, 44, '⛴️', 'HUNG HOM', '#059669');

  // ============================================================================
  // PART 2: HONG KONG ISLAND REAL-WORLD EXPANSION (CENTRAL -> ADMIRALTY -> WAN CHAI -> CAUSEWAY BAY -> FORTRESS HILL -> NORTH POINT)
  // ============================================================================

  // 2A. Extended Hong Kong Island Decks (Sheung Wan West -> Central -> Causeway Bay -> North Point -> Quarry Bay Taikoo)
  const hkWestDeck = new THREE.Mesh(new THREE.BoxGeometry(92, 0.7, 208), promenadeMat);
  hkWestDeck.position.set(-166, -0.15, 261.5);
  hkWestDeck.receiveShadow = true;

  const hkEastDeck = new THREE.Mesh(new THREE.BoxGeometry(204, 0.7, 208), promenadeMat);
  hkEastDeck.position.set(262, -0.15, 261.5);
  hkEastDeck.receiveShadow = true;
  group.add(hkWestDeck, hkEastDeck);

  // Extended East-West Roads across Sheung Wan -> Central -> Causeway Bay -> Fortress Hill -> North Point -> Quarry Bay
  const addHkRoadSeg = (x1: number, x2: number, z: number, width: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, 0.06, width), hkRoadMat);
    mesh.position.set((x1 + x2) / 2, 0.2, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  // Connaught / Gloucester / King's Rd Waterfront (Z=178)
  addHkRoadSeg(-204, -4, 178, 9.5);
  addHkRoadSeg(145, 356, 178, 9.5);
  // Des Voeux Rd -> Hennessy Rd -> Yee Wo St -> King's Rd Tramway Avenue (Z=198)
  addHkRoadSeg(-204, -98, 198, 10);
  addHkRoadSeg(142, 356, 198, 10);
  // Queen's Rd Central -> Lockhart / Causeway Rd (Z=228)
  addHkRoadSeg(-204, -98, 228, 10);
  addHkRoadSeg(142, 356, 228, 10);
  // Hollywood Rd / Caine Rd & Electric Rd East Connector (Z=258)
  addHkRoadSeg(-204, 142, 258, 9.5);
  addHkRoadSeg(220, 356, 258, 9.5);
  // Mid-Levels / Tai Hang / Braemar Hill Circular Blvd (Z=294)
  addHkRoadSeg(-204, -98, 294, 11);
  addHkRoadSeg(142, 356, 294, 11);

  // New North-South Cross Streets on HK Island (Sheung Wan Morrison St, Paterson St, North Point, Taikoo Place)
  for (const nsx of [-174, -132, 152, 172, 216, 252, 296, 326]) {
    const ns = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.06, 134), hkRoadMat);
    ns.position.set(nsx, 0.2, 232);
    ns.receiveShadow = true;
    group.add(ns);
  }

  // Extended HK Tramway ("Ding Ding" 電車) Dual Steel Rails from Sheung Wan / Central West (X=-160) -> North Point / Quarry Bay (X=308)
  const tramRailMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });
  for (const rz of [196.8, 199.2]) {
    const railW = new THREE.Mesh(new THREE.BoxGeometry(72, 0.04, 0.14), tramRailMat);
    railW.position.set(-126, 0.24, rz);
    const railE = new THREE.Mesh(new THREE.BoxGeometry(178, 0.04, 0.14), tramRailMat);
    railE.position.set(221, 0.24, rz);
    group.add(railW, railE);
  }

  // Second Operating Double-Decker HK Tram cruising East between Causeway Bay & North Point (Chun Yeung Street) with Visible Passengers
  const northPointTramGroup = new THREE.Group();
  northPointTramGroup.position.set(240, 0.24, 198);
  const npTramBlue = new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.4 });
  const npTramCream = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.45 });
  const npTramGlass = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.34,
    roughness: 0.12,
    depthWrite: false,
  });
  const nptLower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.45, 1.95), npTramBlue);
  nptLower.position.y = 0.85;
  const nptUpperFrame = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.42, 1.9), npTramCream);
  nptUpperFrame.position.y = 1.82;
  const nptUpperGlass = new THREE.Mesh(new THREE.BoxGeometry(6.9, 1.25, 1.88), npTramGlass);
  nptUpperGlass.position.y = 2.62;
  const nptRoof = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.14, 1.95), npTramBlue);
  nptRoof.position.y = 3.32;
  const npTramSignTex = createBilingualSignTexture('北角 · 春秧街電車', 'NORTH POINT · CHUN YEUNG ST', '#0c4a6e', '#fef08a', '#38bdf8', maxAnisotropy);
  const nptBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.44, 1.98),
    new THREE.MeshStandardMaterial({ map: npTramSignTex, emissiveMap: npTramSignTex, emissive: '#ffffff', emissiveIntensity: 0.6 })
  );
  nptBoard.position.y = 1.78;
  // Visible miniature 3D passengers seated inside upper & lower decks
  const npPaxColors = ['#f43f5e', '#38bdf8', '#fbbf24', '#10b981', '#a855f7', '#f8fafc'];
  const npHeadMat = new THREE.MeshStandardMaterial({ color: '#eab696', roughness: 0.7 });
  for (let pi = 0; pi < 8; pi++) {
    const px = -2.4 + (pi % 4) * 1.55;
    const pz = pi % 2 === 0 ? -0.42 : 0.42;
    const py = pi < 4 ? 2.22 : 0.92;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.42, 0.28),
      new THREE.MeshStandardMaterial({ color: npPaxColors[pi % npPaxColors.length], roughness: 0.6 })
    );
    body.position.set(px, py, pz);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), npHeadMat);
    head.position.set(px, py + 0.31, pz);
    northPointTramGroup.add(body, head);
  }
  northPointTramGroup.add(nptLower, nptUpperFrame, nptUpperGlass, nptRoof, nptBoard);
  group.add(northPointTramGroup);

  // Island Eastern Corridor (東區走廊) Elevated Coastal Expressway Viaduct (X = 164..304, Z = 168, Y = 6.5m)
  const iecDeck = new THREE.Mesh(new THREE.BoxGeometry(142, 0.75, 8.2), concreteViaductMat);
  iecDeck.position.set(234, 6.4, 168);
  const iecAsphalt = new THREE.Mesh(new THREE.BoxGeometry(142, 0.08, 7.2), asphaltMat);
  iecAsphalt.position.set(234, 6.82, 168);
  const iecRailN = new THREE.Mesh(new THREE.BoxGeometry(142, 0.75, 0.28), railMat);
  iecRailN.position.set(234, 7.15, 164.1);
  const iecRailS = iecRailN.clone();
  iecRailS.position.z = 171.9;
  group.add(iecDeck, iecAsphalt, iecRailN, iecRailS);
  for (let px = 170; px <= 300; px += 18) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.2, 2.2), concreteViaductMat);
    col.position.set(px, 3.2, 168);
    group.add(col);
    colliders.push({ minX: px - 0.9, maxX: px + 0.9, minZ: 166.9, maxZ: 169.1, minY: 0, maxY: 6.4 });
  }
  addSignBoard(210, 8.8, 164, 9.6, 1.4, '東區走廊 · 往北角/柴灣', 'ISLAND EASTERN CORRIDOR · NORTH POINT', '#064e3b', '#f8fafc', '#34d399', Math.PI);

  // 2B. CENTRAL FERRY PIERS ROW (中環碼頭 2-10號) ALONG Z = 152..162 (X = -132 to +10)
  const buildCentralPier = (
    px: number,
    zh: string,
    en: string,
    roofHex: string,
    isCentralNorthPoint = false
  ) => {
    const apron = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.55, 11.5), promenadeMat);
    apron.position.set(px, -0.05, 154);
    const hall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.6, 8.6), warmStoneMat);
    hall.position.set(px, 2.0, 157);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 0.42, 10.0),
      new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.48 })
    );
    roof.position.set(px, 4.1, 156.5);
    const gangway = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 5.2), woodMat);
    gangway.position.set(px, 0.12, 150.5);
    group.add(apron, hall, roof, gangway);
    addSignBoard(
      px,
      4.9,
      151.4,
      10.8,
      1.35,
      zh,
      en,
      isCentralNorthPoint ? '#7c2d12' : '#0f172a',
      '#fef08a',
      isCentralNorthPoint ? '#f97316' : '#38bdf8',
      Math.PI
    );
    addSignBoard(
      px,
      4.9,
      161.6,
      10.8,
      1.35,
      zh,
      en,
      isCentralNorthPoint ? '#7c2d12' : '#0f172a',
      '#fef08a',
      isCentralNorthPoint ? '#f97316' : '#38bdf8',
      0
    );
    colliders.push({ minX: px - 6.1, maxX: px + 6.1, minZ: 152.7, maxZ: 161.3, minY: 0, maxY: 4.5 });
  };

  buildCentralPier(-132, '中環2號 · 珀麗灣', 'CENTRAL PIER 2 · MA WAN', '#0369a1');
  buildCentralPier(-114, '中環3號 · 愉景灣', 'CENTRAL PIER 3 · DISCOVERY BAY', '#0369a1');
  buildCentralPier(-96, '中環4號 · 南丫島', 'CENTRAL PIER 4 · LAMMA', '#0f766e');
  buildCentralPier(-80, '中環5號 · 長洲', 'CENTRAL PIER 5 · CHEUNG CHAU', '#ea580c');
  buildCentralPier(-64, '中環6號 · 梅窩/坪洲', 'CENTRAL PIER 6 · MUI WO', '#ea580c');
  buildCentralPier(-34, '中環8號 · 海事博物館', 'CENTRAL PIER 8 · MARITIME MUSEUM', '#1e3a8a');
  // Central Pier for North Point & Hung Hom Ferries (right East of Observation Wheel!)
  buildCentralPier(12, '中環碼頭 ⇄ 北角渡輪', 'CENTRAL PIER · TO NORTH POINT FERRY', '#ea580c', true);
  addBadge(12, 6.8, 156, '⛴️', 'TO NORTH PT', '#ea580c');

  // 2C. CENTRAL & ADMIRALTY LANDMARKS (City Hall, HSBC Main Building, Tamar Park, Lippo Centre, Peak Tram Lower Terminus)
  // Hong Kong City Hall (香港大會堂) & Memorial Garden (X = 24, Z = 182)
  const cityHall = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 11), warmStoneMat);
  cityHall.position.set(24, 4.45, 184);
  cityHall.castShadow = true;
  group.add(cityHall);
  addSignBoard(24, 7.6, 178.3, 9.5, 1.35, '香港大會堂', 'HONG KONG CITY HALL', '#1e293b', '#f8fafc', '#38bdf8', Math.PI);
  colliders.push({ minX: 16, maxX: 32, minZ: 178.5, maxZ: 189.5, minY: 0, maxY: 9 });

  // HSBC Main Building (滙豐總行大廈) — Iconic Structural Exoskeleton & Glowing Atrium (X = 22, Z = 276)
  const hsbcGrp = new THREE.Group();
  hsbcGrp.position.set(22, 0.2, 276);
  const hsbcMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.78, roughness: 0.25 });
  const hsbcGlass = createCrystalGlassMaterial('#bae6fd', '#38bdf8', 0.28, 0.48);
  crystalMaterials.push(hsbcGlass);
  const hsbcCore = new THREE.Mesh(new THREE.BoxGeometry(14, 58, 12), hsbcGlass);
  hsbcCore.position.y = 31;
  hsbcGrp.add(hsbcCore);
  for (const sx of [-7.5, 0, 7.5]) {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 64, 13.4), hsbcMat);
    mast.position.set(sx, 32, 0);
    hsbcGrp.add(mast);
  }
  for (let ly = 14; ly <= 52; ly += 13) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.85, 13.8), hsbcMat);
    truss.position.set(0, ly, 0);
    hsbcGrp.add(truss);
  }
  group.add(hsbcGrp);
  addSignBoard(22, 7.2, 268.8, 9.6, 1.5, '香港滙豐總行', 'HSBC MAIN BUILDING · CENTRAL', '#0f172a', '#ef4444', '#f8fafc', Math.PI);
  colliders.push({ minX: 14, maxX: 30, minZ: 269.2, maxZ: 282.8, minY: 0, maxY: 64 });

  // Tamar Park & Central Government Complex ("Door Always Open" Arch) at Admiralty (X = 66, Z = 174)
  const tamarLawn = new THREE.Mesh(new THREE.BoxGeometry(24, 0.16, 14), lawnMat);
  tamarLawn.position.set(66, 0.24, 170);
  const govPillarL = new THREE.Mesh(new THREE.BoxGeometry(4.8, 22, 8.5), darkSlateMat);
  govPillarL.position.set(59, 11.2, 180);
  const govPillarR = govPillarL.clone();
  govPillarR.position.x = 73;
  const govSpan = new THREE.Mesh(new THREE.BoxGeometry(20, 4.8, 8.8), concreteViaductMat);
  govSpan.position.set(66, 20.5, 180);
  group.add(tamarLawn, govPillarL, govPillarR, govSpan);
  addSignBoard(66, 23.6, 175.4, 11, 1.4, '添馬公園 · 政府總部', 'TAMAR PARK · ADMIRALTY', '#064e3b', '#f8fafc', '#34d399', Math.PI);
  colliders.push({ minX: 56.5, maxX: 61.5, minZ: 175.5, maxZ: 184.5, minY: 0, maxY: 22 });
  colliders.push({ minX: 70.5, maxX: 75.5, minZ: 175.5, maxZ: 184.5, minY: 0, maxY: 22 });

  // Lippo Centre (力寶中心) Iconic Faceted Koala-Tree Twin Towers (X = 62, Z = 276)
  const lippoGrp = new THREE.Group();
  lippoGrp.position.set(62, 0.2, 276);
  const lippoMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', metalness: 0.72, roughness: 0.2, emissive: '#0ea5e9', emissiveIntensity: 0.22 });
  for (const [lx, h] of [[-4.8, 56], [4.8, 66]] as [number, number][]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, h, 8), lippoMat);
    shaft.position.set(lx, h / 2, 0);
    lippoGrp.add(shaft);
    for (let oy = 18; oy <= h - 10; oy += 14) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.4, 5.2, 8), lippoMat);
      pod.position.set(lx, oy, 0);
      lippoGrp.add(pod);
    }
  }
  group.add(lippoGrp);
  addSignBoard(62, 7.2, 271.2, 8.6, 1.4, '力寶中心 · 金鐘', 'LIPPO CENTRE · ADMIRALTY', '#0f172a', '#38bdf8', '#f8fafc', Math.PI);
  colliders.push({ minX: 52.5, maxX: 71.5, minZ: 271, maxZ: 281, minY: 0, maxY: 66 });

  // ============================================================================
  // 2C-B. WALKABLE MULTI-FLOOR SHOPPING MALLS WITH DOORS, ESCALATORS, ELEVATORS, SCALED SHOPS & SHOPPERS INSIDE
  // ============================================================================
  const walkableMalls: WalkableMallRegion[] = [];
  const ledPanels: Array<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
    mat: THREE.MeshStandardMaterial;
    mallTitle: string;
    slides: Array<{ zh: string; en: string; bg: string; accent: string; badge: string }>;
  }> = [];

  const createGiantLedBillboard = (
    w: number,
    h: number,
    mallTitle: string,
    slides: Array<{ zh: string; en: string; bg: string; accent: string; badge: string }>
  ): THREE.Mesh => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 320;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: 1.05,
      roughness: 0.18,
    });
    neonMaterials.push(mat);
    ledPanels.push({ canvas, ctx, tex, mat, mallTitle, slides });
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.36), mat);
  };

  const mallTileTex = createPbrSurfaceMaterial('granite', maxAnisotropy, 4, 3);
  const escStepMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.35 });
  const escRailMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });

  const buildMallEscalator = (
    id: string,
    xPos: number,
    startZ: number,
    endZ: number,
    startY: number,
    endY: number,
    dirZ: number
  ) => {
    const steps: THREE.Mesh[] = [];
    const numSteps = 12;
    for (let i = 0; i < numSteps; i++) {
      const t = i / numSteps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.8), escStepMat);
      step.position.set(xPos, THREE.MathUtils.lerp(startY, endY, t), THREE.MathUtils.lerp(startZ, endZ, t));
      steps.push(step);
      group.add(step);
    }
    const spanZ = Math.abs(endZ - startZ);
    const slopeLen = Math.hypot(spanZ, endY - startY);
    const pitch = Math.atan2(endY - startY, spanZ) * (dirZ < 0 ? 1 : -1);
    for (const dx of [-0.96, 0.96]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, slopeLen), escRailMat);
      rail.position.set(xPos + dx, (startY + endY) / 2 + 0.5, (startZ + endZ) / 2);
      rail.rotation.x = pitch;
      group.add(rail);
    }
    escalators.push({ id, minX: xPos - 0.95, maxX: xPos + 0.95, startZ, endZ, startY, endY, dirZ, steps });
  };

  const addScaledMallShop = (
    parent: THREE.Group,
    sx: number,
    sy: number,
    sz: number,
    w: number,
    d: number,
    rotY: number,
    zhName: string,
    enName: string,
    accentHex: string,
    theme: 'watches' | 'fashion' | 'tech' | 'cafe'
  ) => {
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = rotY;
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.25 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.92, 0.75), accentMat);
    counter.position.set(0, 0.46, d * 0.28);
    const backShelf = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 2.5, 0.42), darkSlateMat);
    backShelf.position.set(0, 1.25, -d * 0.35);
    const signTex = createBilingualSignTexture(zhName, enName, '#090d16', '#fde047', accentHex, maxAnisotropy);
    const shopSign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.92, 3.6), 0.72),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
    );
    shopSign.position.set(0, 2.95, d * 0.42);
    sg.add(counter, backShelf, shopSign);

    const itemColors = ['#f59e0b', '#38bdf8', '#f43f5e', '#10b981', '#e2e8f0'];
    if (theme === 'watches' || theme === 'tech') {
      for (let i = -1; i <= 1; i++) {
        const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.52), mallTileTex);
        vitrine.position.set(i * (w * 0.22), 1.12, d * 0.28);
        const gadget = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.2, 0.24),
          new THREE.MeshStandardMaterial({ color: itemColors[(i + 3) % itemColors.length], emissive: accentHex, emissiveIntensity: 0.45 })
        );
        gadget.position.set(i * (w * 0.22), 1.4, d * 0.28);
        sg.add(vitrine, gadget);
      }
    } else if (theme === 'fashion') {
      for (let i = -1; i <= 1; i++) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.25, 0.32), new THREE.MeshStandardMaterial({ color: itemColors[(i + 2) % itemColors.length], roughness: 0.5 }));
        rack.position.set(i * (w * 0.25), 0.85, -0.05);
        sg.add(rack);
      }
    } else {
      const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.45), goldAccentMat);
      espresso.position.set(-w * 0.18, 1.2, d * 0.28);
      const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.55), lobbyGlowMat);
      pastryCase.position.set(w * 0.18, 1.15, d * 0.28);
      sg.add(espresso, pastryCase);
    }
    parent.add(sg);
  };

  const buildWalkableMallComplex = (opts: {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    zh: string;
    en: string;
    glassHex: string;
    accentHex: string;
    slides: Array<{ zh: string; en: string; bg: string; accent: string; badge: string }>;
  }) => {
    const baseY = 0.2;
    const f2Y = baseY + 5.1;
    const mallH = 10.6;
    const mallGrp = new THREE.Group();
    mallGrp.position.set(opts.x, baseY, opts.z);

    const wallMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.45 });
    const crystalSkin = createCrystalGlassMaterial(opts.glassHex, opts.accentHex, 0.24, 0.46);
    crystalMaterials.push(crystalSkin);

    // Ground slab + 2F Gallery Perimeter Ring (with central atrium open void!) + Roof Deck
    const groundSlab = new THREE.Mesh(new THREE.BoxGeometry(opts.w, 0.16, opts.d), mallTileTex);
    groundSlab.position.y = -0.05;
    groundSlab.receiveShadow = true;

    const voidW = Math.max(7.2, opts.w * 0.34);
    const voidD = Math.max(5.0, opts.d * 0.42);
    const sideWingW = (opts.w - voidW) / 2;
    const fbBandD = (opts.d - voidD) / 2;

    const f2N = new THREE.Mesh(new THREE.BoxGeometry(opts.w, 0.28, fbBandD), mallTileTex);
    f2N.position.set(0, 5.0, -opts.d / 2 + fbBandD / 2);
    const f2S = f2N.clone();
    f2S.position.z = opts.d / 2 - fbBandD / 2;
    const f2W = new THREE.Mesh(new THREE.BoxGeometry(sideWingW, 0.28, voidD), mallTileTex);
    f2W.position.set(-opts.w / 2 + sideWingW / 2, 5.0, 0);
    const f2E = f2W.clone();
    f2E.position.x = opts.w / 2 - sideWingW / 2;

    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(opts.w + 0.2, 0.36, opts.d + 0.2), warmStoneMat);
    roofDeck.position.y = mallH;
    const trimBand = new THREE.Mesh(new THREE.BoxGeometry(opts.w + 0.5, 0.65, opts.d + 0.5), goldAccentMat);
    trimBand.position.y = mallH - 0.32;

    // Exterior side walls + North & South walls split around wide 5.6m walkable entrance doors!
    const doorHalfW = 2.8;
    const frontWallSegW = (opts.w - doorHalfW * 2) / 2;
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.45, mallH, opts.d), wallMat);
    wallL.position.set(-opts.w / 2 + 0.22, mallH / 2, 0);
    const wallR = wallL.clone();
    wallR.position.x = opts.w / 2 - 0.22;

    for (const wz of [-opts.d / 2 + 0.22, opts.d / 2 - 0.22]) {
      const segL = new THREE.Mesh(new THREE.BoxGeometry(frontWallSegW, mallH, 0.42), crystalSkin);
      segL.position.set(-opts.w / 2 + frontWallSegW / 2, mallH / 2, wz);
      const segR = segL.clone();
      segR.position.x = opts.w / 2 - frontWallSegW / 2;
      const transom = new THREE.Mesh(new THREE.BoxGeometry(doorHalfW * 2, mallH - 3.9, 0.44), crystalSkin);
      transom.position.set(0, 3.9 + (mallH - 3.9) / 2, wz);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(doorHalfW * 2 + 0.3, 3.95, 0.46), doorFrameMat);
      frame.position.set(0, 1.98, wz);
      mallGrp.add(segL, segR, transom);
      // Open glass double sliding leaf pillars left & right of walkway
      for (const dx of [-doorHalfW + 0.35, doorHalfW - 0.35]) {
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.7, 0.16), crystalSkin);
        doorLeaf.position.set(dx, 1.85, wz);
        mallGrp.add(doorLeaf);
      }
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.9, 0.3), doorFrameMat);
      post.position.set(-doorHalfW, 1.95, wz);
      const postR = post.clone();
      postR.position.x = doorHalfW;
      mallGrp.add(post, postR);
      if (wz < 0) frame.visible = false;
    }

    // Atrium glass balustrade railings on 2F
    for (const [rx, rz, rw, rd] of [
      [0, -voidD / 2, voidW, 0.12],
      [0, voidD / 2, voidW, 0.12],
      [-voidW / 2, 0, 0.12, voidD],
      [voidW / 2, 0, 0.12, voidD],
    ] as [number, number, number, number][]) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.95, rd), crystalSkin);
      bal.position.set(rx, 5.58, rz);
      mallGrp.add(bal);
    }

    // Giant Luminous LED Advertising Panels above North & South entrances
    const ledNorth = createGiantLedBillboard(opts.w * 0.78, 4.6, opts.en, opts.slides);
    ledNorth.position.set(0, 7.6, -opts.d / 2 - 0.32);
    ledNorth.rotation.y = Math.PI;
    const ledSouth = createGiantLedBillboard(opts.w * 0.78, 4.6, opts.en, opts.slides);
    ledSouth.position.set(0, 7.6, opts.d / 2 + 0.32);
    mallGrp.add(groundSlab, f2N, f2S, f2W, f2E, roofDeck, trimBand, wallL, wallR, ledNorth, ledSouth);

    // 4 Scaled Retail Shops Inside (2 on Ground Floor West/East wings, 2 on 2F Gallery)
    const shopX = opts.w * 0.31;
    const shopW = Math.max(4.4, sideWingW - 1.2);
    addScaledMallShop(mallGrp, -shopX, 0.04, 0, shopW, 3.8, Math.PI / 2, '維港鐘錶', 'LUXURY WATCHES', '#f59e0b', 'watches');
    addScaledMallShop(mallGrp, shopX, 0.04, 0, shopW, 3.8, -Math.PI / 2, '名品時裝', 'DESIGNER BOUTIQUE', '#ec4899', 'fashion');
    addScaledMallShop(mallGrp, -shopX, 5.15, 0, shopW, 3.4, Math.PI / 2, '香港數碼', 'TECH & CAMERAS', '#38bdf8', 'tech');
    addScaledMallShop(mallGrp, shopX, 5.15, 0, shopW, 3.4, -Math.PI / 2, '皇室茶點', 'GOURMET CAFÉ', '#10b981', 'cafe');

    group.add(mallGrp);
    addSignBoard(opts.x, 4.4, opts.z - opts.d / 2 - 0.5, 10.6, 1.25, opts.zh, opts.en, '#0f172a', '#fde047', opts.accentHex, Math.PI);
    addSignBoard(opts.x, 4.4, opts.z + opts.d / 2 + 0.5, 10.6, 1.25, opts.zh, opts.en, '#0f172a', '#fde047', opts.accentHex, 0);

    // Hollow Wall Colliders leaving ±2.8m N & S doors cleanly open!
    colliders.push(
      { minX: opts.x - opts.w / 2 - 0.2, maxX: opts.x - opts.w / 2 + 0.6, minZ: opts.z - opts.d / 2, maxZ: opts.z + opts.d / 2, minY: baseY, maxY: baseY + mallH },
      { minX: opts.x + opts.w / 2 - 0.6, maxX: opts.x + opts.w / 2 + 0.2, minZ: opts.z - opts.d / 2, maxZ: opts.z + opts.d / 2, minY: baseY, maxY: baseY + mallH },
      { minX: opts.x - opts.w / 2, maxX: opts.x - doorHalfW, minZ: opts.z - opts.d / 2 - 0.2, maxZ: opts.z - opts.d / 2 + 0.55, minY: baseY, maxY: baseY + mallH },
      { minX: opts.x + doorHalfW, maxX: opts.x + opts.w / 2, minZ: opts.z - opts.d / 2 - 0.2, maxZ: opts.z - opts.d / 2 + 0.55, minY: baseY, maxY: baseY + mallH },
      { minX: opts.x - opts.w / 2, maxX: opts.x - doorHalfW, minZ: opts.z + opts.d / 2 - 0.55, maxZ: opts.z + opts.d / 2 + 0.2, minY: baseY, maxY: baseY + mallH },
      { minX: opts.x + doorHalfW, maxX: opts.x + opts.w / 2, minZ: opts.z + opts.d / 2 - 0.55, maxZ: opts.z + opts.d / 2 + 0.2, minY: baseY, maxY: baseY + mallH }
    );

    const roofY = baseY + mallH + 0.2;
    rooftops.push({
      id: `roof_${opts.id}`,
      name: `Azotea · ${opts.en}`,
      minX: opts.x - opts.w / 2 + 0.5,
      maxX: opts.x + opts.w / 2 - 0.5,
      minZ: opts.z - opts.d / 2 + 0.5,
      maxZ: opts.z + opts.d / 2 - 0.5,
      roofY,
    });

    // Animated Up & Down Escalators inside central mall atrium
    const escSpanHalf = Math.min(3.4, opts.d * 0.28);
    buildMallEscalator(`esc_${opts.id}_up`, opts.x - 1.4, opts.z - escSpanHalf, opts.z + escSpanHalf, baseY + 0.05, f2Y, 1);
    buildMallEscalator(`esc_${opts.id}_down`, opts.x + 1.4, opts.z + escSpanHalf, opts.z - escSpanHalf, f2Y, baseY + 0.05, -1);

    // Panoramic Glass Elevator inside East/Atrium Edge
    const elX = opts.x + voidW * 0.42;
    const elZ = opts.z - voidD * 0.26;
    createBuildingElevator(`elev_${opts.id}`, opts.en, elX, elZ, mallH + 1.2, [
      { floor: 0, label: 'Planta Baja (G)', desc: 'Tiendas, Puertas y Escaleras Eléctricas', heightY: baseY + 0.05 },
      { floor: 1, label: '2ª Planta (2F)', desc: 'Galería Comercial y Cafetería', heightY: f2Y },
      { floor: 2, label: 'Azotea Mirador', desc: `Terraza Panorámica (${opts.en})`, heightY: roofY },
    ]);

    walkableMalls.push({
      id: opts.id,
      name: opts.en,
      minX: opts.x - opts.w / 2,
      maxX: opts.x + opts.w / 2,
      minZ: opts.z - opts.d / 2,
      maxZ: opts.z + opts.d / 2,
      groundY: baseY + 0.05,
      f2Y,
      atriumVoid: {
        minX: opts.x - voidW / 2 + 0.3,
        maxX: opts.x + voidW / 2 - 0.3,
        minZ: opts.z - voidD / 2 + 0.3,
        maxZ: opts.z + voidD / 2 - 0.3,
      },
    });

    // People inside: 2 store clerks + 2 indoor shoppers walking Ground & 2F!
    addIndoorShopper({
      id: `npc_${opts.id}_clerk1`,
      name: `dependienta ${opts.en.split(' ')[0]}`,
      occupation: `Vendedora · ${opts.en}`,
      landmark: opts.en,
      x: opts.x - shopX + 1.1,
      y: baseY + 0.05,
      z: opts.z,
      walkRadius: 0.7,
      staticPose: true,
      isFemaleExec: true,
      shirtColor: opts.accentHex,
      handItem: 'bag',
    });
    addIndoorShopper({
      id: `npc_${opts.id}_shopper1`,
      name: `Visitante ${opts.en.split(' ')[0]}`,
      occupation: 'Comprador en Centro Comercial',
      landmark: opts.en,
      x: opts.x + shopX - 1.5,
      y: baseY + 0.05,
      z: opts.z + 0.8,
      walkRadius: 1.5,
      shirtColor: '#38bdf8',
      handItem: 'bag',
    });
    addIndoorShopper({
      id: `npc_${opts.id}_shopper2`,
      name: `Cliente 2F ${opts.en.split(' ')[0]}`,
      occupation: 'Visitante Galería 2F',
      landmark: `${opts.en} 2F`,
      x: opts.x + shopX - 1.4,
      y: f2Y,
      z: opts.z,
      walkRadius: 1.1,
      isFemaleExec: true,
      shirtColor: '#ec4899',
      handItem: 'coffee',
    });
  };

  // Mall 1: IFC Mall (國際金融中心商場) along Central Harbourfront & Des Voeux Tramway (X = -52, Z = 187.5)
  buildWalkableMallComplex({
    id: 'ifc_mall',
    x: -52,
    z: 187.5,
    w: 25,
    d: 10.6,
    h: 11,
    zh: '國際金融中心商場 · IFC MALL',
    en: 'IFC MALL CENTRAL',
    glassHex: '#bae6fd',
    accentHex: '#38bdf8',
    slides: [
      { zh: '國際金融中心商場 · IFC MALL', en: 'HONG KONG FLAGSHIP LUXURY', bg: '#0c4a6e', accent: '#38bdf8', badge: 'OPEN 10-22' },
      { zh: '中環海濱摩天輪 · 天星小輪', en: 'CENTRAL HARBOURFRONT EXPERIENCE', bg: '#1e1b4b', accent: '#f43f5e', badge: 'LIVE 20:00' },
      { zh: 'TESLA MODEL Y · BTTF 飛行模式', en: 'FLY ABOVE VICTORIA PEAK & CLOUDS', bg: '#0f172a', accent: '#22d3ee', badge: 'NOS READY' },
    ],
  });

  // Mall 2: The Landmark Atrium (置地廣場中庭) right between Des Voeux Tramway & Queen's Rd Central (X = 76, Z = 213)
  buildWalkableMallComplex({
    id: 'landmark_mall',
    x: 76,
    z: 213,
    w: 26,
    d: 18,
    h: 11,
    zh: '置地廣場中庭 · THE LANDMARK',
    en: 'THE LANDMARK ATRIUM',
    glassHex: '#fde68a',
    accentHex: '#f59e0b',
    slides: [
      { zh: '置地廣場 · 奢華名店中庭', en: 'THE LANDMARK · CENTRAL HK', bg: '#451a03', accent: '#fbbf24', badge: 'VIP ATRIUM' },
      { zh: '叮叮香港電車 · 中環直達北角', en: 'HK TRAMWAY · DES VOEUX RD C', bg: '#064e3b', accent: '#34d399', badge: 'DING DING' },
      { zh: '太平山頂 · 凌霄閣 428 觀景台', en: 'VICTORIA PEAK · SKY TERRACE 428', bg: '#312e81', accent: '#a855f7', badge: 'PANORAMA' },
    ],
  });

  // Peak Tram Lower Terminus (山頂纜車花園道總站) & Extended Mountain Viaduct up to Victoria Peak Summit (X = 18, Z = 342 -> 404)
  const ptStation = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 11), creamColonialMat);
  ptStation.position.set(18, 2.8, 342);
  const ptRoof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 12), roofGreenMat);
  ptRoof.position.set(18, 5.6, 342);
  const ptTrack = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 76), concreteViaductMat);
  ptTrack.position.set(14, 34.5, 376);
  ptTrack.rotation.x = -0.82;
  const peakTramGroup = new THREE.Group();
  peakTramGroup.position.set(14, 14.0, 355);
  peakTramGroup.rotation.x = -0.82;
  const ptCar = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.4, 8.8),
    new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.35 })
  );
  ptCar.position.y = 1.4;
  const ptCarGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 1.0, 7.8),
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 0.45 })
  );
  ptCarGlass.position.y = 1.75;
  const ptCarRoof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.25, 8.6), warmStoneMat);
  ptCarRoof.position.y = 2.7;
  peakTramGroup.add(ptCar, ptCarGlass, ptCarRoof);
  group.add(ptStation, ptRoof, ptTrack, peakTramGroup);
  addSignBoard(18, 6.6, 336, 10.5, 1.4, '山頂纜車總站', 'PEAK TRAM TERMINUS · VICTORIA PEAK', '#7f1d1d', '#fef08a', '#f8fafc', Math.PI);
  colliders.push({ minX: 10, maxX: 26, minZ: 336.5, maxZ: 347.5, minY: 0, maxY: 6 });

  // ============================================================================
  // 2C-C. MID-LEVELS HILLSIDE ROADS, LUXURY RESIDENCES & DETAILED VICTORIA PEAK
  // ============================================================================
  // Conduit Rd / Robinson Rd Mid-Levels Terrace Road (Z = 342..362, elevated along the mountain foothills)
  const midLevelsDeck = new THREE.Mesh(new THREE.BoxGeometry(260, 4.2, 32), concreteViaductMat);
  midLevelsDeck.position.set(18, 2.1, 354);
  const conduitRoad = new THREE.Mesh(new THREE.BoxGeometry(246, 0.08, 10.5), hkRoadMat);
  conduitRoad.position.set(18, 4.24, 354);
  group.add(midLevelsDeck, conduitRoad);
  addSignBoard(-32, 7.4, 348.5, 10.8, 1.35, '半山干德道 · 羅便臣道', 'CONDUIT RD · MID-LEVELS', '#064e3b', '#f8fafc', '#34d399', Math.PI);

  // Mid-Levels & Mountain Slope Luxury Residential Skyscrapers (Belvedere, May Tower, Tregunter, Highcliff)
  const midLevelTowers: Array<{
    id: string;
    x: number;
    z: number;
    yBase: number;
    w: number;
    d: number;
    h: number;
    base: string;
    lit: string;
    zh: string;
    en: string;
    neon: string;
  }> = [
    { id: 'ml_belvedere', x: -112, z: 344, yBase: 4.2, w: 18, d: 14, h: 66, base: '#1e293b', lit: '#fde68a', zh: '寶翠園 · 西半山', en: 'THE BELCHER · POK FU LAM', neon: '#f59e0b' },
    { id: 'ml_botanical', x: -72, z: 356, yBase: 4.2, w: 16, d: 14, h: 74, base: '#0f172a', lit: '#bae6fd', zh: '動植物公園豪宅', en: 'ZOOLOGICAL GARDENS VIEW', neon: '#38bdf8' },
    { id: 'ml_tregunter', x: -34, z: 364, yBase: 8.5, w: 18, d: 14, h: 86, base: '#1e1b4b', lit: '#e0f2fe', zh: '地利根德閣 · 半山', en: 'TREGUNTER TOWERS · MID-LEVELS', neon: '#a855f7' },
    { id: 'ml_may_tower', x: 52, z: 360, yBase: 8.5, w: 17, d: 14, h: 80, base: '#0c4a6e', lit: '#fde68a', zh: '梅道嘉富麗苑', en: 'MAY TOWER · BREWSTER HILL', neon: '#38bdf8' },
    { id: 'ml_highcliff', x: 96, z: 356, yBase: 6.2, w: 16, d: 14, h: 92, base: '#1e293b', lit: '#bae6fd', zh: '曉廬 · 司徒拔道', en: 'HIGHCLIFF · STUBBS RD', neon: '#fbbf24' },
    { id: 'ml_opus_hk', x: 146, z: 358, yBase: 6.2, w: 20, d: 14, h: 62, base: '#0f172a', lit: '#fde68a', zh: '傲璇 · 山頂東', en: 'OPUS HONG KONG · STUBBS RD', neon: '#f43f5e' },
  ];
  for (const ml of midLevelTowers) {
    const mlTex = createBuildingFacadeTexture(ml.base, ml.lit, 0.88, maxAnisotropy);
    const mlMat = new THREE.MeshStandardMaterial({
      map: mlTex,
      emissiveMap: mlTex,
      emissive: ml.lit,
      emissiveIntensity: 0.32,
      roughness: 0.34,
      metalness: 0.4,
    });
    neonMaterials.push(mlMat);
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(ml.w, ml.h, ml.d), mlMat);
    mBody.position.set(ml.x, ml.yBase + ml.h / 2, ml.z);
    const mCrown = new THREE.Mesh(
      new THREE.BoxGeometry(ml.w * 0.72, 1.4, ml.d * 0.72),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: ml.neon, emissiveIntensity: 0.72 })
    );
    mCrown.position.set(ml.x, ml.yBase + ml.h + 0.7, ml.z);
    group.add(mBody, mCrown);
    colliders.push({
      minX: ml.x - ml.w / 2,
      maxX: ml.x + ml.w / 2,
      minZ: ml.z - ml.d / 2,
      maxZ: ml.z + ml.d / 2,
      minY: ml.yBase,
      maxY: ml.yBase + ml.h,
    });
  }

  // Authentic Victoria Peak Summit Complex: Iconic Peak Tower (凌霄閣 + Sky Terrace 428), Peak Galleria (山頂廣場) & Lion's Pavilion (獅子亭)
  const peakBaseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.45 });
  const peakBowlMat = createCrystalGlassMaterial('#e0f2fe', '#38bdf8', 0.35, 0.76);
  crystalMaterials.push(peakBowlMat);

  // Peak Tower (凌霄閣) at X = -8, Z = 406, Summit Platform Y = 84..94.5m
  const ptBaseShaft = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 12), peakBaseMat);
  ptBaseShaft.position.set(-8, 78, 406);
  const ptWokBowl = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 8.2, 6.8, 12), peakBowlMat);
  ptWokBowl.position.set(-8, 87.5, 406);
  const ptDeck428 = new THREE.Mesh(new THREE.BoxGeometry(30, 0.65, 17), warmStoneMat);
  ptDeck428.position.set(-8, 91.2, 406);
  const ptDeckRail = new THREE.Mesh(
    new THREE.BoxGeometry(30.4, 0.9, 17.4),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45, transparent: true, opacity: 0.55 })
  );
  ptDeckRail.position.set(-8, 92.0, 406);
  group.add(ptBaseShaft, ptWokBowl, ptDeck428, ptDeckRail);
  addSignBoard(-8, 94.2, 396.5, 13.5, 2.0, '太平山頂凌霄閣 · 摩天台 428', 'THE PEAK TOWER · SKY TERRACE 428', '#0f172a', '#fde047', '#38bdf8', Math.PI);
  rooftops.push({
    id: 'roof_sky_terrace_428',
    name: 'Victoria Peak · Sky Terrace 428 (摩天台428)',
    minX: -23,
    maxX: 7,
    minZ: 397.5,
    maxZ: 414.5,
    roofY: 91.55,
  });

  // Peak Galleria (山頂廣場) right beside Peak Tower at X = 26, Z = 406
  const pgBody = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 14), peakBaseMat);
  pgBody.position.set(26, 77, 406);
  const pgDeck = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.6, 14.6), warmStoneMat);
  pgDeck.position.set(26, 82.3, 406);
  group.add(pgBody, pgDeck);
  addSignBoard(26, 84.6, 398.4, 11.5, 1.6, '山頂廣場 · PEAK GALLERIA', 'PEAK GALLERIA · OBSERVATION DECK', '#064e3b', '#fef08a', '#34d399', Math.PI);
  rooftops.push({
    id: 'roof_peak_galleria',
    name: 'Peak Galleria Terrace (山頂廣場)',
    minX: 15,
    maxX: 37,
    minZ: 399,
    maxZ: 413,
    roofY: 82.6,
  });

  // Lion's Pavilion (獅子亭) traditional Chinese pagoda lookout at X = -38, Z = 398
  const lionBase = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 1.4, 8), graniteMat);
  lionBase.position.set(-38, 72.5, 398);
  const lionRoof1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.6, 8), roofGreenMat);
  lionRoof1.position.set(-38, 77.2, 398);
  const lionRoof2 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.1, 8), roofGreenMat);
  lionRoof2.position.set(-38, 79.4, 398);
  group.add(lionBase, lionRoof1, lionRoof2);

  // 2D. WAN CHAI LANDMARKS (Golden Bauhinia Square, Wan Chai Ferry Pier, Sun Hung Kai Centre, Hopewell Centre, Blue House)
  // Golden Bauhinia Square (金紫荊廣場) at X = 104, Z = 161 (waterfront tip in front of HKCEC!)
  const bauhiniaGrp = new THREE.Group();
  bauhiniaGrp.position.set(104, 0.2, 161);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.4, 1.1, 16), new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.4 }));
  bBase.position.y = 0.55;
  const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 2.8, 12), goldAccentMat);
  bStem.position.y = 2.4;
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.4, 8), goldAccentMat);
    petal.position.set(Math.cos(a) * 1.1, 4.1, Math.sin(a) * 1.1);
    petal.rotation.z = -Math.cos(a) * 0.65;
    petal.rotation.x = Math.sin(a) * 0.65;
    bauhiniaGrp.add(petal);
  }
  const bCenter = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 12), goldAccentMat);
  bCenter.position.y = 4.6;
  bauhiniaGrp.add(bBase, bStem, bCenter);
  group.add(bauhiniaGrp);
  addSignBoard(104, 6.4, 161, 6.8, 1.1, '金紫荊廣場', 'GOLDEN BAUHINIA SQUARE', '#7f1d1d', '#fde047', '#f59e0b', Math.PI);
  colliders.push({ minX: 101.2, maxX: 106.8, minZ: 158.2, maxZ: 163.8, minY: 0, maxY: 6 });

  // Wan Chai Ferry Pier (灣仔渡輪碼頭) at X = 119, Z = 154
  buildCentralPier(119, '灣仔渡輪碼頭', 'WAN CHAI FERRY PIER · TST', '#15803d');
  addBadge(119, 6.8, 155, '⛴️', 'WAN CHAI', '#15803d');

  // Sun Hung Kai Centre (新鴻基中心) & Hopewell Centre (合和中心) & Wan Chai Blue House (藍屋)
  addSkyscraper({
    id: 'b_sun_hung_kai_wc',
    x: 112,
    z: 213,
    w: 22,
    d: 14,
    h: 58,
    base: '#0f172a',
    lit: '#bae6fd',
    zh: '新鴻基中心 · 灣仔',
    en: 'SUN HUNG KAI · WAN CHAI',
    neonColor: '#38bdf8',
    isHkSide: true,
  });

  // Hopewell Centre Cylindrical Skyscraper (合和中心) at X = 114, Z = 276
  const hopewellTower = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.6, 68, 24),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35, metalness: 0.25 })
  );
  hopewellTower.position.set(114, 34.2, 276);
  const hopewellRotunda = new THREE.Mesh(
    new THREE.CylinderGeometry(8.1, 7.4, 4.2, 24),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#fde047', emissiveIntensity: 0.45 })
  );
  hopewellRotunda.position.set(114, 68, 276);
  group.add(hopewellTower, hopewellRotunda);
  addEntranceDoor(114, 0.2, 268.2, Math.PI, 3.6);
  addSignBoard(114, 7.2, 268.2, 8.8, 1.4, '合和中心 · 灣仔', 'HOPEWELL CENTRE · WAN CHAI', '#0f172a', '#fde047', '#f59e0b', Math.PI);
  colliders.push({ minX: 106.5, maxX: 121.5, minZ: 268.5, maxZ: 283.5, minY: 0, maxY: 70 });

  // Wan Chai Blue House (灣仔藍屋) Heritage Tong Lau (X = 114, Z = 314)
  const blueHouse = new THREE.Mesh(
    new THREE.BoxGeometry(16, 11.5, 11),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.55 })
  );
  blueHouse.position.set(114, 5.95, 314);
  group.add(blueHouse);
  addEntranceDoor(114, 0.2, 308.3, Math.PI, 3.0);
  addSignBoard(114, 7.2, 308.2, 8.4, 1.3, '灣仔藍屋建築群', 'BLUE HOUSE · HERITAGE WAN CHAI', '#1e3a8a', '#fef08a', '#f8fafc', Math.PI);
  colliders.push({ minX: 106, maxX: 122, minZ: 308.5, maxZ: 319.5, minY: 0, maxY: 12 });

  // 2E. CAUSEWAY BAY (銅鑼灣): TYPHOON SHELTER, NOON DAY GUN, SOGO, TIMES SQUARE, VICTORIA PARK
  // Causeway Bay Typhoon Shelter Breakwater & Noon Day Gun (怡和午炮) at X = 166..196, Z = 148..160
  const cwbBreakwater = new THREE.Mesh(new THREE.BoxGeometry(34, 0.7, 9), graniteMat);
  cwbBreakwater.position.set(180, -0.05, 152.5);
  const gunPav = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.5, 5.5), creamColonialMat);
  gunPav.position.set(169, 0.45, 153);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 12), goldAccentMat);
  gunBarrel.rotation.x = Math.PI / 2 - 0.15;
  gunBarrel.position.set(169, 1.25, 151.6);
  const rkycClub = new THREE.Mesh(new THREE.BoxGeometry(12, 4.4, 7.5), warmStoneMat);
  rkycClub.position.set(188, 2.4, 154);
  group.add(cwbBreakwater, gunPav, gunBarrel, rkycClub);
  addSignBoard(178, 4.2, 148.5, 10.5, 1.3, '銅鑼灣避風塘 · 怡和午炮', 'TYPHOON SHELTER · NOON DAY GUN', '#0c4a6e', '#fde047', '#38bdf8', Math.PI);
  colliders.push({ minX: 182, maxX: 194, minZ: 150.2, maxZ: 157.8, minY: 0, maxY: 5 });

  // SOGO Causeway Bay (崇光百貨) & Hysan Place along Hennessy/Tramway (X = 194, Z = 213)
  addSkyscraper({
    id: 'b_sogo_cwb',
    x: 194,
    z: 213,
    w: 24,
    d: 16,
    h: 44,
    base: '#1e1b4b',
    lit: '#fef08a',
    zh: '銅鑼灣崇光百貨 · SOGO',
    en: 'SOGO CAUSEWAY BAY · HYSAN',
    neonColor: '#f43f5e',
    isHkSide: true,
  });

  // Times Square (時代廣場) at X = 194, Z = 244
  addSkyscraper({
    id: 'b_times_square_cwb',
    x: 194,
    z: 244,
    w: 22,
    d: 16,
    h: 54,
    base: '#0f172a',
    lit: '#bae6fd',
    zh: '時代廣場 · 銅鑼灣',
    en: 'TIMES SQUARE · CAUSEWAY BAY',
    neonColor: '#38bdf8',
    isHkSide: true,
  });

  // Victoria Park (維多利亞公園) Green Parkland, Fountain & Tennis Courts (X = 194, Z = 276)
  const vpLawn = new THREE.Mesh(new THREE.BoxGeometry(30, 0.16, 26), lawnMat);
  vpLawn.position.set(194, 0.24, 276);
  vpLawn.receiveShadow = true;
  const vpPool = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.22, 22), poolMat);
  vpPool.position.set(194, 0.34, 276);
  const vpStatue = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 3.2, 12), goldAccentMat);
  vpStatue.position.set(194, 1.9, 276);
  const vpCourt = new THREE.Mesh(new THREE.BoxGeometry(11, 0.18, 7.5), new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.7 }));
  vpCourt.position.set(184, 0.26, 281);
  group.add(vpLawn, vpPool, vpStatue, vpCourt);
  addSignBoard(194, 4.2, 263, 9.6, 1.35, '維多利亞公園 · 維園', 'VICTORIA PARK · CAUSEWAY BAY', '#14532d', '#fef08a', '#22c55e', Math.PI);

  // 2F. FORTRESS HILL & NORTH POINT (炮台山 & 北角): OIL STREET, NORTH POINT FERRY PIER, HARBOUR NORTH, CHUN YEUNG ST MARKET, STATE THEATRE!
  // Oil Street Art Space (油街實現) Heritage Red Brick House at Fortress Hill (X = 229, Z = 184)
  const oilStHouse = new THREE.Mesh(new THREE.BoxGeometry(14, 5.2, 9), brickMat);
  oilStHouse.position.set(229, 2.8, 184);
  const oilStRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.8, 4), new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.7 }));
  oilStRoof.position.set(229, 6.8, 184);
  oilStRoof.rotation.y = Math.PI / 4;
  group.add(oilStHouse, oilStRoof);
  addEntranceDoor(229, 0.2, 179.3, Math.PI, 2.8);
  addSignBoard(229, 5.8, 179.2, 7.8, 1.15, '油街實現 · 炮台山', 'OIL STREET ART SPACE · FORTRESS HILL', '#7f1d1d', '#fef08a', '#f59e0b', Math.PI);
  colliders.push({ minX: 222, maxX: 236, minZ: 179.5, maxZ: 188.5, minY: 0, maxY: 8 });

  // AIA Tower Fortress Hill & North Point Commercial Plaza (X = 232, Z = 213 & Z = 246)
  addSkyscraper({
    id: 'b_aia_fortress_hill',
    x: 234,
    z: 213,
    w: 20,
    d: 14,
    h: 50,
    base: '#1e293b',
    lit: '#bae6fd',
    zh: '友邦廣場 · 炮台山',
    en: 'AIA TOWER · FORTRESS HILL',
    neonColor: '#ef4444',
    isHkSide: true,
  });
  addSkyscraper({
    id: 'b_kwah_north_point',
    x: 234,
    z: 246,
    w: 20,
    d: 14,
    h: 46,
    base: '#0f172a',
    lit: '#fde68a',
    zh: '嘉華國際中心 · 北角',
    en: 'K.WAH CENTRE · NORTH POINT',
    neonColor: '#f59e0b',
    isHkSide: true,
  });

  // NORTH POINT FERRY PIER (北角碼頭 — East & West Twin Piers for Central / Hung Hom / Kowloon City) at X = 252, Z = 144..160
  const npPierApron = new THREE.Mesh(new THREE.BoxGeometry(28, 0.65, 16), promenadeMat);
  npPierApron.position.set(252, -0.05, 152);
  npPierApron.receiveShadow = true;
  group.add(npPierApron);

  for (const [subX, roofCol, zhLabel, enLabel] of [
    [245, '#ea580c', '北角西碼頭 · 往中環/紅磡', 'NORTH POINT W PIER · TO CENTRAL'],
    [259, '#059669', '北角東碼頭 · 往九龍城/觀塘', 'NORTH POINT E PIER · HARBOUR FERRY'],
  ] as [number, string, string, string][]) {
    const pHall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.8, 9.2), warmStoneMat);
    pHall.position.set(subX, 2.1, 155);
    pHall.castShadow = true;
    const pRoof = new THREE.Mesh(
      new THREE.BoxGeometry(12.6, 0.48, 10.6),
      new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.45 })
    );
    pRoof.position.set(subX, 4.35, 154.5);
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.4, 6.2), woodMat);
    jetty.position.set(subX, 0.14, 147.2);
    group.add(pHall, pRoof, jetty);
    addSignBoard(subX, 5.2, 149.4, 10.6, 1.4, zhLabel, enLabel, '#7c2d12', '#fef08a', '#f97316', Math.PI);
    addSignBoard(subX, 5.2, 159.8, 10.6, 1.4, zhLabel, enLabel, '#7c2d12', '#fef08a', '#f97316', 0);
    colliders.push({ minX: subX - 5.8, maxX: subX + 5.8, minZ: 150.4, maxZ: 159.6, minY: 0, maxY: 4.8 });
  }
  addBadge(252, 7.2, 153, '⛴️', 'NORTH PT PIER', '#ea580c');
  addStreetPostSign(256, 0.2, 162, '北角碼頭道 · 渡輪', 'NORTH POINT FERRY PIER', Math.PI);

  // Harbour North Waterfront Mall & Hyatt Centric Victoria Harbour (北角匯 · 維港凱悅尚萃) directly behind North Point Ferry Pier (X = 258, Z = 183)
  addSkyscraper({
    id: 'b_harbour_north_hyatt',
    x: 258,
    z: 183,
    w: 22,
    d: 14,
    h: 48,
    base: '#0c4a6e',
    lit: '#e0f2fe',
    zh: '北角匯 · 維港凱悅尚萃',
    en: 'HARBOUR NORTH · HYATT CENTRIC',
    neonColor: '#38bdf8',
    isHkSide: true,
  });

  // Chun Yeung Street Market (春秧街電車街市) Open-Air Market Stalls flanking King's Rd / Tramway (X = 238..276, Z = 192 & 204)
  const marketCanopyColors = ['#dc2626', '#f97316', '#0284c7', '#16a34a'];
  for (let mi = 0; mi < 6; mi++) {
    const mx = 238 + mi * 7.2;
    for (const [mz, faceYaw] of [[192.2, Math.PI], [203.8, 0]] as [number, number][]) {
      const mColor = marketCanopyColors[(mi + (mz > 198 ? 1 : 0)) % marketCanopyColors.length];
      const stallBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.0, 1.8), woodMat);
      stallBase.position.set(mx, 0.7, mz);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 0.2, 2.5),
        new THREE.MeshStandardMaterial({ color: mColor, roughness: 0.55 })
      );
      canopy.position.set(mx, 2.75, mz);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#f97316', emissiveIntensity: 1.1 })
      );
      lamp.position.set(mx, 2.45, mz);
      group.add(stallBase, canopy, lamp);
      colliders.push({ minX: mx - 2.3, maxX: mx + 2.3, minZ: mz - 0.9, maxZ: mz + 0.9, minY: 0, maxY: 2.8 });
      if (mi === 2 && mz > 198) {
        addSignBoard(mx, 3.65, mz, 6.2, 1.0, '春秧街電車街市', 'CHUN YEUNG ST MARKET', '#7f1d1d', '#fef08a', '#f59e0b', faceYaw);
      }
    }
  }

  // Java Road Market / Olympia Plaza & Island Place North Point (X = 276, Z = 213 & Z = 274)
  addSkyscraper({
    id: 'b_java_road_olympia',
    x: 274,
    z: 213,
    w: 22,
    d: 14,
    h: 38,
    base: '#334155',
    lit: '#fde68a',
    zh: '渣華道街市 · 港運城',
    en: 'JAVA RD MARKET · OLYMPIA',
    neonColor: '#f59e0b',
    isHkSide: true,
  });

  // State Theatre North Point (皇都戲院) Historic Parabolic Arch Roof & Retro Marquee (X = 274, Z = 246)
  const stateGrp = new THREE.Group();
  stateGrp.position.set(274, 0.2, 246);
  const stateHall = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 14), creamColonialMat);
  stateHall.position.y = 6;
  stateHall.castShadow = true;
  for (let ax = -7.5; ax <= 7.5; ax += 3.0) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.42, 8, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45 })
    );
    arch.rotation.y = Math.PI / 2;
    arch.position.set(ax, 12, 0);
    stateGrp.add(arch);
  }
  group.add(stateGrp);
  addEntranceDoor(274, 0.2, 238.8, Math.PI, 4.0);
  addSignBoard(274, 7.6, 238.5, 11.2, 1.8, '皇都戲院 · 北角英皇道', "STATE THEATRE · KING'S RD NORTH POINT", '#7f1d1d', '#fde047', '#f59e0b', Math.PI);
  colliders.push({ minX: 264, maxX: 284, minZ: 239, maxZ: 253, minY: 0, maxY: 18 });

  addSkyscraper({
    id: 'b_island_place_np',
    x: 274,
    z: 276,
    w: 22,
    d: 14,
    h: 52,
    base: '#1e293b',
    lit: '#bae6fd',
    zh: '港運城大廈 · 英皇道',
    en: "ISLAND PLACE · KING'S RD",
    neonColor: '#38bdf8',
    isHkSide: true,
  });
  addSkyscraper({
    id: 'b_braemar_hill_np',
    x: 252,
    z: 322,
    w: 24,
    d: 16,
    h: 58,
    base: '#0f172a',
    lit: '#fde68a',
    zh: '寶馬山 · 丹拿花園',
    en: 'BRAEMAR HILL · NORTH POINT',
    neonColor: '#fbbf24',
    isHkSide: true,
  });

  // Walkable Quarry Bay Cityplaza Mall (太古城中心 · X = 342, Z = 213) + Sheung Wan Western Market (西港城 · X = -190, Z = 213)
  buildWalkableMallComplex({
    id: 'cityplaza_qb',
    x: 342,
    z: 213,
    w: 24,
    d: 16,
    h: 11,
    zh: '太古城中心 · CITYPLAZA',
    en: 'CITYPLAZA · TAIKOO SHING',
    glassHex: '#a7f3d0',
    accentHex: '#10b981',
    slides: [
      { zh: '太古城中心 · 港島東旗艦商場', en: 'CITYPLAZA · QUARRY BAY HK', bg: '#064e3b', accent: '#34d399', badge: 'TAIKOO' },
      { zh: '北角春秧街 · 叮叮電車直達', en: 'HK TRAMWAY TO TAIKOO SHING', bg: '#0c4a6e', accent: '#38bdf8', badge: 'LINE EAST' },
      { zh: 'VICO PLAYGROUND · 探索全港島', en: 'EXPLORE ALL HONG KONG MALLS', bg: '#1e1b4b', accent: '#f59e0b', badge: 'VIP MALL' },
    ],
  });

  const westernMkt = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 13), brickMat);
  westernMkt.position.set(-190, 4.45, 213);
  group.add(westernMkt);
  addEntranceDoor(-190, 0.2, 206.3, Math.PI, 3.4);
  addSignBoard(-190, 6.2, 206.1, 9.2, 1.35, '上環西港城 · 百年街市', 'WESTERN MARKET · SHEUNG WAN', '#7f1d1d', '#fef08a', '#f59e0b', Math.PI);
  colliders.push({ minX: -198, maxX: -182, minZ: 206.5, maxZ: 219.5, minY: 0, maxY: 9 });

  // Eastern & Western Street Signs & Mountain Ridge (Mount Butler / Mount Parker extending Victoria Peak East)
  addStreetPostSign(162, 0.2, 192, '軒尼詩道 · 銅鑼灣', 'HENNESSY RD · CAUSEWAY BAY', Math.PI);
  addStreetPostSign(224, 0.2, 192, '英皇道 · 炮台山', "KING'S RD · FORTRESS HILL", Math.PI);
  addStreetPostSign(266, 0.2, 192, '英皇道 · 北角', "KING'S RD · NORTH POINT", Math.PI);
  addStreetPostSign(246, 0.2, 172, '渣華道 · 北角匯', 'JAVA RD · HARBOUR NORTH', Math.PI);
  addStreetPostSign(322, 0.2, 192, '太古坊 · 鰂魚涌', 'TAIKOO PLACE · QUARRY BAY', Math.PI);
  addStreetPostSign(-176, 0.2, 192, '德輔道西 · 上環', 'DES VOEUX RD W · SHEUNG WAN', Math.PI);
  addStreetPostSign(-86, 0.2, 253, '荷李活道 · 半山', 'HOLLYWOOD RD · CENTRAL', Math.PI);
  addStreetPostSign(242, 0.2, 253, '電氣道 · 北角東', 'ELECTRIC RD · NORTH POINT', Math.PI);

  for (const [px, pr, ph] of [
    [188, 92, 74],
    [276, 102, 82],
    [355, 96, 70],
  ] as [number, number, number][]) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(pr, ph, 7), lawnMat);
    hill.position.set(px, ph * 0.44, 404);
    group.add(hill);
  }

  // ============================================================================
  // PART 3: INSTANCED TREES & STREET LAMPS ACROSS EXPANDED DISTRICTS (24+ INSTANCES)
  // ============================================================================
  const treeSpots: Array<[number, number, number]> = [
    // Kowloon Park & TST East
    [-76, 0, -138], [-54, 0, -138], [-38, 0, -152], [-74, 0, -152],
    [104, 0, -56], [124, 0, -56], [160, 0, 22], [182, 0, 22], [206, 0, 22],
    // Central, Admiralty, Tamar, Wan Chai, Causeway Bay, Victoria Park, North Point
    [-106, 0.2, 168], [-72, 0.2, 168], [36, 0.2, 168], [58, 0.2, 168], [74, 0.2, 168],
    [154, 0.2, 186], [176, 0.2, 266], [210, 0.2, 266], [182, 0.2, 286], [206, 0.2, 286],
    [224, 0.2, 164], [240, 0.2, 164], [268, 0.2, 164], [286, 0.2, 164],
  ];
  const tTrunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8);
  const tTrunkMat = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.9 });
  const tCanopyGeo = new THREE.DodecahedronGeometry(2.3, 1);
  const tCanopyMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });

  const trunkInst = new THREE.InstancedMesh(tTrunkGeo, tTrunkMat, treeSpots.length);
  const canopyInst = new THREE.InstancedMesh(tCanopyGeo, tCanopyMat, treeSpots.length);
  const dummy = new THREE.Object3D();
  treeSpots.forEach(([tx, ty, tz], i) => {
    const s = 0.9 + (i % 3) * 0.12;
    dummy.position.set(tx, ty + 1.6 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 0.8;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 3.8 * s, tz);
    dummy.scale.set(s * 1.15, s * 0.84, s * 1.15);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  group.add(trunkInst, canopyInst);

  // Instanced Waterfront & Street Lamps across TST East + Causeway Bay + North Point Pier
  const lampSpots: Array<[number, number, number]> = [];
  for (let lx = 152; lx <= 212; lx += 15) lampSpots.push([lx, 0, 42]);
  for (let lx = -132; lx <= 16; lx += 24) lampSpots.push([lx, 0.2, 162]);
  for (let lx = 154; lx <= 298; lx += 18) lampSpots.push([lx, 0.2, 191]);
  for (let lx = 238; lx <= 266; lx += 14) lampSpots.push([lx, 0.2, 152]);

  const lPoleGeo = new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8);
  const lPoleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.35 });
  const lBulbGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const lBulbMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 1.0,
  });
  neonMaterials.push(lBulbMat);

  const lPoleInst = new THREE.InstancedMesh(lPoleGeo, lPoleMat, lampSpots.length);
  const lBulbInst = new THREE.InstancedMesh(lBulbGeo, lBulbMat, lampSpots.length);
  lampSpots.forEach(([lx, ly, lz], i) => {
    dummy.position.set(lx, ly + 2.2, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, ly + 4.5, lz);
    dummy.updateMatrix();
    lBulbInst.setMatrixAt(i, dummy.matrix);
  });
  lPoleInst.instanceMatrix.needsUpdate = true;
  lBulbInst.instanceMatrix.needsUpdate = true;
  lPoleInst.computeBoundingSphere();
  lBulbInst.computeBoundingSphere();
  group.add(lPoleInst, lBulbInst);

  // Instanced Hillside Banyan & Pine Trees climbing Mid-Levels & Victoria Peak slopes
  const peakTreeSpots: Array<[number, number, number]> = [];
  for (let px = -145; px <= 165; px += 22) {
    peakTreeSpots.push([px, 14, 372]);
    peakTreeSpots.push([px + 10, 32, 386]);
    peakTreeSpots.push([px - 6, 52, 402]);
  }
  const ptTrunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 3.8, 6);
  const ptCanopyGeo = new THREE.DodecahedronGeometry(3.1, 1);
  const ptTrunkInst = new THREE.InstancedMesh(ptTrunkGeo, tTrunkMat, peakTreeSpots.length);
  const ptCanopyInst = new THREE.InstancedMesh(ptCanopyGeo, tCanopyMat, peakTreeSpots.length);
  peakTreeSpots.forEach(([tx, ty, tz], i) => {
    const s = 0.95 + (i % 3) * 0.18;
    dummy.position.set(tx, ty + 1.9 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 0.9;
    dummy.updateMatrix();
    ptTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 4.4 * s, tz);
    dummy.scale.set(s * 1.2, s * 0.88, s * 1.2);
    dummy.updateMatrix();
    ptCanopyInst.setMatrixAt(i, dummy.matrix);
  });
  ptTrunkInst.instanceMatrix.needsUpdate = true;
  ptCanopyInst.instanceMatrix.needsUpdate = true;
  ptTrunkInst.computeBoundingSphere();
  ptCanopyInst.computeBoundingSphere();
  group.add(ptTrunkInst, ptCanopyInst);

  let lastLedDrawAt = -1;
  const updateLedAds = (elapsed: number, nightFactor: number) => {
    if (elapsed - lastLedDrawAt < 0.14) return;
    lastLedDrawAt = elapsed;

    const slideIdx = Math.floor(elapsed / 6) % 3;
    const scrollPhase = (elapsed * 95) % 900;

    for (const panel of ledPanels) {
      const slide = panel.slides[slideIdx % panel.slides.length];
      const { ctx, canvas, tex, mat } = panel;
      const w = canvas.width;
      const h = canvas.height;

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, slide.bg);
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Animated LED bezel & equaliser bars
      ctx.strokeStyle = slide.accent;
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);

      for (let b = 0; b < 16; b++) {
        const barH = 18 + Math.abs(Math.sin(elapsed * 3.2 + b * 0.55)) * 42;
        ctx.fillStyle = b % 2 === 0 ? slide.accent : '#38bdf8';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(24 + b * 46, h - 24 - barH, 28, barH);
      }
      ctx.globalAlpha = 1;

      // Top Mall & Live Badge
      ctx.fillStyle = slide.accent;
      ctx.fillRect(24, 24, 190, 36);
      ctx.fillStyle = '#020617';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slide.badge, 119, 49);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(panel.mallTitle, w - 28, 50);

      // Main Chinese & English Advertising Copy
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 46px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slide.zh, w / 2, 138);

      ctx.fillStyle = slide.accent;
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(slide.en, w / 2, 192);

      // Bottom animated ticker marquee
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(20, h - 62, w - 40, 38);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 21px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `★ HONG KONG CENTRAL · ${slide.en} · VICO HK 3D ★`,
        w - scrollPhase,
        h - 36
      );

      tex.needsUpdate = true;
      mat.emissiveIntensity = 0.85 + nightFactor * 0.55;
    }
  };

  return {
    northPointTramGroup,
    peakTramGroup,
    fountainRings: [centJet],
    walkableMalls,
    updateLedAds,
  };
}

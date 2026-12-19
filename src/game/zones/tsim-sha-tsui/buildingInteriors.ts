import * as THREE from 'three';
import {
  createBilingualSignTexture,
  createCrystalGlassMaterial,
  createPbrSurfaceMaterial,
  createPhotoPanelMaterial,
} from '../../materials';
import { LegoBuildingSpec, buildLegoItemMesh } from '../../lego/legoCatalog';
import { LegoRoomSpec } from '../../types';

const FLOOR_THEMES = [
  { wall: '#e2e8f0', accent: '#059669', floor: '#334155', label: 'Emerald Suite' },
  { wall: '#f0f9ff', accent: '#0284c7', floor: '#475569', label: 'Harbour Cyan Office' },
  { wall: '#eef2ff', accent: '#4f46e5', floor: '#1e293b', label: 'Indigo Executive Loft' },
  { wall: '#fff7ed', accent: '#ea580c', floor: '#44403c', label: 'Sunset Coral Studio' },
  { wall: '#fefce8', accent: '#d97706', floor: '#292524', label: 'Imperial Gold Penthouse' },
];

export interface ActiveFloorRig {
  group: THREE.Group;
  visible: boolean;
  buildingId: string;
  floorNum: number;
  floorY: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  floorSlabMat: THREE.MeshStandardMaterial;
  accentWallMat: THREE.MeshStandardMaterial;
  backWallMat: THREE.MeshStandardMaterial;
  doorSigns: THREE.Mesh[];
  headerSignMesh: THREE.Mesh;
  legoFurnitureGroup: THREE.Group;
  floorDecorGroups: THREE.Group[];
  crystalWindows: THREE.MeshStandardMaterial;
}

export function createActiveBuildingFloorRig(maxAnisotropy: number): ActiveFloorRig {
  const group = new THREE.Group();
  group.visible = false;

  const floorSlabMat = createPbrSurfaceMaterial('wood_floor', maxAnisotropy, 3, 2);
  floorSlabMat.color.set('#cbd5e1');
  const accentWallMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.42 });
  const backWallMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 });
  const woodMat = createPbrSurfaceMaterial('wood_floor', maxAnisotropy, 2, 1);
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.65 });
  const leatherChairMat = new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.35, clearcoat: 0.4 });
  const coralSofaMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.72 });
  const tealSofaMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.72 });
  const creamSofaMat = new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.68 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.12 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.8 });
  const crystalWindows = createCrystalGlassMaterial('#bae6fd', '#0ea5e9', 0.22, 0.28);

  const whiteSheetMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  const coralDuvetMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.72 });
  const goldDuvetMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65 });
  const navyDuvetMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.7 });
  const lampGlowMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 0.95 });
  const mirrorGlassMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', metalness: 0.92, roughness: 0.06 });

  const addOfficeChair = (parent: THREE.Group, x: number, z: number, rotY = 0, mat: THREE.Material = leatherChairMat) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 8), darkMetalMat);
    base.position.y = 0.04;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.38, 6), darkMetalMat);
    stem.position.y = 0.24;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.5), mat);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.09), mat);
    back.position.set(0, 0.76, -0.22);
    cg.add(base, stem, seat, back);
    parent.add(cg);
  };

  const addSofa = (parent: THREE.Group, x: number, z: number, w: number, rotY: number, mat: THREE.Material) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.38, 0.88), mat);
    base.position.y = 0.22;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.52, 0.2), mat);
    back.position.set(0, 0.62, -0.34);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.88), mat);
    armL.position.set(-w / 2 + 0.1, 0.44, 0);
    const armR = armL.clone();
    armR.position.x = w / 2 - 0.1;
    sg.add(base, back, armL, armR);
    parent.add(sg);
  };

  const addPlant = (parent: THREE.Group, x: number, z: number) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), marbleMat);
    pot.position.set(x, 0.21, z);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), leafMat);
    crown.position.set(x, 0.72, z);
    parent.add(pot, crown);
  };

  const addBookshelf = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.3, 0.42), woodMat);
    frame.position.y = 1.15;
    bg.add(frame);
    const bookColors = ['#ef4444', '#38bdf8', '#f59e0b', '#10b981', '#a855f7'];
    for (let s = 0; s < 3; s++) {
      for (let b = 0; b < 5; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.34, 0.32),
          new THREE.MeshStandardMaterial({ color: bookColors[(s + b) % bookColors.length], roughness: 0.65 })
        );
        book.position.set(-0.62 + b * 0.31, 0.55 + s * 0.62, 0.08);
        bg.add(book);
      }
    }
    parent.add(bg);
  };

  const addBed = (parent: THREE.Group, x: number, z: number, rotY: number, duvetMat: THREE.Material) => {
    const bed = new THREE.Group();
    bed.position.set(x, 0, z);
    bed.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.32, 2.25), woodMat);
    frame.position.y = 0.16;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.24, 2.12), whiteSheetMat);
    mattress.position.y = 0.42;
    const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.38), duvetMat);
    duvet.position.set(0, 0.53, 0.34);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.05, 0.14), woodMat);
    headboard.position.set(0, 0.62, -1.06);
    const pilL = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.4), whiteSheetMat);
    pilL.position.set(-0.46, 0.6, -0.74);
    const pilR = pilL.clone();
    pilR.position.x = 0.46;
    for (const nx of [-1.34, 1.34]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.46), woodMat);
      stand.position.set(nx, 0.24, -0.82);
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 10), lampGlowMat);
      lamp.position.set(nx, 0.62, -0.82);
      bed.add(stand, lamp);
    }
    bed.add(frame, mattress, duvet, headboard, pilL, pilR);
    parent.add(bed);
  };

  const addWardrobe = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.25, 0.62), woodMat);
    body.position.y = 1.12;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.15, 0.64), darkMetalMat);
    seam.position.y = 1.12;
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.55), mirrorGlassMat);
    mirror.position.set(0.42, 1.18, 0.32);
    wg.add(body, seam, mirror);
    parent.add(wg);
  };

  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(14, 0.28, 10), floorSlabMat);
  floorMesh.position.set(0, -0.14, 0);
  floorMesh.receiveShadow = true;

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(14, 0.22, 10), backWallMat);
  ceiling.position.set(0, 3.65, 0);
  for (const lz of [-2.4, 2.2]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.06, 0.25),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef3c7', emissiveIntensity: 1.1 })
    );
    strip.position.set(0, 3.52, lz);
    group.add(strip);
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 3.6, 0.25), backWallMat);
  backWall.position.set(0, 1.8, -4.9);

  const doorSigns: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const dx = -4.2 + i * 4.2;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.55, 0.12), accentWallMat);
    door.position.set(dx, 1.28, -4.74);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.08), darkMetalMat);
    handle.position.set(dx + 0.52, 1.15, -4.65);

    const dSignTex = createBilingualSignTexture(`SUITE 10${i + 1}`, 'OFFICE · ROOM', '#0f172a', '#fef08a', '#38bdf8', maxAnisotropy);
    const dSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.34),
      new THREE.MeshStandardMaterial({ map: dSignTex, emissiveMap: dSignTex, emissive: '#ffffff', emissiveIntensity: 0.4 })
    );
    dSign.position.set(dx, 2.85, -4.72);
    doorSigns.push(dSign);
    group.add(door, handle, dSign);
  }

  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 10), accentWallMat);
  sideWallL.position.set(-6.9, 1.8, 0);

  const officeFallbackTex = createBilingualSignTexture('維港海景辦公室', 'VICTORIA HARBOUR BAY OFFICE', '#0f172a', '#f8fafc', '#38bdf8', maxAnisotropy);
  const muralPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.1),
    createPhotoPanelMaterial('/assets/aistudio/offices_9c788f6d.webp', officeFallbackTex, 0.28, maxAnisotropy)
  );
  muralPanel.position.set(-6.74, 1.95, 0);
  muralPanel.rotation.y = Math.PI / 2;

  const headerTex = createBilingualSignTexture('1F · 維港辦公室', 'FLOOR 1F · BAY OFFICE', '#0f172a', '#fde047', '#38bdf8', maxAnisotropy);
  const headerSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.72, 0.12),
    new THREE.MeshStandardMaterial({ map: headerTex, emissiveMap: headerTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  headerSignMesh.position.set(0, 3.25, -4.65);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(13.6, 3.2, 0.12), crystalWindows);
  frontGlass.position.set(0, 1.75, 4.92);
  for (const mx of [-6.8, -2.3, 2.3, 6.8]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.55, 0.2), darkMetalMat);
    mullion.position.set(mx, 1.8, 4.92);
    group.add(mullion);
  }

  // DISTINCT FLOOR-BY-FLOOR FURNISHED INTERIORS (Offices, Conference Rooms, Hotel & Residential Bedrooms)
  const floorDecorGroups: THREE.Group[] = [];

  // 1F: Reception Desk + Co-Working Desks + Waiting Lounge
  const g1 = new THREE.Group();
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.9), marbleMat);
  recDesk.position.set(0, 0.52, -2.0);
  const recLogo = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.35, 0.08),
    new THREE.MeshStandardMaterial({ color: '#059669', emissive: '#10b981', emissiveIntensity: 0.65 })
  );
  recLogo.position.set(0, 0.65, -1.52);
  g1.add(recDesk, recLogo);
  addOfficeChair(g1, -0.7, -2.8, 0, leatherChairMat);
  addOfficeChair(g1, 0.7, -2.8, 0, leatherChairMat);
  addSofa(g1, -4.4, 2.2, 2.3, Math.PI / 2, tealSofaMat);
  const coffeeTbl1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.8), woodMat);
  coffeeTbl1.position.set(-2.7, 0.21, 2.2);
  g1.add(coffeeTbl1);
  for (const dx of [2.2, 4.7]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 1.0), woodMat);
    d.position.set(dx, 0.78, 2.1);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.74, 0.14), darkMetalMat);
    leg.position.set(dx, 0.37, 2.1);
    const scr = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.5, 0.06),
      new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#34d399', emissiveIntensity: 0.6 })
    );
    scr.position.set(dx, 1.12, 2.35);
    g1.add(d, leg, scr);
    addOfficeChair(g1, dx, 1.25, 0, leatherChairMat);
  }
  addPlant(g1, -5.6, -3.5);
  addPlant(g1, 5.7, 3.8);
  floorDecorGroups.push(g1);

  // 2F: Harbour Cyan Executive Boardroom + 6 Swivel Chairs + Holo Victoria Model
  const g2 = new THREE.Group();
  const boardTable = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.09, 1.8), woodMat);
  boardTable.position.set(0, 0.78, 0.2);
  const boardPedestal = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.8), darkMetalMat);
  boardPedestal.position.set(0, 0.36, 0.2);
  const holoPad = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.05, 1.0),
    new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#38bdf8', emissiveIntensity: 0.85 })
  );
  holoPad.position.set(0, 0.85, 0.2);
  const miniTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.48, 0.18),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.75, transparent: true, opacity: 0.88 })
  );
  miniTower.position.set(-0.28, 1.1, 0.2);
  const miniTower2 = miniTower.clone();
  miniTower2.scale.set(0.9, 1.4, 0.9);
  miniTower2.position.set(0.32, 1.18, 0.22);
  g2.add(boardTable, boardPedestal, holoPad, miniTower, miniTower2);
  for (const cx of [-1.5, 0, 1.5]) {
    addOfficeChair(g2, cx, -1.05, 0, leatherChairMat);
    addOfficeChair(g2, cx, 1.45, Math.PI, leatherChairMat);
  }
  addBookshelf(g2, 5.2, -2.5, -Math.PI / 2);
  addPlant(g2, -5.4, 3.6);
  addPlant(g2, 5.4, 3.6);
  floorDecorGroups.push(g2);

  // 3F: Indigo Tech & Trading Studio (Dual Monitors, Server Rack, Bookshelves)
  const g3 = new THREE.Group();
  for (const [dx, dz] of [
    [-3.6, 1.8],
    [0.2, 1.8],
    [4.0, 1.8],
  ] as [number, number][]) {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.0), darkMetalMat);
    desk.position.set(dx, 0.78, dz);
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.74, 0.18), woodMat);
    deskBase.position.set(dx, 0.37, dz);
    for (const mx of [-0.52, 0.52]) {
      const mon = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.48, 0.05),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#6366f1', emissiveIntensity: 0.72 })
      );
      mon.position.set(dx + mx, 1.12, dz + 0.26);
      g3.add(mon);
    }
    g3.add(desk, deskBase);
    addOfficeChair(g3, dx, dz - 0.82, 0, leatherChairMat);
  }
  addBookshelf(g3, -4.8, -3.5, 0);
  addBookshelf(g3, 4.8, -3.5, 0);
  const serverRack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.8), darkMetalMat);
  serverRack.position.set(5.8, 1.1, -0.5);
  const serverGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.8, 0.55),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#22d3ee', emissiveIntensity: 1.2 })
  );
  serverGlow.position.set(5.22, 1.1, -0.5);
  g3.add(serverRack, serverGlow);
  floorDecorGroups.push(g3);

  // 4F: Residential & Hotel Coral Suite (Bedroom with King Bed, Wardrobe, Nightstands + Study Desk + Bistro Lounge)
  const g4 = new THREE.Group();
  const roomRug4 = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.03, 3.2),
    new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.9 })
  );
  roomRug4.position.set(-3.4, 0.02, -0.6);
  g4.add(roomRug4);
  addBed(g4, -3.4, -1.6, 0, coralDuvetMat);
  addWardrobe(g4, -5.8, 2.6, Math.PI / 2);

  // Study / Home Office Desk + Bistro Coffee Corner in East Half
  const studyDesk4 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.95), woodMat);
  studyDesk4.position.set(3.6, 0.78, -2.5);
  const studyLeg4 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.74, 0.16), darkMetalMat);
  studyLeg4.position.set(3.6, 0.37, -2.5);
  const studyMon4 = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.5, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#fb7185', emissiveIntensity: 0.65 })
  );
  studyMon4.position.set(3.6, 1.1, -2.8);
  g4.add(studyDesk4, studyLeg4, studyMon4);
  addOfficeChair(g4, 3.6, -1.65, Math.PI, coralSofaMat);

  addSofa(g4, 3.4, 1.9, 2.4, Math.PI, coralSofaMat);
  const bTable4 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.07, 14), marbleMat);
  bTable4.position.set(0.8, 0.76, 2.5);
  const bLeg4 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.74, 8), darkMetalMat);
  bLeg4.position.set(0.8, 0.37, 2.5);
  g4.add(bTable4, bLeg4);
  addPlant(g4, 5.7, 3.7);
  addPlant(g4, -5.7, -3.5);
  floorDecorGroups.push(g4);

  // 5F: Imperial Gold VIP Penthouse (Executive Office Suite + Master King Bedroom overlooking Victoria Harbour)
  const g5 = new THREE.Group();
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.03, 3.8),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
  );
  rug.position.set(-3.1, 0.02, -0.4);
  g5.add(rug);
  addBed(g5, -3.2, -1.5, 0, goldDuvetMat);
  addWardrobe(g5, -5.7, 2.5, Math.PI / 2);
  addSofa(g5, -2.3, 2.8, 2.3, Math.PI, creamSofaMat);

  const execDesk = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 1.25), woodMat);
  execDesk.position.set(3.5, 0.8, -1.6);
  const execFront = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.74, 0.2), goldMat);
  execFront.position.set(3.5, 0.37, -1.05);
  const execMon = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.56, 0.05),
    new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#f59e0b', emissiveIntensity: 0.68 })
  );
  execMon.position.set(3.5, 1.15, -1.35);
  g5.add(execDesk, execFront, execMon);
  addOfficeChair(g5, 3.5, -2.55, 0, leatherChairMat);

  // Two Harbour-Viewing Lounge Armchairs + Side Table right in front of the Victoria Harbour panoramic window
  addOfficeChair(g5, 2.4, 3.3, 0, creamSofaMat);
  addOfficeChair(g5, 4.6, 3.3, 0, creamSofaMat);
  const sideTab5 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.52, 12), goldMat);
  sideTab5.position.set(3.5, 0.26, 3.3);
  g5.add(sideTab5);
  addBookshelf(g5, 0.4, -3.7, 0);
  addPlant(g5, -5.7, -3.6);
  addPlant(g5, 5.7, 3.7);
  floorDecorGroups.push(g5);

  // Extra Suite (6F+): Harbour Navy Apartment & Co-Work Hybrid (Twin Bed + Executive Desk + Sofa)
  const g6 = new THREE.Group();
  addBed(g6, -3.5, -1.4, 0, navyDuvetMat);
  addWardrobe(g6, -5.8, 2.4, Math.PI / 2);
  const desk6 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 1.05), darkMetalMat);
  desk6.position.set(3.6, 0.78, -1.5);
  const leg6 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.74, 0.18), woodMat);
  leg6.position.set(3.6, 0.37, -1.5);
  g6.add(desk6, leg6);
  addOfficeChair(g6, 3.6, -2.4, 0, leatherChairMat);
  addSofa(g6, 3.4, 2.6, 2.5, Math.PI, tealSofaMat);
  addBookshelf(g6, 0.2, -3.6, 0);
  addPlant(g6, 5.6, 3.7);
  floorDecorGroups.push(g6);

  floorDecorGroups.forEach((fg, idx) => {
    fg.visible = idx === 0;
    group.add(fg);
  });

  const legoFurnitureGroup = new THREE.Group();

  group.add(
    floorMesh,
    ceiling,
    backWall,
    sideWallL,
    muralPanel,
    headerSignMesh,
    frontGlass,
    legoFurnitureGroup
  );

  return {
    group,
    visible: false,
    buildingId: '',
    floorNum: 0,
    floorY: 0,
    bounds: { minX: -7, maxX: 7, minZ: -5, maxZ: 5 },
    floorSlabMat,
    accentWallMat,
    backWallMat,
    doorSigns,
    headerSignMesh,
    legoFurnitureGroup,
    floorDecorGroups,
    crystalWindows,
  };
}

export function updateActiveFloorRig(
  rig: ActiveFloorRig,
  building: LegoBuildingSpec | null,
  floorNum: number,
  floorY: number,
  legoRoom: LegoRoomSpec | null,
  maxAnisotropy: number
) {
  if (!building || floorNum <= 0 || floorNum >= building.maxFloors) {
    rig.visible = false;
    rig.group.visible = false;
    rig.buildingId = '';
    rig.floorNum = 0;
    return;
  }

  rig.visible = true;
  rig.group.visible = true;
  rig.buildingId = building.id;
  rig.floorNum = floorNum;
  rig.floorY = floorY;

  // Position suite right beside the elevator shaft facing Victoria Harbour
  const suiteCenterX = building.elevatorX + (building.elevatorX < building.baseX ? -8.5 : 8.5);
  const connectedX =
    Math.abs(building.elevatorZ - building.baseZ) > Math.abs(building.elevatorX - building.baseX)
      ? building.elevatorX
      : suiteCenterX;
  const connectedZ =
    Math.abs(building.elevatorZ - building.baseZ) > Math.abs(building.elevatorX - building.baseX)
      ? building.elevatorZ + (building.elevatorZ > building.baseZ ? 6.6 : -6.6)
      : building.elevatorZ;

  rig.group.position.set(connectedX, floorY, connectedZ);
  rig.group.rotation.y = building.bayViewYaw;
  rig.bounds = {
    minX: connectedX - 7.0,
    maxX: connectedX + 7.0,
    minZ: connectedZ - 5.0,
    maxZ: connectedZ + 5.0,
  };

  const theme = FLOOR_THEMES[(floorNum - 1) % FLOOR_THEMES.length];
  rig.accentWallMat.color.set(legoRoom?.wallColor || theme.accent);
  rig.floorSlabMat.color.set(legoRoom?.floorColor || theme.floor);
  rig.backWallMat.color.set(theme.wall);

  // Update room header sign & numbered corridor doors (e.g., 201, 202, 203)
  const titleTex = createBilingualSignTexture(
    `${floorNum}F · ${legoRoom ? 'MODO LEGO SUITE' : theme.label.toUpperCase()}`,
    `${building.name.split('(')[0].trim()} · VISTA VICTORIA HARBOUR`,
    '#0f172a',
    '#fde047',
    theme.accent,
    maxAnisotropy
  );
  (rig.headerSignMesh.material as THREE.MeshStandardMaterial).map = titleTex;
  (rig.headerSignMesh.material as THREE.MeshStandardMaterial).emissiveMap = titleTex;
  (rig.headerSignMesh.material as THREE.MeshStandardMaterial).needsUpdate = true;

  rig.doorSigns.forEach((ds, idx) => {
    const roomNo = floorNum * 100 + idx + 1;
    const tex = createBilingualSignTexture(
      `SUITE ${roomNo}`,
      idx === 0 ? 'OFICINA BAHÍA' : idx === 1 ? 'HABITACIÓN SUITE' : 'SALA VIP',
      '#0f172a',
      '#f8fafc',
      theme.accent,
      maxAnisotropy
    );
    const m = ds.material as THREE.MeshStandardMaterial;
    m.map = tex;
    m.emissiveMap = tex;
    m.needsUpdate = true;
  });

  // Mount Modo Lego custom items if present on this building + floor; otherwise show floor-specific furniture
  while (rig.legoFurnitureGroup.children.length > 0) {
    rig.legoFurnitureGroup.remove(rig.legoFurnitureGroup.children[0]);
  }
  const activeIdx = (floorNum - 1) % rig.floorDecorGroups.length;
  if (legoRoom && legoRoom.items.length > 0) {
    rig.floorDecorGroups.forEach((fg) => {
      fg.visible = false;
    });
    for (const item of legoRoom.items) {
      const mesh = buildLegoItemMesh(item);
      rig.legoFurnitureGroup.add(mesh);
    }
  } else {
    rig.floorDecorGroups.forEach((fg, idx) => {
      fg.visible = idx === activeIdx;
    });
  }
}

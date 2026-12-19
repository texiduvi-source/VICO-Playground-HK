import * as THREE from 'three';
import { createBilingualSignTexture } from '../materials';
import { BusSeatOption } from '../types';
import { createArticulatedAvatar, ArticulatedAvatar } from './avatarBuilder';
import { DrivableVehicle, HarbourVessel, TESLA_LED_PALETTE, updateTeslaTabletCanvas } from './vehicles';

export type BydModelVariant =
  | 'seal'
  | 'han'
  | 'atto3'
  | 'tang'
  | 'dolphin'
  | 'yangwang_u9'
  | 'yangwang_u8';

export type TeslaVariant = 'model_3' | 'model_s_plaid' | 'model_x' | 'cybertruck';

export interface BydVehicleSpec {
  id: BydModelVariant;
  name: string;
  zhName: string;
  category: string;
  defaultColor: string;
  maxSpeed: number;
  isAmphibious: boolean;
  seats: number;
  width: number;
  length: number;
  height: number;
  descEs: string;
}

export const BYD_CATALOG: BydVehicleSpec[] = [
  {
    id: 'yangwang_u9',
    name: 'BYD Yangwang U9 Hypercar',
    zhName: '仰望 U9 超跑',
    category: 'Superdeportivo',
    defaultColor: '#e11d48',
    maxSpeed: 42,
    isAmphibious: false,
    seats: 2,
    width: 2.08,
    length: 4.92,
    height: 1.24,
    descEs: 'Quad-motor eléctrico con alerón activo, suspensión Disus-X y modo vuelo.',
  },
  {
    id: 'yangwang_u8',
    name: 'BYD Yangwang U8 Anfibio',
    zhName: '仰望 U8 兩棲越野',
    category: 'Anfibio 4x4',
    defaultColor: '#0f766e',
    maxSpeed: 30,
    isAmphibious: true,
    seats: 5,
    width: 2.16,
    length: 5.26,
    height: 1.92,
    descEs: 'SUV anfibio de lujo capaz de navegar por Victoria Harbour y volar.',
  },
  {
    id: 'seal',
    name: 'BYD Seal Performance',
    zhName: '比亞迪 海豹 EV',
    category: 'Sedán Sport',
    defaultColor: '#0284c7',
    maxSpeed: 35,
    isAmphibious: false,
    seats: 4,
    width: 1.92,
    length: 4.78,
    height: 1.42,
    descEs: 'Berlina aerodinámica 0-100 en 3.8s con cabina DiLink giratoria.',
  },
  {
    id: 'han',
    name: 'BYD Han EV Flagship',
    zhName: '比亞迪 漢 EV',
    category: 'Berlina Ejecutiva',
    defaultColor: '#1e293b',
    maxSpeed: 34,
    isAmphibious: false,
    seats: 4,
    width: 1.95,
    length: 4.96,
    height: 1.46,
    descEs: 'Buque insignia ejecutivo con cuero Nappa, LED ambiental y modo vuelo.',
  },
  {
    id: 'tang',
    name: 'BYD Tang EV 7-Plazas',
    zhName: '比亞迪 唐 EV',
    category: 'SUV Familiar',
    defaultColor: '#7c2d12',
    maxSpeed: 29,
    isAmphibious: false,
    seats: 5,
    width: 2.0,
    length: 4.9,
    height: 1.72,
    descEs: 'SUV eléctrico de gran capacidad para llevar hasta 5 pasajeros contigo.',
  },
  {
    id: 'atto3',
    name: 'BYD Atto 3 Design',
    zhName: '比亞迪 元 Plus',
    category: 'Crossover EV',
    defaultColor: '#e2e8f0',
    maxSpeed: 28,
    isAmphibious: false,
    seats: 4,
    width: 1.88,
    length: 4.46,
    height: 1.6,
    descEs: 'Crossover ágil para las calles de Tsim Sha Tsui y HK Island.',
  },
  {
    id: 'dolphin',
    name: 'BYD Dolphin Urban',
    zhName: '比亞迪 海豚 EV',
    category: 'Compacto Urbano',
    defaultColor: '#ec4899',
    maxSpeed: 26,
    isAmphibious: false,
    seats: 4,
    width: 1.8,
    length: 4.14,
    height: 1.54,
    descEs: 'Compacto eléctrico futurista ideal para tráfico urbano y aparcar en TST.',
  },
];

function createDiLinkTexture(title: string, accent: string, isByd: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#060a14';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 248);
    ctx.fillStyle = accent;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(isByd ? `BYD DiLink · ${title}` : `TESLA OS · ${title}`, 22, 46);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 68, 220, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(130, 148, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('BLADE 98%', 74, 154);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '18px monospace';
    ctx.fillText('AUTOPILOT READY', 260, 102);
    ctx.fillText('HOVER / NOS ∞', 260, 140);
    ctx.fillStyle = '#fde047';
    ctx.fillText('HK-TST LIVE MAP', 260, 182);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSeatOptions(count: number, width: number, isSuv: boolean): BusSeatOption[] {
  const sx = width * 0.24;
  const yBase = isSuv ? 0.68 : 0.44;
  const eyeY = isSuv ? 1.56 : 1.28;
  const opts: BusSeatOption[] = [
    {
      id: 'driver',
      labelEs: 'Conductor (Volante)',
      deck: 'driver',
      offset: { x: sx, y: yBase, z: -0.06 },
      eyeOffset: { x: sx * 0.4, y: eyeY, z: 0.08 },
    },
    {
      id: 'front_pax',
      labelEs: 'Copiloto (Asiento Delantero)',
      deck: 'lower',
      offset: { x: -sx, y: yBase, z: -0.06 },
      eyeOffset: { x: -sx, y: eyeY, z: 0.14 },
    },
  ];
  if (count >= 4) {
    opts.push(
      {
        id: 'rear_l',
        labelEs: 'Asiento Trasero Izq',
        deck: 'lower',
        offset: { x: -sx, y: yBase + 0.04, z: -0.92 },
        eyeOffset: { x: -sx, y: eyeY, z: -0.68 },
      },
      {
        id: 'rear_r',
        labelEs: 'Asiento Trasero Der',
        deck: 'lower',
        offset: { x: sx, y: yBase + 0.04, z: -0.92 },
        eyeOffset: { x: sx, y: eyeY, z: -0.68 },
      }
    );
  }
  if (count >= 5) {
    opts.push({
      id: 'rear_mid',
      labelEs: 'Plaza Central VIP',
      deck: 'lower',
      offset: { x: 0, y: yBase + 0.06, z: -0.98 },
      eyeOffset: { x: 0, y: eyeY, z: -0.72 },
    });
  }
  return opts;
}

export function createBydVehicle(
  id: string,
  variant: BydModelVariant,
  x: number,
  z: number,
  yaw: number,
  overrideColor?: string
): DrivableVehicle {
  const spec = BYD_CATALOG.find((b) => b.id === variant) || BYD_CATALOG[2];
  const color = overrideColor || spec.defaultColor;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const isHyper = variant === 'yangwang_u9';
  const isSuv = variant === 'yangwang_u8' || variant === 'tang' || variant === 'atto3';
  const w = spec.width;
  const l = spec.length;
  const h = spec.height;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.1,
    metalness: isHyper ? 0.8 : 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: '#0b0f17', roughness: 0.35, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    roughness: 0.04,
    metalness: 0.25,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.86 });
  const rimMat = new THREE.MeshStandardMaterial({ color: isHyper ? '#facc15' : '#cbd5e1', metalness: 0.92, roughness: 0.15 });
  const ledAccentHex = isHyper ? '#f43f5e' : spec.isAmphibious ? '#2dd4bf' : '#38bdf8';
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: ledAccentHex,
    emissive: ledAccentHex,
    emissiveIntensity: 2.3,
    roughness: 0.15,
  });

  // Lower Sculpted Body + Side Aero Skirts
  const bodyH = isHyper ? 0.42 : isSuv ? 0.72 : 0.50;
  const bodyY = isSuv ? 0.72 : 0.48;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, l), paintMat);
  body.position.set(0, bodyY, 0);
  body.castShadow = true;

  const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.12, l * 0.92), carbonMat);
  skirt.position.set(0, isSuv ? 0.36 : 0.25, 0);

  // Sculpted Hood & Fastback / SUV Greenhouse
  const hood = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.18, l * 0.34), paintMat);
  hood.position.set(0, bodyY + bodyH * 0.52, l * 0.31);
  hood.rotation.x = isHyper ? 0.14 : 0.08;

  const cabinLen = isSuv ? l * 0.58 : isHyper ? l * 0.42 : l * 0.48;
  const cabinH = Math.max(0.42, h - (bodyY + bodyH * 0.45));
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, cabinH, cabinLen), glassMat);
  cabin.position.set(0, bodyY + bodyH * 0.48 + cabinH * 0.46, isSuv ? -0.35 : -0.18);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.06, cabinLen * 0.94), isHyper ? carbonMat : paintMat);
  roof.position.set(0, bodyY + bodyH * 0.48 + cabinH * 0.94, isSuv ? -0.35 : -0.18);

  // Side Mirrors
  for (const sx of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.12), carbonMat);
    mirror.position.set(sx * (w * 0.53), bodyY + bodyH * 0.55, 0.65);
    group.add(mirror);
  }

  // Front & Rear Signature BYD LED Light Blades
  const frontLed = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.88, isHyper ? 0.08 : 0.065, 0.07),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 1.6 })
  );
  frontLed.position.set(0, bodyY + 0.08, l * 0.5 + 0.01);

  const rearLed = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.9, 0.075, 0.065),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.55 })
  );
  rearLed.position.set(0, bodyY + 0.16, -l * 0.5 - 0.01);

  // Model-Specific Realism Details
  if (isHyper) {
    // Active Carbon Rear GT Wing + Splitter + Side Air Intakes
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.06, 0.34), carbonMat);
    wing.position.set(0, 1.18, -l * 0.45);
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.18), carbonMat);
    pylonL.position.set(-0.52, 0.98, -l * 0.42);
    const pylonR = pylonL.clone();
    pylonR.position.x = 0.52;
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.05, 0.45), carbonMat);
    splitter.position.set(0, 0.2, l * 0.47);
    group.add(wing, pylonL, pylonR, splitter);
  } else if (spec.isAmphibious) {
    // Amphibious Pontoon Trim, Roof Expedition Rack & Spare Wheel Pack + Snorkel
    const pontoonMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.55 });
    const spareTire = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.24), pontoonMat);
    spareTire.position.set(0, 1.18, -l * 0.5 - 0.1);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.08, l * 0.52), pontoonMat);
    rack.position.set(0, h + 0.04, -0.35);
    const hydroGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, l * 0.85), ledStripMat);
    hydroGlowL.position.set(-w * 0.51, 0.42, 0);
    const hydroGlowR = hydroGlowL.clone();
    hydroGlowR.position.x = w * 0.51;
    group.add(spareTire, rack, hydroGlowL, hydroGlowR);
  }

  // Realistic Cockpit + Rotating DiLink 15.6" Tablet + Ambient LED Interior
  const dashY = isSuv ? 1.04 : 0.82;
  const dashZ = 0.72;
  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.82, 0.28, 0.44),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5, metalness: 0.2 })
  );
  dash.position.set(0, dashY, dashZ);

  const dashLed = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.036, 0.04), ledStripMat);
  dashLed.position.set(0, dashY + 0.13, dashZ - 0.22);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(w * 0.22, dashY + 0.1, dashZ - 0.3);
  steeringWheel.rotation.x = 0.36;
  const sRim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 22), carbonMat);
  const sHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), rimMat);
  sHub.rotation.x = Math.PI / 2;
  steeringWheel.add(sRim, sHub);

  // Live Tablet Canvas
  const tabletCanvas = document.createElement('canvas');
  tabletCanvas.width = 512;
  tabletCanvas.height = 256;
  const tabletCtx = tabletCanvas.getContext('2d')!;
  const tabletTex = new THREE.CanvasTexture(tabletCanvas);
  tabletTex.colorSpace = THREE.SRGBColorSpace;
  const tabletScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.34),
    new THREE.MeshStandardMaterial({ map: tabletTex, emissiveMap: tabletTex, emissive: '#ffffff', emissiveIntensity: 0.95 })
  );
  tabletScreen.position.set(0, dashY + 0.22, dashZ - 0.25);
  tabletScreen.rotation.y = Math.PI;
  tabletScreen.rotation.x = 0.18;

  // Seats inside cabin (visible through glass)
  const seatMat = new THREE.MeshStandardMaterial({ color: isHyper ? '#450a0a' : '#1e293b', roughness: 0.6 });
  for (const sx of [-w * 0.22, w * 0.22]) {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.12), seatMat);
    sb.position.set(sx, dashY - 0.05, -0.3);
    group.add(sb);
    if (spec.seats >= 4) {
      const rb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.12), seatMat);
      rb.position.set(sx, dashY - 0.02, -1.15);
      group.add(rb);
    }
  }

  // Passenger mount group so invited NPCs can sit visibly inside!
  const taxiPassengersGroup = new THREE.Group();
  group.add(taxiPassengersGroup);

  // Wheels + BTTF Hover Thrusters + Twin NOS ∞ Afterburners
  const wheels: THREE.Object3D[] = [];
  const hoverFlames: THREE.Mesh[] = [];
  const nosFlames: THREE.Mesh[] = [];
  const nosTrails: THREE.Mesh[] = [];
  const wheelR = isSuv ? 0.44 : isHyper ? 0.36 : 0.34;
  const flameMat = new THREE.MeshBasicMaterial({ color: ledAccentHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  const nosFlameMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const nosTrailMat = new THREE.MeshBasicMaterial({
    color: '#67e8f9',
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (const [wx, wz] of [
    [-w * 0.5, l * 0.31],
    [w * 0.5, l * 0.31],
    [-w * 0.5, -l * 0.31],
    [w * 0.5, -l * 0.31],
  ] as [number, number][]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wheelR, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.27, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.68, wheelR * 0.68, 0.29, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    wheels.push(wg);
    group.add(wg);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 12), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(wx, 0.08, wz);
    flame.visible = false;
    hoverFlames.push(flame);
    group.add(flame);
  }

  for (const ex of [-0.42, 0.42]) {
    const nf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.5, 12), nosFlameMat);
    nf.rotation.x = -Math.PI / 2;
    nf.position.set(ex, 0.34, -l * 0.5 - 0.8);
    nf.visible = false;
    nosFlames.push(nf);
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 7.2), nosTrailMat);
    tr.rotation.x = -Math.PI / 2;
    tr.position.set(ex, 0.33, -l * 0.5 - 3.9);
    tr.visible = false;
    nosTrails.push(tr);
    group.add(nf, tr);
  }

  const nosDashBtnMat = new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    emissive: '#0284c7',
    emissiveIntensity: 0.75,
  });

  // Amphibious water wake meshes for Yangwang U8
  const wakeMeshes: THREE.Mesh[] = [];
  const wakeTimers: number[] = [];
  if (spec.isAmphibious) {
    const foamMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.5, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(w * (0.9 + i * 0.25), 1.8 + i * 0.3), foamMat.clone());
      wm.rotation.x = -Math.PI / 2;
      wm.position.set(0, 0.06, -l * 0.55 - i * 1.9);
      wm.visible = false;
      wakeMeshes.push(wm);
      wakeTimers.push(i * 0.35);
      group.add(wm);
    }
  }

  group.add(body, skirt, hood, cabin, roof, frontLed, rearLed, dash, dashLed, steeringWheel, tabletScreen);

  const vehicle: DrivableVehicle = {
    id,
    name: `${spec.name} (${spec.zhName})`,
    kind: spec.isAmphibious ? 'tesla' : 'tesla',
    group,
    speed: 0,
    maxSpeed: spec.maxSpeed,
    turnSpeed: isHyper ? 2.85 : 2.35,
    speedTier: isHyper ? 3 : 2,
    seatOffset: new THREE.Vector3(w * 0.24, isSuv ? 0.68 : 0.44, -0.06),
    driverEyeOffset: new THREE.Vector3(0.18, isSuv ? 1.56 : 1.32, 0.06),
    cabinCameraOffset: new THREE.Vector3(-0.08, isSuv ? 1.58 : 1.34, -0.68),
    seatOptions: buildSeatOptions(spec.seats, w, isSuv),
    radius: l * 0.48,
    wheels,
    steeringWheel,
    taxiPassengersGroup,
    wakeMeshes: spec.isAmphibious ? wakeMeshes : undefined,
    wakeTimers: spec.isAmphibious ? wakeTimers : undefined,
    teslaProps: {
      ledStripMat,
      ledOn: true,
      ledColorIndex: 0,
      ledColorHex: ledAccentHex,
      ledColorName: isHyper ? 'Rojo Track' : spec.isAmphibious ? 'Aqua Anfibio' : TESLA_LED_PALETTE[0].name,
      tabletCanvas,
      tabletCtx,
      tabletTex,
      hoverFlames,
      nosFlames,
      nosTrails,
      nosDashBtnMat,
      nosActive: false,
      flying: false,
      musicLabel: isHyper ? 'BYD Track Mode · 1300HP' : 'DiLink Cantopop HD',
    },
  };
  updateTeslaTabletCanvas(vehicle, [], [], undefined, []);
  return vehicle;
}

export function createTeslaVariant(
  id: string,
  variant: TeslaVariant,
  x: number,
  z: number,
  yaw: number,
  color?: string
): DrivableVehicle {
  const isCyber = variant === 'cybertruck';
  const isModelS = variant === 'model_s_plaid';
  const isModelX = variant === 'model_x';

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const paintColor =
    color || (isCyber ? '#94a3b8' : isModelS ? '#dc2626' : isModelX ? '#f8fafc' : '#1e3a8a');
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    roughness: isCyber ? 0.24 : 0.1,
    metalness: isCyber ? 0.92 : 0.62,
    clearcoat: isCyber ? 0.2 : 1.0,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.05,
    metalness: 0.25,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.2 });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    emissive: '#22d3ee',
    emissiveIntensity: 2.3,
  });

  const w = isCyber ? 2.12 : isModelX ? 2.02 : 1.96;
  const l = isCyber ? 5.55 : isModelX ? 5.02 : 4.88;

  if (isCyber) {
    // Angular stainless-steel wedge exoskeleton
    const wedgeBase = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, l), bodyMat);
    wedgeBase.position.set(0, 0.78, 0);
    wedgeBase.castShadow = true;
    const slopeGeo = new THREE.CylinderGeometry(0.12, 1.85, 2.4, 4);
    const roofPeak = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.56, 2.3), glassMat);
    roofPeak.position.set(0, 1.42, -0.15);
    const bedCover = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.12, 1.75), bodyMat);
    bedCover.position.set(0, 1.24, -1.78);
    bedCover.rotation.x = -0.22;
    const barF = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.98, 0.09, 0.07),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 1.9 })
    );
    barF.position.set(0, 1.12, l * 0.5 + 0.02);
    const barR = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.98, 0.08, 0.07),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.8 })
    );
    barR.position.set(0, 1.14, -l * 0.5 - 0.02);
    slopeGeo.dispose();
    group.add(wedgeBase, roofPeak, bedCover, barF, barR);
  } else {
    const bodyH = isModelX ? 0.62 : 0.48;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, l), bodyMat);
    body.position.set(0, isModelX ? 0.62 : 0.46, 0);
    body.castShadow = true;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, isModelX ? 0.72 : 0.54, isModelX ? 2.85 : 2.35),
      glassMat
    );
    cabin.position.set(0, isModelX ? 1.3 : 1.02, -0.22);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.82, 0.06, isModelX ? 2.6 : 2.1),
      bodyMat
    );
    roof.position.set(0, isModelX ? 1.66 : 1.31, -0.22);
    const frontLed = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 1.5 })
    );
    frontLed.position.set(0, 0.68, l * 0.5 + 0.01);
    const rearLed = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, 0.065, 0.06),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.45 })
    );
    rearLed.position.set(0, 0.78, -l * 0.5 - 0.01);
    group.add(body, cabin, roof, frontLed, rearLed);
  }

  const dashY = isCyber ? 1.12 : isModelX ? 0.96 : 0.82;
  const dashZ = 0.74;
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.44, dashY + 0.08, dashZ - 0.28);
  steeringWheel.rotation.x = 0.36;
  const sRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 20), rimMat);
  steeringWheel.add(sRim);

  const tabletCanvas = document.createElement('canvas');
  tabletCanvas.width = 512;
  tabletCanvas.height = 256;
  const tabletCtx = tabletCanvas.getContext('2d')!;
  const tabletTex = new THREE.CanvasTexture(tabletCanvas);
  tabletTex.colorSpace = THREE.SRGBColorSpace;
  const tabletTexInit = createDiLinkTexture(variant.toUpperCase(), '#22d3ee', false);
  const tabletMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.34),
    new THREE.MeshStandardMaterial({ map: tabletTex, emissiveMap: tabletTex, emissive: '#ffffff', emissiveIntensity: 0.92 })
  );
  tabletMesh.position.set(0, dashY + 0.18, dashZ - 0.24);
  tabletMesh.rotation.y = Math.PI;
  tabletMesh.rotation.x = 0.18;
  tabletTexInit.dispose();

  const dashLed = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.035, 0.04), ledStripMat);
  dashLed.position.set(0, dashY + 0.06, dashZ - 0.22);

  const wheels: THREE.Object3D[] = [];
  const hoverFlames: THREE.Mesh[] = [];
  const nosFlames: THREE.Mesh[] = [];
  const nosTrails: THREE.Mesh[] = [];
  const wr = isCyber ? 0.45 : isModelX ? 0.39 : 0.35;
  const flameMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 });
  const nosFlameMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const [wx, wz] of [
    [-w * 0.5, l * 0.32],
    [w * 0.5, l * 0.32],
    [-w * 0.5, -l * 0.32],
    [w * 0.5, -l * 0.32],
  ] as [number, number][]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wr, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.27, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.65, wr * 0.65, 0.29, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    wheels.push(wg);
    group.add(wg);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 10), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(wx, 0.08, wz);
    flame.visible = false;
    hoverFlames.push(flame);
    group.add(flame);
  }
  for (const ex of [-0.45, 0.45]) {
    const nf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.45, 10), nosFlameMat);
    nf.rotation.x = -Math.PI / 2;
    nf.position.set(ex, 0.34, -l * 0.5 - 0.78);
    nf.visible = false;
    nosFlames.push(nf);
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 6.8), nosFlameMat);
    tr.rotation.x = -Math.PI / 2;
    tr.position.set(ex, 0.33, -l * 0.5 - 3.6);
    tr.visible = false;
    nosTrails.push(tr);
    group.add(nf, tr);
  }

  const taxiPassengersGroup = new THREE.Group();
  group.add(steeringWheel, tabletMesh, dashLed, taxiPassengersGroup);

  const label = isCyber
    ? 'Tesla Cybertruck AWD'
    : isModelS
    ? 'Tesla Model S Plaid'
    : isModelX
    ? 'Tesla Model X Falcon'
    : 'Tesla Model 3 Highland';

  const v: DrivableVehicle = {
    id,
    name: `${label} (電動)`,
    kind: 'tesla',
    group,
    speed: 0,
    maxSpeed: isModelS ? 40 : isCyber ? 33 : isModelX ? 34 : 31,
    turnSpeed: isModelS ? 2.75 : 2.45,
    speedTier: isModelS ? 3 : 2,
    seatOffset: new THREE.Vector3(0.44, isCyber ? 0.68 : 0.42, -0.06),
    driverEyeOffset: new THREE.Vector3(0.12, isCyber ? 1.62 : 1.36, 0.06),
    cabinCameraOffset: new THREE.Vector3(-0.1, isCyber ? 1.62 : 1.36, -0.78),
    seatOptions: buildSeatOptions(isModelX ? 5 : 4, w, isCyber || isModelX),
    radius: l * 0.48,
    wheels,
    steeringWheel,
    taxiPassengersGroup,
    teslaProps: {
      ledStripMat,
      ledOn: true,
      ledColorIndex: 0,
      ledColorHex: '#22d3ee',
      ledColorName: 'Cian Eléctrico',
      tabletCanvas,
      tabletCtx,
      tabletTex,
      hoverFlames,
      nosFlames,
      nosTrails,
      nosDashBtnMat: new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.75 }),
      nosActive: false,
      flying: false,
      musicLabel: `${label} · HK FSD`,
    },
  };
  updateTeslaTabletCanvas(v, [], [], undefined, []);
  return v;
}

export interface BydDealershipRig {
  group: THREE.Group;
  staffAvatars: ArticulatedAvatar[];
  turntables: THREE.Group[];
  showroomCenter: { x: number; z: number };
}

export function buildBydDealership(
  centerX = 166,
  centerZ = -6
): BydDealershipRig {
  const group = new THREE.Group();
  group.position.set(centerX, 0, centerZ);

  const floorMat = new THREE.MeshPhysicalMaterial({
    color: '#e2e8f0',
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 0.9,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.05,
    metalness: 0.25,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 1.5,
  });

  // Grand Showroom Slab (36m x 22m)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(36, 0.26, 22), floorMat);
  slab.position.set(0, 0.13, 0);
  slab.receiveShadow = true;

  // Back architectural wall & huge glass curtain front
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 7.6, 0.45), wallMat);
  backWall.position.set(0, 3.8, -10.8);
  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 22), wallMat);
  sideWallL.position.set(-17.8, 3.8, 0);
  const sideWallR = sideWallL.clone();
  sideWallR.position.x = 17.8;

  // Open grand entrance canopy facing street (+Z)
  const frontGlassL = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.2, 0.14), glassMat);
  frontGlassL.position.set(-11.8, 3.2, 10.6);
  const frontGlassR = frontGlassL.clone();
  frontGlassR.position.x = 11.8;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.65, 24.4), wallMat);
  roof.position.set(0, 7.75, 0.8);
  roof.castShadow = true;

  const canopyStrip = new THREE.Mesh(new THREE.BoxGeometry(37.2, 0.16, 0.18), accentMat);
  canopyStrip.position.set(0, 7.45, 13.0);

  // Illuminated BYD Signboard
  const signTex = createBilingualSignTexture(
    'BYD · BUILD YOUR DREAMS',
    '比亞迪香港旗艦展廳 · FLAGSHIP & PICKUP BAY',
    '#020617',
    '#38bdf8',
    '#f8fafc'
  );
  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(18.5, 2.4),
    new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 1.0 })
  );
  signBoard.position.set(0, 8.95, 12.6);

  // Reception Desk + Pickup Bay Neon Banner
  const desk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.08, 1.3), new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.2, clearcoat: 0.9 }));
  desk.position.set(0, 0.64, 5.2);
  const deskGlow = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 0.1), accentMat);
  deskGlow.position.set(0, 0.28, 5.88);

  const pickupTex = createBilingualSignTexture('SALIDA VEHÍCULOS · 取車區', 'DRIVE-OUT BAY · FLY & EV', '#065f46', '#6ee7b7', '#ffffff');
  const pickupSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.2),
    new THREE.MeshStandardMaterial({ map: pickupTex, emissiveMap: pickupTex, emissive: '#ffffff', emissiveIntensity: 0.9 })
  );
  pickupSign.position.set(11.6, 5.1, 10.75);

  group.add(slab, backWall, sideWallL, sideWallR, frontGlassL, frontGlassR, roof, canopyStrip, signBoard, desk, deskGlow, pickupSign);

  // 3 Rotating Display Turntables inside the dealership
  const turntables: THREE.Group[] = [];
  const tableSpecs: Array<{ x: number; z: number; variant: BydModelVariant }> = [
    { x: -10.5, z: -2.2, variant: 'yangwang_u9' },
    { x: 0, z: -3.2, variant: 'yangwang_u8' },
    { x: 10.5, z: -2.2, variant: 'seal' },
  ];
  for (const ts of tableSpecs) {
    const tt = new THREE.Group();
    tt.position.set(ts.x, 0.28, ts.z);
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.65, 0.22, 32),
      new THREE.MeshPhysicalMaterial({ color: '#1e293b', roughness: 0.2, metalness: 0.75, clearcoat: 1.0 })
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.48, 0.05, 8, 48), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    const displayCar = createBydVehicle(`display_${ts.variant}`, ts.variant, 0, 0, Math.PI * 0.18);
    displayCar.group.position.set(0, 0.12, 0);
    tt.add(plinth, ring, displayCar.group);
    turntables.push(tt);
    group.add(tt);
  }

  // 3 Elegant Uniformed Female Dealership Advisors at Entrance & Desk
  const staffAvatars: ArticulatedAvatar[] = [];
  const staffConfigs = [
    { x: -2.6, z: 10.2, yaw: 0, shirt: '#0f172a', pants: '#1e293b', hand: 'none' as const },
    { x: 0.0, z: 3.9, yaw: 0, shirt: '#0284c7', pants: '#0f172a', hand: 'phone' as const },
    { x: 2.6, z: 10.2, yaw: 0, shirt: '#0f172a', pants: '#1e293b', hand: 'bag' as const },
  ];
  for (const sc of staffConfigs) {
    const av = createArticulatedAvatar({
      skinColor: '#e8bfa0',
      hairColor: '#1c1917',
      shirtColor: sc.shirt,
      pantsColor: sc.pants,
      shoeColor: '#020617',
      isFemaleExec: true,
      gaitStyle: 'graceful_sway',
      handItem: sc.hand,
    });
    av.setSmileState(true);
    av.root.position.set(sc.x, 0.26, sc.z);
    av.root.rotation.y = sc.yaw;
    group.add(av.root);
    staffAvatars.push(av);
  }

  return { group, staffAvatars, turntables, showroomCenter: { x: centerX, z: centerZ } };
}

export interface BydRoRoShipRig {
  group: THREE.Group;
  vessel: HarbourVessel;
  dockPos: { x: number; z: number };
  rampMesh: THREE.Mesh;
  boardingCar: THREE.Group;
  scheduleStatus: () => 'docked' | 'boarding' | 'departing' | 'at_sea' | 'returning';
  update: (gameTimeHours: number, elapsed: number, dt: number) => 'docked' | 'boarding' | 'departing' | 'at_sea' | 'returning';
}

export function buildBydRoRoShip(dockX = -192, dockZ = 88): BydRoRoShipRig {
  const group = new THREE.Group();
  group.position.set(dockX, -0.35, dockZ);

  const hullMat = new THREE.MeshStandardMaterial({ color: '#0f294a', roughness: 0.45, metalness: 0.45 });
  const upperMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.38, metalness: 0.25 });
  const deckMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 0.65 });

  // Massive Real-Scale Ro-Ro Car Carrier Hull (68m long x 16m wide)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 68), hullMat);
  hull.position.y = 2.6;
  const upperBox = new THREE.Mesh(new THREE.BoxGeometry(15.6, 8.8, 60), upperMat);
  upperBox.position.set(0, 9.6, -1.5);
  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.4, 61), deckMat);
  deckTop.position.set(0, 14.1, -1.5);
  const blueBand = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.35, 66), stripeMat);
  blueBand.position.set(0, 5.2, 0);

  // Command Bridge forward
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(14.5, 4.2, 7.6), upperMat);
  bridge.position.set(0, 16.3, 21.5);
  const bridgeGlass = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 1.6, 0.3),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.9 })
  );
  bridgeGlass.position.set(0, 16.6, 25.35);

  // Giant BYD EXPLORER NO.1 Side Signs
  const sideTex = createBilingualSignTexture(
    'BYD EXPLORER NO.1',
    '全球滾裝運輸船 · RO-RO CAR CARRIER · 17:00↺18:00',
    '#0f294a',
    '#38bdf8',
    '#f8fafc'
  );
  const sideSignR = new THREE.Mesh(new THREE.PlaneGeometry(34, 4.2), new THREE.MeshStandardMaterial({ map: sideTex }));
  sideSignR.position.set(7.92, 9.8, -1.5);
  sideSignR.rotation.y = Math.PI / 2;
  const sideSignL = sideSignR.clone();
  sideSignL.position.x = -7.92;
  sideSignL.rotation.y = -Math.PI / 2;

  // Articulated Stern Boarding Ramp
  const rampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.45, 13.5),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72, metalness: 0.35 })
  );
  rampMesh.position.set(0, 1.6, -38.5);
  rampMesh.rotation.x = 0.28;

  // Visible parked BYD cars on the upper vehicle carrier deck
  const colors = ['#e11d48', '#0284c7', '#f8fafc', '#10b981', '#0f172a', '#ec4899'];
  for (let row = 0; row < 6; row++) {
    for (let col = -1; col <= 1; col++) {
      const miniCar = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.25, 4.2),
        new THREE.MeshPhysicalMaterial({ color: colors[(row + col + 6) % colors.length], roughness: 0.2, clearcoat: 0.8 })
      );
      miniCar.position.set(col * 3.8, 14.95, -20 + row * 6.5);
      group.add(miniCar);
    }
  }

  // Animated car occasionally driving onto the Ro-Ro ramp
  const boardingCar = new THREE.Group();
  const bcBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 1.28, 4.4),
    new THREE.MeshPhysicalMaterial({ color: '#38bdf8', roughness: 0.14, clearcoat: 1.0 })
  );
  bcBody.position.y = 0.7;
  boardingCar.add(bcBody);
  boardingCar.position.set(0, 0.2, -46);
  group.add(hull, upperBox, deckTop, blueBand, bridge, bridgeGlass, sideSignR, sideSignL, rampMesh, boardingCar);

  const wakeMeshes: THREE.Mesh[] = [];
  const wakeTimers: number[] = [];
  const foamMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(14 + i * 2.2, 4.5 + i * 0.9), foamMat.clone());
    wm.rotation.x = -Math.PI / 2;
    wm.position.set(0, 0.12, -38 - i * 4.2);
    wakeMeshes.push(wm);
    wakeTimers.push(i * 0.35);
    group.add(wm);
  }

  let currentStatus: 'docked' | 'boarding' | 'departing' | 'at_sea' | 'returning' = 'docked';

  const getStatusForHour = (gameTimeHours: number) => {
    const h = ((gameTimeHours % 24) + 24) % 24;
    if (h >= 17.0 && h < 17.2) return 'departing';
    if (h >= 17.2 && h < 17.8) return 'at_sea';
    if (h >= 17.8 && h < 18.0) return 'returning';
    return 'docked';
  };

  const update = (gameTimeHours: number, elapsed: number, _dt: number) => {
    const h = ((gameTimeHours % 24) + 24) % 24;
    const base = getStatusForHour(h);
    if (base === 'departing') {
      const t = (h - 17.0) / 0.2;
      group.position.set(dockX - t * 220, -0.35 + Math.sin(elapsed * 1.2) * 0.14, dockZ + t * 180);
      group.rotation.y = THREE.MathUtils.lerp(0, -Math.PI * 0.38, t);
      rampMesh.rotation.x = THREE.MathUtils.lerp(0.28, -1.25, Math.min(1, t * 2.5));
      boardingCar.visible = false;
      currentStatus = 'departing';
    } else if (base === 'at_sea') {
      group.position.set(dockX - 220 + Math.sin(elapsed * 0.12) * 60, -0.35 + Math.sin(elapsed * 1.3) * 0.18, dockZ + 180 + Math.cos(elapsed * 0.1) * 40);
      group.rotation.y = -Math.PI * 0.38 + Math.sin(elapsed * 0.08) * 0.2;
      rampMesh.rotation.x = -1.25;
      boardingCar.visible = false;
      currentStatus = 'at_sea';
    } else if (base === 'returning') {
      const t = (h - 17.8) / 0.2;
      group.position.set(dockX - (1 - t) * 220, -0.35 + Math.sin(elapsed * 1.2) * 0.12, dockZ + (1 - t) * 180);
      group.rotation.y = THREE.MathUtils.lerp(-Math.PI * 0.38, 0, t);
      rampMesh.rotation.x = THREE.MathUtils.lerp(-1.25, 0.28, Math.max(0, (t - 0.5) * 2));
      boardingCar.visible = false;
      currentStatus = 'returning';
    } else {
      group.position.set(dockX, -0.35 + Math.sin(elapsed * 1.1) * 0.07, dockZ);
      group.rotation.y = 0;
      rampMesh.rotation.x = 0.28;
      // Occasionally animate a BYD car embarking onto the Ro-Ro ramp
      const cycle = elapsed % 18;
      if (cycle < 7.5) {
        const p = cycle / 7.5;
        boardingCar.visible = true;
        boardingCar.position.set(0, THREE.MathUtils.lerp(0.2, 4.4, p), THREE.MathUtils.lerp(-50, -28, p));
        currentStatus = 'boarding';
      } else {
        boardingCar.visible = false;
        currentStatus = 'docked';
      }
    }

    const moving = currentStatus === 'departing' || currentStatus === 'at_sea' || currentStatus === 'returning';
    wakeMeshes.forEach((wm, wi) => {
      wm.visible = moving;
      if (moving) {
        const wave = (elapsed * 1.6 + wakeTimers[wi]) % 1.0;
        wm.scale.setScalar(0.9 + wave * 0.45);
        (wm.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.52;
      }
    });
    return currentStatus;
  };

  const vessel: HarbourVessel = {
    id: 'vessel_byd_explorer_no1',
    name: 'BYD Explorer No.1 (Ro-Ro)',
    kind: 'container',
    group,
    wakeMeshes,
    wakeTimers,
    baseZ: dockZ,
    xMin: -520,
    xMax: 520,
    speed: 6.5,
    direction: -1,
  };

  return {
    group,
    vessel,
    dockPos: { x: dockX, z: dockZ },
    rampMesh,
    boardingCar,
    scheduleStatus: () => currentStatus,
    update,
  };
}

export function buildExpandedOceanAndIslands(waterMat: THREE.MeshStandardMaterial): THREE.Group {
  const oceanGroup = new THREE.Group();

  // Vast outer South China Sea / Victoria Harbour horizon ocean plane
  const vastSea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1800, 24, 20), waterMat);
  vastSea.rotation.x = -Math.PI / 2;
  vastSea.position.set(60, -0.52, 260);
  vastSea.receiveShadow = true;
  oceanGroup.add(vastSea);

  const grassMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.9 });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88 });
  const sandMat = new THREE.MeshStandardMaterial({ color: '#e9d5a1', roughness: 0.92 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 2.0 });

  const makeIsland = (
    name: string,
    x: number,
    z: number,
    radiusX: number,
    radiusZ: number,
    height: number,
    withLighthouse: boolean
  ) => {
    const island = new THREE.Group();
    island.name = name;
    island.position.set(x, -0.45, z);

    const beach = new THREE.Mesh(new THREE.CylinderGeometry(radiusX * 0.96, radiusX * 1.12, 2.2, 20), sandMat);
    beach.scale.set(1, 1, radiusZ / radiusX);
    beach.position.y = 0.8;

    const hill = new THREE.Mesh(new THREE.ConeGeometry(radiusX * 0.82, height, 18), grassMat);
    hill.scale.set(1, 1, radiusZ / radiusX);
    hill.position.y = height * 0.48;

    const ridge = new THREE.Mesh(new THREE.DodecahedronGeometry(radiusX * 0.34, 0), rockMat);
    ridge.position.set(radiusX * 0.32, height * 0.25, -radiusZ * 0.25);
    island.add(beach, hill, ridge);

    // Small fishing pier extending toward Victoria Harbour
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5, 0.55, 22), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 }));
    pier.position.set(0, 1.35, -radiusZ * 1.05);
    island.add(pier);

    if (withLighthouse) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.65, 11, 12), whiteMat);
      tower.position.set(0, height * 0.95 + 4, 0);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 10), beaconMat);
      lantern.position.set(0, height * 0.95 + 10.2, 0);
      island.add(tower, lantern);
    }

    oceanGroup.add(island);
  };

  makeIsland('Lamma Island (南丫島)', -340, 290, 62, 48, 38, true);
  makeIsland('Cheung Chau (長洲)', -410, 110, 48, 38, 28, true);
  makeIsland('Peng Chau (坪洲)', -305, -20, 34, 28, 22, false);
  makeIsland('Ninepin East Islands (果洲群島)', 480, 170, 56, 42, 42, true);
  makeIsland('Tseung Kwan O Headland', 460, -25, 68, 52, 34, false);

  return oceanGroup;
}

export function createPilotableCockpitFromVessel(vessel: HarbourVessel): DrivableVehicle {
  // Attach realistic marine cockpit console (wooden/steel helm, glowing radar, twin throttles)
  const cockpit = new THREE.Group();
  const isContainer = vessel.kind === 'container';
  const yBase = isContainer ? 15.6 : vessel.kind === 'star_ferry' || vessel.kind === 'sun_ferry' ? 4.35 : 2.35;
  const zBase = isContainer ? 21.8 : 2.6;

  const consoleBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.95, 0.72),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.55 })
  );
  consoleBox.position.set(0, yBase, zBase);

  const radarTex = createDiLinkTexture(vessel.name.toUpperCase().slice(0, 18), '#34d399', false);
  const radarScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.42),
    new THREE.MeshStandardMaterial({ map: radarTex, emissiveMap: radarTex, emissive: '#ffffff', emissiveIntensity: 0.9 })
  );
  radarScreen.position.set(0, yBase + 0.56, zBase - 0.37);
  radarScreen.rotation.y = Math.PI;
  radarScreen.rotation.x = 0.25;

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, yBase + 0.32, zBase - 0.44);
  steeringWheel.rotation.x = 0.25;
  const helmRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.032, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.4 })
  );
  const helmHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.2 })
  );
  helmHub.rotation.x = Math.PI / 2;
  steeringWheel.add(helmRim, helmHub);

  // Twin brass throttle levers
  const leverMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.2 });
  for (const lx of [0.68, 0.82]) {
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), leverMat);
    lever.position.set(lx, yBase + 0.58, zBase - 0.12);
    cockpit.add(lever);
  }

  cockpit.add(consoleBox, radarScreen, steeringWheel);
  vessel.group.add(cockpit);

  return {
    id: `pilot_${vessel.id}`,
    name: `Timón: ${vessel.name}`,
    kind: 'yacht',
    group: vessel.group,
    speed: 0,
    maxSpeed: isContainer ? 12 : vessel.kind === 'police' ? 24 : 18,
    turnSpeed: isContainer ? 0.65 : 1.25,
    seatOffset: new THREE.Vector3(0, yBase - 0.1, zBase - 1.05),
    driverEyeOffset: new THREE.Vector3(0, yBase + 1.05, zBase - 0.85),
    radius: isContainer ? 12 : 5.5,
    wheels: [],
    steeringWheel,
    wakeMeshes: vessel.wakeMeshes,
    wakeTimers: vessel.wakeTimers,
  };
}

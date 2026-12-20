import * as THREE from 'three';
import { createBilingualSignTexture, createCanvasTexture, createContainerTexture } from '../materials';
import { BusSeatOption } from '../types';

export type VehicleKind = 'bus' | 'taxi' | 'bicycle' | 'yacht' | 'motorbike' | 'tesla' | 'van' | 'sport' | 'truck';

export interface AiTrafficState {
  route: Array<{ x: number; z: number; isStop?: boolean }>;
  waypointIdx: number;
  baseSpeed: number;
  stopTimer: number;
  occupied: boolean;
  isAvailableTaxi?: boolean;
  destinationStop?: { x: number; z: number; yaw: number; label: string } | null;
}

export interface KmbSeatSlot {
  x: number;
  y: number;
  z: number;
  isUpperDeck: boolean;
  occupied: boolean;
}

export interface WalkingBusPassenger {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  phase: 'to_door' | 'tap_octopus' | 'walk_aisle' | 'climb_stairs' | 'walk_upper' | 'seated' | 'alighting';
  progress: number;
  seat: KmbSeatSlot | null;
  stridePhase: number;
  waitTimer: number;
  alightHoldTimer: number;
}

export interface KmbBusRuntime {
  lineNumber: string;
  destLabel: string;
  isMinibus?: boolean;
  minibusVariant?: 'green_beige' | 'red_beige';
  maxCapacity: number;
  bayIndex: number;
  cycleTimer: number;
  cycleDuration: number;
  status: 'bay_waiting' | 'boarding' | 'en_route' | 'returning_alight';
  bayPos: { x: number; z: number; yaw: number };
  bayRoute: Array<{ x: number; z: number; isStop?: boolean }>;
  octopusLedMat: THREE.MeshStandardMaterial;
  octopusFlashTimer: number;
  seats: KmbSeatSlot[];
  actors: WalkingBusPassenger[];
  pendingBoardCount: number;
  boardSpawnTimer: number;
  doorOpenProgress: number;
  doorTargetOpen: boolean;
  lastPlayedDoorOpen?: boolean;
  frontDoors?: {
    left: THREE.Mesh;
    right?: THREE.Mesh;
    baseZLeft: number;
    baseZRight?: number;
    baseX: number;
    isSliding?: boolean;
  };
  rearDoors?: {
    left: THREE.Mesh;
    right: THREE.Mesh;
    baseZLeft: number;
    baseZRight: number;
    baseX: number;
  };
  driverRig?: {
    eyelidL: THREE.Mesh;
    eyelidR: THREE.Mesh;
    mouthMesh: THREE.Mesh;
    headGroup: THREE.Group;
    blinkClock: number;
  };
}

export const TESLA_LED_PALETTE = [
  { name: 'Cian Eléctrico', hex: '#22d3ee' },
  { name: 'Morado Neón', hex: '#a855f7' },
  { name: 'Esmeralda HK', hex: '#10b981' },
  { name: 'Ámbar Dorado', hex: '#f59e0b' },
  { name: 'Rosa Neón', hex: '#f43f5e' },
] as const;

export interface DrivableVehicle {
  id: string;
  name: string;
  kind: VehicleKind;
  group: THREE.Group;
  speed: number;
  maxSpeed: number;
  turnSpeed: number;
  seatOffset: THREE.Vector3;
  driverEyeOffset: THREE.Vector3;
  cabinCameraOffset?: THREE.Vector3;
  seatOptions?: BusSeatOption[];
  radius: number;
  wheels: THREE.Object3D[];
  steeringWheel?: THREE.Object3D;
  handlebarGroup?: THREE.Group;
  pedalGroup?: THREE.Group;
  wakeMeshes?: THREE.Mesh[];
  wakeTimers?: number[];
  aiState?: AiTrafficState;
  taxiHireSignMat?: THREE.MeshStandardMaterial;
  taxiPassengersGroup?: THREE.Group;
  busRuntime?: KmbBusRuntime;
  speedTier?: 1 | 2 | 3;
  teslaProps?: {
    ledStripMat: THREE.MeshStandardMaterial;
    ledOn: boolean;
    ledColorIndex: number;
    ledColorHex: string;
    ledColorName: string;
    tabletCanvas: HTMLCanvasElement;
    tabletCtx: CanvasRenderingContext2D;
    tabletTex: THREE.CanvasTexture;
    hoverFlames: THREE.Mesh[];
    nosFlames: THREE.Mesh[];
    nosTrails: THREE.Mesh[];
    nosDashBtnMat: THREE.MeshStandardMaterial;
    nosActive: boolean;
    flying: boolean;
    musicLabel: string;
  };
}

export interface HarbourVessel {
  id: string;
  name: string;
  kind: 'star_ferry' | 'sun_ferry' | 'yacht' | 'police' | 'fishing' | 'container';
  group: THREE.Group;
  wakeMeshes: THREE.Mesh[];
  wakeTimers: number[];
  baseZ: number;
  xMin: number;
  xMax: number;
  speed: number;
  direction: 1 | -1;
  waypoints?: Array<{ x: number; z: number }>;
  waypointIdx?: number;
}

function createDashboardScreenTexture(
  title: string,
  accentHex: string,
  mode: 'ev' | 'analog' | 'sport' | 'marine'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  if (mode === 'ev') {
    // Tesla minimalist center display (car wireframe + range + HK map + speed readout)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, 14, 170, 164);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('DRIVE · 96%', 24, 44);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 62, 68, 95);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(title, 200, 44);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(202, 66, 280, 96);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(212, 76, 260, 76);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('VICTORIA HARBOUR NAV', 228, 120);
  } else if (mode === 'marine') {
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(16, 16, 220, 160);
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(126, 96, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('RADAR · VICTORIA', 252, 54);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '18px monospace';
    ctx.fillText('DEPTH 14.2m · KNOTS', 252, 96);
    ctx.fillStyle = '#34d399';
    ctx.fillText(title, 252, 138);
  } else {
    // Dual circular speedometer / RPM cluster + central infotainment
    for (const cx of [104, 408]) {
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, 96, 66, 0.75 * Math.PI, 2.25 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(cx === 104 ? 'KM/H' : 'RPM', cx, 122);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, 96);
      ctx.lineTo(cx - 32, 62);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(186, 36, 140, 120);
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(title, 256, 86);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px monospace';
    ctx.fillText('HK-TST LIVE', 256, 118);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildInteriorCockpit(options: {
  width: number;
  dashY: number;
  dashZ: number;
  driverX: number;
  title: string;
  accentHex: string;
  mode: 'ev' | 'analog' | 'sport' | 'marine';
  dashColor?: string;
}): { cockpitGroup: THREE.Group; steeringWheel: THREE.Group } {
  const { width, dashY, dashZ, driverX, title, accentHex, mode, dashColor = '#111827' } = options;
  const cockpitGroup = new THREE.Group();

  const dashMat = new THREE.MeshStandardMaterial({ color: dashColor, roughness: 0.65, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.6 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.55 });

  // Main Dashboard Console
  const dash = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, 0.54), dashMat);
  dash.position.set(0, dashY, dashZ);
  cockpitGroup.add(dash);

  // Center Infotainment / Gauge Cluster Screen
  const scrTex = createDashboardScreenTexture(title, accentHex, mode);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(mode === 'ev' ? 0.52 : 0.72, 0.24),
    new THREE.MeshStandardMaterial({ map: scrTex, emissiveMap: scrTex, emissive: '#ffffff', emissiveIntensity: 0.8 })
  );
  screen.position.set(mode === 'ev' ? 0 : driverX, dashY + 0.14, dashZ - 0.28);
  screen.rotation.y = Math.PI;
  screen.rotation.x = 0.18;
  cockpitGroup.add(screen);

  // Center Armrest & Gear Selector Console
  const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 1.3), leatherMat);
  centerTunnel.position.set(0, dashY - 0.28, dashZ - 0.65);
  const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 10), trimMat);
  shifter.position.set(0, dashY - 0.08, dashZ - 0.35);
  cockpitGroup.add(centerTunnel, shifter);

  // Driver & Passenger Seats
  for (const sx of [driverX, -driverX]) {
    if (Math.abs(sx) < 0.05 && sx !== driverX) continue;
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.52), leatherMat);
    seatBase.position.set(sx, dashY - 0.36, dashZ - 0.85);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.68, 0.14), leatherMat);
    seatBack.position.set(sx, dashY - 0.02, dashZ - 1.08);
    seatBack.rotation.x = 0.15;
    cockpitGroup.add(seatBase, seatBack);
  }

  // Side Mirrors
  for (const side of [-1, 1]) {
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.14), dashMat);
    mirrorArm.position.set(side * (width * 0.56), dashY + 0.22, dashZ - 0.1);
    cockpitGroup.add(mirrorArm);
  }

  // Rotating Steering Wheel Group
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(driverX, dashY + 0.14, dashZ - 0.38);
  steeringWheel.rotation.x = 0.38;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 10, 22), leatherMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), trimMat);
  hub.rotation.x = Math.PI / 2;
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.02), trimMat);
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.02), trimMat);
  spokeB.position.y = -0.08;
  steeringWheel.add(rim, hub, spokeL, spokeB);

  cockpitGroup.add(steeringWheel);
  return { cockpitGroup, steeringWheel };
}

function createWalkingBusPassenger(shirtHex: string, hairHex = '#1e1b18'): WalkingBusPassenger {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e5b899', roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.2), shirtMat);
  torso.position.y = 0.96;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
  head.position.y = 1.35;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hair.position.y = 1.37;

  const legGeo = new THREE.BoxGeometry(0.12, 0.54, 0.14);
  legGeo.translate(0, -0.27, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.085, 0.7, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.085, 0.7, 0);

  const armGeo = new THREE.BoxGeometry(0.1, 0.44, 0.11);
  armGeo.translate(0, -0.2, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.22, 1.16, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.22, 1.16, 0);

  root.add(torso, head, hair, leftLeg, rightLeg, leftArm, rightArm);
  return {
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    phase: 'to_door',
    progress: 0,
    seat: null,
    stridePhase: Math.random() * 6,
    waitTimer: 0,
    alightHoldTimer: 0,
  };
}

function createSimplePassenger(shirtHex: string, hairHex = '#1e1b18'): THREE.Group {
  const pax = createWalkingBusPassenger(shirtHex, hairHex);
  pax.leftLeg.rotation.x = -Math.PI / 2;
  pax.rightLeg.rotation.x = -Math.PI / 2;
  pax.leftArm.rotation.x = -0.35;
  pax.rightArm.rotation.x = -0.35;
  pax.root.position.y = -0.35;
  return pax.root;
}

function createBusDriverMesh(): {
  group: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  headGroup: THREE.Group;
} {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: '#eab696', roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.65 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.18 });
  const browMat = new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.8 });
  const lipMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.5 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.24), shirtMat);
  torso.position.y = 0.52;

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
  headGroup.add(head);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1.0, 0.7);
  earL.position.set(-0.15, 0.0, 0.0);
  const earR = earL.clone();
  earR.position.x = 0.15;
  headGroup.add(earL, earR);

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.048, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.01, 0.155);
  headGroup.add(nose);

  // Eyes (sclera + dark iris + eyebrows + blinking eyelids)
  const eyeScleraGeo = new THREE.SphereGeometry(0.025, 10, 8);
  const irisGeo = new THREE.SphereGeometry(0.014, 8, 8);
  const eyelidGeo = new THREE.BoxGeometry(0.052, 0.046, 0.028);
  const browGeo = new THREE.BoxGeometry(0.048, 0.011, 0.014);

  const eyeL = new THREE.Mesh(eyeScleraGeo, scleraMat);
  eyeL.position.set(-0.052, 0.024, 0.132);
  const irisL = new THREE.Mesh(irisGeo, irisMat);
  irisL.position.set(-0.052, 0.024, 0.15);
  const eyelidL = new THREE.Mesh(eyelidGeo, skinMat);
  eyelidL.position.set(-0.052, 0.042, 0.138);
  eyelidL.scale.y = 0.15;
  const browL = new THREE.Mesh(browGeo, browMat);
  browL.position.set(-0.052, 0.058, 0.136);
  browL.rotation.z = 0.08;

  const eyeR = new THREE.Mesh(eyeScleraGeo, scleraMat);
  eyeR.position.set(0.052, 0.024, 0.132);
  const irisR = new THREE.Mesh(irisGeo, irisMat);
  irisR.position.set(0.052, 0.024, 0.15);
  const eyelidR = new THREE.Mesh(eyelidGeo, skinMat);
  eyelidR.position.set(0.052, 0.042, 0.138);
  eyelidR.scale.y = 0.15;
  const browR = new THREE.Mesh(browGeo, browMat);
  browR.position.set(0.052, 0.058, 0.136);
  browR.rotation.z = -0.08;

  // Expressive Mouth
  const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.018, 0.018), lipMat);
  mouthMesh.position.set(0, -0.058, 0.138);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.09, 12), capMat);
  cap.position.y = 0.1;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.14), capMat);
  visor.position.set(0, 0.07, 0.14);

  headGroup.add(eyeL, irisL, eyelidL, browL, eyeR, irisR, eyelidR, browR, mouthMesh, cap, visor);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), shirtMat);
  armL.position.set(-0.24, 0.62, 0.2);
  armL.rotation.x = -1.05;
  const armR = armL.clone();
  armR.position.x = 0.24;

  const thighs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.36), pantsMat);
  thighs.position.set(0, 0.26, 0.16);

  g.add(torso, headGroup, armL, armR, thighs);
  return { group: g, eyelidL, eyelidR, mouthMesh, headGroup };
}

const PAX_SHIRTS = ['#38bdf8', '#f43f5e', '#f59e0b', '#a855f7', '#10b981', '#e2e8f0', '#fb7185', '#22d3ee'];

export function triggerBusBoardingWave(bus: DrivableVehicle, count = 4) {
  const rt = bus.busRuntime;
  if (!rt) return;
  const freeSeats = rt.seats.filter((s) => !s.occupied).length;
  const capped = Math.min(freeSeats, Math.max(0, count));
  if (capped <= 0) return;
  rt.pendingBoardCount = Math.min(freeSeats, Math.max(rt.pendingBoardCount, capped));
  rt.boardSpawnTimer = 0.35;
  rt.doorTargetOpen = true;
}

export function triggerBusAlightingWave(bus: DrivableVehicle, maxCount = 3) {
  const rt = bus.busRuntime;
  if (!rt) return;
  let alighting = 0;
  for (const actor of rt.actors) {
    if (actor.phase === 'seated' && alighting < maxCount) {
      actor.phase = 'alighting';
      actor.progress = 0;
      actor.alightHoldTimer = alighting * 0.8;
      if (actor.seat) {
        actor.seat.occupied = false;
      }
      alighting++;
    }
  }
  if (alighting > 0) {
    rt.doorTargetOpen = true;
  }
}

export function updateKmbBusRuntime(
  bus: DrivableVehicle,
  dt: number,
  elapsed: number,
  playerPos: { x: number; y: number; z: number },
  onOctopusBeep?: () => void,
  onDoorSfx?: (opening: boolean) => void,
  onRiderSteppedIn?: () => void
) {
  const rt = bus.busRuntime;
  if (!rt) return;

  if (rt.driverRig) {
    rt.driverRig.blinkClock += dt;
    const blinkCycle = rt.driverRig.blinkClock % 3.4;
    const isBlinking = blinkCycle > 3.22;
    const lidScale = isBlinking ? 1.08 : 0.14;
    rt.driverRig.eyelidL.scale.y = lidScale;
    rt.driverRig.eyelidR.scale.y = lidScale;
    rt.driverRig.eyelidL.position.y = isBlinking ? 0.025 : 0.042;
    rt.driverRig.eyelidR.position.y = isBlinking ? 0.025 : 0.042;

    const speakingNow = rt.status === 'boarding' || rt.octopusFlashTimer > 0;
    rt.driverRig.mouthMesh.scale.y = speakingNow ? 1.0 + Math.abs(Math.sin(elapsed * 11)) * 1.15 : 0.85;
    rt.driverRig.headGroup.rotation.y = rt.status === 'boarding' ? Math.sin(elapsed * 1.4) * 0.28 : Math.sin(elapsed * 0.6) * 0.12;
  }

  if (rt.octopusFlashTimer > 0) {
    rt.octopusFlashTimer = Math.max(0, rt.octopusFlashTimer - dt);
    rt.octopusLedMat.color.set('#22c55e');
    rt.octopusLedMat.emissive.set('#4ade80');
    rt.octopusLedMat.emissiveIntensity = 3.2;
  } else {
    rt.octopusLedMat.color.set('#f97316');
    rt.octopusLedMat.emissive.set('#fb923c');
    rt.octopusLedMat.emissiveIntensity = 0.75 + Math.sin(elapsed * 3.0) * 0.25;
  }

  // Keep doors open whenever commuters are crossing the threshold
  const doorwayBusy =
    rt.pendingBoardCount > 0 ||
    rt.actors.some((a) => a.phase === 'to_door' || a.phase === 'tap_octopus' || a.phase === 'alighting');
  const shouldDoorsBeOpen = rt.doorTargetOpen || doorwayBusy;

  if (shouldDoorsBeOpen !== Boolean(rt.lastPlayedDoorOpen)) {
    rt.lastPlayedDoorOpen = shouldDoorsBeOpen;
    const distToPlayer = Math.hypot(playerPos.x - bus.group.position.x, playerPos.z - bus.group.position.z);
    if (distToPlayer < 36 && onDoorSfx) {
      onDoorSfx(shouldDoorsBeOpen);
    }
  }

  const targetProgress = shouldDoorsBeOpen ? 1 : 0;
  rt.doorOpenProgress = THREE.MathUtils.damp(rt.doorOpenProgress, targetProgress, 7.5, dt);
  if (Math.abs(rt.doorOpenProgress - targetProgress) < 0.01) rt.doorOpenProgress = targetProgress;

  if (rt.frontDoors) {
    const p = rt.doorOpenProgress;
    if (rt.frontDoors.isSliding) {
      rt.frontDoors.left.position.z = rt.frontDoors.baseZLeft - p * 0.78;
      rt.frontDoors.left.position.x = rt.frontDoors.baseX + p * 0.05;
    } else {
      rt.frontDoors.left.position.z = rt.frontDoors.baseZLeft + p * 0.46;
      rt.frontDoors.left.position.x = rt.frontDoors.baseX + p * 0.05;
      if (rt.frontDoors.right && rt.frontDoors.baseZRight !== undefined) {
        rt.frontDoors.right.position.z = rt.frontDoors.baseZRight - p * 0.46;
        rt.frontDoors.right.position.x = rt.frontDoors.baseX + p * 0.05;
      }
    }
  }
  if (rt.rearDoors) {
    const p = rt.doorOpenProgress;
    rt.rearDoors.left.position.z = rt.rearDoors.baseZLeft + p * 0.44;
    rt.rearDoors.left.position.x = rt.rearDoors.baseX + p * 0.05;
    rt.rearDoors.right.position.z = rt.rearDoors.baseZRight - p * 0.44;
    rt.rearDoors.right.position.x = rt.rearDoors.baseX + p * 0.05;
  }

  // Spawn next boarding commuter one-by-one from outside stop queue once doors are open
  if (rt.pendingBoardCount > 0 && rt.doorOpenProgress >= 0.62) {
    rt.boardSpawnTimer -= dt;
    if (rt.boardSpawnTimer <= 0) {
      const freeSeats = rt.seats.filter((s) => !s.occupied);
      if (freeSeats.length > 0) {
        const upperFree = freeSeats.filter((s) => s.isUpperDeck);
        const chosenSeat =
          upperFree.length > 0 && Math.random() < 0.68
            ? upperFree[Math.floor(Math.random() * upperFree.length)]
            : freeSeats[Math.floor(Math.random() * freeSeats.length)];
        chosenSeat.occupied = true;

        const actor = createWalkingBusPassenger(
          PAX_SHIRTS[(rt.actors.length + rt.pendingBoardCount) % PAX_SHIRTS.length]
        );
        actor.phase = 'to_door';
        actor.progress = 0;
        actor.seat = chosenSeat;
        if (rt.isMinibus) {
          actor.root.position.set(1.75, 0.0, 1.32);
        } else {
          actor.root.position.set(1.85, 0.0, 3.85);
        }
        actor.root.rotation.y = -Math.PI / 2;
        bus.group.add(actor.root);
        rt.actors.push(actor);
        onRiderSteppedIn?.();
      } else {
        rt.pendingBoardCount = 0;
      }
      rt.pendingBoardCount = Math.max(0, rt.pendingBoardCount - 1);
      rt.boardSpawnTimer = rt.isMinibus ? 1.25 : 1.4;
    }
  }

  const floorY = rt.isMinibus ? 0.66 : 0.96;
  const doorStepX = rt.isMinibus ? 0.62 : 0.88;
  const doorStepZ = rt.isMinibus ? 1.22 : 3.42;
  const tapZ = rt.isMinibus ? 1.25 : 3.36;

  for (let i = rt.actors.length - 1; i >= 0; i--) {
    const a = rt.actors[i];
    if (a.phase === 'seated') {
      a.leftLeg.rotation.x = -Math.PI / 2;
      a.rightLeg.rotation.x = -Math.PI / 2;
      a.leftArm.rotation.x = -0.25;
      a.rightArm.rotation.x = -0.25;
      continue;
    }

    if (a.phase === 'to_door') {
      a.progress += dt * 0.95;
      const t = Math.min(1, a.progress);
      const stepBob = Math.abs(Math.sin(t * Math.PI * 3)) * 0.08;
      a.root.position.set(
        THREE.MathUtils.lerp(rt.isMinibus ? 1.75 : 1.85, doorStepX, t),
        THREE.MathUtils.lerp(0.0, floorY, t) + stepBob,
        THREE.MathUtils.lerp(rt.isMinibus ? 1.32 : 3.85, doorStepZ, t)
      );
      a.root.rotation.y = Math.PI;
      a.stridePhase += dt * 11;
      const sw = Math.sin(a.stridePhase) * 0.55;
      a.leftLeg.rotation.x = sw;
      a.rightLeg.rotation.x = -sw;
      a.leftArm.rotation.x = -sw * 0.5;
      a.rightArm.rotation.x = sw * 0.5;
      if (t >= 1) {
        a.phase = 'tap_octopus';
        a.waitTimer = 0.52;
        rt.octopusFlashTimer = 0.55;
        const distToPlayer = Math.hypot(
          playerPos.x - bus.group.position.x,
          playerPos.z - bus.group.position.z
        );
        if (distToPlayer < 28 && onOctopusBeep) {
          onOctopusBeep();
        }
      }
    } else if (a.phase === 'tap_octopus') {
      a.waitTimer -= dt;
      a.root.position.set(doorStepX, floorY, tapZ);
      a.root.rotation.y = Math.PI;
      a.leftLeg.rotation.x = 0;
      a.rightLeg.rotation.x = 0;
      a.rightArm.rotation.x = -1.35;
      if (a.waitTimer <= 0) {
        a.rightArm.rotation.x = 0;
        a.phase = 'walk_aisle';
        a.progress = 0;
      }
    } else if (a.phase === 'walk_aisle') {
      const seat = a.seat!;
      const targetX = rt.isMinibus ? seat.x : seat.isUpperDeck ? -0.76 : 0.12;
      const targetZ = rt.isMinibus ? seat.z : seat.isUpperDeck ? 1.55 : seat.z;
      a.progress += dt * (rt.isMinibus ? 1.05 : 0.8);
      const t = Math.min(1, a.progress);
      a.root.position.set(
        THREE.MathUtils.lerp(doorStepX, targetX, t),
        floorY,
        THREE.MathUtils.lerp(tapZ, targetZ, t)
      );
      a.root.rotation.y = Math.atan2(targetX - doorStepX, targetZ - tapZ);
      a.stridePhase += dt * 10;
      const sw = Math.sin(a.stridePhase) * 0.5;
      a.leftLeg.rotation.x = sw;
      a.rightLeg.rotation.x = -sw;
      if (t >= 1) {
        if (!rt.isMinibus && seat.isUpperDeck) {
          a.phase = 'climb_stairs';
          a.progress = 0;
        } else {
          a.phase = 'seated';
          a.root.position.set(seat.x, seat.y, seat.z);
          a.root.rotation.y = 0;
        }
      }
    } else if (a.phase === 'climb_stairs') {
      a.progress += dt * 0.62;
      const t = Math.min(1, a.progress);
      const stepSnap = Math.floor(t * 8) / 8;
      const smoothStepY = THREE.MathUtils.lerp(0.96, 2.38, t * 0.7 + stepSnap * 0.3);
      a.root.position.set(
        -0.76,
        smoothStepY,
        THREE.MathUtils.lerp(1.55, -0.35, t)
      );
      a.root.rotation.y = Math.PI;
      a.stridePhase += dt * 12;
      const sw = Math.sin(a.stridePhase) * 0.62;
      a.leftLeg.rotation.x = sw;
      a.rightLeg.rotation.x = -sw;
      if (t >= 1) {
        a.phase = 'walk_upper';
        a.progress = 0;
      }
    } else if (a.phase === 'walk_upper') {
      const seat = a.seat!;
      a.progress += dt * 0.9;
      const t = Math.min(1, a.progress);
      a.root.position.set(
        THREE.MathUtils.lerp(-0.76, seat.x, t),
        2.38,
        THREE.MathUtils.lerp(-0.35, seat.z, t)
      );
      a.root.rotation.y = Math.atan2(seat.x + 0.76, seat.z + 0.35);
      a.stridePhase += dt * 10;
      const sw = Math.sin(a.stridePhase) * 0.48;
      a.leftLeg.rotation.x = sw;
      a.rightLeg.rotation.x = -sw;
      if (t >= 1) {
        a.phase = 'seated';
        a.root.position.set(seat.x, seat.y, seat.z);
        a.root.rotation.y = 0;
      }
    } else if (a.phase === 'alighting') {
      if (a.alightHoldTimer > 0) {
        a.alightHoldTimer -= dt;
        continue;
      }
      a.progress += dt * 0.72;
      const t = Math.min(1, a.progress);
      const startY = !rt.isMinibus && a.seat?.isUpperDeck ? 2.38 : floorY;
      const startZ = a.seat?.z ?? 0;
      if (t < 0.55) {
        const sub = t / 0.55;
        a.root.position.set(
          THREE.MathUtils.lerp(a.seat?.x ?? 0, doorStepX, sub),
          THREE.MathUtils.lerp(startY, floorY, sub),
          THREE.MathUtils.lerp(startZ, doorStepZ, sub)
        );
        a.root.rotation.y = 0;
      } else {
        const sub = (t - 0.55) / 0.45;
        a.root.position.set(
          THREE.MathUtils.lerp(doorStepX, 2.05, sub),
          THREE.MathUtils.lerp(floorY, 0.0, sub),
          THREE.MathUtils.lerp(doorStepZ, doorStepZ + 0.65, sub)
        );
        a.root.rotation.y = Math.PI / 2;
      }
      a.stridePhase += dt * 11;
      const sw = Math.sin(a.stridePhase) * 0.52;
      a.leftLeg.rotation.x = sw;
      a.rightLeg.rotation.x = -sw;
      if (t >= 1) {
        bus.group.remove(a.root);
        rt.actors.splice(i, 1);
      }
    }
  }
}

export function createKmbBus(
  id: string,
  x: number,
  z: number,
  yaw: number,
  variant: 'red' | 'green' = 'red',
  routeLine = '1A',
  routeDest = 'STAR FERRY · KMB'
): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const isGreenEv = variant === 'green';
  const primaryMat = new THREE.MeshStandardMaterial({
    color: isGreenEv ? '#65a30d' : '#dc2626',
    roughness: 0.32,
    metalness: 0.32,
  });
  const lowerTrimMat = new THREE.MeshStandardMaterial({
    color: isGreenEv ? '#84cc16' : '#b91c1c',
    roughness: 0.36,
    metalness: 0.28,
  });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.5 });
  const seatMat = new THREE.MeshStandardMaterial({ color: isGreenEv ? '#15803d' : '#991b1b', roughness: 0.7 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });

  // Open interior deck slabs (lower + upper) so passengers and stairs are clearly visible through giant glass!
  const chassisBase = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.58, 8.65), lowerTrimMat);
  chassisBase.position.set(0, 0.62, 0);
  chassisBase.castShadow = true;

  const lowerFloor = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.1, 8.4), floorMat);
  lowerFloor.position.set(0, 0.94, 0);

  // Mid-band dividing lower and upper decks (front/back & slim side belt)
  const midBeltL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 8.6), primaryMat);
  midBeltL.position.set(-1.24, 2.24, 0);
  const midBeltR = midBeltL.clone();
  midBeltR.position.x = 1.24;
  const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.12, 8.1), floorMat);
  upperFloor.position.set(0, 2.34, -0.1);

  // Low front bumper apron + all-glass panoramic lower & upper front windshields
  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.48, 0.35), primaryMat);
  frontNose.position.set(0, 0.68, 4.18);
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.35, 0.25), primaryMat);
  rearWall.position.set(0, 2.25, -4.22);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.16, 8.6), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }));
  roof.position.set(0, 3.98, 0);
  roof.castShadow = true;

  // Illuminated Interior Cabin Ceiling Light Bars (Lower + Upper Deck)
  const cabinLightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef9c3',
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  for (const [ly, lz] of [
    [2.24, -0.5],
    [2.24, 1.8],
    [3.88, -1.0],
    [3.88, 1.8],
  ] as [number, number][]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 2.6), cabinLightMat);
    strip.position.set(0, ly, lz);
    group.add(strip);
  }

  // Slim vertical structural pillars framing huge crystal-clear windows
  for (const pz of [-3.9, -2.0, 0, 2.0, 4.0]) {
    for (const px of [-1.24, 1.24]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.02, 0.12), pillarMat);
      p.position.set(px, 2.45, pz);
      group.add(p);
    }
  }

  // Huge panoramic transparent glass panes (lower + upper + front windshield)
  const lowerWin = new THREE.Mesh(new THREE.BoxGeometry(2.52, 1.15, 7.9), glassMat);
  lowerWin.position.set(0, 1.56, 0.05);
  const upperWin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.32, 8.0), glassMat);
  upperWin.position.set(0, 3.18, 0.05);
  const frontGlassLow = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.32), glassMat);
  frontGlassLow.position.set(0, 1.58, 4.30);
  const frontGlassUp = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.32), glassMat);
  frontGlassUp.position.set(0, 3.16, 4.30);

  // Interior Staircase connecting lower deck (y=0.98) up to 2nd deck upper seats (y=2.40)
  const stairGroup = new THREE.Group();
  for (let s = 0; s < 8; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.28), pillarMat);
    step.position.set(-0.78, 1.08 + s * 0.17, 1.45 - s * 0.24);
    stairGroup.add(step);
  }
  const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 2.1), poleMat);
  stairRail.position.set(-0.46, 2.02, 0.55);
  stairRail.rotation.x = 0.62;
  stairGroup.add(stairRail);
  group.add(stairGroup);

  // Visible Octopus (八達通) & AlipayHK card reader pole at front boarding door (+X side) + Tap LED Ring
  const readerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), poleMat);
  readerPole.position.set(0.88, 1.45, 3.38);
  const octopusTex = createBilingualSignTexture('八達通 OCTOPUS', 'ALIPAY HK · TAP', '#f97316', '#ffffff', '#0ea5e9');
  const readerBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.14),
    new THREE.MeshStandardMaterial({ map: octopusTex, emissiveMap: octopusTex, emissive: '#ffffff', emissiveIntensity: 0.65 })
  );
  readerBox.position.set(0.88, 1.82, 3.34);
  readerBox.rotation.y = -0.35;
  const octopusLedMat = new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#fb923c',
    emissiveIntensity: 0.9,
  });
  const octopusLed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), octopusLedMat);
  octopusLed.position.set(0.88, 2.04, 3.34);
  group.add(readerPole, readerBox, octopusLed);

  // Seats + Articulated Seated/Boarding Passengers visible through windows
  const seats: KmbSeatSlot[] = [];
  const actors: WalkingBusPassenger[] = [];

  for (let r = 0; r < 5; r++) {
    const sz = 1.6 - r * 1.1;
    const seatR = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.46), seatMat);
    seatR.position.set(0.75, 1.18, sz);
    group.add(seatR);
    seats.push({ x: 0.75, y: 1.0, z: sz, isUpperDeck: false, occupied: false });

    const grabPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.32, 6), poleMat);
    grabPole.position.set(0.25, 1.62, sz + 0.15);
    group.add(grabPole);
  }

  for (let r = 0; r < 6; r++) {
    const sz = 2.9 - r * 1.1;
    for (const side of [-0.72, 0.72]) {
      const uSeat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.44, 0.46), seatMat);
      uSeat.position.set(side, 2.58, sz);
      group.add(uSeat);
      seats.push({ x: side, y: 2.42, z: sz, isUpperDeck: true, occupied: false });
    }
  }

  // Pre-seat 4 riders initially so buses already have visible passengers, leaving plenty of seats for boarding!
  [0, 3, 6, 11].forEach((sIdx, idx) => {
    const slot = seats[sIdx];
    if (!slot) return;
    slot.occupied = true;
    const pax = createWalkingBusPassenger(PAX_SHIRTS[(idx + 2) % PAX_SHIRTS.length]);
    pax.phase = 'seated';
    pax.seat = slot;
    pax.root.position.set(slot.x, slot.y, slot.z);
    pax.leftLeg.rotation.x = -Math.PI / 2;
    pax.rightLeg.rotation.x = -Math.PI / 2;
    group.add(pax.root);
    actors.push(pax);
  });

  const signTex = createBilingualSignTexture(
    `${routeLine} ${isGreenEv ? '電動九巴 EV' : '尖沙咀碼頭'}`,
    routeDest,
    '#090d16',
    isGreenEv ? '#84cc16' : '#f59e0b'
  );
  const ledSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.42),
    new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 0.92 })
  );
  ledSign.position.set(0, 2.35, 4.32);

  const liveryTex = createBilingualSignTexture(
    isGreenEv ? `KMB ${routeLine} · 城市脈搏 EV` : `KMB ${routeLine} · 城市脈搏`,
    'HEARTBEAT OF THE CITY · 九巴',
    isGreenEv ? '#65a30d' : '#b91c1c',
    '#ffffff',
    '#fef3c7'
  );
  const sideLiveryR = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.46), new THREE.MeshStandardMaterial({ map: liveryTex }));
  sideLiveryR.position.set(1.29, 0.78, -0.2);
  sideLiveryR.rotation.y = Math.PI / 2;
  const sideLiveryL = sideLiveryR.clone();
  sideLiveryL.position.x = -1.29;
  sideLiveryL.rotation.y = -Math.PI / 2;

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 2.2,
    dashY: 1.28,
    dashZ: 3.92,
    driverX: -0.68,
    title: isGreenEv ? `KMB ${routeLine} EV · OCTOPUS` : `KMB ${routeLine} · ALIPAY HK`,
    accentHex: isGreenEv ? '#84cc16' : '#f59e0b',
    mode: isGreenEv ? 'ev' : 'analog',
  });

  // Visible Expressive Bus Driver seated in cab + Illuminated Cab Gauge Strip
  const driverRig = createBusDriverMesh();
  driverRig.group.position.set(-0.68, 0.98, 3.12);
  cockpitGroup.add(driverRig.group);

  const cabPanelGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.08, 0.08),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: isGreenEv ? '#84cc16' : '#fbbf24',
      emissiveIntensity: 1.35,
    })
  );
  cabPanelGlow.position.set(-0.68, 1.44, 3.68);
  cockpitGroup.add(cabPanelGlow);

  const wheels: THREE.Object3D[] = [];
  const wheelCoords: [number, number][] = [
    [-1.25, 2.6],
    [1.25, 2.6],
    [-1.25, -2.5],
    [1.25, -2.5],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 16), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.48, wz);
    w.castShadow = true;
    wheels.push(w);
    group.add(w);
  }

  // Animated Sliding/Bifold Bus Doors (+X Kerbside Front Boarding & Mid Exit Doors)
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.6 });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.06,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const frontDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.48), doorGlassMat);
  frontDoorL.position.set(1.27, 1.48, 3.68);
  const frontDoorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.58, 0.06), doorFrameMat);
  frontDoorFrameL.position.set(0, 0, -0.22);
  frontDoorL.add(frontDoorFrameL);

  const frontDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.48), doorGlassMat);
  frontDoorR.position.set(1.27, 1.48, 3.16);
  const frontDoorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.58, 0.06), doorFrameMat);
  frontDoorFrameR.position.set(0, 0, 0.22);
  frontDoorR.add(frontDoorFrameR);

  const rearDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.46), doorGlassMat);
  rearDoorL.position.set(1.27, 1.45, 0.68);
  const rearDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.46), doorGlassMat);
  rearDoorR.position.set(1.27, 1.45, 0.18);

  group.add(
    chassisBase,
    lowerFloor,
    midBeltL,
    midBeltR,
    upperFloor,
    frontNose,
    rearWall,
    roof,
    lowerWin,
    upperWin,
    frontGlassLow,
    frontGlassUp,
    ledSign,
    sideLiveryR,
    sideLiveryL,
    frontDoorL,
    frontDoorR,
    rearDoorL,
    rearDoorR,
    cockpitGroup
  );

  const busSeatOptions: BusSeatOption[] = [
    {
      id: 'driver',
      labelEs: 'Conducir Autobús (Cabina)',
      deck: 'driver',
      offset: { x: -0.68, y: 0.98, z: 3.1 },
      eyeOffset: { x: -0.68, y: 1.92, z: 3.38 },
    },
    {
      id: 'upper_front_l',
      labelEs: 'Piso 2 · Delantero Panorámico Izq',
      deck: 'upper',
      offset: { x: -0.72, y: 2.42, z: 2.9 },
      eyeOffset: { x: -0.72, y: 3.42, z: 3.08 },
    },
    {
      id: 'upper_front_r',
      labelEs: 'Piso 2 · Delantero Panorámico Der',
      deck: 'upper',
      offset: { x: 0.72, y: 2.42, z: 2.9 },
      eyeOffset: { x: 0.72, y: 3.42, z: 3.08 },
    },
    {
      id: 'upper_mid_r',
      labelEs: 'Piso 2 · Ventana Central',
      deck: 'upper',
      offset: { x: 0.72, y: 2.42, z: 0.7 },
      eyeOffset: { x: 0.72, y: 3.42, z: 0.85 },
    },
    {
      id: 'lower_window',
      labelEs: 'Piso 1 · Asiento Ventana',
      deck: 'lower',
      offset: { x: 0.75, y: 1.0, z: 0.5 },
      eyeOffset: { x: 0.75, y: 1.96, z: 0.65 },
    },
  ];

  return {
    id,
    name: isGreenEv ? `Autobús KMB ${routeLine} EV` : `Autobús KMB ${routeLine}`,
    kind: 'bus',
    group,
    speed: 0,
    maxSpeed: isGreenEv ? 16.5 : 15,
    turnSpeed: 1.45,
    seatOffset: new THREE.Vector3(-0.68, 0.98, 3.1),
    driverEyeOffset: new THREE.Vector3(-0.68, 1.92, 3.38),
    seatOptions: busSeatOptions,
    radius: 3.4,
    wheels,
    steeringWheel,
    busRuntime: {
      lineNumber: routeLine,
      destLabel: routeDest,
      isMinibus: false,
      maxCapacity: seats.length,
      bayIndex: -1,
      cycleTimer: 0,
      cycleDuration: 300,
      status: 'en_route',
      bayPos: { x, z, yaw },
      bayRoute: [],
      octopusLedMat,
      octopusFlashTimer: 0,
      seats,
      actors,
      pendingBoardCount: 0,
      boardSpawnTimer: 0,
      doorOpenProgress: 0,
      doorTargetOpen: false,
      lastPlayedDoorOpen: false,
      frontDoors: {
        left: frontDoorL,
        right: frontDoorR,
        baseZLeft: 3.68,
        baseZRight: 3.16,
        baseX: 1.27,
        isSliding: false,
      },
      rearDoors: {
        left: rearDoorL,
        right: rearDoorR,
        baseZLeft: 0.68,
        baseZRight: 0.18,
        baseX: 1.27,
      },
      driverRig: {
        eyelidL: driverRig.eyelidL,
        eyelidR: driverRig.eyelidR,
        mouthMesh: driverRig.mouthMesh,
        headGroup: driverRig.headGroup,
        blinkClock: Math.random() * 2.5,
      },
    },
  };
}

export function createHkMinibus(
  id: string,
  x: number,
  z: number,
  yaw: number,
  variant: 'green_beige' | 'red_beige' = 'green_beige',
  routeLine = '8',
  routeDest = '尖沙咀 TST PIER'
): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const isGreen = variant === 'green_beige';
  const roofHex = isGreen ? '#15803d' : '#dc2626';
  const beigeMat = new THREE.MeshPhysicalMaterial({
    color: '#f3ead3',
    roughness: 0.34,
    metalness: 0.12,
    clearcoat: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: roofHex,
    roughness: 0.35,
    metalness: 0.2,
  });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.78 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.45 });
  const seatMat = new THREE.MeshStandardMaterial({ color: isGreen ? '#166534' : '#991b1b', roughness: 0.68 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.06,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.88 });

  // Classic Hong Kong 19-Seat Public Light Bus Chassis & Beige Body
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.62, 5.45), beigeMat);
  lowerBody.position.set(0, 0.58, 0);
  lowerBody.castShadow = true;

  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 5.2), floorMat);
  cabinFloor.position.set(0, 0.64, -0.05);

  const beltStripe = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 5.48), accentMat);
  beltStripe.position.set(0, 0.96, 0);

  // Low bumper apron + crystal-clear all-glass panoramic front windshield
  const frontNose = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.42, 0.36), beigeMat);
  frontNose.position.set(0, 0.68, 2.58);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.24), glassMat);
  frontGlass.position.set(0, 1.54, 2.72);
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.56, 0.22), beigeMat);
  rearWall.position.set(0, 1.52, -2.62);

  const greenRedRoof = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.28, 5.38), accentMat);
  greenRedRoof.position.set(0, 2.34, -0.02);
  greenRedRoof.castShadow = true;

  // Interior Warm Ceiling Light Strip
  const ceilingGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 3.6),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fef9c3', emissiveIntensity: 0.95 })
  );
  ceilingGlow.position.set(0, 2.18, -0.15);
  group.add(ceilingGlow);

  // Slim Vertical Pillars + Large Transparent Cabin Glass
  for (const pz of [-2.45, -1.2, 0.0, 1.68, 2.48]) {
    for (const px of [-0.98, 0.98]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.32, 0.09), pillarMat);
      p.position.set(px, 1.62, pz);
      group.add(p);
    }
  }
  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.16, 4.95), glassMat);
  cabinGlass.position.set(0, 1.64, 0.02);

  // Animated Kerbside Sliding Door (+X side, z = 1.22)
  const slidingDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.82), doorGlassMat);
  slidingDoor.position.set(1.01, 1.44, 1.22);
  const doorAccent = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.56, 0.82), beigeMat);
  doorAccent.position.set(0, -0.4, 0);
  const doorStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.82), accentMat);
  doorStripe.position.set(0, -0.1, 0);
  slidingDoor.add(doorAccent, doorStripe);

  // Illuminated Front Destination Route Sign (綠色專線小巴 / 紅色小巴)
  const frontTex = createBilingualSignTexture(
    `${isGreen ? '專線小巴' : '公共小巴'} ${routeLine}`,
    routeDest,
    '#090d16',
    isGreen ? '#4ade80' : '#fca5a5',
    '#fde047'
  );
  const ledBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.34, 0.18),
    new THREE.MeshStandardMaterial({ map: frontTex, emissiveMap: frontTex, emissive: '#ffffff', emissiveIntensity: 0.95 })
  );
  ledBox.position.set(0, 2.18, 2.66);

  const sideText = isGreen ? `專線小巴 ${routeLine} · GREEN MINIBUS` : `紅色小巴 · RED MINIBUS`;
  const sideTex = createBilingualSignTexture(sideText, '有落請嗌 · CALL STOP', '#f3ead3', roofHex, '#0f172a');
  const sideDecalL = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.34), new THREE.MeshStandardMaterial({ map: sideTex }));
  sideDecalL.position.set(-1.03, 0.62, -0.2);
  sideDecalL.rotation.y = -Math.PI / 2;
  const sideDecalR = sideDecalL.clone();
  sideDecalR.position.x = 1.03;
  sideDecalR.position.z = -0.75;
  sideDecalR.rotation.y = Math.PI / 2;

  // Octopus Reader Pole near Door (+X)
  const readerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), poleMat);
  readerPole.position.set(0.56, 1.14, 1.48);
  const octopusLedMat = new THREE.MeshStandardMaterial({
    color: '#f97316',
    emissive: '#fb923c',
    emissiveIntensity: 0.9,
  });
  const octopusLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), octopusLedMat);
  octopusLed.position.set(0.56, 1.62, 1.48);
  group.add(readerPole, octopusLed);

  // 12 Beige/Route Seats + 3 Initial Seated Passengers (leaving 9 seats free to fill!)
  const seats: KmbSeatSlot[] = [];
  const actors: WalkingBusPassenger[] = [];
  for (let r = 0; r < 4; r++) {
    const sz = 0.62 - r * 0.88;
    for (const sx of [-0.66, -0.24, 0.64]) {
      const sMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.4), seatMat);
      sMesh.position.set(sx, 0.84, sz);
      group.add(sMesh);
      seats.push({ x: sx, y: 0.66, z: sz, isUpperDeck: false, occupied: false });
    }
  }
  [1, 5, 9].forEach((sIdx, idx) => {
    const slot = seats[sIdx];
    if (!slot) return;
    slot.occupied = true;
    const pax = createWalkingBusPassenger(PAX_SHIRTS[(idx + 4) % PAX_SHIRTS.length]);
    pax.phase = 'seated';
    pax.seat = slot;
    pax.root.position.set(slot.x, slot.y, slot.z);
    pax.leftLeg.rotation.x = -Math.PI / 2;
    pax.rightLeg.rotation.x = -Math.PI / 2;
    group.add(pax.root);
    actors.push(pax);
  });

  // Driver Cab + Blinking Expressive Driver
  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.75,
    dashY: 1.05,
    dashZ: 2.25,
    driverX: -0.52,
    title: isGreen ? `GREEN GMB ${routeLine}` : `RED PLB ${routeLine}`,
    accentHex: isGreen ? '#4ade80' : '#f87171',
    mode: 'analog',
  });
  const driverRig = createBusDriverMesh();
  driverRig.group.position.set(-0.52, 0.68, 1.56);
  cockpitGroup.add(driverRig.group);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.98, 1.58],
    [0.98, 1.58],
    [-0.98, -1.55],
    [0.98, -1.55],
  ] as [number, number][]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.35, wz);
    w.castShadow = true;
    wheels.push(w);
    group.add(w);
  }

  group.add(
    lowerBody,
    cabinFloor,
    beltStripe,
    frontNose,
    frontGlass,
    rearWall,
    greenRedRoof,
    cabinGlass,
    slidingDoor,
    ledBox,
    sideDecalL,
    sideDecalR,
    cockpitGroup
  );

  const minibusSeatOptions: BusSeatOption[] = [
    {
      id: 'driver',
      labelEs: 'Conducir Minibús',
      deck: 'driver',
      offset: { x: -0.52, y: 0.68, z: 1.56 },
      eyeOffset: { x: -0.52, y: 1.64, z: 1.78 },
    },
    {
      id: 'front_pax',
      labelEs: 'Delantero Panorámico',
      deck: 'lower',
      offset: { x: 0.62, y: 0.66, z: 1.48 },
      eyeOffset: { x: 0.62, y: 1.64, z: 1.68 },
    },
    {
      id: 'mid_window',
      labelEs: 'Ventana Central',
      deck: 'lower',
      offset: { x: 0.64, y: 0.66, z: -0.26 },
      eyeOffset: { x: 0.64, y: 1.64, z: -0.08 },
    },
    {
      id: 'rear_seat',
      labelEs: 'Asiento Trasero',
      deck: 'lower',
      offset: { x: -0.66, y: 0.66, z: -1.14 },
      eyeOffset: { x: -0.66, y: 1.64, z: -0.96 },
    },
  ];

  return {
    id,
    name: isGreen ? `Minibús Verde ${routeLine} (專線小巴)` : `Minibús Rojo ${routeLine} (公共小巴)`,
    kind: 'bus',
    group,
    speed: 0,
    maxSpeed: 18,
    turnSpeed: 1.85,
    seatOffset: new THREE.Vector3(-0.52, 0.68, 1.56),
    driverEyeOffset: new THREE.Vector3(-0.52, 1.64, 1.78),
    seatOptions: minibusSeatOptions,
    radius: 2.6,
    wheels,
    steeringWheel,
    busRuntime: {
      lineNumber: routeLine,
      destLabel: routeDest,
      isMinibus: true,
      minibusVariant: variant,
      maxCapacity: seats.length,
      bayIndex: -1,
      cycleTimer: 0,
      cycleDuration: 240,
      status: 'en_route',
      bayPos: { x, z, yaw },
      bayRoute: [],
      octopusLedMat,
      octopusFlashTimer: 0,
      seats,
      actors,
      pendingBoardCount: 0,
      boardSpawnTimer: 0,
      doorOpenProgress: 0,
      doorTargetOpen: false,
      lastPlayedDoorOpen: false,
      frontDoors: {
        left: slidingDoor,
        baseZLeft: 1.22,
        baseX: 1.01,
        isSliding: true,
      },
      driverRig: {
        eyelidL: driverRig.eyelidL,
        eyelidR: driverRig.eyelidR,
        mouthMesh: driverRig.mouthMesh,
        headGroup: driverRig.headGroup,
        blinkClock: Math.random() * 2.5,
      },
    },
  };
}

export function createHkTaxi(
  id: string,
  x: number,
  z: number,
  yaw: number,
  variant: 'red' | 'joie' = 'red',
  hasPassenger = false
): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const isJoie = variant === 'joie';
  const redBodyMat = new THREE.MeshPhysicalMaterial({
    color: isJoie ? '#ea580c' : '#dc2626',
    roughness: 0.22,
    metalness: 0.4,
    clearcoat: 0.95,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.08,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });

  const chassisLow = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.35), redBodyMat);
  chassisLow.position.set(0, 0.52, 0);
  chassisLow.castShadow = true;

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 1.35), redBodyMat);
  hood.position.set(0, 0.86, 1.48);
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.9), redBodyMat);
  trunk.position.set(0, 0.86, -1.7);

  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 2.2), glassMat);
  cabinGlass.position.set(0, 1.24, -0.1);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.09, 2.15), silverMat);
  roof.position.set(0, 1.57, -0.12);
  roof.castShadow = true;

  for (const px of [-0.82, 0.82]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65, 0.08), silverMat);
    pillar.position.set(px, 1.22, 0.92);
    pillar.rotation.x = -0.35;
    group.add(pillar);
  }

  const doorTex = createBilingualSignTexture(
    isJoie ? 'JOIE 的士 TAXI' : '香港的士 TAXI',
    '5 SEATS · 八達通 OCTOPUS',
    '#ffffff',
    '#b91c1c',
    '#0f172a'
  );
  const doorDecalR = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.34), new THREE.MeshStandardMaterial({ map: doorTex }));
  doorDecalR.position.set(0.968, 0.56, 0.08);
  doorDecalR.rotation.y = Math.PI / 2;
  const doorDecalL = doorDecalR.clone();
  doorDecalL.position.x = -0.968;
  doorDecalL.rotation.y = -Math.PI / 2;

  const plateTex = createCanvasTexture(128, 48, (ctx, w, h) => {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HK 8818', w / 2, 32);
  });
  const plateRear = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.18), new THREE.MeshStandardMaterial({ map: plateTex }));
  plateRear.position.set(0, 0.45, -2.185);
  plateRear.rotation.y = Math.PI;

  const taxiSignTex = createBilingualSignTexture(
    hasPassenger ? '的士 · 有客' : '的士 · 空車',
    hasPassenger ? 'HIRED' : 'FOR HIRE',
    hasPassenger ? '#fef2f2' : '#dcfce7',
    hasPassenger ? '#b91c1c' : '#15803d',
    hasPassenger ? '#ef4444' : '#22c55e'
  );
  const taxiHireSignMat = new THREE.MeshStandardMaterial({
    map: taxiSignTex,
    emissiveMap: taxiSignTex,
    emissive: hasPassenger ? '#fca5a5' : '#86efac',
    emissiveIntensity: 0.85,
  });
  const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.24), taxiHireSignMat);
  taxiSign.position.set(0, 1.71, 0.1);

  // Driver + Optional Rear Passenger silhouette (visible through transparent cabin glass)
  const driverPax = createSimplePassenger('#334155');
  driverPax.position.set(0.44, 0.62, -0.15);
  group.add(driverPax);

  const taxiPassengersGroup = new THREE.Group();
  const rearPax = createSimplePassenger('#0284c7');
  rearPax.position.set(-0.36, 0.62, -0.78);
  taxiPassengersGroup.add(rearPax);
  taxiPassengersGroup.visible = hasPassenger;
  group.add(taxiPassengersGroup);

  const lampMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fef08a', emissiveIntensity: 0.9 });
  const lampL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), lampMat);
  lampL.position.set(-0.62, 0.65, 2.18);
  const lampR = lampL.clone();
  lampR.position.x = 0.62;

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.66,
    dashY: 0.92,
    dashZ: 0.72,
    driverX: 0.44,
    title: isJoie ? 'JOIE TAXI · HK' : 'HK TAXI · METER',
    accentHex: isJoie ? '#f97316' : '#ef4444',
    mode: isJoie ? 'ev' : 'analog',
  });

  const wheels: THREE.Object3D[] = [];
  const wheelCoords: [number, number][] = [
    [-0.95, 1.35],
    [0.95, 1.35],
    [-0.95, -1.35],
    [0.95, -1.35],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.34, wz);
    w.castShadow = true;
    wheels.push(w);
    group.add(w);
  }

  group.add(
    chassisLow,
    hood,
    trunk,
    cabinGlass,
    roof,
    doorDecalR,
    doorDecalL,
    plateRear,
    taxiSign,
    lampL,
    lampR,
    cockpitGroup
  );

  return {
    id,
    name: isJoie ? 'Taxi Joie Naranja (的士 5座)' : 'Taxi Rojo HK (的士 5座)',
    kind: 'taxi',
    group,
    speed: 0,
    maxSpeed: 20,
    turnSpeed: 2.1,
    seatOffset: new THREE.Vector3(0.44, 0.88, -0.08),
    driverEyeOffset: new THREE.Vector3(0.44, 1.28, -0.04),
    radius: 2.1,
    wheels,
    steeringWheel,
    taxiHireSignMat,
    taxiPassengersGroup,
  };
}

export function setTeslaLed(v: DrivableVehicle, on: boolean) {
  if (!v.teslaProps) return;
  v.teslaProps.ledOn = on;
  const activeColor = TESLA_LED_PALETTE[v.teslaProps.ledColorIndex % TESLA_LED_PALETTE.length];
  v.teslaProps.ledColorHex = activeColor.hex;
  v.teslaProps.ledColorName = on ? activeColor.name : 'Apagado';
  v.teslaProps.ledStripMat.emissiveIntensity = on ? 2.4 : 0.06;
  v.teslaProps.ledStripMat.color.set(on ? activeColor.hex : '#1e293b');
  v.teslaProps.ledStripMat.emissive.set(on ? activeColor.hex : '#0f172a');
}

export function cycleTeslaLed(v: DrivableVehicle): {
  on: boolean;
  colorIndex: number;
  colorName: string;
  colorHex: string;
} {
  if (!v.teslaProps) {
    return { on: false, colorIndex: 0, colorName: 'Apagado', colorHex: '#1e293b' };
  }
  const tp = v.teslaProps;
  if (!tp.ledOn) {
    tp.ledColorIndex = 0;
    setTeslaLed(v, true);
  } else if (tp.ledColorIndex < TESLA_LED_PALETTE.length - 1) {
    tp.ledColorIndex += 1;
    setTeslaLed(v, true);
  } else {
    setTeslaLed(v, false);
  }
  return {
    on: tp.ledOn,
    colorIndex: tp.ledColorIndex,
    colorName: tp.ledColorName,
    colorHex: tp.ledOn ? tp.ledColorHex : '#475569',
  };
}

export function setTeslaFlying(v: DrivableVehicle, flying: boolean) {
  if (!v.teslaProps) return;
  v.teslaProps.flying = flying;
  v.teslaProps.hoverFlames.forEach((flame) => {
    flame.visible = flying;
  });
  v.wheels.forEach((w, idx) => {
    const isLeft = idx % 2 === 0;
    w.rotation.z = flying ? (isLeft ? -Math.PI / 2 : Math.PI / 2) : 0;
  });
  if (!flying && v.group.position.y > 0.05) {
    v.group.position.y = 0;
  }
}

export function updateTeslaTabletCanvas(
  v: DrivableVehicle,
  nearbyNpcs: Array<{ x: number; z: number; name: string }>,
  nearbyVehicles: Array<{ x: number; z: number }>,
  musicTrackName?: string,
  nearbyObjects: Array<{ x: number; z: number; category?: string }> = []
) {
  const tp = v.teslaProps;
  if (!tp) return;
  if (musicTrackName) tp.musicLabel = musicTrackName;

  const ctx = tp.tabletCtx;
  const W = tp.tabletCanvas.width;
  const H = tp.tabletCanvas.height;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  // Left FSD Sensor Panel (0..226)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(8, 8, 214, H - 16);
  ctx.strokeStyle = tp.flying ? '#22d3ee' : '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 214, H - 16);

  const kmh = Math.round(Math.abs(v.speed) * 3.6);
  ctx.fillStyle = tp.nosActive ? '#22d3ee' : '#f8fafc';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${kmh}`, 16, 36);
  ctx.fillStyle = tp.nosActive ? '#38bdf8' : '#94a3b8';
  ctx.font = 'bold 10px sans-serif';
  const tierLabel = `M${v.speedTier ?? 2}`;
  ctx.fillText(tp.nosActive ? `${tierLabel} · NOS ∞` : tp.flying ? `${tierLabel} · FLY` : `${tierLabel} · FSD`, 66, 34);

  // Ego center & radar range rings (12m / 24m)
  const egoCx = 115;
  const egoCy = H - 56;
  ctx.strokeStyle = 'rgba(56,189,248,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(egoCx, egoCy, 52, Math.PI, Math.PI * 2);
  ctx.arc(egoCx, egoCy, 102, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Lane guides
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, H - 14);
  ctx.lineTo(84, 52);
  ctx.moveTo(184, H - 14);
  ctx.lineTo(146, 52);
  ctx.stroke();

  // Accurate local projection: forward (+Z), screen-right (-X)
  const cosY = Math.cos(v.group.rotation.y);
  const sinY = Math.sin(v.group.rotation.y);
  const toRadar = (wx: number, wz: number) => {
    const dx = wx - v.group.position.x;
    const dz = wz - v.group.position.z;
    const fwd = dx * sinY + dz * cosY;
    const localX = dx * cosY - dz * sinY;
    return {
      fwd,
      localX,
      px: egoCx - localX * 4.4,
      py: egoCy - fwd * 4.3,
    };
  };

  let objCount = 0;
  for (const obj of nearbyObjects) {
    const { fwd, localX, px, py } = toRadar(obj.x, obj.z);
    if (fwd > -6 && fwd < 28 && Math.abs(localX) < 20) {
      objCount++;
      ctx.fillStyle = '#34d399';
      ctx.fillRect(px - 3, py - 3, 6, 6);
    }
  }

  let npcCount = 0;
  for (const npc of nearbyNpcs) {
    const { fwd, localX, px, py } = toRadar(npc.x, npc.z);
    if (fwd > -6 && fwd < 28 && Math.abs(localX) < 20) {
      npcCount++;
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  let vehCount = 0;
  for (const ov of nearbyVehicles) {
    const d = Math.hypot(ov.x - v.group.position.x, ov.z - v.group.position.z);
    if (d < 0.8) continue;
    const { fwd, localX, px, py } = toRadar(ov.x, ov.z);
    if (fwd > -8 && fwd < 30 && Math.abs(localX) < 20) {
      vehCount++;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 6, py - 9, 12, 18);
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 6, py - 9, 12, 18);
    }
  }

  // Ego Tesla silhouette
  ctx.fillStyle = tp.flying ? '#22d3ee' : '#f8fafc';
  ctx.fillRect(egoCx - 11, egoCy - 17, 22, 32);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(egoCx - 8, egoCy - 7, 16, 12);

  // Sensor counts legend
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(`P:${npcCount} O:${objCount} V:${vehCount}`, 16, H - 16);

  // Right Live GPS Harbour Map Panel (228..504) covering Kowloon + Bridge + Expanded HK Island
  const mx = 228;
  const mw = W - 236;
  ctx.fillStyle = '#062c43';
  ctx.fillRect(mx, 8, mw, H - 16);
  // Map helper: X in [-165, 155], Z in [-170, 355]
  const mapX = (wx: number) => THREE.MathUtils.clamp(mx + ((wx + 165) / 320) * mw, mx + 4, mx + mw - 4);
  const mapY = (wz: number) => THREE.MathUtils.clamp(12 + ((wz + 170) / 525) * (H - 36), 14, H - 24);

  // Kowloon land (Z: -170..43)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(mx, 10, mw, mapY(43) - 10);
  // HK Island land (Z: 158..355)
  ctx.fillRect(mx, mapY(158), mw, H - 20 - mapY(158));
  // Cross-Harbour Bridge (X=136)
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(mapX(136), mapY(12));
  ctx.lineTo(mapX(136), mapY(188));
  ctx.stroke();
  // Main avenues
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx + 4, mapY(10.5));
  ctx.lineTo(mx + mw - 4, mapY(10.5));
  ctx.moveTo(mx + 4, mapY(-45.5));
  ctx.lineTo(mx + mw - 4, mapY(-45.5));
  ctx.moveTo(mapX(0), mapY(-165));
  ctx.lineTo(mapX(0), mapY(15));
  ctx.moveTo(mx + 4, mapY(198));
  ctx.lineTo(mx + mw - 4, mapY(198));
  ctx.moveTo(mx + 4, mapY(228));
  ctx.lineTo(mx + mw - 4, mapY(228));
  ctx.moveTo(mx + 4, mapY(294));
  ctx.lineTo(mx + mw - 4, mapY(294));
  ctx.stroke();

  // Map player GPS cursor + heading
  const gpsX = mapX(v.group.position.x);
  const gpsY = mapY(v.group.position.z);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(gpsX, gpsY, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top badge & bottom Music bar
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fillRect(232, 12, 190, 18);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('GPS · TST - BRIDGE - HK ISLAND', 238, 25);

  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.fillRect(232, H - 28, W - 244, 16);
  ctx.fillStyle = tp.ledOn ? tp.ledColorHex : '#cbd5e1';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(
    `♪ ${tp.musicLabel.slice(0, 20)} · LED:${tp.ledOn ? tp.ledColorName.split(' ')[0].toUpperCase() : 'OFF'}`,
    238,
    H - 16
  );

  tp.tabletTex.needsUpdate = true;
}

export function createTeslaCar(id: string, x: number, z: number, yaw: number, bodyColor = '#f8fafc'): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.12,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.05,
    metalness: 0.25,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: '#0b0f17', roughness: 0.45, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.18 });

  // Sleek Sculpted Tesla Model Y Fastback Body
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.46, 4.72), bodyMat);
  lower.position.set(0, 0.46, 0);
  lower.castShadow = true;

  const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 4.35), trimBlackMat);
  sideSkirt.position.set(0, 0.24, 0);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 1.55), bodyMat);
  hood.position.set(0, 0.76, 1.56);
  hood.rotation.x = 0.09;

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.32, 0.28), bodyMat);
  frontBumper.position.set(0, 0.44, 2.32);
  frontBumper.rotation.x = 0.12;

  const trunkSlope = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.24, 1.08), bodyMat);
  trunkSlope.position.set(0, 0.96, -1.78);
  trunkSlope.rotation.x = -0.22;

  // Fastback Cabin & All-Glass Panoramic Roof + Pillars
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 2.35), glassMat);
  cabin.position.set(0, 1.24, -0.14);

  const glassRoof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 2.15), glassMat);
  glassRoof.position.set(0, 1.62, -0.18);

  for (const sx of [-0.84, 0.84]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.07), trimBlackMat);
    aPillar.position.set(sx, 1.24, 0.88);
    aPillar.rotation.x = -0.52;
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 0.09), bodyMat);
    cPillar.position.set(sx, 1.24, -1.26);
    cPillar.rotation.x = 0.48;
    group.add(aPillar, cPillar);
  }

  // Front & Rear Signature LED Lightbars + Tesla T Emblem
  const frontLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.065, 0.06),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 1.35 })
  );
  frontLed.position.set(0, 0.66, 2.38);
  const rearLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.07, 0.06),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.25 })
  );
  rearLed.position.set(0, 0.84, -2.38);

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.72,
    dashY: 0.86,
    dashZ: 0.78,
    driverX: 0.44,
    title: 'TESLA EV · HK',
    accentHex: '#38bdf8',
    mode: 'ev',
    dashColor: '#451a03',
  });

  // Interior LED Perimeter Strip (thicker glowing dashboard strip + side doors, toggleable via HUD)
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#38bdf8',
    emissiveIntensity: 2.4,
    roughness: 0.15,
  });
  const dashLedLine = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.038, 0.042), ledStripMat);
  dashLedLine.position.set(0, 1.0, 0.51);
  const dashLowerLed = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.022, 0.032), ledStripMat);
  dashLowerLed.position.set(0, 0.78, 0.49);
  const doorLedL = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 1.45), ledStripMat);
  doorLedL.position.set(-0.82, 0.92, -0.15);
  const doorLedR = doorLedL.clone();
  doorLedR.position.x = 0.82;
  cockpitGroup.add(dashLedLine, dashLowerLed, doorLedL, doorLedR);

  // Larger Live Interactive Tesla Center Tablet Screen (GPS + FSD Person/Object/Vehicle Radar)
  const tabletCanvas = document.createElement('canvas');
  tabletCanvas.width = 512;
  tabletCanvas.height = 256;
  const tabletCtx = tabletCanvas.getContext('2d')!;
  const tabletTex = new THREE.CanvasTexture(tabletCanvas);
  tabletTex.colorSpace = THREE.SRGBColorSpace;
  const tabletMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.36),
    new THREE.MeshStandardMaterial({ map: tabletTex, emissiveMap: tabletTex, emissive: '#ffffff', emissiveIntensity: 0.98 })
  );
  tabletMesh.position.set(0, 1.07, 0.44);
  tabletMesh.rotation.y = Math.PI;
  tabletMesh.rotation.x = 0.22;
  cockpitGroup.add(tabletMesh);

  // Cockpit Dashboard Physical N2O Nitrous Oxide Switch right beside Center Tablet
  const nosDashBtnMat = new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    emissive: '#0284c7',
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const nosDashBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.08, 0.045),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.6 })
  );
  nosDashBase.position.set(0.42, 0.94, 0.48);
  const nosDashBtn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.055), nosDashBtnMat);
  nosDashBtn.position.set(0.42, 0.94, 0.465);
  const nosLabelTex = createDashboardScreenTexture('NOS ∞', '#22d3ee', 'sport');
  const nosLabelPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.11, 0.036),
    new THREE.MeshStandardMaterial({ map: nosLabelTex, emissiveMap: nosLabelTex, emissive: '#ffffff', emissiveIntensity: 0.9 })
  );
  nosLabelPlate.position.set(0.42, 0.99, 0.46);
  nosLabelPlate.rotation.y = Math.PI;
  cockpitGroup.add(nosDashBase, nosDashBtn, nosLabelPlate);

  // Wheels + Back-to-the-Future Hover Thrusters + Twin Fast & Furious N2O Afterburner Flames & Wake Trails
  const wheels: THREE.Object3D[] = [];
  const hoverFlames: THREE.Mesh[] = [];
  const nosFlames: THREE.Mesh[] = [];
  const nosTrails: THREE.Mesh[] = [];
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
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
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (const ex of [-0.46, 0.46]) {
    const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.24, 12), rimMat);
    exhaustTip.rotation.x = Math.PI / 2;
    exhaustTip.position.set(ex, 0.34, -2.38);
    group.add(exhaustTip);

    const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.55, 12), nosFlameMat);
    flameCone.rotation.x = -Math.PI / 2;
    flameCone.position.set(ex, 0.34, -3.18);
    flameCone.visible = false;
    nosFlames.push(flameCone);
    group.add(flameCone);

    const trailRibbon = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 7.6), nosTrailMat);
    trailRibbon.rotation.x = -Math.PI / 2;
    trailRibbon.position.set(ex, 0.33, -6.2);
    trailRibbon.visible = false;
    nosTrails.push(trailRibbon);
    group.add(trailRibbon);
  }

  for (const [wx, wz] of [
    [-0.98, 1.44],
    [0.98, 1.44],
    [-0.98, -1.44],
    [0.98, -1.44],
  ] as [number, number][]) {
    const wheelGrp = new THREE.Group();
    wheelGrp.position.set(wx, 0.35, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    const aeroRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.27, 12), rimMat);
    aeroRim.rotation.z = Math.PI / 2;
    wheelGrp.add(tire, aeroRim);
    wheels.push(wheelGrp);
    group.add(wheelGrp);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 12), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(wx, 0.08, wz);
    flame.visible = false;
    hoverFlames.push(flame);
    group.add(flame);
  }

  group.add(lower, sideSkirt, hood, frontBumper, trunkSlope, cabin, glassRoof, frontLed, rearLed, cockpitGroup);

  const teslaVehicle: DrivableVehicle = {
    id,
    name: 'Tesla Model Y FSD · BTTF (電動車)',
    kind: 'tesla',
    group,
    speed: 0,
    maxSpeed: 28,
    turnSpeed: 2.45,
    speedTier: 2,
    seatOffset: new THREE.Vector3(0.44, 0.42, -0.10),
    driverEyeOffset: new THREE.Vector3(-0.14, 1.38, -0.86),
    cabinCameraOffset: new THREE.Vector3(-0.14, 1.38, -0.86),
    radius: 2.2,
    wheels,
    steeringWheel,
    teslaProps: {
      ledStripMat,
      ledOn: true,
      ledColorIndex: 0,
      ledColorHex: TESLA_LED_PALETTE[0].hex,
      ledColorName: TESLA_LED_PALETTE[0].name,
      tabletCanvas,
      tabletCtx,
      tabletTex,
      hoverFlames,
      nosFlames,
      nosTrails,
      nosDashBtnMat,
      nosActive: false,
      flying: false,
      musicLabel: 'Cantopop Lo-Fi · TST',
    },
  };
  updateTeslaTabletCanvas(teslaVehicle, [], [], undefined, []);
  return teslaVehicle;
}

export function createHkVan(
  id: string,
  x: number,
  z: number,
  yaw: number,
  livery: 'express' | 'gogovan' = 'express'
): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const isGoGo = livery === 'gogovan';
  const vanWhite = new THREE.MeshStandardMaterial({ color: isGoGo ? '#ffffff' : '#f1f5f9', roughness: 0.34, metalness: 0.22 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isGoGo ? '#059669' : '#f97316',
    roughness: 0.36,
    metalness: 0.14,
  });
  const secondaryAccentMat = new THREE.MeshStandardMaterial({
    color: isGoGo ? '#06b6d4' : '#ea580c',
    roughness: 0.38,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.1,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.72 });

  const cargoBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.55, 3.4), vanWhite);
  cargoBody.position.set(0, 1.22, -0.65);
  cargoBody.castShadow = true;

  const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.85, 1.5), vanWhite);
  cabLower.position.set(0, 0.86, 1.75);
  cabLower.castShadow = true;
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.68, 1.35), glassMat);
  cabGlass.position.set(0, 1.58, 1.65);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 1.45), vanWhite);
  cabRoof.position.set(0, 1.98, 1.65);

  const vanTex = isGoGo
    ? createBilingualSignTexture('GoGoVan · 叫車貨運', 'GOGOVAN HK DELIVERY', '#047857', '#ecfeff', '#06b6d4')
    : createBilingualSignTexture('貨運VAN · HK EXPRESS', 'KOWLOON LOGISTICS', '#ea580c', '#ffffff', '#0f172a');
  const sideLogo = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 0.78), new THREE.MeshStandardMaterial({ map: vanTex }));
  sideLogo.position.set(1.035, 1.32, -0.6);
  sideLogo.rotation.y = Math.PI / 2;
  const sideLogoL = sideLogo.clone();
  sideLogoL.position.x = -1.035;
  sideLogoL.rotation.y = -Math.PI / 2;

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.2, 4.9), accentMat);
  stripe.position.set(0, 0.66, 0.05);
  const upperStripe = new THREE.Mesh(new THREE.BoxGeometry(2.09, 0.08, 3.38), secondaryAccentMat);
  upperStripe.position.set(0, 0.86, -0.65);

  // Headlights & Taillights
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.15,
    roughness: 0.22,
  });
  for (const lx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.06), headMat);
    hl.position.set(lx, 0.72, 2.51);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.06), tailMat);
    tl.position.set(lx, 0.88, -2.36);
    group.add(hl, tl);
  }

  // GoGoVan Roof Cargo Rack & Amber Courier Beacon
  if (isGoGo) {
    const rackMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 });
    const rackL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.7), rackMat);
    rackL.position.set(-0.78, 2.09, -0.65);
    const rackR = rackL.clone();
    rackR.position.x = 0.78;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 1.6, roughness: 0.2 })
    );
    beacon.position.set(0, 2.11, 1.55);
    const parcelBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.36, 0.92),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.82 })
    );
    parcelBox.position.set(-0.22, 2.25, -0.8);
    group.add(rackL, rackR, beacon, parcelBox);
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.46), new THREE.MeshStandardMaterial({ map: vanTex }));
    backSign.position.set(0, 1.48, -2.37);
    backSign.rotation.y = Math.PI;
    group.add(backSign);
  }

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.82,
    dashY: 1.15,
    dashZ: 2.15,
    driverX: 0.48,
    title: isGoGo ? 'GOGOVAN · DELIVERY HK' : 'HIACE VAN · CARGO',
    accentHex: isGoGo ? '#10b981' : '#f97316',
    mode: 'analog',
  });

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-1.0, 1.65],
    [1.0, 1.65],
    [-1.0, -1.45],
    [1.0, -1.45],
  ] as [number, number][]) {
    const wheelG = new THREE.Group();
    wheelG.position.set(wx, 0.38, wz);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.3, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wheelG.add(w, rim);
    wheels.push(wheelG);
    group.add(wheelG);
  }

  group.add(cargoBody, cabLower, cabGlass, cabRoof, sideLogo, sideLogoL, stripe, upperStripe, cockpitGroup);

  return {
    id,
    name: isGoGo ? 'GoGoVan Reparto HK (叫車貨運)' : 'Furgoneta HiAce HK (貨Van)',
    kind: 'van',
    group,
    speed: 0,
    maxSpeed: isGoGo ? 21 : 19,
    turnSpeed: 1.9,
    seatOffset: new THREE.Vector3(0.48, 1.15, 1.45),
    driverEyeOffset: new THREE.Vector3(0.48, 1.62, 1.52),
    radius: 2.5,
    wheels,
    steeringWheel,
  };
}

export function createGoGoVan(id: string, x: number, z: number, yaw: number): DrivableVehicle {
  return createHkVan(id, x, z, yaw, 'gogovan');
}

export function createHkTruck(
  id: string,
  x: number,
  z: number,
  yaw: number,
  cargoHex = '#0284c7',
  brand = 'HK FREIGHT LOGISTICS'
): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const cabMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.25 });
  const containerMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture(brand, cargoHex, '#ffffff'),
    roughness: 0.5,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    roughness: 0.08,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const chassisMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.88 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 7.6), chassisMat);
  chassis.position.set(0, 0.56, -0.1);
  const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.35, 5.2), containerMat);
  cargoBox.position.set(0, 2.02, -1.25);
  cargoBox.castShadow = true;

  const cabLower = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.15, 1.9), cabMat);
  cabLower.position.set(0, 1.32, 2.55);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.82, 1.78), glassMat);
  cabGlass.position.set(0, 2.25, 2.48);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.14, 1.84), cabMat);
  cabRoof.position.set(0, 2.72, 2.46);

  const headlightMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fde047', emissiveIntensity: 1.1 });
  for (const hx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headlightMat);
    hl.position.set(hx, 0.98, 3.52);
    group.add(hl);
  }

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.98,
    dashY: 1.68,
    dashZ: 3.1,
    driverX: 0.56,
    title: 'ISUZU CARGO · HK',
    accentHex: '#fbbf24',
    mode: 'analog',
  });

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-1.14, 2.5],
    [1.14, 2.5],
    [-1.14, -1.2],
    [1.14, -1.2],
    [-1.14, -2.5],
    [1.14, -2.5],
  ] as [number, number][]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.46, wz);
    wheels.push(w);
    group.add(w);
  }

  group.add(chassis, cargoBox, cabLower, cabGlass, cabRoof, cockpitGroup);

  return {
    id,
    name: `Camión Carga HK (${brand.split(' ')[0]})`,
    kind: 'truck',
    group,
    speed: 0,
    maxSpeed: 17,
    turnSpeed: 1.45,
    seatOffset: new THREE.Vector3(0.56, 1.38, 2.25),
    driverEyeOffset: new THREE.Vector3(0.56, 2.25, 2.65),
    radius: 3.6,
    wheels,
    steeringWheel,
  };
}

export function createSportSedan(id: string, x: number, z: number, yaw: number, name = 'BMW M4 GT · HK', color = '#1d4ed8'): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.16,
    metalness: 0.72,
    clearcoat: 1.0,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.08,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.5, 4.55), paintMat);
  body.position.set(0, 0.48, 0);
  body.castShadow = true;

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.18, 1.5), paintMat);
  hood.position.set(0, 0.78, 1.48);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.28), carbonMat);
  spoiler.position.set(0, 0.98, -2.12);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.52, 2.05), glassMat);
  cabin.position.set(0, 1.12, -0.2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.07, 1.85), carbonMat);
  roof.position.set(0, 1.4, -0.2);

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.66,
    dashY: 0.84,
    dashZ: 0.76,
    driverX: 0.44,
    title: name.split('·')[0].trim(),
    accentHex: '#60a5fa',
    mode: 'sport',
  });

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.96, 1.38],
    [0.96, 1.38],
    [-0.96, -1.38],
    [0.96, -1.38],
  ] as [number, number][]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.34, wz);
    wheels.push(w);
    group.add(w);
  }

  group.add(body, hood, spoiler, cabin, roof, cockpitGroup);

  return {
    id,
    name,
    kind: 'sport',
    group,
    speed: 0,
    maxSpeed: 28,
    turnSpeed: 2.45,
    seatOffset: new THREE.Vector3(0.44, 0.8, -0.08),
    driverEyeOffset: new THREE.Vector3(0.44, 1.18, -0.02),
    radius: 2.2,
    wheels,
    steeringWheel,
  };
}

export function createCityBicycle(id: string, x: number, z: number, yaw: number): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const frameMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35, metalness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.25 });

  const wheelF = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 10, 20), tireMat);
  wheelF.rotation.y = Math.PI / 2;
  wheelF.position.set(0, 0.38, 0.56);
  const wheelB = wheelF.clone();
  wheelB.position.z = -0.56;

  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), frameMat);
  topTube.rotation.x = Math.PI / 2;
  topTube.position.set(0, 0.76, 0.02);

  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.82, 8), frameMat);
  downTube.rotation.x = 0.8;
  downTube.position.set(0, 0.56, 0.14);

  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8), metalMat);
  seatPost.position.set(0, 0.64, -0.2);

  const handlebarGroup = new THREE.Group();
  handlebarGroup.position.set(0, 0.76, 0.42);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8), frameMat);
  fork.position.set(0, -0.1, 0.05);
  fork.rotation.x = -0.25;
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), darkMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.22, -0.04);
  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.2, 0.22),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.8 })
  );
  basket.position.set(0, 0.08, 0.12);
  handlebarGroup.add(fork, handlebar, basket);

  const pedalGroup = new THREE.Group();
  pedalGroup.position.set(0, 0.38, -0.12);
  const crank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), metalMat);
  const pedalL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.08), darkMat);
  pedalL.position.set(-0.14, 0.08, 0);
  const pedalR = pedalL.clone();
  pedalR.position.set(0.14, -0.08, 0);
  pedalGroup.add(crank, pedalL, pedalR);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.26), darkMat);
  saddle.position.set(0, 0.89, -0.22);

  group.add(wheelF, wheelB, topTube, downTube, seatPost, handlebarGroup, pedalGroup, saddle);

  return {
    id,
    name: 'Bicicleta Urbana TST',
    kind: 'bicycle',
    group,
    speed: 0,
    maxSpeed: 12.5,
    turnSpeed: 2.6,
    seatOffset: new THREE.Vector3(0, 0.92, -0.18),
    driverEyeOffset: new THREE.Vector3(0, 1.56, -0.05),
    radius: 0.9,
    wheels: [wheelF, wheelB],
    handlebarGroup,
    pedalGroup,
  };
}

export function createDeliveryMotorbike(id: string, x: number, z: number, yaw: number): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.45 });
  const boxMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.46, 1.55), bodyMat);
  chassis.position.set(0, 0.56, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.72), bodyMat);
  seat.position.set(0, 0.84, -0.05);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.55, 0.25), bodyMat);
  shield.position.set(0, 0.92, 0.56);
  shield.rotation.x = -0.25;

  const handlebarGroup = new THREE.Group();
  handlebarGroup.position.set(0, 1.15, 0.45);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 8), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8 }));
  bar.rotation.z = Math.PI / 2;
  const dashTex = createDashboardScreenTexture('DELIVERY · 55', '#ec4899', 'ev');
  const speedo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.12),
    new THREE.MeshStandardMaterial({ map: dashTex, emissiveMap: dashTex, emissive: '#ffffff', emissiveIntensity: 0.8 })
  );
  speedo.position.set(0, 0.06, 0.05);
  speedo.rotation.y = Math.PI;
  speedo.rotation.x = 0.4;
  handlebarGroup.add(bar, speedo);

  const deliveryBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.52), boxMat);
  deliveryBox.position.set(0, 1.04, -0.62);
  const wheelF = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 12), tireMat);
  wheelF.rotation.z = Math.PI / 2;
  wheelF.position.set(0, 0.27, 0.62);
  const wheelB = wheelF.clone();
  wheelB.position.z = -0.62;

  group.add(chassis, seat, shield, handlebarGroup, deliveryBox, wheelF, wheelB);

  return {
    id,
    name: 'Moto Reparto HK (外賣電單車)',
    kind: 'motorbike',
    group,
    speed: 0,
    maxSpeed: 19,
    turnSpeed: 2.5,
    seatOffset: new THREE.Vector3(0, 0.9, -0.05),
    driverEyeOffset: new THREE.Vector3(0, 1.48, 0.08),
    radius: 1.2,
    wheels: [wheelF, wheelB],
    steeringWheel: handlebarGroup,
  };
}

function attachWakeTrail(vesselGroup: THREE.Group, sternZ: number, width: number): { meshes: THREE.Mesh[]; timers: number[] } {
  const meshes: THREE.Mesh[] = [];
  const timers: number[] = [];
  const foamMat = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });

  for (let i = 0; i < 6; i++) {
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(width * (0.8 + i * 0.22), 2.2 + i * 0.4), foamMat.clone());
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(0, 0.08, sternZ - i * 2.5);
    vesselGroup.add(foam);
    meshes.push(foam);
    timers.push(i * 0.35);
  }
  return { meshes, timers };
}

export function createPilotableYacht(id: string, x: number, z: number, yaw: number): DrivableVehicle {
  const group = new THREE.Group();
  group.position.set(x, -0.22, z);
  group.rotation.y = yaw;

  const whiteMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.18, clearcoat: 1.0 });
  const teakMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.85, transparent: true, opacity: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3, metalness: 0.8 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.5, 11.8), whiteMat);
  hull.position.y = 0.75;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 10.6), teakMat);
  deck.position.set(0, 1.54, -0.2);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.35, 6.2), whiteMat);
  cabin.position.set(0, 2.22, -0.4);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.68, 4.2), glassMat);
  visor.position.set(0, 2.4, 0.75);
  const flybridge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 3.4), whiteMat);
  flybridge.position.set(0, 3.15, -1.0);

  const { cockpitGroup, steeringWheel } = buildInteriorCockpit({
    width: 1.85,
    dashY: 3.55,
    dashZ: 0.45,
    driverX: 0,
    title: 'VICTORIA YACHT',
    accentHex: '#38bdf8',
    mode: 'marine',
    dashColor: '#78350f',
  });

  const bowRail = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 3.4), goldMat);
  bowRail.position.set(0, 1.95, 3.8);

  group.add(hull, deck, cabin, visor, flybridge, cockpitGroup, bowRail);
  const wake = attachWakeTrail(group, -6.8, 2.8);

  return {
    id,
    name: 'Yate Privado Victoria (遊艇)',
    kind: 'yacht',
    group,
    speed: 0,
    maxSpeed: 18,
    turnSpeed: 1.4,
    seatOffset: new THREE.Vector3(0, 3.4, -0.3),
    driverEyeOffset: new THREE.Vector3(0, 4.05, -0.15),
    radius: 4.5,
    wheels: [],
    steeringWheel,
    wakeMeshes: wake.meshes,
    wakeTimers: wake.timers,
  };
}

export function createHarbourVessel(
  id: string,
  kind: HarbourVessel['kind'],
  startX: number,
  baseZ: number,
  direction: 1 | -1,
  waypoints?: Array<{ x: number; z: number }>
): HarbourVessel {
  const group = new THREE.Group();
  group.position.set(startX, -0.2, baseZ);
  group.rotation.y = direction === 1 ? Math.PI / 2 : -Math.PI / 2;

  let name = 'Star Ferry';
  let speed = 5.5;
  let sternZ = -7;
  let wakeWidth = 3.2;

  if (kind === 'star_ferry') {
    name = '天星小輪 Star Ferry';
    speed = 5.2;
    sternZ = -8.5;
    wakeWidth = 3.6;

    const greenMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 });
    const creamMat = new THREE.MeshStandardMaterial({ color: '#fefce8', roughness: 0.6 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.7 });
    const ringMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 15.5), greenMat);
    hull.position.y = 0.8;
    const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.8, 13.0), creamMat);
    lowerDeck.position.y = 2.4;
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.7, 11.5), creamMat);
    upperDeck.position.y = 4.0;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.28, 12.2), roofMat);
    roof.position.y = 5.0;
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.5, 12), greenMat);
    funnel.position.set(0, 5.7, 0);
    const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), creamMat);
    mastPole.position.set(0, 6.7, 4.4);
    const ferrySign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.46),
      new THREE.MeshStandardMaterial({
        map: createBilingualSignTexture('天星小輪 STAR FERRY', 'VICTORIA HARBOUR CROSSING', '#14532d', '#fef08a'),
      })
    );
    ferrySign.position.set(2.12, 3.15, 0);
    ferrySign.rotation.y = Math.PI / 2;
    const ferrySignL = ferrySign.clone();
    ferrySignL.position.x = -2.12;
    ferrySignL.rotation.y = -Math.PI / 2;
    // Life-buoy rings lining Star Ferry upper deck (matching reference photo)
    for (const sideX of [-2.06, 2.06]) {
      for (let zOff = -4.2; zOff <= 4.2; zOff += 1.4) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 14), ringMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(sideX, 4.15, zOff);
        group.add(ring);
      }
    }
    group.add(hull, lowerDeck, upperDeck, roof, funnel, mastPole, ferrySign, ferrySignL);
  } else if (kind === 'sun_ferry') {
    name = '新渡輪 中環⇄北角 Sun Ferry';
    speed = 6.2;
    sternZ = -9.0;
    wakeWidth = 3.8;

    const navyMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.7 });
    const ringMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.85, 16.8), navyMat);
    hull.position.y = 0.82;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.42, 16.2), orangeMat);
    stripe.position.y = 1.65;
    const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.75, 13.6), whiteMat);
    lowerDeck.position.y = 2.5;
    const lowerWin = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.75, 11.4), glassMat);
    lowerWin.position.y = 2.65;
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.65, 11.8), whiteMat);
    upperDeck.position.y = 4.15;
    const upperWin = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.68, 9.6), glassMat);
    upperWin.position.y = 4.25;
    const bridgeCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 12.2), orangeMat);
    bridgeCanopy.position.y = 5.05;
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.6, 12), orangeMat);
    funnel.position.set(0, 5.8, -1.2);
    const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 8), whiteMat);
    mastPole.position.set(0, 6.5, 4.6);

    const routeSignTex = createBilingualSignTexture(
      '新渡輪 · 中環 ⇄ 北角',
      'CENTRAL ↔ NORTH POINT FERRY',
      '#7c2d12',
      '#fef08a',
      '#f97316'
    );
    const routeSignMat = new THREE.MeshStandardMaterial({
      map: routeSignTex,
      emissiveMap: routeSignTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.45,
    });
    const signR = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.65), routeSignMat);
    signR.position.set(2.22, 3.35, 0);
    signR.rotation.y = Math.PI / 2;
    const signL = signR.clone();
    signL.position.x = -2.22;
    signL.rotation.y = -Math.PI / 2;

    for (const sideX of [-2.12, 2.12]) {
      for (let zOff = -4.2; zOff <= 4.2; zOff += 2.1) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 8, 12), ringMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(sideX, 4.1, zOff);
        group.add(ring);
      }
    }
    group.add(hull, stripe, lowerDeck, lowerWin, upperDeck, upperWin, bridgeCanopy, funnel, mastPole, signR, signL);
  } else if (kind === 'yacht') {
    name = 'Yate de Lujo Victoria';
    speed = 7.4;
    sternZ = -6.5;
    wakeWidth = 2.8;

    const whiteMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.18, clearcoat: 1.0 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.8 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 11.5), whiteMat);
    hull.position.y = 0.75;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 6.8), whiteMat);
    cabin.position.set(0, 2.0, -0.5);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.7, 4.5), glassMat);
    visor.position.set(0, 2.2, 0.6);
    const flybridge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 3.6), whiteMat);
    flybridge.position.set(0, 3.0, -1.2);
    group.add(hull, cabin, visor, flybridge);
  } else if (kind === 'police') {
    name = 'Lancha Policía Marítima HK';
    speed = 9.0;
    sternZ = -5.5;
    wakeWidth = 2.4;

    const blueMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 9.2), blueMat);
    hull.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 4.5), whiteMat);
    cabin.position.set(0, 1.85, 0.2);
    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.22, 0.28),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.2 })
    );
    beacon.position.set(0, 2.65, 0.4);
    group.add(hull, cabin, beacon);
  } else if (kind === 'fishing') {
    name = 'Barco Pesquero Tradicional';
    speed = 3.6;
    sternZ = -5.5;
    wakeWidth = 2.2;

    const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 });
    const tealMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.7 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 9.5), woodMat);
    hull.position.y = 0.7;
    const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.7, 2.8), tealMat);
    wheelhouse.position.set(0, 2.1, -1.5);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8), woodMat);
    mast.position.set(0, 3.2, 1.6);
    group.add(hull, wheelhouse, mast);
  } else {
    name = 'Buque Portacontenedores';
    const hash = id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    speed = 2.2 + (hash % 4) * 0.45;
    sternZ = -19.5;
    wakeWidth = 6.5;

    const hullPalette = ['#7f1d1d', '#1e3a8a', '#065f46', '#334155', '#7c2d12'];
    const hullMat = new THREE.MeshStandardMaterial({ color: hullPalette[hash % hullPalette.length], roughness: 0.65 });
    const deckMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
    const bridgeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.0, 36.0), hullMat);
    hull.position.y = 1.6;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.6, 35.0), deckMat);
    deck.position.y = 3.8;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.2, 4.6), bridgeMat);
    bridge.position.set(0, 7.0, -13.5);

    const containerBrands = [
      { brand: 'EVERGREEN', bg: '#15803d', fg: '#ffffff' },
      { brand: 'COSCO SHIPPING', bg: '#0284c7', fg: '#ffffff' },
      { brand: 'MAERSK', bg: '#38bdf8', fg: '#0f172a' },
      { brand: 'OOCL', bg: '#dc2626', fg: '#fef08a' },
      { brand: 'MSC', bg: '#d97706', fg: '#0f172a' },
    ];
    const brandMats = containerBrands.map(
      (b) =>
        new THREE.MeshStandardMaterial({
          map: createContainerTexture(b.brand, b.bg, b.fg),
          roughness: 0.55,
          metalness: 0.25,
        })
    );
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col <= 1; col++) {
        for (let tier = 0; tier < 2; tier++) {
          const cMat = brandMats[(row + col + tier + 5) % brandMats.length];
          const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 5.2), cMat);
          box.position.set(col * 2.4, 5.1 + tier * 2.1, -5.5 + row * 5.8);
          group.add(box);
        }
      }
    }
    group.add(hull, deck, bridge);
  }

  const wake = attachWakeTrail(group, sternZ, wakeWidth);

  return {
    id,
    name,
    kind,
    group,
    wakeMeshes: wake.meshes,
    wakeTimers: wake.timers,
    baseZ,
    xMin: -175,
    xMax: 290,
    speed,
    direction,
    waypoints,
    waypointIdx: waypoints && waypoints.length > 1 ? 1 : undefined,
  };
}

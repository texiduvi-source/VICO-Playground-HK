import * as THREE from 'three';
import {
  createAsphaltTexture,
  createBilingualSignTexture,
  createBuildingFacadeTexture,
  createCanvasTexture,
  createClockFaceTexture,
  createCrystalGlassMaterial,
  createMallFloorTexture,
  createMtrMosaicTexture,
  createPbrSurfaceMaterial,
  createPhotoPanelMaterial,
  createPromenadeTexture,
  createSevenElevenTexture,
  createTileableShopfrontTexture,
  createWaterMaterial,
} from '../../materials';
import { createArticulatedAvatar, ArticulatedAvatar } from '../../models/avatarBuilder';
import {
  createCityBicycle,
  createDeliveryMotorbike,
  createGoGoVan,
  createHarbourVessel,
  createHkMinibus,
  createHkTaxi,
  createHkTruck,
  createHkVan,
  createKmbBus,
  createPilotableYacht,
  createSportSedan,
  createTeslaCar,
  DrivableVehicle,
  HarbourVessel,
  triggerBusBoardingWave,
} from '../../models/vehicles';
import {
  buildBydDealership,
  buildBydRoRoShip,
  buildExpandedOceanAndIslands,
  BydDealershipRig,
  BydRoRoShipRig,
  createBydVehicle,
  createPilotableCockpitFromVessel,
  createTeslaVariant,
} from '../../models/bydAndFleet';
import {
  buildExpandedStreetsAndDetails,
  StreetExpansionResult,
} from '../../world/streetExpansionAndDetails';
import {
  ActiveNpcProfile,
  ContextActionType,
  DimSumDishSpec,
  DownloadedPackRecord,
  ElevatorContextInfo,
  HiddenBoxSpec,
  LegoRoomSpec,
  LocalPromptZoneInfo,
  StarPlaqueInfo,
  WorldObjectInfo,
  ZoneId,
} from '../../types';
import { build500HongKongObjects, STAR_PLAQUES } from './worldObjects500';
import { HIDDEN_BOXES_LIST } from './hiddenBoxes';
import { LEGO_BUILDINGS } from '../../lego/legoCatalog';
import { ActiveFloorRig, createActiveBuildingFloorRig, updateActiveFloorRig } from './buildingInteriors';
import { DIM_SUM_MENU } from '../../education/cantoneseCurriculum';
import { buildHkRealWorldExpansion, IndoorNpcSpawnSpec } from './hkRealWorldExpansion';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface EscalatorZone {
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

export interface WorldNpcInstance {
  profile: ActiveNpcProfile;
  avatar: ArticulatedAvatar;
  baseX: number;
  baseZ: number;
  walkRadius: number;
  walkSpeed: number;
  angle: number;
  phase: number;
  staticPose?: boolean;
  isOutdoor: boolean;
}

export interface OperableCrane {
  id: string;
  name: string;
  baseX: number;
  baseZ: number;
  jibPivot: THREE.Group;
  trolleyGroup: THREE.Group;
  cableMesh: THREE.Mesh;
  hookGroup: THREE.Group;
  yaw: number;
  trolleyOffset: number;
  hookDrop: number;
}

export interface TrafficSignalRig {
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export interface AiDeliveryRider {
  group: THREE.Group;
  x: number;
  z: number;
  dir: 1 | -1;
  minX: number;
  maxX: number;
  speed: number;
}

export interface BuildingElevator {
  info: ElevatorContextInfo;
  cab: THREE.Group;
  currentY: number;
  targetY: number;
  targetFloor: number;
  x: number;
  z: number;
}

export interface RooftopDeckZone {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  roofY: number;
}

export interface AirplaneRig {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  altitude: number;
  speed: number;
  phase: number;
  strobeMat: THREE.MeshStandardMaterial;
}

interface FireworkShell {
  active: boolean;
  phase: 'rising' | 'burst';
  age: number;
  maxAge: number;
  originX: number;
  originY: number;
  originZ: number;
  burstY: number;
  color: THREE.Color;
  velocities: Float32Array;
}

export interface FireworkSystem {
  group: THREE.Group;
  update: (dt: number, activeShow: boolean, onBurst?: () => void) => void;
  launchBurstNow: (onBurst?: () => void) => void;
}

export interface AmbientCrowdWalker {
  avatar: ArticulatedAvatar;
  mode: 'street' | 'office_exit';
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  progress: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  peakOnly?: boolean;
}

export interface BusStopLedScreen {
  id: string;
  line: string;
  stopName: string;
  bayIndex: number;
  x: number;
  z: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
}

export interface HarbourBird {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  alt: number;
  speed: number;
  phase: number;
  flapSpeed: number;
}

export interface StopQueueGroup {
  id: string;
  x: number;
  z: number;
  line: string;
  isMinibus: boolean;
  minibusVariant?: 'green_beige' | 'red_beige';
  riders: Array<{ avatar: ArticulatedAvatar; seated: boolean }>;
  consumedCount: number;
}

export interface NoriaRig {
  cabinPivots: THREE.Group[];
  vipCabinPivot: THREE.Group;
  vipSeatLocal: THREE.Vector3;
  queueAvatars: ArticulatedAvatar[];
  activeQueueCount: number;
}

export interface SkyDomeRig {
  mesh: THREE.Mesh;
  update: (hr: number, nightFactor: number, rainFactor: number, camX: number, camZ: number, elapsed: number) => void;
}

export interface TSTZoneWorld {
  root: THREE.Group;
  skyDome: SkyDomeRig;
  birds: HarbourBird[];
  stopQueues: StopQueueGroup[];
  waterMat: THREE.MeshStandardMaterial;
  asphaltMat: THREE.MeshStandardMaterial;
  colliders: BoxCollider[];
  escalators: EscalatorZone[];
  elevators: BuildingElevator[];
  rooftops: RooftopDeckZone[];
  vehicles: DrivableVehicle[];
  vessels: HarbourVessel[];
  npcs: WorldNpcInstance[];
  cranes: OperableCrane[];
  trafficSignals: TrafficSignalRig[];
  aiRiders: AiDeliveryRider[];
  airplanes: AirplaneRig[];
  fireworks: FireworkSystem;
  observationWheel: THREE.Group;
  noria: NoriaRig;
  carouselGroup: THREE.Group;
  busPassengers: Array<{ avatar: ArticulatedAvatar; baseX: number; baseZ: number; phase: number; seated?: boolean }>;
  busTerminusQueue: ArticulatedAvatar[];
  busStopScreens: BusStopLedScreen[];
  ambientWalkers: AmbientCrowdWalker[];
  dimSumDishes: Array<{ spec: DimSumDishSpec; mesh: THREE.Group }>;
  starPlaques: StarPlaqueInfo[];
  worldObjects: WorldObjectInfo[];
  slidingDoors: { left: THREE.Mesh; right: THREE.Mesh; centerX: number; centerZ: number; openAmount: number };
  elevator: BuildingElevator; // primary Mall elevator kept for snapshot compatibility
  activeFloorRig: ActiveFloorRig;
  mtrTrain: {
    group: THREE.Group;
    baseZ: number;
    offsetX: number;
    phase: 'docked' | 'departing' | 'arriving';
    timer: number;
  };
  clouds: THREE.Group[];
  lampLights: THREE.PointLight[];
  neonMaterials: THREE.MeshStandardMaterial[];
  crystalMaterials: THREE.MeshStandardMaterial[];
  floatingMapBadges: THREE.Group[];
  dlcGroup: THREE.Group;
  customSpawnGroup: THREE.Group;
  hiddenBoxMeshes: Array<{ spec: HiddenBoxSpec; group: THREE.Group; collected: boolean }>;
  bydDealership?: BydDealershipRig;
  bydRoRo?: BydRoRoShipRig;
  streetExpansion?: StreetExpansionResult;
  setFoundHiddenBoxes: (ids: string[]) => void;
  groundHeightAt: (x: number, z: number, currentY: number) => { y: number; zone: ZoneId; landmark: string };
  resolveHorizontalCollision: (x: number, y: number, z: number, radius: number, isBoat?: boolean) => { x: number; z: number };
  detectNearbyAction: (x: number, y: number, z: number) => ContextActionType | null;
  detectLocalPromptZone: (
    x: number,
    y: number,
    z: number,
    nearbyAction: ContextActionType | null
  ) => LocalPromptZoneInfo | null;
  applyDlcPacks: (packs: DownloadedPackRecord[]) => void;
  setDayNightVisuals: (nightFactor: number) => void;
  setLightGlowIntensity: (level: number) => void;
  setRainVisuals: (isRaining: boolean) => void;
  updateTrafficSignals: (elapsed: number) => 'green' | 'amber' | 'red';
  updateSpecialLights: (elapsed: number, nightFactor: number) => void;
  updateBusStopLedScreens: (elapsed: number) => void;
  updateRushHourQueue: (gameTimeHours: number) => number;
  selectBuildingFloor: (elevatorId: string, floor: number, legoRooms: LegoRoomSpec[]) => void;
  syncLegoRooms: (legoRooms: LegoRoomSpec[]) => void;
  getNpcWorldPosition: (npcId: string) => { x: number; y: number; z: number; yaw: number } | null;
}

export function buildTSTZone(maxAnisotropy: number, isSoftwareGl: boolean): TSTZoneWorld {
  const root = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const escalators: EscalatorZone[] = [];
  const elevators: BuildingElevator[] = [];
  const rooftops: RooftopDeckZone[] = [];
  const npcs: WorldNpcInstance[] = [];
  const lampLights: THREE.PointLight[] = [];
  const neonMaterials: THREE.MeshStandardMaterial[] = [];
  const crystalMaterials: THREE.MeshStandardMaterial[] = [];
  const floatingMapBadges: THREE.Group[] = [];
  const clouds: THREE.Group[] = [];
  const cranes: OperableCrane[] = [];
  const trafficSignals: TrafficSignalRig[] = [];
  const aiRiders: AiDeliveryRider[] = [];
  const airplanes: AirplaneRig[] = [];
  const busPassengers: Array<{ avatar: ArticulatedAvatar; baseX: number; baseZ: number; phase: number; seated?: boolean }> = [];
  const busTerminusQueue: ArticulatedAvatar[] = [];
  const stopQueues: StopQueueGroup[] = [];
  const birds: HarbourBird[] = [];
  const nightOfficeLights: Array<{
    mat: THREE.MeshStandardMaterial;
    baseEmissive: number;
    isOn: boolean;
    nextToggleAt: number;
  }> = [];
  const busStopScreens: BusStopLedScreen[] = [];
  const ambientWalkers: AmbientCrowdWalker[] = [];
  const dimSumDishes: Array<{ spec: DimSumDishSpec; mesh: THREE.Group }> = [];
  let lightGlowMultiplier = 0.78;

  // 0. REALISTIC ATMOSPHERIC SKY DOME (DAWN / DAY / SUNSET / NIGHT / RAIN + SUN/MOON + STARS)
  const skyUniforms: Record<string, THREE.IUniform> = {
    uZenithColor: { value: new THREE.Color('#2563eb') },
    uMidColor: { value: new THREE.Color('#60a5fa') },
    uHorizonColor: { value: new THREE.Color('#dbeafe') },
    uSunColor: { value: new THREE.Color('#fff7ed') },
    uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.35).normalize() },
    uNightFactor: { value: 0.0 },
    uRainFactor: { value: 0.0 },
    uTime: { value: 0.0 },
  };
  const skyGeo = new THREE.SphereGeometry(400, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uNightFactor;
      uniform float uRainFactor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenithColor, smoothstep(0.22, 0.88, h));

        // Atmospheric sun / moon halo & crisp disc
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 12.0) * (0.36 - uRainFactor * 0.28);
        float disc = smoothstep(0.9975, 0.9994, sunDot) * (1.0 - uRainFactor * 0.85);
        col += uSunColor * (halo + disc * 1.15);

        // Subtle twinkling night stars
        if (uNightFactor > 0.15 && h > 0.06 && uRainFactor < 0.7) {
          vec3 grid = floor(dir * 260.0);
          float s = hash(grid);
          if (s > 0.9965) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.2 + s * 100.0);
            col += vec3(0.88, 0.94, 1.0) * uNightFactor * (1.0 - uRainFactor * 0.8) * twinkle * 0.75;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDomeMesh = new THREE.Mesh(skyGeo, skyMat);
  skyDomeMesh.frustumCulled = false;
  skyDomeMesh.renderOrder = -10;
  root.add(skyDomeMesh);

  const cDawnZen = new THREE.Color('#3b4e8f');
  const cDawnMid = new THREE.Color('#9381b8');
  const cDawnHor = new THREE.Color('#f5b08a');
  const cDayZen = new THREE.Color('#2563eb');
  const cDayMid = new THREE.Color('#60a5fa');
  const cDayHor = new THREE.Color('#d8ecff');
  const cSunZen = new THREE.Color('#2e2860');
  const cSunMid = new THREE.Color('#be5865');
  const cSunHor = new THREE.Color('#f79b5c');
  const cNightZen = new THREE.Color('#040814');
  const cNightMid = new THREE.Color('#0b162d');
  const cNightHor = new THREE.Color('#16233d');
  const cRainTint = new THREE.Color('#4b5a6e');
  const cSunDay = new THREE.Color('#fff5e0');
  const cSunWarm = new THREE.Color('#ff9d52');
  const cMoonCol = new THREE.Color('#dbeafe');

  const skyDome: SkyDomeRig = {
    mesh: skyDomeMesh,
    update(hr, nightFactor, rainFactor, camX, camZ, elapsed) {
      skyDomeMesh.position.set(camX, 0, camZ);
      skyUniforms.uTime.value = elapsed;
      skyUniforms.uNightFactor.value = nightFactor;
      skyUniforms.uRainFactor.value = rainFactor;

      if (hr >= 5.0 && hr < 7.6) {
        const t = THREE.MathUtils.clamp((hr - 5.0) / 2.6, 0, 1);
        if (t < 0.45) {
          const u = t / 0.45;
          skyUniforms.uZenithColor.value.copy(cNightZen).lerp(cDawnZen, u);
          skyUniforms.uMidColor.value.copy(cNightMid).lerp(cDawnMid, u);
          skyUniforms.uHorizonColor.value.copy(cNightHor).lerp(cDawnHor, u);
        } else {
          const u = (t - 0.45) / 0.55;
          skyUniforms.uZenithColor.value.copy(cDawnZen).lerp(cDayZen, u);
          skyUniforms.uMidColor.value.copy(cDawnMid).lerp(cDayMid, u);
          skyUniforms.uHorizonColor.value.copy(cDawnHor).lerp(cDayHor, u);
        }
        skyUniforms.uSunColor.value.copy(cSunWarm).lerp(cSunDay, t);
      } else if (hr >= 16.8 && hr < 19.3) {
        const t = THREE.MathUtils.clamp((hr - 16.8) / 2.5, 0, 1);
        if (t < 0.52) {
          const u = t / 0.52;
          skyUniforms.uZenithColor.value.copy(cDayZen).lerp(cSunZen, u);
          skyUniforms.uMidColor.value.copy(cDayMid).lerp(cSunMid, u);
          skyUniforms.uHorizonColor.value.copy(cDayHor).lerp(cSunHor, u);
        } else {
          const u = (t - 0.52) / 0.48;
          skyUniforms.uZenithColor.value.copy(cSunZen).lerp(cNightZen, u);
          skyUniforms.uMidColor.value.copy(cSunMid).lerp(cNightMid, u);
          skyUniforms.uHorizonColor.value.copy(cSunHor).lerp(cNightHor, u);
        }
        skyUniforms.uSunColor.value.copy(cSunDay).lerp(cSunWarm, Math.min(1, t * 1.4));
      } else if (nightFactor > 0.5) {
        skyUniforms.uZenithColor.value.copy(cNightZen);
        skyUniforms.uMidColor.value.copy(cNightMid);
        skyUniforms.uHorizonColor.value.copy(cNightHor);
        skyUniforms.uSunColor.value.copy(cMoonCol);
      } else {
        skyUniforms.uZenithColor.value.copy(cDayZen);
        skyUniforms.uMidColor.value.copy(cDayMid);
        skyUniforms.uHorizonColor.value.copy(cDayHor);
        skyUniforms.uSunColor.value.copy(cSunDay);
      }

      if (rainFactor > 0.01) {
        skyUniforms.uZenithColor.value.lerp(cRainTint, rainFactor * 0.65);
        skyUniforms.uMidColor.value.lerp(cRainTint, rainFactor * 0.72);
        skyUniforms.uHorizonColor.value.lerp(cRainTint, rainFactor * 0.78);
      }

      // Orbit sun by day, moon by night
      const sunAng = ((hr - 6) / 12) * Math.PI;
      if (hr >= 6 && hr <= 19) {
        skyUniforms.uSunDir.value
          .set(Math.cos(sunAng) * 0.75, Math.max(0.08, Math.sin(sunAng) * 0.85), 0.38)
          .normalize();
      } else {
        skyUniforms.uSunDir.value.set(-0.38, 0.58, 0.48).normalize();
      }
    },
  };

  // 1. EXPANDED TERRAIN, PROMENADE (Z: 17..44, X: -150..112) & VICTORIA HARBOUR
  const promenadeTex = createPromenadeTexture(maxAnisotropy);
  const promenadeMat = new THREE.MeshStandardMaterial({ map: promenadeTex, roughness: 0.78, metalness: 0.05 });

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(780, 480),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(60, -0.06, -170);
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Expanded Avenue of Stars & Kowloon Promenade (X: -165..145, Z: 17..44)
  const promMesh = new THREE.Mesh(new THREE.BoxGeometry(310, 0.4, 27), promenadeMat);
  promMesh.position.set(-10, -0.2, 30.5);
  promMesh.receiveShadow = true;
  root.add(promMesh);

  // Celebrity Star Plaques on Avenue of Stars Floor (East promenade X: 72..110)
  const starGoldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#b45309',
    emissiveIntensity: 0.3,
    metalness: 0.85,
    roughness: 0.25,
  });
  const plaqueBaseMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.45 });
  STAR_PLAQUES.forEach((sp) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 1.75), plaqueBaseMat);
    base.position.set(sp.x, 0.03, sp.z);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 5), starGoldMat);
    star.position.set(sp.x, 0.04, sp.z);
    root.add(base, star);
  });

  // Waterfront balustrade along expanded Z = 43.8 with Star Ferry (-125..-111), West Pier (-65..-59), East Pier (45..52) openings
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5, metalness: 0.3 });
  const addRailSegment = (x1: number, x2: number, z: number) => {
    const w = x2 - x1;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.28), railMat);
    bar.position.set((x1 + x2) / 2, 0.47, z);
    bar.castShadow = true;
    root.add(bar);
    colliders.push({ minX: x1, maxX: x2, minZ: z - 0.3, maxZ: z + 0.3, minY: -1, maxY: 2 });
  };
  addRailSegment(-164, -125, 43.8);
  addRailSegment(-111, -65, 43.8);
  addRailSegment(-59, 45, 43.8);
  addRailSegment(52, 144, 43.8);

  // Promenade Expansions: Harbour Pergola, Illuminated Archway, HKCC, HKMoA, Space Museum, Film Awards
  const archMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    metalness: 0.6,
    roughness: 0.3,
  });
  neonMaterials.push(archMat);
  const harbourArch = new THREE.Group();
  harbourArch.position.set(10, 0, 39.5);
  const archPillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 5.2, 12), archMat);
  archPillarL.position.set(-4.5, 2.6, 0);
  const archPillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 5.2, 12), archMat);
  archPillarR.position.set(4.5, 2.6, 0);
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.32, 10, 28, Math.PI), archMat);
  archTop.position.set(0, 5.1, 0);
  const archSignTex = createBilingualSignTexture('星光大道 · VICTORIA HARBOUR', 'AVENUE OF STARS VIEWPOINT', '#090d16', '#fde047', '#38bdf8', maxAnisotropy);
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.1, 0.24),
    new THREE.MeshStandardMaterial({ map: archSignTex, emissiveMap: archSignTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  archSign.position.set(0, 7.2, 0);
  harbourArch.add(archPillarL, archPillarR, archTop, archSign);
  root.add(harbourArch);

  // Salisbury Garden Honeycomb Pavilion in front of K11 MUSEA / Mall (X = 36, Z = 24)
  const pergola = new THREE.Group();
  pergola.position.set(36, 0, 24);
  const woodBeamMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 });
  const honeycombMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    emissive: '#f59e0b',
    emissiveIntensity: 0.35,
    metalness: 0.6,
    roughness: 0.3,
  });
  neonMaterials.push(honeycombMat);
  for (const px of [-4, 4]) {
    for (const pz of [-3, 3]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 0.35), honeycombMat);
      col.position.set(px, 1.8, pz);
      pergola.add(col);
    }
  }
  const hexRing = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.1, 0.25, 6), honeycombMat);
  hexRing.position.set(0, 3.75, 0);
  pergola.add(hexRing);
  const sgPhotoMat = createPhotoPanelMaterial(
    '/assets/aistudio/Tsim-Sha-Tsui-Promenade-and-Salisbury-Garden_616600e3.jpg',
    createBilingualSignTexture('梳士巴利花園 · K11', 'SALISBURY GARDEN PAVILION', '#1e293b', '#fde047', '#f59e0b', maxAnisotropy),
    0.35,
    maxAnisotropy
  );
  const sgPlaque = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.3), sgPhotoMat);
  sgPlaque.position.set(0, 2.2, -3.15);
  pergola.add(sgPlaque);
  const benchP = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.55, 1.2), woodBeamMat);
  benchP.position.set(0, 0.35, 0);
  pergola.add(benchP);
  root.add(pergola);

  // Avenue of Stars HK Film Awards Golden Goddess Statue (East Promenade X = 60, Z = 34)
  const filmAwardGrp = new THREE.Group();
  filmAwardGrp.position.set(60, 0, 34);
  const goldStatueMat = new THREE.MeshPhysicalMaterial({ color: '#f59e0b', metalness: 0.88, roughness: 0.22, clearcoat: 0.6 });
  const awardPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 2.6), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
  awardPlinth.position.y = 0.38;
  const awardBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.1, 12), goldStatueMat);
  awardBody.position.y = 1.75;
  const awardPearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 0.9 })
  );
  awardPearl.position.set(0, 3.35, 0.08);
  const awardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 8), goldStatueMat);
  awardArm.position.set(0.18, 2.85, 0.05);
  awardArm.rotation.z = -0.25;
  const filmPhotoMat = createPhotoPanelMaterial(
    '/assets/aistudio/avenidadelaasestrellas_1a541704.jpg',
    createBilingualSignTexture('香港電影金像獎', 'HONG KONG FILM AWARDS', '#0f172a', '#fde047', '#f59e0b', maxAnisotropy),
    0.3,
    maxAnisotropy
  );
  const filmBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), filmPhotoMat);
  filmBoard.position.set(0, 0.75, 1.32);
  filmAwardGrp.add(awardPlinth, awardBody, awardPearl, awardArm, filmBoard);
  root.add(filmAwardGrp);
  colliders.push({ minX: 58.7, maxX: 61.3, minZ: 32.7, maxZ: 35.3, minY: 0, maxY: 4 });

  // Hong Kong Cultural Centre (香港文化中心) Sweeping Sloped Shell at TST West-Center (X = -56, Z = 25)
  const hkccGrp = new THREE.Group();
  hkccGrp.position.set(-56, 0, 25);
  const hkccTileMat = new THREE.MeshStandardMaterial({ color: '#d6b49c', roughness: 0.72, metalness: 0.08 });
  const hkccRoofMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.42, metalness: 0.25 });
  const hkccMain = new THREE.Mesh(new THREE.BoxGeometry(17.5, 6.2, 11.2), hkccTileMat);
  hkccMain.position.y = 3.1;
  hkccMain.castShadow = true;
  // Iconic sweeping concave wave roof + colonnade pillars
  const hkccWingL = new THREE.Mesh(new THREE.BoxGeometry(18.6, 1.1, 7.0), hkccRoofMat);
  hkccWingL.position.set(0, 7.6, -2.5);
  hkccWingL.rotation.x = 0.28;
  const hkccWingR = new THREE.Mesh(new THREE.BoxGeometry(18.6, 1.1, 7.0), hkccRoofMat);
  hkccWingR.position.set(0, 7.6, 2.5);
  hkccWingR.rotation.x = -0.28;
  for (let cx = -7.5; cx <= 7.5; cx += 3.0) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.4, 0.65), hkccRoofMat);
    col.position.set(cx, 3.2, 6.1);
    hkccGrp.add(col);
  }
  const hkccSignTex = createBilingualSignTexture('香港文化中心', 'HK CULTURAL CENTRE', '#0f172a', '#fde047', '#f8fafc', maxAnisotropy);
  const hkccSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.4, 0.3),
    new THREE.MeshStandardMaterial({ map: hkccSignTex, emissiveMap: hkccSignTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  hkccSign.position.set(0, 5.4, 6.3);
  hkccGrp.add(hkccMain, hkccWingL, hkccWingR, hkccSign);
  root.add(hkccGrp);
  colliders.push({ minX: -65, maxX: -47, minZ: 19, maxZ: 31, minY: 0, maxY: 9 });

  // HKMoA Art Museum Cultural Wing at Waterfront Center-West (X = -22, Z = 27)
  const hkmoaGrp = new THREE.Group();
  hkmoaGrp.position.set(-22, 0, 27);
  const moaBody = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 4.8, 5.4),
    createPhotoPanelMaterial(
      '/assets/aistudio/hkmuseo_bf13f181.webp',
      createBilingualSignTexture('香港藝術館 HKMoA', 'HONG KONG MUSEUM OF ART', '#1e293b', '#f8fafc', '#38bdf8', maxAnisotropy),
      0.32,
      maxAnisotropy
    )
  );
  moaBody.position.y = 2.4;
  const moaBannerTex = createBilingualSignTexture('香港藝術館 HKMoA', 'VICTORIA HARBOUR ART WING', '#0f172a', '#38bdf8', '#f8fafc', maxAnisotropy);
  const moaBanner = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 1.25, 0.3),
    new THREE.MeshStandardMaterial({ map: moaBannerTex, emissiveMap: moaBannerTex, emissive: '#ffffff', emissiveIntensity: 0.65 })
  );
  moaBanner.position.set(0, 5.3, 2.6);
  hkmoaGrp.add(moaBody, moaBanner);
  root.add(hkmoaGrp);
  colliders.push({ minX: -26.5, maxX: -17.5, minZ: 24.3, maxZ: 29.7, minY: 0, maxY: 6.5 });

  // Hong Kong Space Museum (香港太空館) Iconic White Geodesic Egg Dome across Salisbury Rd (X = -40, Z = -14)
  const spaceMuseumGrp = new THREE.Group();
  spaceMuseumGrp.position.set(-40, 0, -14);
  const smPodium = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 2.2, 9.2),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 })
  );
  smPodium.position.y = 1.1;
  const smDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.12 })
  );
  smDome.scale.set(1.08, 0.85, 0.96);
  smDome.position.y = 2.1;
  const smSignTex = createBilingualSignTexture('香港太空館', 'HK SPACE MUSEUM', '#0f172a', '#38bdf8', '#f8fafc', maxAnisotropy);
  const smSign = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.0, 0.24),
    new THREE.MeshStandardMaterial({ map: smSignTex, emissiveMap: smSignTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  smSign.position.set(0, 1.5, 4.7);
  spaceMuseumGrp.add(smPodium, smDome, smSign);
  root.add(spaceMuseumGrp);
  colliders.push({ minX: -45, maxX: -35, minZ: -18.8, maxZ: -9.2, minY: 0, maxY: 7 });

  // Salisbury Cultural Games Pavilion (Billiards, Foosball, Chess, Ping-Pong & Puzzles) at (-78, 35)
  const gamesPav = new THREE.Group();
  gamesPav.position.set(-78, 0, 35);
  const pavBase = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.25, 5.4), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  pavBase.position.y = 0.12;
  const pavRoof = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.28, 5.6),
    new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.4, metalness: 0.35 })
  );
  pavRoof.position.y = 3.7;
  for (const px of [-3.0, 3.0]) {
    for (const pz of [-2.3, 2.3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 10), honeycombMat);
      post.position.set(px, 1.85, pz);
      gamesPav.add(post);
    }
  }
  const pavSignTex = createBilingualSignTexture('文化遊戲亭 · JUEGOS', 'BILLIARDS · CHESS · PING-PONG', '#0f172a', '#22d3ee', '#f59e0b', maxAnisotropy);
  const pavSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.15, 0.25),
    new THREE.MeshStandardMaterial({ map: pavSignTex, emissiveMap: pavSignTex, emissive: '#ffffff', emissiveIntensity: 0.85 })
  );
  pavSign.position.set(0, 4.4, 2.6);
  const billiardTable = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 1.2), new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.5 }));
  billiardTable.position.set(-1.5, 0.55, 0);
  const pingPongTable = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.82, 1.25), new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 }));
  pingPongTable.position.set(1.5, 0.55, -0.7);
  const chessPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.1), new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.4 }));
  chessPedestal.position.set(1.5, 0.55, 1.2);
  gamesPav.add(pavBase, pavRoof, pavSign, billiardTable, pingPongTable, chessPedestal);
  root.add(gamesPav);

  // Promenade Coin Telescopes along Z = 42.6
  for (const tx of [-34, -8, 18, 42, 74, -104]) {
    const telPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.35, 8), railMat);
    telPost.position.set(tx, 0.68, 42.6);
    const telBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.62, 10), new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.8, roughness: 0.2 }));
    telBody.rotation.x = Math.PI / 2 - 0.12;
    telBody.position.set(tx, 1.42, 42.65);
    root.add(telPost, telBody);
  }

  // Landscaped Waterfront Flowerbeds
  const bedSoilMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.9 });
  const bedRimMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.7 });
  for (const bx of [-86, -38, 18, 72, -134]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 2.4), bedRimMat);
    rim.position.set(bx, 0.22, 39.5);
    const foliage = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 1.8), bedSoilMat);
    foliage.position.set(bx, 0.42, 39.5);
    root.add(rim, foliage);
    colliders.push({ minX: bx - 3.1, maxX: bx + 3.1, minZ: 38.3, maxZ: 40.7, minY: 0, maxY: 1.5 });
  }

  // Victoria Harbour Water (spans Z: 43 to 240)
  const waterMat = createWaterMaterial(isSoftwareGl);
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1180, 340, isSoftwareGl ? 24 : 56, isSoftwareGl ? 16 : 36),
    waterMat
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(60, -0.45, 168);
  waterMesh.receiveShadow = true;
  root.add(waterMesh);

  // Yacht Mooring Piers jutting out from Z = 43.8 to Z = 57.5
  const pierWoodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 });
  const buildYachtPier = (px: number) => {
    const dock = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 14.5), pierWoodMat);
    dock.position.set(px, -0.1, 50.8);
    dock.receiveShadow = true;
    root.add(dock);
    for (const pz of [45.5, 51, 56.5]) {
      for (const dx of [-2.4, 2.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.4, 8), pierWoodMat);
        post.position.set(px + dx, 0.35, pz);
        root.add(post);
      }
    }
  };
  buildYachtPier(48.5);
  buildYachtPier(-62);

  // Shared Road, Sidewalk, Crosswalk & Traffic Signal Primitives (used by Bridge, HK Island & TST)
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.72,
    metalness: 0.12,
    envMapIntensity: 0.8,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const buildTrafficLight = (x: number, z: number, ry: number) => {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.4 });
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 5.2, 8), poleMat);
    pole.position.y = 2.6;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), poleMat);
    arm.position.set(1.2, 5.0, 0);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.38), poleMat);
    housing.position.set(2.2, 4.4, 0);

    const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.1 });
    const amberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.5 });

    const rLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), redMat);
    rLamp.position.set(2.2, 4.82, 0.2);
    const aLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), amberMat);
    aLamp.position.set(2.2, 4.4, 0.2);
    const gLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), greenMat);
    gLamp.position.set(2.2, 3.98, 0.2);

    g.add(pole, arm, housing, rLamp, aLamp, gLamp);
    root.add(g);
    trafficSignals.push({ redMat, amberMat, greenMat });
  };

  // 1B. EXPANDED HONG KONG ISLAND + CIRCULAR STREET LOOP BEHIND NORIA & REAL-SCALE CROSS-HARBOUR BRIDGE
  const BRIDGE_X_CENTER = 136;
  const BRIDGE_HALF_W = 8.5;
  const BRIDGE_Y = 15.5;
  const smoothstep = (edge0: number, edge1: number, xVal: number) => {
    const t = THREE.MathUtils.clamp((xVal - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const bridgeDeckHeight = (zVal: number): number => {
    if (zVal <= 12) return 0.04;
    if (zVal < 58) return THREE.MathUtils.lerp(0.04, BRIDGE_Y, smoothstep(12, 58, zVal));
    if (zVal <= 142) return BRIDGE_Y;
    if (zVal < 188) return THREE.MathUtils.lerp(BRIDGE_Y, 0.22, smoothstep(142, 188, zVal));
    return 0.22;
  };

  // Expanded HK Island Deck (X: -120..160, Z: 157.5..365.5) behind the Observation Wheel toward pushed-back Victoria Peak
  const hkPierDeck = new THREE.Mesh(new THREE.BoxGeometry(280, 0.7, 208), promenadeMat);
  hkPierDeck.position.set(20, -0.15, 261.5);
  hkPierDeck.receiveShadow = true;
  root.add(hkPierDeck);

  // Realistic Hong Kong Cross-Harbour Cable-Stayed & Suspension Bridge (Kowloon Z=12 -> Harbour Clearance 15.5m -> HK Island Z=188)
  const bridgeGroup = new THREE.Group();
  const bridgeConcreteMat = new THREE.MeshStandardMaterial({ color: '#d4dae2', roughness: 0.62, metalness: 0.14 });
  const bridgeGirderMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.48, metalness: 0.72 });
  const bridgeRailMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.36, metalness: 0.68 });
  const bridgeCableMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.24, metalness: 0.85 });
  const bridgeFenderMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.65, metalness: 0.15 });
  const bridgeStripeMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 });
  const bridgeWhiteStripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1 });
  const bridgeAccentNeonMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 0.55, roughness: 0.25 });
  const bridgeLampHeadMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.4 });
  const bridgeBeaconMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.9 });
  const bridgeNavGreenMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 1.6 });
  neonMaterials.push(bridgeAccentNeonMat, bridgeLampHeadMat);

  const brUnitBox = new THREE.BoxGeometry(1, 1, 1);
  const brUnitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);
  const brDummy = new THREE.Object3D();
  const brUp = new THREE.Vector3(0, 1, 0);
  const brDir = new THREE.Vector3();
  const brQuat = new THREE.Quaternion();

  const segStep = 4;
  const segCount = Math.floor((188 - 12) / segStep);
  const instSlab = new THREE.InstancedMesh(brUnitBox, bridgeConcreteMat, segCount);
  const instGirder = new THREE.InstancedMesh(brUnitBox, bridgeGirderMat, segCount);
  const instRoad = new THREE.InstancedMesh(brUnitBox, asphaltMat, segCount);
  const instMedian = new THREE.InstancedMesh(brUnitBox, bridgeStripeMat, segCount);
  const instCurb = new THREE.InstancedMesh(brUnitBox, sidewalkMat, segCount * 2);
  const instBarrier = new THREE.InstancedMesh(brUnitBox, bridgeConcreteMat, segCount * 2);
  const instRail = new THREE.InstancedMesh(brUnitBox, bridgeRailMat, segCount * 2);
  const instLaneDash = new THREE.InstancedMesh(brUnitBox, bridgeWhiteStripeMat, segCount * 2);
  const instRib = new THREE.InstancedMesh(brUnitBox, bridgeGirderMat, Math.floor(segCount / 2));
  const instLampPole = new THREE.InstancedMesh(brUnitCyl, bridgeRailMat, Math.floor(segCount / 3) * 2);
  const instLampArm = new THREE.InstancedMesh(brUnitBox, bridgeRailMat, Math.floor(segCount / 3) * 2);
  const instLampHead = new THREE.InstancedMesh(brUnitBox, bridgeLampHeadMat, Math.floor(segCount / 3) * 2);

  instSlab.receiveShadow = true;
  instRoad.receiveShadow = true;

  let ribIdx = 0;
  let lampIdx = 0;
  for (let i = 0; i < segCount; i++) {
    const z1 = 12 + i * segStep;
    const z2 = z1 + segStep;
    const zMid = (z1 + z2) * 0.5;
    const y1 = bridgeDeckHeight(z1);
    const y2 = bridgeDeckHeight(z2);
    const yMid = (y1 + y2) * 0.5;
    const dy = y2 - y1;
    const segLen = Math.hypot(segStep, dy);
    const pitch = Math.atan2(dy, segStep);

    brDummy.rotation.set(-pitch, 0, 0);

    brDummy.position.set(BRIDGE_X_CENTER, yMid - 0.36, zMid);
    brDummy.scale.set(BRIDGE_HALF_W * 2, 0.72, segLen + 0.16);
    brDummy.updateMatrix();
    instSlab.setMatrixAt(i, brDummy.matrix);

    brDummy.position.set(BRIDGE_X_CENTER, yMid - 1.15, zMid);
    brDummy.scale.set(BRIDGE_HALF_W * 1.56, 0.92, segLen + 0.12);
    brDummy.updateMatrix();
    instGirder.setMatrixAt(i, brDummy.matrix);

    brDummy.position.set(BRIDGE_X_CENTER, yMid + 0.03, zMid);
    brDummy.scale.set(13.2, 0.08, segLen + 0.14);
    brDummy.updateMatrix();
    instRoad.setMatrixAt(i, brDummy.matrix);

    brDummy.position.set(BRIDGE_X_CENTER, yMid + 0.08, zMid);
    brDummy.scale.set(0.32, 0.14, segLen);
    brDummy.updateMatrix();
    instMedian.setMatrixAt(i, brDummy.matrix);

    if (i % 2 === 0 && ribIdx < instRib.count) {
      brDummy.position.set(BRIDGE_X_CENTER, yMid - 1.25, zMid);
      brDummy.scale.set(BRIDGE_HALF_W * 1.92, 1.15, 0.42);
      brDummy.updateMatrix();
      instRib.setMatrixAt(ribIdx++, brDummy.matrix);
    }

    for (let s = 0; s < 2; s++) {
      const sideSign = s === 0 ? -1 : 1;
      const idx2 = i * 2 + s;

      brDummy.position.set(BRIDGE_X_CENTER + sideSign * 7.55, yMid + 0.14, zMid);
      brDummy.scale.set(1.75, 0.28, segLen + 0.12);
      brDummy.updateMatrix();
      instCurb.setMatrixAt(idx2, brDummy.matrix);

      brDummy.position.set(BRIDGE_X_CENTER + sideSign * (BRIDGE_HALF_W - 0.22), yMid + 0.56, zMid);
      brDummy.scale.set(0.42, 0.92, segLen + 0.12);
      brDummy.updateMatrix();
      instBarrier.setMatrixAt(idx2, brDummy.matrix);

      brDummy.position.set(BRIDGE_X_CENTER + sideSign * (BRIDGE_HALF_W - 0.16), yMid + 1.22, zMid);
      brDummy.scale.set(0.14, 0.14, segLen + 0.12);
      brDummy.updateMatrix();
      instRail.setMatrixAt(idx2, brDummy.matrix);

      brDummy.position.set(BRIDGE_X_CENTER + sideSign * 3.45, yMid + 0.075, zMid);
      brDummy.scale.set(0.18, 0.04, segLen * 0.52);
      brDummy.updateMatrix();
      instLaneDash.setMatrixAt(idx2, brDummy.matrix);

      if (i % 3 === 1 && lampIdx < instLampPole.count) {
        const px = BRIDGE_X_CENTER + sideSign * (BRIDGE_HALF_W - 0.35);
        brDummy.rotation.set(0, 0, 0);
        brDummy.position.set(px, yMid + 3.85, zMid);
        brDummy.scale.set(0.09, 6.2, 0.09);
        brDummy.updateMatrix();
        instLampPole.setMatrixAt(lampIdx, brDummy.matrix);

        brDummy.position.set(px - sideSign * 0.85, yMid + 6.9, zMid);
        brDummy.scale.set(1.75, 0.1, 0.1);
        brDummy.updateMatrix();
        instLampArm.setMatrixAt(lampIdx, brDummy.matrix);

        brDummy.position.set(px - sideSign * 1.55, yMid + 6.82, zMid);
        brDummy.scale.set(0.55, 0.12, 0.28);
        brDummy.updateMatrix();
        instLampHead.setMatrixAt(lampIdx, brDummy.matrix);
        lampIdx++;
      }
    }
  }
  instRib.count = ribIdx;
  instLampPole.count = lampIdx;
  instLampArm.count = lampIdx;
  instLampHead.count = lampIdx;
  const allBridgeInsts = [
    instSlab,
    instGirder,
    instRoad,
    instMedian,
    instCurb,
    instBarrier,
    instRail,
    instLaneDash,
    instRib,
    instLampPole,
    instLampArm,
    instLampHead,
  ];
  for (const im of allBridgeInsts) {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    bridgeGroup.add(im);
  }

  // Twin Architectural H-Frame Tapered Pylons with Caisson Foundations & Navigation Beacons
  const stayCablePairs: Array<{ x1: number; y1: number; z1: number; x2: number; y2: number; z2: number }> = [];
  const pylonZPositions = [66, 134];
  for (const pz of pylonZPositions) {
    const caisson = new THREE.Mesh(new THREE.BoxGeometry(22.5, 4.8, 7.2), bridgeConcreteMat);
    caisson.position.set(BRIDGE_X_CENTER, -0.4, pz);
    const fender = new THREE.Mesh(new THREE.BoxGeometry(23.1, 1.1, 7.8), bridgeFenderMat);
    fender.position.set(BRIDGE_X_CENTER, 0.65, pz);
    bridgeGroup.add(caisson, fender);

    for (const sideSign of [-1, 1]) {
      const baseX = BRIDGE_X_CENTER + sideSign * 9.0;
      const topX = BRIDGE_X_CENTER + sideSign * 7.6;
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 49.5, 2.8), bridgeConcreteMat);
      legMesh.position.set((baseX + topX) * 0.5, 24.4, pz);
      legMesh.rotation.z = sideSign * 0.032;
      legMesh.castShadow = true;

      const legLower = new THREE.Mesh(new THREE.BoxGeometry(2.65, 19.5, 3.6), bridgeConcreteMat);
      legLower.position.set(baseX, 9.2, pz);

      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 44, 0.24), bridgeAccentNeonMat);
      ledStrip.position.set((baseX + topX) * 0.5 - sideSign * 0.95, 24.8, pz + (pz === 66 ? 1.48 : -1.48));

      const saddle = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 3.2), bridgeGirderMat);
      saddle.position.set(topX, 49.2, pz);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), bridgeBeaconMat);
      beacon.position.set(topX, 51.0, pz);

      const navLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), sideSign === -1 ? bridgeBeaconMat : bridgeNavGreenMat);
      navLight.position.set(BRIDGE_X_CENTER + sideSign * 11.4, 1.8, pz + (pz === 66 ? -3.7 : 3.7));

      bridgeGroup.add(legMesh, legLower, ledStrip, saddle, beacon, navLight);
    }

    const portalLow = new THREE.Mesh(new THREE.BoxGeometry(19.6, 2.2, 3.1), bridgeConcreteMat);
    portalLow.position.set(BRIDGE_X_CENTER, 13.6, pz);
    const portalMid = new THREE.Mesh(new THREE.BoxGeometry(17.8, 2.0, 2.6), bridgeConcreteMat);
    portalMid.position.set(BRIDGE_X_CENTER, 32.5, pz);
    const portalTop = new THREE.Mesh(new THREE.BoxGeometry(16.8, 2.6, 2.9), bridgeConcreteMat);
    portalTop.position.set(BRIDGE_X_CENTER, 46.8, pz);
    const crownStrip = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.35, 3.08), bridgeAccentNeonMat);
    crownStrip.position.set(BRIDGE_X_CENTER, 47.4, pz);
    bridgeGroup.add(portalLow, portalMid, portalTop, crownStrip);

    // Fanned steel stay cables anchored from pylon saddle to deck sockets
    for (const dz of [-30, -23, -16, -9, 9, 16, 23, 30]) {
      const anchorZ = pz + dz;
      if (anchorZ < 14 || anchorZ > 186) continue;
      const anchorY = bridgeDeckHeight(anchorZ) + 0.55;
      const saddleY = 44.5 - Math.abs(dz) * 0.22;
      for (const sideSign of [-1, 1]) {
        stayCablePairs.push({
          x1: BRIDGE_X_CENTER + sideSign * 7.7,
          y1: saddleY,
          z1: pz,
          x2: BRIDGE_X_CENTER + sideSign * 8.15,
          y2: anchorY,
          z2: anchorZ,
        });
      }
    }
  }

  // Main catenary suspension cables + anchorages + vertical hanger rods
  const hangerSpecs: Array<{ x: number; y1: number; y2: number; z: number }> = [];
  const mainCableYAt = (zVal: number): number => {
    if (zVal <= 66) {
      const t = (66 - zVal) / 54;
      return THREE.MathUtils.lerp(48.8, 2.2, t * t);
    }
    if (zVal >= 134) {
      const t = (zVal - 134) / 54;
      return THREE.MathUtils.lerp(48.8, 2.2, t * t);
    }
    const u = (zVal - 100) / 34;
    return 19.6 + 29.2 * u * u;
  };
  for (const sideSign of [-1, 1]) {
    const cablePts: THREE.Vector3[] = [];
    for (let cz = 12; cz <= 188; cz += 4) {
      const cx =
        cz > 66 && cz < 134
          ? BRIDGE_X_CENTER + sideSign * 7.75
          : BRIDGE_X_CENTER + sideSign * THREE.MathUtils.lerp(7.75, 8.3, Math.min(1, Math.abs(cz - (cz <= 66 ? 66 : 134)) / 54));
      cablePts.push(new THREE.Vector3(cx, mainCableYAt(cz), cz));
      if (cz >= 20 && cz <= 180 && cz % 8 === 0 && cz !== 66 && cz !== 134) {
        const deckY = bridgeDeckHeight(cz) + 0.55;
        const cY = mainCableYAt(cz);
        if (cY - deckY > 1.2) {
          hangerSpecs.push({ x: cx, y1: deckY, y2: cY, z: cz });
        }
      }
    }
    const catCurve = new THREE.CatmullRomCurve3(cablePts);
    const catMesh = new THREE.Mesh(new THREE.TubeGeometry(catCurve, 44, 0.24, 6, false), bridgeCableMat);
    bridgeGroup.add(catMesh);

    for (const anchZ of [12, 188]) {
      const anchBlock = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 5.2), bridgeConcreteMat);
      anchBlock.position.set(BRIDGE_X_CENTER + sideSign * 8.3, 1.4, anchZ);
      bridgeGroup.add(anchBlock);
    }
  }

  // Instanced stay cables, anchor sockets & vertical suspender hangers
  if (stayCablePairs.length > 0) {
    const instStays = new THREE.InstancedMesh(brUnitCyl, bridgeCableMat, stayCablePairs.length);
    const instSockets = new THREE.InstancedMesh(brUnitCyl, bridgeGirderMat, stayCablePairs.length);
    for (let i = 0; i < stayCablePairs.length; i++) {
      const sc = stayCablePairs[i];
      brDir.set(sc.x2 - sc.x1, sc.y2 - sc.y1, sc.z2 - sc.z1);
      const len = brDir.length();
      brDir.normalize();
      brQuat.setFromUnitVectors(brUp, brDir);
      brDummy.position.set((sc.x1 + sc.x2) * 0.5, (sc.y1 + sc.y2) * 0.5, (sc.z1 + sc.z2) * 0.5);
      brDummy.quaternion.copy(brQuat);
      brDummy.scale.set(0.065, len, 0.065);
      brDummy.updateMatrix();
      instStays.setMatrixAt(i, brDummy.matrix);

      brDummy.position.set(sc.x2, sc.y2 + 0.15, sc.z2);
      brDummy.quaternion.set(0, 0, 0, 1);
      brDummy.scale.set(0.22, 0.9, 0.22);
      brDummy.updateMatrix();
      instSockets.setMatrixAt(i, brDummy.matrix);
    }
    instStays.instanceMatrix.needsUpdate = true;
    instStays.computeBoundingSphere();
    instSockets.instanceMatrix.needsUpdate = true;
    instSockets.computeBoundingSphere();
    bridgeGroup.add(instStays, instSockets);
  }

  if (hangerSpecs.length > 0) {
    const instHangers = new THREE.InstancedMesh(brUnitCyl, bridgeCableMat, hangerSpecs.length);
    for (let i = 0; i < hangerSpecs.length; i++) {
      const h = hangerSpecs[i];
      const len = h.y2 - h.y1;
      brDummy.position.set(h.x, (h.y1 + h.y2) * 0.5, h.z);
      brDummy.quaternion.set(0, 0, 0, 1);
      brDummy.scale.set(0.045, len, 0.045);
      brDummy.updateMatrix();
      instHangers.setMatrixAt(i, brDummy.matrix);
    }
    instHangers.instanceMatrix.needsUpdate = true;
    instHangers.computeBoundingSphere();
    bridgeGroup.add(instHangers);
  }

  // Intermediate marine concrete piers with twin shafts & fender pile caps
  for (const colZ of [40, 100, 160]) {
    const deckY = bridgeDeckHeight(colZ);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.8, 4.4), bridgeConcreteMat);
    cap.position.set(BRIDGE_X_CENTER, 0.2, colZ);
    const fender = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.85, 5.0), bridgeFenderMat);
    fender.position.set(BRIDGE_X_CENTER, 0.65, colZ);
    bridgeGroup.add(cap, fender);
    for (const s of [-5.2, 5.2]) {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.4, Math.max(2, deckY), 2.6), bridgeConcreteMat);
      shaft.position.set(BRIDGE_X_CENTER + s, deckY * 0.5 - 0.5, colZ);
      bridgeGroup.add(shaft);
    }
  }

  // Twin Bilingual Electronic Highway Gantries (Kowloon & HK Island approaches)
  const addBridgeGantry = (gz: number, zhText: string, enText: string, rotY: number) => {
    const gWrap = new THREE.Group();
    const deckY = bridgeDeckHeight(gz);
    gWrap.position.set(BRIDGE_X_CENTER, deckY, gz);
    gWrap.rotation.y = rotY;
    for (const side of [-8.2, 8.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), bridgeGirderMat);
      leg.position.set(side, 3.6, 0);
      gWrap.add(leg);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.45, 0.45), bridgeGirderMat);
    truss.position.set(0, 6.2, 0);
    const signTex = createBilingualSignTexture(zhText, enText, '#064e3b', '#fef08a', '#f8fafc', maxAnisotropy);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 1.9, 0.35),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 0.65 })
    );
    board.position.set(0, 5.8, 0);
    gWrap.add(truss, board);
    bridgeGroup.add(gWrap);
  };
  addBridgeGantry(18, '維港過海大橋 · 中環 / 北角', 'CROSS-HARBOUR BRIDGE · HK ISLAND', 0);
  addBridgeGantry(182, '維港過海大橋 · 尖沙咀 / 九龍', 'CROSS-HARBOUR BRIDGE · KOWLOON', Math.PI);
  root.add(bridgeGroup);

  // Bridge Side Parapet Colliders (open at Z <= 14 Kowloon & Z >= 186 HK Island)
  colliders.push({ minX: BRIDGE_X_CENTER - 8.9, maxX: BRIDGE_X_CENTER - 8.1, minZ: 14, maxZ: 186, minY: 0, maxY: 22 });
  colliders.push({ minX: BRIDGE_X_CENTER + 8.1, maxX: BRIDGE_X_CENTER + 8.9, minZ: 14, maxZ: 186, minY: 0, maxY: 22 });

  // Central Pier 7 (中環七號碼頭 · Star Ferry Terminal HK Island side at X = -48, Z = 162)
  const centralPier7 = new THREE.Group();
  centralPier7.position.set(-48, 0.2, 162);
  const cp7Roof = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.45, 11.5), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 }));
  cp7Roof.position.y = 4.6;
  const cp7Wall = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.8, 9.5), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }));
  cp7Wall.position.y = 2.1;
  const cp7SignTex = createBilingualSignTexture('中環七號碼頭', 'CENTRAL PIER 7 · STAR FERRY', '#14532d', '#fef08a', '#f8fafc', maxAnisotropy);
  const cp7Sign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.4, 0.3),
    new THREE.MeshStandardMaterial({ map: cp7SignTex, emissiveMap: cp7SignTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  cp7Sign.position.set(0, 5.2, -5.6);
  cp7Sign.rotation.y = Math.PI;
  centralPier7.add(cp7Roof, cp7Wall, cp7Sign);
  root.add(centralPier7);

  // AIA Vitality Park Lawn & Detailed Colorful 3D Vintage Carousel with Kids & Nearby Parents (X = -2, Z = 170)
  const aiaLawn = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 })
  );
  aiaLawn.position.set(-2, 0.22, 170);
  root.add(aiaLawn);

  const carouselGroup = new THREE.Group();
  carouselGroup.position.set(-2, 0.3, 170);
  const carBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.65, 0.38, 24),
    new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.38 })
  );
  carBase.position.y = 0.19;
  const carTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(4.46, 4.46, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.5, metalness: 0.65 })
  );
  carTrim.position.y = 0.36;
  const carCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.08, 4.2, 16),
    new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.45, metalness: 0.35 })
  );
  carCore.position.y = 2.25;
  const carRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.85, 2.35, 16),
    new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#ec4899', emissiveIntensity: 0.35 })
  );
  carRoof.position.y = 5.25;
  const carValance = new THREE.Mesh(
    new THREE.CylinderGeometry(4.82, 4.82, 0.38, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#fbbf24', emissiveIntensity: 0.4, side: THREE.DoubleSide })
  );
  carValance.position.y = 4.02;
  const carSpire = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.95, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.6, metalness: 0.85 })
  );
  carSpire.position.y = 6.75;
  carouselGroup.add(carBase, carTrim, carCore, carRoof, carValance, carSpire);

  const carouselHorses: Array<{ group: THREE.Group; baseY: number; phase: number; kidAvatar?: ArticulatedAvatar }> = [];
  const horseConfigs = [
    { body: '#f8fafc', mane: '#ec4899', saddle: '#f59e0b', kidShirt: '#38bdf8', hasKid: true },
    { body: '#fbbf24', mane: '#7c3aed', saddle: '#ef4444', kidShirt: '#f472b6', hasKid: false },
    { body: '#38bdf8', mane: '#fde047', saddle: '#be123c', kidShirt: '#22c55e', hasKid: true },
    { body: '#f472b6', mane: '#f8fafc', saddle: '#0ea5e9', kidShirt: '#facc15', hasKid: false },
    { body: '#a78bfa', mane: '#34d399', saddle: '#fbbf24', kidShirt: '#ef4444', hasKid: true },
    { body: '#fb7185', mane: '#38bdf8', saddle: '#facc15', kidShirt: '#a855f7', hasKid: true },
    { body: '#fef08a', mane: '#f43f5e', saddle: '#2563eb', kidShirt: '#ec4899', hasKid: false },
    { body: '#34d399', mane: '#f59e0b', saddle: '#ec4899', kidShirt: '#f97316', hasKid: true },
  ];

  const poleMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.82, roughness: 0.18 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.78, roughness: 0.25 });

  for (let hIdx = 0; hIdx < 8; hIdx++) {
    const a = (hIdx / 8) * Math.PI * 2;
    const hx = Math.cos(a) * 3.18;
    const hz = Math.sin(a) * 3.18;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.9, 8), poleMat);
    pole.position.set(hx, 2.15, hz);
    carouselGroup.add(pole);

    const cfg = horseConfigs[hIdx];
    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.body, roughness: 0.28, metalness: 0.12 });
    const maneMat = new THREE.MeshStandardMaterial({ color: cfg.mane, roughness: 0.42 });
    const saddleMat = new THREE.MeshStandardMaterial({ color: cfg.saddle, roughness: 0.36 });

    const horseGrp = new THREE.Group();
    const baseY = 1.48 + (hIdx % 2) * 0.22;
    horseGrp.position.set(hx, baseY, hz);
    horseGrp.rotation.y = -a;

    // Barrel torso + rounded chest & hindquarters
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.92, 12), bodyMat);
    torso.rotation.x = Math.PI / 2;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bodyMat);
    chest.position.set(0, 0.03, 0.42);
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bodyMat);
    rump.position.set(0, 0.02, -0.42);

    // Ornate Saddle & colorful blanket
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.44), saddleMat);
    blanket.position.set(0, 0.17, -0.04);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.34), goldTrimMat);
    saddle.position.set(0, 0.28, -0.04);

    // Arched Neck, Sculpted Head, Snout & Ears
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.56, 10), bodyMat);
    neck.position.set(0, 0.35, 0.56);
    neck.rotation.x = 0.55;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.38), bodyMat);
    head.position.set(0, 0.56, 0.78);
    head.rotation.x = 0.36;
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.22, 8), bodyMat);
    snout.rotation.x = Math.PI / 2 + 0.36;
    snout.position.set(0, 0.49, 0.96);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 5), bodyMat);
    earL.position.set(-0.06, 0.7, 0.67);
    const earR = earL.clone();
    earR.position.x = 0.06;

    // Flowing Mane & Tail
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.52, 0.14), maneMat);
    mane.position.set(0, 0.42, 0.47);
    mane.rotation.x = 0.55;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 8), maneMat);
    tail.position.set(0, -0.04, -0.74);
    tail.rotation.x = -0.85;

    // 4 Prancing Legs + Hooves
    const legSpecs: Array<[number, number, number, number]> = [
      [-0.14, -0.28, 0.36, -0.58],
      [0.14, -0.28, 0.36, -0.25],
      [-0.14, -0.32, -0.38, 0.42],
      [0.14, -0.32, -0.38, 0.22],
    ];
    for (const [lx, ly, lz, rx] of legSpecs) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly + 0.14, lz);
      legPivot.rotation.x = rx;
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.46, 6), bodyMat);
      legMesh.position.y = -0.22;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.08, 6), hoofMat);
      hoof.position.y = -0.44;
      legPivot.add(legMesh, hoof);
      horseGrp.add(legPivot);
    }

    horseGrp.add(torso, chest, rump, blanket, saddle, neck, head, snout, earL, earR, mane, tail);

    // Child rider seated on horse holding the brass pole
    let kidAvatar: ArticulatedAvatar | undefined;
    if (cfg.hasKid) {
      kidAvatar = createArticulatedAvatar(
        {
          skinColor: '#eab696',
          hairColor: hIdx % 2 === 0 ? '#1c1917' : '#78350f',
          shirtColor: cfg.kidShirt,
          pantsColor: '#1e3a8a',
          shoeColor: '#f8fafc',
        },
        '#f43f5e'
      );
      kidAvatar.root.scale.setScalar(0.66);
      kidAvatar.setSeatedPose(true);
      kidAvatar.leftArm.rotation.x = -0.95;
      kidAvatar.rightArm.rotation.x = -0.95;
      kidAvatar.root.position.set(0, -0.26, -0.02);
      horseGrp.add(kidAvatar.root);
    }

    carouselGroup.add(horseGrp);
    carouselHorses.push({ group: horseGrp, baseY, phase: hIdx * 0.9, kidAvatar });
  }

  // Parents standing nearby around the carousel watching over their kids
  const carouselParents: ArticulatedAvatar[] = [];
  const parentConfigs = [
    { angle: 0.75, shirt: '#0f766e', hair: '#1c1917' },
    { angle: 2.35, shirt: '#e11d48', hair: '#451a03' },
    { angle: 4.5, shirt: '#2563eb', hair: '#090d16' },
  ];
  parentConfigs.forEach((pc) => {
    const px = -2 + Math.cos(pc.angle) * 5.45;
    const pz = 170 + Math.sin(pc.angle) * 5.45;
    const parentAv = createArticulatedAvatar(
      {
        skinColor: '#eab696',
        hairColor: pc.hair,
        shirtColor: pc.shirt,
        pantsColor: '#334155',
        shoeColor: '#f8fafc',
        handItem: 'phone',
      },
      '#38bdf8'
    );
    parentAv.root.position.set(px, 0.28, pz);
    parentAv.root.rotation.y = Math.atan2(-2 - px, 170 - pz);
    root.add(parentAv.root);
    carouselParents.push(parentAv);
  });
  root.add(carouselGroup);

  // EXPANDED HK ISLAND CIRCULAR ROAD LOOP (Des Voeux Rd Z=198, Queen's Rd Z=228, Mid-Levels Circular Blvd Z=294, West Ring X=-92, East Ring X=136)
  const hkRoadMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.78 });
  const hkKingsRoad = new THREE.Mesh(new THREE.BoxGeometry(88, 0.06, 9), hkRoadMat);
  hkKingsRoad.position.set(96, 0.19, 178);
  const hkDesVoeuxRd = new THREE.Mesh(new THREE.BoxGeometry(240, 0.06, 10), hkRoadMat);
  hkDesVoeuxRd.position.set(22, 0.2, 198);
  const hkQueensRd = new THREE.Mesh(new THREE.BoxGeometry(240, 0.06, 10), hkRoadMat);
  hkQueensRd.position.set(22, 0.2, 228);
  const hkMidLevelsBlvd = new THREE.Mesh(new THREE.BoxGeometry(240, 0.06, 11), hkRoadMat);
  hkMidLevelsBlvd.position.set(22, 0.2, 294);
  const hkIceHouseSt = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, 134), hkRoadMat);
  hkIceHouseSt.position.set(-8, 0.2, 232);
  const hkPedderSt = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, 134), hkRoadMat);
  hkPedderSt.position.set(48, 0.2, 232);
  const hkWestCircular = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 126), hkRoadMat);
  hkWestCircular.position.set(-92, 0.2, 240);
  const hkEastCircular = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 126), hkRoadMat);
  hkEastCircular.position.set(136, 0.2, 240);
  root.add(hkKingsRoad, hkDesVoeuxRd, hkQueensRd, hkMidLevelsBlvd, hkIceHouseSt, hkPedderSt, hkWestCircular, hkEastCircular);

  // Zebra Crosswalks on HK Island Streets (Des Voeux, Queen's Rd, Mid-Levels Blvd)
  for (let zi = -3; zi <= 3; zi++) {
    for (const [cx, cz] of [
      [-8, 191.5],
      [48, 221.5],
      [14, 287.5],
      [130, 198],
    ] as [number, number][]) {
      const zs = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.0), stripeMat);
      zs.rotation.x = -Math.PI / 2;
      zs.position.set(cx + zi * 1.4, 0.24, cz);
      root.add(zs);
    }
  }
  buildTrafficLight(-13, 193, 0);
  buildTrafficLight(53, 223, Math.PI);
  buildTrafficLight(43, 288, 0);
  buildTrafficLight(129, 192, -Math.PI / 2);

  // HK Tramway ("Ding Ding") steel rails along Des Voeux Rd Central
  const tramRailMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });
  for (const rz of [196.8, 199.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(224, 0.04, 0.14), tramRailMat);
    rail.position.set(22, 0.24, rz);
    root.add(rail);
  }
  const createCentralPassengerTram = (
    liveryColor: string,
    upperColor: string,
    titleZh: string,
    titleEn: string,
    startX: number,
    trackZ: number
  ) => {
    const tram = new THREE.Group();
    tram.position.set(startX, 0.24, trackZ);
    const bodyMat = new THREE.MeshStandardMaterial({ color: liveryColor, roughness: 0.38 });
    const creamMat = new THREE.MeshStandardMaterial({ color: upperColor, roughness: 0.42 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });

    // Lower deck chassis + floor + side skirts
    const lowerBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.48, 2.02), bodyMat);
    lowerBase.position.y = 0.36;
    const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.14, 1.92), floorMat);
    upperFloor.position.y = 1.66;
    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 1.98), bodyMat);
    roofMesh.position.y = 3.28;

    // Corner pillars + translucent windows so passengers inside are clearly seen from street & drone views
    for (const px of [-3.25, -1.1, 1.1, 3.25]) {
      for (const pz of [-0.94, 0.94]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.1), bodyMat);
        pillar.position.set(px, 1.88, pz);
        tram.add(pillar);
      }
    }
    const lowerGlass = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.98, 1.88), glassMat);
    lowerGlass.position.y = 1.12;
    const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(6.35, 1.38, 1.86), glassMat);
    upperGlass.position.y = 2.46;

    // Warm interior cabin glow + visible 3D seated & standing commuters on both decks
    const cabinWarmMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fde68a', emissiveIntensity: 0.45 });
    const innerCeiling = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.06, 1.2), cabinWarmMat);
    innerCeiling.position.y = 3.16;

    const shirtColors = ['#ef4444', '#38bdf8', '#f59e0b', '#ec4899', '#10b981', '#a855f7', '#f8fafc', '#2563eb'];
    const skinMat = new THREE.MeshStandardMaterial({ color: '#e8b490', roughness: 0.65 });
    for (let p = 0; p < 10; p++) {
      const deckY = p < 6 ? 1.76 : 0.64;
      const px = p < 6 ? -2.3 + p * 0.92 : -1.9 + (p - 6) * 1.25;
      const pz = p % 2 === 0 ? -0.44 : 0.44;
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColors[p % shirtColors.length], roughness: 0.65 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.24), shirtMat);
      torso.position.set(px, deckY + 0.34, pz);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skinMat);
      head.position.set(px, deckY + 0.68, pz);
      tram.add(torso, head);
    }

    // Destination LED signboards & trolley pole on roof
    const signTex = createBilingualSignTexture(titleZh, titleEn, '#0f172a', '#fde047', '#22c55e', maxAnisotropy);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.42, 1.98),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 0.65 })
    );
    signBoard.position.y = 1.78;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.35, 6), tramRailMat);
    pole.position.set(0, 3.85, 0);
    pole.rotation.z = 0.22;

    const beltBand = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.26, 1.98), creamMat);
    beltBand.position.y = 1.66;

    tram.add(lowerBase, upperFloor, roofMesh, lowerGlass, upperGlass, innerCeiling, signBoard, pole, beltBand);
    root.add(tram);
    return tram;
  };

  const hkTramGroup = createCentralPassengerTram('#15803d', '#fef9c3', '香港電車 · 北角 / 跑馬地', 'CENTRAL → NORTH POINT', 16, 196.8);
  const centralWestTramGroup = createCentralPassengerTram('#1d4ed8', '#fef08a', '香港電車 · 堅尼地城', 'CENTRAL → KENNEDY TOWN', 46, 199.2);

  const hkPierSignTex = createBilingualSignTexture('中環海濱長廊', 'HONG KONG ISLAND · CENTRAL', '#0f172a', '#38bdf8', '#f59e0b', maxAnisotropy);
  const hkPierSign = new THREE.Mesh(
    new THREE.BoxGeometry(13, 2.5, 0.4),
    new THREE.MeshStandardMaterial({ map: hkPierSignTex, emissiveMap: hkPierSignTex, emissive: '#ffffff', emissiveIntensity: 0.5 })
  );
  hkPierSign.position.set(0, 4.3, 160.2);
  root.add(hkPierSign);

  const hkSkyline = new THREE.Group();
  const hkPhotoSources = [
    '/assets/aistudio/hkisla1_6faa3cdd.jpg',
    '/assets/aistudio/hkisla2_ff1c4900.jpg',
    '/assets/aistudio/hkisla4_6f66c64b.webp',
    '/assets/aistudio/hknortpoint_172ae046.jpg',
    '/assets/aistudio/npoint_b9a54cc9.jpg',
  ];
  const skylineColors = ['#1e293b', '#0f172a', '#1e1b4b', '#0c4a6e'];
  for (let i = -9; i <= 10; i++) {
    const h = 34 + ((Math.abs(i * 19) % 8) * 9);
    const w = 11.5 + (Math.abs(i * 5) % 4);
    const d = 12;
    const bx = i * 16.5;
    // Keep HK Island circular streets (West -92, Ice House -8, Pedder 48, East 136) completely clear
    if (Math.abs(bx + 92) < 12.5 || Math.abs(bx - 136) < 12.5 || Math.abs(bx + 8) < 10.5 || Math.abs(bx - 48) < 10.5) {
      continue;
    }
    const bz = 248 + (Math.abs(i) % 3) * 10;
    const baseHex = skylineColors[Math.abs(i) % skylineColors.length];
    const litHex = i % 2 === 0 ? '#fde68a' : '#bae6fd';
    const bTex = createBuildingFacadeTexture(baseHex, litHex, 0.88, maxAnisotropy);
    const bMat = new THREE.MeshStandardMaterial({
      map: bTex,
      emissiveMap: bTex,
      emissive: litHex,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.42,
    });
    const podiumMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.5 });
    const crystalSkin = createCrystalGlassMaterial(i % 2 === 0 ? '#7dd3fc' : '#a5f3fc', '#0ea5e9', 0.18, 0.26);
    crystalMaterials.push(crystalSkin);
    neonMaterials.push(bMat);

    // Multi-tiered Realistic Skyscraper: Podium + Mid Lit Tower + Shimmering Crystal Upper Curtain + Crown
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 2.2, 8.5, d + 1.8), podiumMat);
    podium.position.set(bx, 4.2, bz);
    const towerBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    towerBody.position.set(bx, h / 2 + 4, bz);
    const crystalShell = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h * 0.72, d + 0.16), crystalSkin);
    crystalShell.position.set(bx, h * 0.58, bz);

    // Dynamic nighttime office floor window strips that turn off & back on individually
    for (let fl = 0; fl < 2; fl++) {
      const stripMat = new THREE.MeshStandardMaterial({
        color: '#0f172a',
        emissive: i % 2 === 0 ? '#fde68a' : '#bae6fd',
        emissiveIntensity: 0.04,
        roughness: 0.25,
      });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 2.2, d + 0.2), stripMat);
      strip.position.set(bx, 16 + fl * (h * 0.32), bz);
      hkSkyline.add(strip);
      nightOfficeLights.push({
        mat: stripMat,
        baseEmissive: 0.75,
        isOn: (Math.abs(i) + fl) % 3 !== 0,
        nextToggleAt: 4 + ((Math.abs(i * 7) + fl * 5) % 13),
      });
    }

    // Real photo architectural cladding facing Kowloon/Harbour (-Z) on waterfront tier
    const photoSrc = hkPhotoSources[Math.abs(i) % hkPhotoSources.length];
    const photoMat = createPhotoPanelMaterial(photoSrc, bTex, 0.26, maxAnisotropy, true);
    const photoFace = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, Math.min(28, h * 0.65)), photoMat);
    photoFace.position.set(bx, h * 0.46, bz - d / 2 - 0.12);
    photoFace.rotation.y = Math.PI;

    const bCap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.66, 3.8, d * 0.66), bMat);
    bCap.position.set(bx, h + 5.8, bz);
    const crownRing = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.65, d * 0.72),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: i % 2 === 0 ? '#38bdf8' : '#f59e0b', emissiveIntensity: 0.62 })
    );
    crownRing.position.set(bx, h + 7.6, bz);
    hkSkyline.add(podium, towerBody, crystalShell, photoFace, bCap, crownRing);
  }

  // Iconic Two IFC Flagship Spire (X = 12, Z = 252) with Shimmering Crystal Curtain Wall
  const ifcMat = createCrystalGlassMaterial('#bae6fd', '#38bdf8', 0.32, 0.42);
  crystalMaterials.push(ifcMat);
  const ifcLitTex = createBuildingFacadeTexture('#0c4a6e', '#e0f2fe', 0.85, maxAnisotropy);
  const ifcCoreMat = new THREE.MeshStandardMaterial({
    map: ifcLitTex,
    emissiveMap: ifcLitTex,
    emissive: '#38bdf8',
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.7,
  });
  neonMaterials.push(ifcCoreMat);

  const ifcTier1 = new THREE.Mesh(new THREE.BoxGeometry(14.5, 76, 14.5), ifcCoreMat);
  ifcTier1.position.set(12, 38, 252);
  const ifcSkin = new THREE.Mesh(new THREE.BoxGeometry(14.8, 76, 14.8), ifcMat);
  ifcSkin.position.set(12, 38, 252);
  const ifcTier2 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 22, 11.5), ifcCoreMat);
  ifcTier2.position.set(12, 86, 252);
  const ifcCrown = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 11, 4), ifcMat);
  ifcCrown.position.set(12, 102, 252);
  ifcCrown.rotation.y = Math.PI / 4;
  const ifcBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.0 })
  );
  ifcBeacon.position.set(12, 108, 252);
  hkSkyline.add(ifcTier1, ifcSkin, ifcTier2, ifcCrown, ifcBeacon);

  // Iconic Bank of China Tower (中銀大廈) — Stepped I.M. Pei Prisms + Crystal Glint + Animated Symphony of Lights X-Bracing
  const bocGroup = new THREE.Group();
  bocGroup.position.set(44, 0, 256);
  const bocGlassMat = createCrystalGlassMaterial('#0284c7', '#0ea5e9', 0.28, 0.48);
  crystalMaterials.push(bocGlassMat);
  const bocCoreTex = createBuildingFacadeTexture('#082f49', '#bae6fd', 0.85, maxAnisotropy);
  const bocCoreMat = new THREE.MeshStandardMaterial({
    map: bocCoreTex,
    emissiveMap: bocCoreTex,
    emissive: '#0ea5e9',
    emissiveIntensity: 0.35,
    metalness: 0.78,
    roughness: 0.16,
  });
  const bocTrussMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    metalness: 0.88,
    roughness: 0.18,
    emissive: '#38bdf8',
    emissiveIntensity: 0.75,
  });
  const bocTrussAccentMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    metalness: 0.88,
    roughness: 0.18,
    emissive: '#ec4899',
    emissiveIntensity: 0.75,
  });
  neonMaterials.push(bocCoreMat);

  const bocTiers: Array<{ x: number; z: number; h: number }> = [
    { x: -3.2, z: -3.2, h: 48 },
    { x: 3.2, z: -3.2, h: 66 },
    { x: -3.2, z: 3.2, h: 82 },
    { x: 3.2, z: 3.2, h: 98 },
  ];
  for (const t of bocTiers) {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.2, t.h, 6.2), bocCoreMat);
    shaft.position.set(t.x, t.h / 2, t.z);
    const skin = new THREE.Mesh(new THREE.BoxGeometry(6.36, t.h, 6.36), bocGlassMat);
    skin.position.set(t.x, t.h / 2, t.z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.35, 8.5, 4), bocGlassMat);
    cap.position.set(t.x, t.h + 4.2, t.z);
    cap.rotation.y = Math.PI / 4;
    bocGroup.add(shaft, skin, cap);
  }
  for (let level = 0; level < 4; level++) {
    const ly = 14 + level * 21;
    const matUse = level % 2 === 0 ? bocTrussMat : bocTrussAccentMat;
    for (const faceZ of [-6.45, 6.45]) {
      const beamA = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.62, 0.55), matUse);
      beamA.position.set(0, ly, faceZ);
      beamA.rotation.z = 0.72;
      const beamB = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.62, 0.55), matUse);
      beamB.position.set(0, ly, faceZ);
      beamB.rotation.z = -0.72;
      const hBrace = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.52, 0.5), matUse);
      hBrace.position.set(0, ly - 9, faceZ);
      bocGroup.add(beamA, beamB, hBrace);
    }
  }
  for (const sx of [1.8, 4.6]) {
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.35, 18, 8), bocTrussMat);
    spire.position.set(sx, 108, 3.2);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.2 })
    );
    tip.position.set(sx, 117.5, 3.2);
    bocGroup.add(spire, tip);
  }
  hkSkyline.add(bocGroup);

  // Central Plaza (Gold-clad Triangular Tower at X = 74, Z = 258)
  const cpTex = createBuildingFacadeTexture('#78350f', '#fde047', 0.88, maxAnisotropy);
  const cpMat = new THREE.MeshStandardMaterial({
    map: cpTex,
    emissiveMap: cpTex,
    color: '#fbbf24',
    metalness: 0.72,
    roughness: 0.24,
    emissive: '#f59e0b',
    emissiveIntensity: 0.35,
  });
  const cpTower = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.6, 86, 3), cpMat);
  cpTower.position.set(74, 43, 258);
  const cpSpire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 16, 3), cpMat);
  cpSpire.position.set(74, 94, 258);
  const cpMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 14, 8), bocTrussMat);
  cpMast.position.set(74, 106, 258);
  hkSkyline.add(cpTower, cpSpire, cpMast);
  neonMaterials.push(cpMat);

  // Iconic Jardine House & Exchange Square at Central (Z = 250..254)
  const jardineTex = createCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 8; col++) {
        ctx.fillStyle = (row + col) % 3 === 0 ? '#fde68a' : '#0f172a';
        ctx.beginPath();
        ctx.arc(20 + col * 30, 18 + row * 27, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { maxAnisotropy });
  const jardineMat = new THREE.MeshStandardMaterial({
    map: jardineTex,
    emissiveMap: jardineTex,
    emissive: '#fef3c7',
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.35,
  });
  const jardineTower = new THREE.Mesh(new THREE.BoxGeometry(14, 72, 11), jardineMat);
  jardineTower.position.set(-16, 36, 250);
  const exchangeSqA = new THREE.Mesh(new THREE.BoxGeometry(12, 68, 12), ifcCoreMat);
  exchangeSqA.position.set(28, 34, 254);
  hkSkyline.add(jardineTower, exchangeSqA);
  neonMaterials.push(jardineMat);

  // Hong Kong Convention & Exhibition Centre (Curved Wing Roof shifted west of bridge landing)
  const hkcecWing = new THREE.Mesh(
    new THREE.SphereGeometry(15, 24, 12, 0, Math.PI, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.72, roughness: 0.25, emissive: '#1e3a8a', emissiveIntensity: 0.25 })
  );
  hkcecWing.scale.set(1.15, 0.55, 0.72);
  hkcecWing.position.set(104, 3.5, 178);
  hkSkyline.add(hkcecWing);

  // Additional Admiralty / Mid-Levels Real HK Towers Behind Wheel & Queen's Rd (Z = 316..342)
  const extraHkTowers: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    base: string;
    lit: string;
    photo: string;
  }> = [
    { x: -66, z: 320, w: 16, d: 14, h: 64, base: '#1e293b', lit: '#fde68a', photo: '/assets/aistudio/hkisla1_6faa3cdd.jpg' },
    { x: -34, z: 324, w: 18, d: 14, h: 78, base: '#0c4a6e', lit: '#bae6fd', photo: '/assets/aistudio/hkisla2_ff1c4900.jpg' }, // HSBC / Central Hub
    { x: 0, z: 326, w: 16, d: 14, h: 88, base: '#1e1b4b', lit: '#e0f2fe', photo: '/assets/aistudio/hkisla4_6f66c64b.webp' }, // Cheung Kong Center
    { x: 34, z: 322, w: 14, d: 14, h: 70, base: '#0f172a', lit: '#fde047', photo: '/assets/aistudio/offices_9c788f6d.webp' }, // Lippo Centre Twin
    { x: 72, z: 324, w: 15, d: 14, h: 82, base: '#312e81', lit: '#bae6fd', photo: '/assets/aistudio/hknortpoint_172ae046.jpg' }, // Hopewell / Wan Chai
    { x: 108, z: 322, w: 16, d: 14, h: 68, base: '#1e293b', lit: '#fde68a', photo: '/assets/aistudio/npoint_b9a54cc9.jpg' }, // Quarry Bay / Island East
  ];
  extraHkTowers.forEach((et, ei) => {
    const tTex = createBuildingFacadeTexture(et.base, et.lit, 0.88, maxAnisotropy);
    const tMat = new THREE.MeshStandardMaterial({
      map: tTex,
      emissiveMap: tTex,
      emissive: et.lit,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.46,
    });
    const tCrystal = createCrystalGlassMaterial('#7dd3fc', '#0ea5e9', 0.2, 0.28);
    crystalMaterials.push(tCrystal);
    neonMaterials.push(tMat);
    const body = new THREE.Mesh(new THREE.BoxGeometry(et.w, et.h, et.d), tMat);
    body.position.set(et.x, et.h / 2, et.z);
    const skin = new THREE.Mesh(new THREE.BoxGeometry(et.w + 0.16, et.h * 0.78, et.d + 0.16), tCrystal);
    skin.position.set(et.x, et.h * 0.56, et.z);
    const pMat = createPhotoPanelMaterial(et.photo, tTex, 0.26, maxAnisotropy, true);
    const pFace = new THREE.Mesh(new THREE.PlaneGeometry(et.w * 0.9, Math.min(30, et.h * 0.62)), pMat);
    pFace.position.set(et.x, et.h * 0.45, et.z - et.d / 2 - 0.12);
    pFace.rotation.y = Math.PI;
    const roofBeacon = new THREE.Mesh(
      new THREE.BoxGeometry(et.w * 0.65, 1.2, et.d * 0.65),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: ei % 2 === 0 ? '#38bdf8' : '#f59e0b', emissiveIntensity: 0.65 })
    );
    roofBeacon.position.set(et.x, et.h + 0.6, et.z);
    hkSkyline.add(body, skin, pFace, roofBeacon);
    colliders.push({
      minX: et.x - et.w / 2,
      maxX: et.x + et.w / 2,
      minZ: et.z - et.d / 2,
      maxZ: et.z + et.d / 2,
      minY: 0,
      maxY: et.h,
    });
  });

  // Victoria Peak (太平山) mountain backdrop pushed further back behind expanded Mid-Levels (Z = 398..405)
  const peakMat = new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.92 });
  const peakMain = new THREE.Mesh(new THREE.ConeGeometry(118, 92, 7), peakMat);
  peakMain.position.set(-8, 42, 405);
  const peakWest = new THREE.Mesh(new THREE.ConeGeometry(92, 72, 7), peakMat);
  peakWest.position.set(-98, 34, 398);
  const peakEast = new THREE.Mesh(new THREE.ConeGeometry(96, 76, 7), peakMat);
  peakEast.position.set(92, 36, 400);
  const peakTower = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 5.2, 8.0, 8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#fde047', emissiveIntensity: 0.45 })
  );
  peakTower.position.set(-8, 90, 405);
  hkSkyline.add(peakMain, peakWest, peakEast, peakTower);
  root.add(hkSkyline);

  // DETAILED HONG KONG OBSERVATION WHEEL (NORIA) ON HK ISLAND WATERFRONT (X = -22, Z = 174) WITH GOLD VIP LANE, DYNAMIC QUEUE (3/5/8/15) & RIDABLE UPRIGHT CABINS
  const wheelStand = new THREE.Group();
  wheelStand.position.set(-22, 0, 174);
  const legMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.7, roughness: 0.22 });

  const wheelPlatform = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 10), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  wheelPlatform.position.set(0, 0.6, 0);
  const wheelCanopy = new THREE.Mesh(new THREE.BoxGeometry(13, 0.35, 6), new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#0284c7', emissiveIntensity: 0.4 }));
  wheelCanopy.position.set(0, 4.4, -3.5);
  const wheelSignTex = createBilingualSignTexture('香港摩天輪 · GOLD VIP', 'HK OBSERVATION WHEEL · EXPRESS', '#090d16', '#fde047', '#38bdf8', maxAnisotropy);
  const wheelSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 1.4, 0.3),
    new THREE.MeshStandardMaterial({ map: wheelSignTex, emissiveMap: wheelSignTex, emissive: '#ffffff', emissiveIntensity: 0.68 })
  );
  wheelSign.position.set(0, 5.4, -3.5);
  wheelStand.add(wheelPlatform, wheelCanopy, wheelSign);

  // Gold VIP Express Carpet & Stanchion Barriers (right aisle: X = +2.8 local = -19.2 world; General Queue: X = -2.4 local = -24.4 world)
  const vipCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.06, 7.2),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.45, roughness: 0.45 })
  );
  vipCarpet.position.set(3.0, 1.22, -4.6);
  const vipArchTex = createBilingualSignTexture('GOLD VIP 通行道', 'SKIP QUEUE · BOARD NOW', '#451a03', '#fef08a', '#fbbf24', maxAnisotropy);
  const vipArchSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.8, 0.16),
    new THREE.MeshStandardMaterial({ map: vipArchTex, emissiveMap: vipArchTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  vipArchSign.position.set(3.0, 3.25, -6.2);
  wheelStand.add(vipCarpet, vipArchSign);

  const vipPostMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.5 });
  for (const px of [1.95, 4.05]) {
    for (const pz of [-2.4, -4.6, -6.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.05, 8), vipPostMat);
      post.position.set(px, 1.72, pz);
      wheelStand.add(post);
    }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.4, 6), ropeMat);
    rope.rotation.x = Math.PI / 2;
    rope.position.set(px, 2.08, -4.6);
    wheelStand.add(rope);
  }

  for (const [lx, lz, rz] of [
    [-5.2, 2.8, -0.22],
    [5.2, 2.8, 0.22],
    [-5.2, -2.8, -0.22],
    [5.2, -2.8, 0.22],
  ] as [number, number, number][]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 24, 10), legMat);
    leg.position.set(lx, 11.4, lz);
    leg.rotation.z = rz;
    wheelStand.add(leg);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7.2, 16), legMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(0, 21.8, 0);
  wheelStand.add(axle);

  const observationWheel = new THREE.Group();
  observationWheel.position.set(0, 21.8, 0);
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    emissive: '#38bdf8',
    emissiveIntensity: 1.0,
    metalness: 0.78,
  });
  const innerRimMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    emissive: '#ec4899',
    emissiveIntensity: 0.85,
    metalness: 0.65,
  });

  for (const rz of [-1.2, 1.2]) {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(16.2, 0.45, 10, 44), rimMat);
    outerRim.position.z = rz;
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.28, 8, 36), innerRimMat);
    innerRim.position.z = rz;
    observationWheel.add(outerRim, innerRim);
  }

  const cabinShellMat = new THREE.MeshPhysicalMaterial({ color: '#f8fafc', roughness: 0.16, metalness: 0.3, clearcoat: 0.8 });
  const vipShellMat = new THREE.MeshPhysicalMaterial({ color: '#f59e0b', emissive: '#92400e', emissiveIntensity: 0.35, roughness: 0.14, metalness: 0.75, clearcoat: 0.9 });
  const cabinGlowMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.4,
  });
  const cabinBenchMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const vipBenchMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.5 });

  const noriaCabinPivots: THREE.Group[] = [];
  const vipCabinIndex = 12; // Bottom boarding arc -PI/2
  let vipCabinPivot!: THREE.Group;
  const wheelRiderShirts = ['#ef4444', '#38bdf8', '#22c55e', '#f472b6', '#f59e0b', '#a855f7'];

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const rz of [-1.1, 1.1]) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 32.4, 6), legMat);
      spoke.rotation.z = a;
      spoke.position.z = rz;
      observationWheel.add(spoke);
    }
    const gx = Math.cos(a) * 16.2;
    const gy = Math.sin(a) * 16.2;
    const isVipCabin = i === vipCabinIndex;

    const cabinPivot = new THREE.Group();
    cabinPivot.position.set(gx, gy, 0);

    const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 2.35), isVipCabin ? vipPostMat : legMat);
    hanger.position.set(0, 0.75, 0);
    const podRoof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 2.08), isVipCabin ? vipShellMat : cabinShellMat);
    podRoof.position.set(0, 0.78, 0);
    const podFloor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 2.08), isVipCabin ? vipShellMat : cabinShellMat);
    podFloor.position.set(0, -0.88, 0);
    const podGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.48, 1.96), cabinGlowMat);
    podGlass.position.set(0, -0.05, 0);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 0.56), isVipCabin ? vipBenchMat : cabinBenchMat);
    bench.position.set(0, -0.58, -0.45);
    cabinPivot.add(hanger, podRoof, podFloor, podGlass, bench);

    // Pre-seated passengers in general gondolas while Gold VIP cabin remains reserved & empty for the player!
    if (!isVipCabin && (i % 2 === 0 || i === 3 || i === 7 || i === 11)) {
      const seatedGuest = createArticulatedAvatar(
        {
          skinColor: '#eab696',
          hairColor: i % 3 === 0 ? '#78350f' : '#1c1917',
          shirtColor: wheelRiderShirts[i % wheelRiderShirts.length],
          pantsColor: '#1e293b',
          shoeColor: '#f8fafc',
        },
        '#38bdf8'
      );
      seatedGuest.root.scale.setScalar(0.72);
      seatedGuest.setSeatedPose(true);
      seatedGuest.root.position.set(0.28, -0.88, -0.35);
      cabinPivot.add(seatedGuest.root);

      if (i % 4 === 0) {
        const companionGuest = createArticulatedAvatar(
          {
            skinColor: '#f1c7a7',
            hairColor: '#090d16',
            shirtColor: wheelRiderShirts[(i + 2) % wheelRiderShirts.length],
            pantsColor: '#334155',
            shoeColor: '#f8fafc',
          },
          '#f59e0b'
        );
        companionGuest.root.scale.setScalar(0.72);
        companionGuest.setSeatedPose(true);
        companionGuest.root.position.set(-0.34, -0.88, -0.35);
        cabinPivot.add(companionGuest.root);
      }
    }

    if (isVipCabin) {
      vipCabinPivot = cabinPivot;
    }
    observationWheel.add(cabinPivot);
    noriaCabinPivots.push(cabinPivot);
  }
  wheelStand.add(observationWheel);
  root.add(wheelStand);

  // 15 Articulated General Queue Visitors outside the Observation Wheel (dynamically 3, 5, 8 or 15 by time of day)
  const wheelQueueAvatars: ArticulatedAvatar[] = [];
  for (let qi = 0; qi < 15; qi++) {
    const qAv = createArticulatedAvatar(
      {
        skinColor: qi % 2 === 0 ? '#eab696' : '#f1c7a7',
        hairColor: qi % 3 === 0 ? '#78350f' : '#1c1917',
        shirtColor: wheelRiderShirts[qi % wheelRiderShirts.length],
        pantsColor: qi % 2 === 0 ? '#0f172a' : '#334155',
        shoeColor: '#f8fafc',
        handItem: qi % 4 === 0 ? 'phone' : 'none',
      },
      '#38bdf8'
    );
    const col = qi % 2;
    const row = Math.floor(qi / 2);
    qAv.root.position.set(-24.8 + col * 0.85 + (row % 2) * 0.12, 0.2, 168.4 - row * 1.15);
    qAv.root.rotation.y = 0;
    root.add(qAv.root);
    wheelQueueAvatars.push(qAv);
  }

  const noria: NoriaRig = {
    cabinPivots: noriaCabinPivots,
    vipCabinPivot,
    vipSeatLocal: new THREE.Vector3(0, -0.88, -0.38),
    queueAvatars: wheelQueueAvatars,
    activeQueueCount: 5,
  };

  // 1C. 3 COMMERCIAL PASSENGER AIRPLANES OVER HONG KONG SKY
  const fuselageMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.4, roughness: 0.25 });
  const wingMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.55, roughness: 0.3 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.35 }); // Cathay-inspired HK emerald tail

  const planeConfigs = [
    { cx: -10, cz: 72, rx: 145, rz: 95, alt: 82, speed: 0.14, phase: 0.4 },
    { cx: 12, cz: 45, rx: 170, rz: 120, alt: 94, speed: -0.11, phase: 2.3 },
    { cx: -35, cz: 90, rx: 155, rz: 105, alt: 106, speed: 0.095, phase: 4.1 },
  ];
  planeConfigs.forEach((pc) => {
    const pg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 13.5, 14), fuselageMat);
    body.rotation.x = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 12), fuselageMat);
    nose.scale.set(1, 1, 1.6);
    nose.position.z = 6.9;
    const cockpit = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.45, 0.9),
      new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.4 })
    );
    cockpit.position.set(0, 0.42, 6.2);

    const wingL = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 2.2), wingMat);
    wingL.position.set(-4.0, -0.1, 0.6);
    wingL.rotation.y = 0.25;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 2.2), wingMat);
    wingR.position.set(4.0, -0.1, 0.6);
    wingR.rotation.y = -0.25;

    const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.8, 10), wingMat);
    engL.rotation.x = Math.PI / 2;
    engL.position.set(-3.2, -0.55, 0.8);
    const engR = engL.clone();
    engR.position.x = 3.2;

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 2.1), tailMat);
    tailFin.position.set(0, 1.45, -5.6);
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.1), tailMat);
    hStab.position.set(0, 0.25, -6.0);

    const navRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.0 })
    );
    navRed.position.set(-7.3, -0.05, -0.2);
    const navGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 2.0 })
    );
    navGreen.position.set(7.3, -0.05, -0.2);
    const strobeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.0 });
    const tailStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), strobeMat);
    tailStrobe.position.set(0, 2.8, -6.1);

    pg.add(body, nose, cockpit, wingL, wingR, engL, engR, tailFin, hStab, navRed, navGreen, tailStrobe);
    root.add(pg);
    airplanes.push({
      group: pg,
      centerX: pc.cx,
      centerZ: pc.cz,
      radiusX: pc.rx,
      radiusZ: pc.rz,
      altitude: pc.alt,
      speed: pc.speed,
      phase: pc.phase,
      strobeMat,
    });
  });

  // 1D. VICTORIA HARBOUR 3D FIREWORKS SYSTEM
  const fireworkGroup = new THREE.Group();
  root.add(fireworkGroup);
  const SPARKS_PER_SHELL = 88;
  const SHELL_PALETTE = ['#fbbf24', '#38bdf8', '#f43f5e', '#34d399', '#e879f9', '#fb923c'];
  const fireworkSlots: Array<{
    shell: FireworkShell;
    points: THREE.Points;
    posAttr: THREE.BufferAttribute;
    mat: THREE.PointsMaterial;
  }> = [];

  for (let s = 0; s < 4; s++) {
    const positions = new Float32Array(SPARKS_PER_SHELL * 3);
    const velocities = new Float32Array(SPARKS_PER_SHELL * 3);
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    const mat = new THREE.PointsMaterial({
      color: SHELL_PALETTE[s % SHELL_PALETTE.length],
      size: 1.55,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.visible = false;
    points.frustumCulled = false;
    fireworkGroup.add(points);

    fireworkSlots.push({
      shell: {
        active: false,
        phase: 'rising',
        age: 0,
        maxAge: 2.2,
        originX: 0,
        originY: 2,
        originZ: 105,
        burstY: 46,
        color: new THREE.Color(SHELL_PALETTE[s % SHELL_PALETTE.length]),
        velocities,
      },
      points,
      posAttr,
      mat,
    });
  }

  const triggerSlotShell = (slot: (typeof fireworkSlots)[0], immediateBurst = false) => {
    const sh = slot.shell;
    sh.active = true;
    sh.phase = immediateBurst ? 'burst' : 'rising';
    sh.age = 0;
    sh.maxAge = immediateBurst ? 2.1 : 1.0 + Math.random() * 0.4;
    sh.originX = -65 + Math.random() * 130;
    sh.originZ = 88 + Math.random() * 52;
    sh.burstY = 38 + Math.random() * 28;
    sh.originY = immediateBurst ? sh.burstY : 2;
    const hex = SHELL_PALETTE[Math.floor(Math.random() * SHELL_PALETTE.length)];
    sh.color.set(hex);
    slot.mat.color.copy(sh.color);
    slot.points.visible = true;

    const arr = slot.posAttr.array as Float32Array;
    for (let i = 0; i < SPARKS_PER_SHELL; i++) {
      arr[i * 3] = sh.originX;
      arr[i * 3 + 1] = sh.originY;
      arr[i * 3 + 2] = sh.originZ;
      if (immediateBurst) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 8 + Math.random() * 14;
        sh.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
        sh.velocities[i * 3 + 1] = Math.cos(phi) * spd;
        sh.velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
      }
    }
    slot.posAttr.needsUpdate = true;
  };

  let fwSpawnCooldown = 0;
  const fireworks: FireworkSystem = {
    group: fireworkGroup,
    launchBurstNow(onBurst) {
      fireworkSlots.forEach((slot, idx) => {
        if (!slot.shell.active || idx < 2) {
          triggerSlotShell(slot, true);
        }
      });
      onBurst?.();
    },
    update(dt, activeShow, onBurst) {
      if (activeShow) {
        fwSpawnCooldown -= dt;
        if (fwSpawnCooldown <= 0) {
          const freeSlot = fireworkSlots.find((sl) => !sl.shell.active);
          if (freeSlot) {
            triggerSlotShell(freeSlot, false);
            fwSpawnCooldown = 0.55 + Math.random() * 0.75;
          }
        }
      }

      for (const slot of fireworkSlots) {
        const sh = slot.shell;
        if (!sh.active) continue;
        sh.age += dt;
        const arr = slot.posAttr.array as Float32Array;

        if (sh.phase === 'rising') {
          const p = Math.min(1, sh.age / sh.maxAge);
          const curY = THREE.MathUtils.lerp(2, sh.burstY, 1 - (1 - p) * (1 - p));
          for (let i = 0; i < SPARKS_PER_SHELL; i++) {
            arr[i * 3] = sh.originX + (Math.random() - 0.5) * 0.45;
            arr[i * 3 + 1] = curY - (i % 6) * 0.55;
            arr[i * 3 + 2] = sh.originZ + (Math.random() - 0.5) * 0.45;
          }
          slot.mat.opacity = 0.95;
          slot.posAttr.needsUpdate = true;
          if (p >= 1) {
            sh.phase = 'burst';
            sh.age = 0;
            sh.maxAge = 2.1;
            onBurst?.();
            for (let i = 0; i < SPARKS_PER_SHELL; i++) {
              arr[i * 3] = sh.originX;
              arr[i * 3 + 1] = sh.burstY;
              arr[i * 3 + 2] = sh.originZ;
              const theta = Math.random() * Math.PI * 2;
              const phi = Math.acos(2 * Math.random() - 1);
              const spd = 9 + Math.random() * 14;
              sh.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
              sh.velocities[i * 3 + 1] = Math.cos(phi) * spd;
              sh.velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
            }
          }
        } else {
          const p = Math.min(1, sh.age / sh.maxAge);
          for (let i = 0; i < SPARKS_PER_SHELL; i++) {
            sh.velocities[i * 3] *= 1 - dt * 0.65;
            sh.velocities[i * 3 + 1] = sh.velocities[i * 3 + 1] * (1 - dt * 0.55) - 6.8 * dt;
            sh.velocities[i * 3 + 2] *= 1 - dt * 0.65;
            arr[i * 3] += sh.velocities[i * 3] * dt;
            arr[i * 3 + 1] += sh.velocities[i * 3 + 1] * dt;
            arr[i * 3 + 2] += sh.velocities[i * 3 + 2] * dt;
          }
          slot.mat.opacity = Math.max(0, 1 - p * p);
          slot.posAttr.needsUpdate = true;
          if (p >= 1) {
            sh.active = false;
            slot.points.visible = false;
          }
        }
      }
    },
  };

  // 2. FULL LOOPING CITY BLOCK STREETS (Salisbury, Peking, Mody, Nathan, Canton, Chatham, King's North Point)

  // East-West Avenues in TST (Salisbury extended East to Bridge approach X=148)
  const salisburyRoad = new THREE.Mesh(new THREE.BoxGeometry(320, 0.04, 13), asphaltMat);
  salisburyRoad.position.set(-5, 0.01, 10.5);
  salisburyRoad.receiveShadow = true;

  const pekingRoad = new THREE.Mesh(new THREE.BoxGeometry(310, 0.045, 11), asphaltMat);
  pekingRoad.position.set(-10, 0.012, -45.5);
  pekingRoad.receiveShadow = true;

  const modyRoad = new THREE.Mesh(new THREE.BoxGeometry(310, 0.045, 11), asphaltMat);
  modyRoad.position.set(-10, 0.012, -88);
  modyRoad.receiveShadow = true;

  const haiphongRoad = new THREE.Mesh(new THREE.BoxGeometry(310, 0.045, 11), asphaltMat);
  haiphongRoad.position.set(-10, 0.012, -126);
  haiphongRoad.receiveShadow = true;

  const austinRoad = new THREE.Mesh(new THREE.BoxGeometry(310, 0.045, 11), asphaltMat);
  austinRoad.position.set(-10, 0.012, -164);
  austinRoad.receiveShadow = true;
  root.add(salisburyRoad, pekingRoad, modyRoad, haiphongRoad, austinRoad);

  // North-South Looping Block Streets extended North to Austin Rd (Z: -170..17 => length 187, center Z = -76.5)
  const nathanRoad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.05, 187), asphaltMat);
  nathanRoad.position.set(0, 0.015, -76.5);
  nathanRoad.receiveShadow = true;

  const cantonRoad = new THREE.Mesh(new THREE.BoxGeometry(11, 0.05, 187), asphaltMat);
  cantonRoad.position.set(-92, 0.015, -76.5);
  cantonRoad.receiveShadow = true;

  const chathamRoad = new THREE.Mesh(new THREE.BoxGeometry(11, 0.05, 187), asphaltMat);
  chathamRoad.position.set(88, 0.015, -76.5);
  chathamRoad.receiveShadow = true;

  const northPointLoop = new THREE.Mesh(new THREE.BoxGeometry(10, 0.05, 187), asphaltMat);
  northPointLoop.position.set(-144, 0.015, -76.5);
  northPointLoop.receiveShadow = true;
  root.add(nathanRoad, cantonRoad, chathamRoad, northPointLoop);

  // Crosswalk Zebras across Salisbury, Nathan, Canton & Haiphong
  for (let i = -3; i <= 3; i++) {
    const zStripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), stripeMat);
    zStripe.rotation.x = -Math.PI / 2;
    zStripe.position.set(i * 2.2, 0.048, 5.5);
    root.add(zStripe);

    const npStripe = zStripe.clone();
    npStripe.position.set(-121 + i * 1.4, 0.048, 3.2);
    root.add(npStripe);

    const hpStripe = zStripe.clone();
    hpStripe.position.set(i * 2.2, 0.048, -126);
    root.add(hpStripe);
  }

  // Functional Traffic Lights at Key Block Intersections
  buildTrafficLight(-10.5, 3.5, 0);
  buildTrafficLight(10.5, 17.5, Math.PI);
  buildTrafficLight(-86, 3.5, 0);
  buildTrafficLight(82, 3.5, 0);

  // Sidewalks for All City Blocks (with Cutouts for TST MTR Stairwell + Expanded North Haiphong/Austin Blocks!)
  const eastSidewalkFront = new THREE.Mesh(new THREE.BoxGeometry(74, 0.14, 43), sidewalkMat);
  eastSidewalkFront.position.set(45, -0.05, -18.5);
  eastSidewalkFront.receiveShadow = true;
  const eastSidewalkBack = new THREE.Mesh(new THREE.BoxGeometry(74, 0.14, 32), sidewalkMat);
  eastSidewalkBack.position.set(45, -0.05, -67);
  eastSidewalkBack.receiveShadow = true;
  root.add(eastSidewalkFront, eastSidewalkBack);

  const westFrontWalk = new THREE.Mesh(new THREE.BoxGeometry(78, 0.14, 12), sidewalkMat);
  westFrontWalk.position.set(-47, -0.05, -2);
  const westLeftWalk = new THREE.Mesh(new THREE.BoxGeometry(56, 0.14, 74), sidewalkMat);
  westLeftWalk.position.set(-58, -0.05, -45);
  const westRightWalk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 74), sidewalkMat);
  westRightWalk.position.set(-15, -0.05, -45);
  const westMidWalk = new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 62), sidewalkMat);
  westMidWalk.position.set(-26, -0.05, -51);
  root.add(westFrontWalk, westLeftWalk, westRightWalk, westMidWalk);

  const npFullWalk = new THREE.Mesh(new THREE.BoxGeometry(42, 0.14, 155), sidewalkMat);
  npFullWalk.position.set(-119, -0.05, -77);
  root.add(npFullWalk);

  // New North Block Sidewalks (Haiphong Block Z:-120..-94 & Austin Block Z:-158..-132)
  for (const bz of [-107, -145]) {
    const swWest = new THREE.Mesh(new THREE.BoxGeometry(78, 0.14, 27), sidewalkMat);
    swWest.position.set(-47, -0.05, bz);
    const swEast = new THREE.Mesh(new THREE.BoxGeometry(74, 0.14, 27), sidewalkMat);
    swEast.position.set(45, -0.05, bz);
    root.add(swWest, swEast);
  }

  // Helper to attach live dynamic CanvasTexture LED Arrival Screen to Bus Stops & Terminus Bays
  const createBusStopLedDisplay = (
    id: string,
    line: string,
    stopName: string,
    bayIndex: number,
    worldX: number,
    worldZ: number
  ): { mesh: THREE.Mesh; screen: BusStopLedScreen } => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 42px monospace';
    ctx.fillText(`九巴 ${line} · ${stopName}`, 20, 74);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('NEXT BUS · 00:45', 20, 140);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    const ledMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: '#ffffff',
      emissiveIntensity: 0.92,
      roughness: 0.25,
    });
    neonMaterials.push(ledMat);

    const screen: BusStopLedScreen = { id, line, stopName, bayIndex, x: worldX, z: worldZ, canvas, ctx, tex };
    busStopScreens.push(screen);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.92, 0.16), ledMat);
    return { mesh, screen };
  };

  const stopBenchWoodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.7 });
  const stopBenchFrameMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
  const queueShirts = ['#2563eb', '#e11d48', '#059669', '#f59e0b', '#0ea5e9', '#a855f7', '#10b981'];

  // Marked KMB Street Bus Stop Shelters with Real-Time LED Arrival Screens + Static Seated & Queued Riders
  const buildStreetBusStop = (
    id: string,
    line: string,
    sx: number,
    sz: number,
    titleZh: string,
    titleEn: string,
    rotY = 0
  ) => {
    const bs = new THREE.Group();
    bs.position.set(sx, 0, sz);
    bs.rotation.y = rotY;
    const sRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 2.2), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 }));
    sRoof.position.y = 2.85;
    const sBack = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 2.5, 0.12),
      new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42 })
    );
    sBack.position.set(0, 1.35, -0.92);

    // Waiting Bench inside shelter
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.56), stopBenchWoodMat);
    benchSeat.position.set(-1.1, 0.48, -0.45);
    const benchLegL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.48), stopBenchFrameMat);
    benchLegL.position.set(-2.2, 0.23, -0.45);
    const benchLegR = benchLegL.clone();
    benchLegR.position.x = 0.0;

    // Live LED Next-Bus Arrival Screen built into the shelter fascia
    const { mesh: ledBoard } = createBusStopLedDisplay(id, line, titleEn, -1, sx, sz);
    ledBoard.position.set(0, 2.42, 0.92);

    const sTex = createBilingualSignTexture(titleZh, titleEn, '#991b1b', '#fef08a', '#f8fafc', maxAnisotropy);
    const sSign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.12), new THREE.MeshStandardMaterial({ map: sTex }));
    sSign.position.set(3.25, 2.2, 0);
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), railMat);
    sPost.position.set(3.25, 1.3, 0);
    bs.add(sRoof, sBack, benchSeat, benchLegL, benchLegR, ledBoard, sSign, sPost);
    root.add(bs);

    // Static seated commuters on the stop bench + static queued commuters in neat line
    const riders: Array<{ avatar: ArticulatedAvatar; seated: boolean }> = [];
    const localOffsets: Array<{ lx: number; lz: number; seated: boolean }> = [
      { lx: -1.65, lz: -0.42, seated: true },
      { lx: -0.6, lz: -0.42, seated: true },
      { lx: 1.0, lz: 0.2, seated: false },
      { lx: 1.85, lz: 0.2, seated: false },
      { lx: 2.65, lz: 0.2, seated: false },
    ];
    localOffsets.forEach((lo, rIdx) => {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const wx = sx + lo.lx * cosR + lo.lz * sinR;
      const wz = sz - lo.lx * sinR + lo.lz * cosR;
      const pax = createArticulatedAvatar({
        skinColor: rIdx % 2 === 0 ? '#eab696' : '#d99b72',
        hairColor: '#1e1b18',
        shirtColor: queueShirts[(rIdx + Math.abs(Math.round(sx))) % queueShirts.length],
        pantsColor: '#1e293b',
        shoeColor: '#f8fafc',
        isFemaleExec: rIdx % 2 === 1,
        handItem: rIdx % 2 === 0 ? 'phone' : 'bag',
      });
      pax.root.position.set(wx, lo.seated ? -0.14 : 0, wz);
      pax.root.rotation.y = rotY;
      if (lo.seated) {
        pax.leftLeg.rotation.x = -Math.PI / 2;
        pax.rightLeg.rotation.x = -Math.PI / 2;
      }
      root.add(pax.root);
      busPassengers.push({ avatar: pax, baseX: wx, baseZ: wz, phase: rIdx * 1.4, seated: lo.seated });
      riders.push({ avatar: pax, seated: lo.seated });
    });

    stopQueues.push({ id, x: sx, z: sz, line, isMinibus: false, riders, consumedCount: 0 });
  };

  buildStreetBusStop('stop_clock', '1', -68, 3.2, '九巴 1 · 2號站', 'CLOCK TOWER', 0);
  buildStreetBusStop('stop_711', '1A', -26, 3.2, '九巴 1A · 3號站', 'NATHAN 7-11', 0);
  buildStreetBusStop('stop_stars', '2', 52, 3.2, '九巴 2 · 4號站', 'AVE OF STARS', 0);
  buildStreetBusStop('stop_peking', '6', 24, -40.2, '九巴 6 · 5號站', 'PEKING RD', Math.PI);
  buildStreetBusStop('stop_haiphong', '1A', -34, -120.2, '九巴 1A · 6號站', 'HAIPHONG RD', Math.PI);
  buildStreetBusStop('stop_austin', '2', 36, -158.2, '九巴 2 · 7號站', 'AUSTIN RD', Math.PI);

  // Authentic Hong Kong Green+Beige & Red+Beige Minibus Stands (專線小巴站 / 公共小巴站) with Benches & Static Queues
  const buildMinibusStop = (
    id: string,
    line: string,
    variant: 'green_beige' | 'red_beige',
    sx: number,
    sz: number,
    titleZh: string,
    titleEn: string,
    rotY = 0
  ) => {
    const ms = new THREE.Group();
    ms.position.set(sx, 0, sz);
    ms.rotation.y = rotY;
    const isGreen = variant === 'green_beige';
    const accentHex = isGreen ? '#059669' : '#dc2626';
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 8), stopBenchFrameMat);
    pole.position.set(-1.6, 1.45, 0);
    const lolliMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35 });
    const lolliRing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), lolliMat);
    lolliRing.rotation.x = Math.PI / 2;
    lolliRing.position.set(-1.6, 2.75, 0);
    const signTex = createBilingualSignTexture(
      titleZh,
      titleEn,
      isGreen ? '#064e3b' : '#7f1d1d',
      '#fef08a',
      '#f8fafc',
      maxAnisotropy
    );
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 0.1), new THREE.MeshStandardMaterial({ map: signTex }));
    board.position.set(-1.6, 2.1, 0);

    // Waiting Bench & Guard Rail
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.52), stopBenchWoodMat);
    bench.position.set(0.4, 0.46, -0.35);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.8, 0.07), stopBenchFrameMat);
    rail.position.set(0.4, 0.4, 0.45);
    ms.add(pole, lolliRing, board, bench, rail);
    root.add(ms);

    const riders: Array<{ avatar: ArticulatedAvatar; seated: boolean }> = [];
    const offsets: Array<{ lx: number; lz: number; seated: boolean }> = [
      { lx: -0.15, lz: -0.32, seated: true },
      { lx: 0.9, lz: -0.32, seated: true },
      { lx: -0.5, lz: 0.12, seated: false },
      { lx: 0.55, lz: 0.12, seated: false },
    ];
    offsets.forEach((lo, rIdx) => {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const wx = sx + lo.lx * cosR + lo.lz * sinR;
      const wz = sz - lo.lx * sinR + lo.lz * cosR;
      const pax = createArticulatedAvatar({
        skinColor: rIdx % 2 === 0 ? '#eab696' : '#d99b72',
        hairColor: '#1e1b18',
        shirtColor: queueShirts[(rIdx + 3) % queueShirts.length],
        pantsColor: '#1e293b',
        shoeColor: '#f8fafc',
        isFemaleExec: rIdx % 2 === 0,
        handItem: rIdx % 2 === 1 ? 'bag' : 'phone',
      });
      pax.root.position.set(wx, lo.seated ? -0.14 : 0, wz);
      pax.root.rotation.y = rotY;
      if (lo.seated) {
        pax.leftLeg.rotation.x = -Math.PI / 2;
        pax.rightLeg.rotation.x = -Math.PI / 2;
      }
      root.add(pax.root);
      busPassengers.push({ avatar: pax, baseX: wx, baseZ: wz, phase: rIdx * 1.1, seated: lo.seated });
      riders.push({ avatar: pax, seated: lo.seated });
    });

    stopQueues.push({ id, x: sx, z: sz, line, isMinibus: true, minibusVariant: variant, riders, consumedCount: 0 });
  };

  buildMinibusStop('mb_stop_sf', '8', 'green_beige', -102, 3.2, '綠色專線小巴 8', 'GREEN MINIBUS 8', 0);
  buildMinibusStop('mb_stop_k11', '26', 'green_beige', 72, 3.2, '綠色專線小巴 26', 'GREEN MINIBUS 26', 0);
  buildMinibusStop('mb_stop_canton', '旺角', 'red_beige', -85, -36, '紅色公共小巴 · 旺角', 'RED MINIBUS MONG KOK', Math.PI / 2);
  buildMinibusStop('mb_stop_peking', '紅磡', 'red_beige', 10, -40.2, '紅色公共小巴 · 紅磡', 'RED MINIBUS HUNG HOM', Math.PI);

  // 3. ICONIC TST LANDMARKS (Star Ferry Pier at X=-118, U-Shaped Bus Terminus X=-148..-110, Clock Tower at X=-94, Bruce Lee at X=92)
  const pierGroup = new THREE.Group();
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 19), promenadeMat);
  pierDeck.position.set(-118, -0.15, 48);
  const pierRoof = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.5, 14), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.55 }));
  pierRoof.position.set(-118, 4.6, 44.5);
  pierRoof.castShadow = true;
  for (const px of [-124.5, -111.5]) {
    for (const pz of [39.5, 49.5]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.35, 4.6, 10),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 })
      );
      col.position.set(px, 2.3, pz);
      pierGroup.add(col);
    }
  }
  const sfSignTex = createBilingualSignTexture('天星碼頭', 'STAR FERRY PIER', '#14532d', '#fef08a', '#f8fafc', maxAnisotropy);
  const sfSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 1.8, 0.3),
    new THREE.MeshStandardMaterial({ map: sfSignTex, emissiveMap: sfSignTex, emissive: '#ffffff', emissiveIntensity: 0.45 })
  );
  sfSign.position.set(-118, 5.2, 37.5);
  const booth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.4), new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.5 }));
  booth.position.set(-122, 1.3, 41.5);
  colliders.push({ minX: -123.7, maxX: -120.3, minZ: 40.2, maxZ: 42.8, minY: 0, maxY: 3 });
  pierGroup.add(pierDeck, pierRoof, sfSign, booth);
  root.add(pierGroup);

  // U-SHAPED STAR FERRY BUS TERMINUS (天星碼頭U形巴士總站 · X=-148..-110, Z=14..33) with 4 Bays & Live LED Arrival Screens
  const terminusAsphalt = new THREE.Mesh(new THREE.BoxGeometry(40, 0.06, 22), asphaltMat);
  terminusAsphalt.position.set(-128, 0.015, 24);
  terminusAsphalt.receiveShadow = true;
  root.add(terminusAsphalt);

  const busLaneMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.65 });
  for (const [lx, lz, lw, ld] of [
    [-126, 15.2, 32, 0.22],
    [-126, 32.8, 32, 0.22],
    [-144.5, 24.0, 0.24, 17.5],
  ] as [number, number, number, number][]) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.02, ld), busLaneMat);
    mark.position.set(lx, 0.05, lz);
    root.add(mark);
  }

  const terminusHeaderTex = createBilingualSignTexture(
    '天星碼頭 U形巴士總站',
    'STAR FERRY BUS TERMINUS · LIVE LED',
    '#7f1d1d',
    '#fef08a',
    '#f8fafc',
    maxAnisotropy
  );
  const terminusGateSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.4, 0.26),
    new THREE.MeshStandardMaterial({ map: terminusHeaderTex, emissiveMap: terminusHeaderTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  terminusGateSign.position.set(-110, 4.6, 24);
  terminusGateSign.rotation.y = Math.PI / 2;
  root.add(terminusGateSign);

  const terminusGrp = new THREE.Group();
  const termRoofMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.42 });
  const termLines = ['1', '1A', '2', '6'];
  const termRoutes = ['1 · 竹園', '1A · 秀茂坪', '2 · 蘇屋 EV', '6 · 荔枝角 EV'];
  const bayZCoords = [17.5, 21.5, 25.5, 29.5];
  bayZCoords.forEach((bz, b) => {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.2, 1.5), termRoofMat);
    canopy.position.set(-124, 3.15, bz + 1.45);
    const { mesh: bayLedBoard } = createBusStopLedDisplay(
      `bay_${b}`,
      termLines[b],
      `BAY ${b + 1} · ${termRoutes[b]}`,
      b,
      -124,
      bz
    );
    bayLedBoard.position.set(-119.5, 2.55, bz + 1.45);
    const queueRail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 0.08), railMat);
    queueRail.position.set(-124.5, 0.42, bz + 1.82);
    terminusGrp.add(canopy, bayLedBoard, queueRail);
  });
  root.add(terminusGrp);

  const bayStopQueues: StopQueueGroup[] = bayZCoords.map((bz, b) => ({
    id: `bay_queue_${b}`,
    x: -124,
    z: bz,
    line: termLines[b],
    isMinibus: false,
    riders: [],
    consumedCount: 0,
  }));
  bayStopQueues.forEach((sq) => stopQueues.push(sq));

  const commuterShirts = ['#0284c7', '#e11d48', '#16a34a', '#7c3aed', '#f59e0b', '#334155', '#0ea5e9'];
  for (let cIdx = 0; cIdx < 40; cIdx++) {
    const lane = cIdx % 4;
    const posInLine = Math.floor(cIdx / 4);
    const pax = createArticulatedAvatar({
      skinColor: cIdx % 3 === 0 ? '#d99b72' : '#eab696',
      hairColor: '#1c1917',
      shirtColor: commuterShirts[cIdx % commuterShirts.length],
      pantsColor: '#1e293b',
      shoeColor: '#f8fafc',
      isFemaleExec: cIdx % 2 === 1,
      handItem: cIdx % 3 === 0 ? 'phone' : 'bag',
    });
    pax.root.position.set(-119.8 - posInLine * 1.08, 0, bayZCoords[lane] + 1.38);
    pax.root.rotation.y = Math.PI / 2;
    pax.root.visible = cIdx < 16;
    root.add(pax.root);
    busTerminusQueue.push(pax);
    bayStopQueues[lane].riders.push({ avatar: pax, seated: false });
  }

  // Clock Tower (X = -94, Z = 28) with real PBR Brick & Granite normal/roughness maps
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-94, 0, 28);
  const brickMat = createPbrSurfaceMaterial('brick', maxAnisotropy);
  const graniteMat = createPbrSurfaceMaterial('granite', maxAnisotropy);
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.2, 5.6), graniteMat);
  towerBase.position.y = 2.1;
  towerBase.castShadow = true;
  const towerShaft = new THREE.Mesh(new THREE.BoxGeometry(4.4, 13.5, 4.4), brickMat);
  towerShaft.position.y = 10.9;
  towerShaft.castShadow = true;
  const towerBalcony = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 5.2), graniteMat);
  towerBalcony.position.y = 17.8;
  const clockTop = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.6, 4.0), graniteMat);
  clockTop.position.y = 20.0;
  const clockDome = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.2, 8), new THREE.MeshStandardMaterial({ color: '#f5f5f4', roughness: 0.4 }));
  clockDome.position.y = 23.9;
  const clockTex = createClockFaceTexture(maxAnisotropy);
  const clockFaceMat = new THREE.MeshStandardMaterial({ map: clockTex, emissiveMap: clockTex, emissive: '#fef3c7', emissiveIntensity: 0.35 });
  for (const [cx, cz, ry] of [
    [0, 2.02, 0],
    [0, -2.02, Math.PI],
    [2.02, 0, Math.PI / 2],
    [-2.02, 0, -Math.PI / 2],
  ] as [number, number, number][]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(1.15, 20), clockFaceMat);
    face.position.set(cx, 20.0, cz);
    face.rotation.y = ry;
    clockGroup.add(face);
  }
  clockGroup.add(towerBase, towerShaft, towerBalcony, clockTop, clockDome);
  root.add(clockGroup);
  colliders.push({ minX: -97, maxX: -91, minZ: 25, maxZ: 31, minY: 0, maxY: 26 });

  // Reflecting Clock Tower Pool & Photo Plaque
  const clockPool = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.14, 4.4),
    new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.1, metalness: 0.75 })
  );
  clockPool.position.set(-94, 0.06, 34.5);
  root.add(clockPool);

  // Bruce Lee Monument (East Avenue of Stars X = 92, Z = 32)
  const bruceGroup = new THREE.Group();
  bruceGroup.position.set(92, 0, 32);
  const bronzeMat = new THREE.MeshPhysicalMaterial({ color: '#92400e', metalness: 0.85, roughness: 0.28, clearcoat: 0.4 });
  const ped1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.4, 3.6), graniteMat);
  ped1.position.y = 0.2;
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 2.2), new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.4 }));
  ped2.position.y = 1.05;
  const blLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.0, 10), bronzeMat);
  blLegL.position.set(-0.28, 2.2, 0);
  blLegL.rotation.z = 0.22;
  const blLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 1.0, 10), bronzeMat);
  blLegR.position.set(0.28, 2.2, 0);
  blLegR.rotation.z = -0.22;
  const blTorso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.3), bronzeMat);
  blTorso.position.set(0, 3.0, 0);
  const blHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), bronzeMat);
  blHead.position.set(0, 3.55, 0);
  const blArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 8), bronzeMat);
  blArmR.position.set(0.45, 3.45, 0.2);
  blArmR.rotation.z = -0.7;
  const blArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 8), bronzeMat);
  blArmL.position.set(-0.42, 3.05, 0.25);
  blArmL.rotation.x = -0.8;
  const blPlaqueTex = createBilingualSignTexture('李小龍 · BRUCE LEE', 'AVENUE OF STARS', '#1c1917', '#f59e0b', '#b45309', maxAnisotropy);
  const blPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.65),
    createPhotoPanelMaterial('/assets/aistudio/brucehk_802a0bee.webp', blPlaqueTex, 0.22, maxAnisotropy)
  );
  blPlaque.position.set(0, 1.05, 1.12);
  bruceGroup.add(ped1, ped2, blLegL, blLegR, blTorso, blHead, blArmR, blArmL, blPlaque);
  root.add(bruceGroup);
  colliders.push({ minX: 90.1, maxX: 93.9, minZ: 30.1, maxZ: 33.9, minY: 0, maxY: 4 });

  // Open-air Starbucks Coffee Terrace next to Bruce Lee Statue (X = 84, Z = 20)
  const sbTerrace = new THREE.Group();
  sbTerrace.position.set(84, 0, 20);
  const sbKiosk = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.9, 2.2),
    createPhotoPanelMaterial(
      '/assets/aistudio/sturbucks_cae98414.jpg',
      createBilingualSignTexture('星巴克 STARBUCKS', 'AVENUE OF STARS TERRACE', '#065f46', '#f8fafc', '#ffffff', maxAnisotropy),
      0.35,
      maxAnisotropy
    )
  );
  sbKiosk.position.set(0, 1.45, -1.2);
  const sbSignTex = createBilingualSignTexture('星巴克咖啡', 'STARBUCKS WATERFRONT', '#064e3b', '#ecfdf5', '#10b981', maxAnisotropy);
  const sbSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.72, 0.2),
    new THREE.MeshStandardMaterial({ map: sbSignTex, emissiveMap: sbSignTex, emissive: '#ffffff', emissiveIntensity: 0.6 })
  );
  sbSign.position.set(0, 3.25, -0.05);
  const sbUmbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), railMat);
  sbUmbrellaPole.position.set(0, 1.15, 1.3);
  const sbUmbrellaCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.55, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.5 })
  );
  sbUmbrellaCanopy.position.set(0, 2.35, 1.3);
  const sbTable = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.75, 12), woodBeamMat);
  sbTable.position.set(0, 0.38, 1.3);
  sbTerrace.add(sbKiosk, sbSign, sbUmbrellaPole, sbUmbrellaCanopy, sbTable);
  root.add(sbTerrace);
  colliders.push({ minX: 82.3, maxX: 85.7, minZ: 17.6, maxZ: 20.0, minY: 0, maxY: 3.5 });

  // 3B. HUGE OPERABLE CONSTRUCTION CRANES
  const buildConstructionCrane = (id: string, name: string, bx: number, bz: number) => {
    const craneYellow = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.4, metalness: 0.35 });
    const steelDark = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.6 });
    const crateMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.6 });

    const craneGroup = new THREE.Group();
    craneGroup.position.set(bx, 0, bz);

    const concreteBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.8, 4.2), graniteMat);
    concreteBase.position.y = 0.4;
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.7, 26, 1.7), craneYellow);
    mast.position.y = 13.4;
    mast.castShadow = true;

    const jibPivot = new THREE.Group();
    jibPivot.position.set(0, 26.5, 0);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.6), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
    cabin.position.set(1.3, 0.6, 0.4);
    const jibArm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 24), craneYellow);
    jibArm.position.set(0, 1.2, 6);
    const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 3.8), steelDark);
    counterWeight.position.set(0, 1.2, -5.5);

    const trolleyGroup = new THREE.Group();
    trolleyGroup.position.set(0, 0.35, 10);
    const trolleyBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.6), steelDark);
    const cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), steelDark);
    cableMesh.position.y = -4.5;
    cableMesh.scale.y = 9;
    const hookGroup = new THREE.Group();
    hookGroup.position.y = -9;
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), steelDark);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 2.4), crateMat);
    cargo.position.y = -1.3;
    hookGroup.add(hook, cargo);

    trolleyGroup.add(trolleyBox, cableMesh, hookGroup);
    jibPivot.add(cabin, jibArm, counterWeight, trolleyGroup);
    craneGroup.add(concreteBase, mast, jibPivot);
    root.add(craneGroup);

    colliders.push({ minX: bx - 1.5, maxX: bx + 1.5, minZ: bz - 1.5, maxZ: bz + 1.5, minY: 0, maxY: 28 });

    cranes.push({
      id,
      name,
      baseX: bx,
      baseZ: bz,
      jibPivot,
      trolleyGroup,
      cableMesh,
      hookGroup,
      yaw: 0.3,
      trolleyOffset: 10,
      hookDrop: 9,
    });
  };
  buildConstructionCrane('crane_tst_west', 'Grúa Torre West Kowloon', -52, -16);
  buildConstructionCrane('crane_hk_island', 'Grúa Torre Central Pier HK', 28, 178);

  // 4. INSTANCED URBAN BANYAN TREES & STREET LAMPS
  const treeCoords: [number, number][] = [
    [-112, 22], [-96, 22], [-72, 22], [-55, 22], [-26, 22], [-4, 22], [6, 22], [28, 22], [44, 22], [62, 22], [82, 22], [100, 22],
    [-106, -1], [-62, -1], [-42, -1], [14, -1], [52, -1], [72, -1],
    [-12, -20], [-12, -38], [11, -22], [11, -40], [-83, -24], [79, -24],
    [-70, -54], [20, -54], [-108, -54],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.9 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.3, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.88 + (i % 4) * 0.1;
    dummy.position.set(tx, 1.6 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.8 * s, tz);
    dummy.scale.set(s * 1.15, s * 0.82, s * 1.15);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);

    cColor.setHSL(0.35 + (i % 3) * 0.025, 0.55, 0.28 + (i % 2) * 0.06);
    canopyInst.setColorAt(i, cColor);
    colliders.push({ minX: tx - 0.5, maxX: tx + 0.5, minZ: tz - 0.5, maxZ: tz + 0.5, minY: 0, maxY: 4 });
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  root.add(trunkInst, canopyInst);

  const lampCoords: [number, number][] = [
    [-120, 18.5], [-90, 18.5], [-60, 18.5], [-30, 18.5], [-8, 18.5], [12, 18.5], [34, 18.5], [58, 18.5], [84, 18.5],
    [-105, 42.2], [-72, 42.2], [-22, 42.2], [12, 42.2], [40, 42.2], [75, 42.2],
    [-10, -12], [10, -12], [-10, -35], [10, -35], [-85, -24], [81, -24],
    [-10, -104], [10, -104], [-10, -142], [10, -142], [-54, -121], [54, -159],
    [-12, 193], [44, 193], [-12, 223], [44, 223],
  ];
  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8),
    new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.4 }),
    lampCoords.length
  );
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fbbf24', emissiveIntensity: 0.4 });
  neonMaterials.push(bulbMat);
  const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.26, 8, 8), bulbMat, lampCoords.length);

  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 2.6, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.3, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);

    if (i % 4 === 0 && !isSoftwareGl) {
      const pl = new THREE.PointLight('#fbbf24', 0, 22, 1.6);
      pl.position.set(lx, 5.0, lz);
      root.add(pl);
      lampLights.push(pl);
    }
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  root.add(poleInst, bulbInst);

  // Street Signs & Food Stalls
  const addStreetSign = (x: number, z: number, zh: string, en: string) => {
    const tex = createBilingualSignTexture(zh, en, '#f8fafc', '#0f172a', '#0284c7', maxAnisotropy);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 8), railMat);
    pole.position.set(x, 1.5, z);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.08), new THREE.MeshStandardMaterial({ map: tex }));
    board.position.set(x, 2.85, z);
    root.add(pole, board);
  };
  addStreetSign(-11, 4.8, '梳士巴利道', 'SALISBURY RD');
  addStreetSign(11, -6, '彌敦道', 'NATHAN RD');
  addStreetSign(-85, -18, '廣東道', 'CANTON RD');
  addStreetSign(81, -18, '漆咸道南', 'CHATHAM RD');
  addStreetSign(-114, 4.8, '英皇道 · 北角', "KING'S RD · NORTH POINT");
  addStreetSign(-11, -120.5, '海防道', 'HAIPHONG RD');
  addStreetSign(11, -158.5, '柯士甸道', 'AUSTIN RD');
  addStreetSign(-13, 193, '德輔道中', "DES VOEUX RD C");
  addStreetSign(42, 223, '皇后大道中', "QUEEN'S RD CENTRAL");
  addStreetSign(-32, 18.2, '天星碼頭', 'STAR FERRY');
  addStreetSign(46, 42.5, '遊艇碼頭', 'YACHT PIER');

  const stallGroup = new THREE.Group();
  stallGroup.position.set(-58, 0, 19.5);
  const stallBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.8), new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.6 }));
  stallBody.position.y = 0.55;
  const stallAwning = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.25, 2.4), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 }));
  stallAwning.position.y = 2.6;
  const stallSignTex = createBilingualSignTexture('咖喱魚蛋 · 雞蛋仔', 'HK STREET SNACKS', '#7f1d1d', '#fef08a', '#f59e0b', maxAnisotropy);
  const stallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.9),
    new THREE.MeshStandardMaterial({ map: stallSignTex, emissiveMap: stallSignTex, emissive: '#ffffff', emissiveIntensity: 0.4 })
  );
  stallSign.position.set(0, 2.15, 1.15);
  stallGroup.add(stallBody, stallAwning, stallSign);
  root.add(stallGroup);
  colliders.push({ minX: -60.2, maxX: -55.8, minZ: 18.5, maxZ: 20.5, minY: 0, maxY: 3 });

  // Second Bubble Tea & Egg Tart Kiosk on North Point Promenade (X = -102, Z = 25)
  const bobaStall = new THREE.Group();
  bobaStall.position.set(-102, 0, 25);
  const bobaBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.15, 1.8), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.5 }));
  bobaBody.position.y = 0.58;
  const bobaRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 2.4), new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.4 }));
  bobaRoof.position.y = 2.65;
  const bobaTex = createBilingualSignTexture('港式奶茶 · 蛋撻', 'HK MILK TEA & TARTS', '#0c4a6e', '#fef08a', '#38bdf8', maxAnisotropy);
  const bobaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.9),
    new THREE.MeshStandardMaterial({ map: bobaTex, emissiveMap: bobaTex, emissive: '#ffffff', emissiveIntensity: 0.45 })
  );
  bobaSign.position.set(0, 2.2, 1.15);
  bobaStall.add(bobaBody, bobaRoof, bobaSign);
  root.add(bobaStall);
  colliders.push({ minX: -104.2, maxX: -99.8, minZ: 24.0, maxZ: 26.0, minY: 0, maxY: 3 });

  // 5. ACCESSIBLE MULTI-FLOOR SHOPPING MALL + WALKABLE ROOFTOP OBSERVATION DECK
  const mallFloorTex = createMallFloorTexture(maxAnisotropy);
  const mallFloorMat = new THREE.MeshStandardMaterial({ map: mallFloorTex, roughness: 0.22, metalness: 0.1 });
  const mallWallMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });
  const glassWallMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.35,
  });

  const mallGround = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 36), mallFloorMat);
  mallGround.position.set(31, 0.0, -22);
  mallGround.receiveShadow = true;
  root.add(mallGround);

  const f2North = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 12), mallFloorMat);
  f2North.position.set(31, 5.05, -34);
  const f2South = new THREE.Mesh(new THREE.BoxGeometry(34, 0.3, 10), mallFloorMat);
  f2South.position.set(31, 5.05, -9);
  const f2West = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 14), mallFloorMat);
  f2West.position.set(17.5, 5.05, -21);
  const f2East = new THREE.Mesh(new THREE.BoxGeometry(11, 0.3, 14), mallFloorMat);
  f2East.position.set(42.5, 5.05, -21);
  const mallRoof = new THREE.Mesh(new THREE.BoxGeometry(34, 0.4, 36), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 }));
  mallRoof.position.set(31, 10.6, -22);
  mallRoof.receiveShadow = true;
  root.add(f2North, f2South, f2West, f2East, mallRoof);

  // Mall Rooftop safety railings
  const roofRailMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.25, metalness: 0.6 });
  for (const [rx, rz, rw, rd] of [
    [31, -4.3, 34, 0.25],
    [31, -39.7, 34, 0.25],
    [14.3, -22, 0.25, 35.4],
    [47.7, -22, 0.25, 35.4],
  ] as [number, number, number, number][]) {
    const rr = new THREE.Mesh(new THREE.BoxGeometry(rw, 1.0, rd), roofRailMat);
    rr.position.set(rx, 11.3, rz);
    root.add(rr);
  }
  rooftops.push({ id: 'roof_mall', name: 'Azotea Harbour Mall', minX: 14.5, maxX: 47.5, minZ: -39.5, maxZ: -4.5, roofY: 10.8 });

  const mallLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10.6, 36), mallWallMat);
  mallLeftWall.position.set(14.3, 5.3, -22);
  const mallRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 10.6, 36), mallWallMat);
  mallRightWall.position.set(47.7, 5.3, -22);
  const mallBackWall = new THREE.Mesh(new THREE.BoxGeometry(34, 10.6, 0.6), mallWallMat);
  mallBackWall.position.set(31, 5.3, -39.7);
  const mallFrontL = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10.6, 0.5), glassWallMat);
  mallFrontL.position.set(20.8, 5.3, -4.25);
  const mallFrontR = new THREE.Mesh(new THREE.BoxGeometry(15.5, 10.6, 0.5), glassWallMat);
  mallFrontR.position.set(40.2, 5.3, -4.25);
  const mallHeader = new THREE.Mesh(new THREE.BoxGeometry(6.0, 6.2, 0.6), glassWallMat);
  mallHeader.position.set(30, 7.5, -4.25);
  root.add(mallLeftWall, mallRightWall, mallBackWall, mallFrontL, mallFrontR, mallHeader);

  const mallSignTex = createBilingualSignTexture('海港城匯 · TST MALL', 'HARBOUR PROMENADE', '#0f172a', '#f8fafc', '#f59e0b', maxAnisotropy);
  const mallSign = new THREE.Mesh(
    new THREE.BoxGeometry(14, 2.2, 0.4),
    new THREE.MeshStandardMaterial({ map: mallSignTex, emissiveMap: mallSignTex, emissive: '#ffffff', emissiveIntensity: 0.5 })
  );
  mallSign.position.set(31, 9.2, -3.7);
  root.add(mallSign);

  colliders.push({ minX: 13.8, maxX: 14.8, minZ: -40, maxZ: -4, minY: 0, maxY: 10.6 });
  colliders.push({ minX: 47.2, maxX: 48.2, minZ: -40, maxZ: -4, minY: 0, maxY: 10.6 });
  colliders.push({ minX: 14, maxX: 48, minZ: -40.2, maxZ: -39.2, minY: 0, maxY: 10.6 });
  colliders.push({ minX: 14, maxX: 27.5, minZ: -4.7, maxZ: -3.8, minY: 0, maxY: 10.6 });
  colliders.push({ minX: 32.5, maxX: 48, minZ: -4.7, maxZ: -3.8, minY: 0, maxY: 10.6 });

  const doorMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.6, roughness: 0.1 });
  const doorL = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.1, 0.14), doorMat);
  doorL.position.set(28.75, 2.05, -4.2);
  const doorR = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.1, 0.14), doorMat);
  doorR.position.set(31.25, 2.05, -4.2);
  root.add(doorL, doorR);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.15, 1.4), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35 }));
  desk.position.set(36, 0.57, -12);
  const infoSignTex = createBilingualSignTexture('顧客服務 · INFO', 'TOURIST CONCIERGE', '#1e293b', '#38bdf8', '#f59e0b', maxAnisotropy);
  const infoSign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshStandardMaterial({ map: infoSignTex }));
  infoSign.position.set(36, 2.6, -12);
  root.add(desk, infoSign);
  colliders.push({ minX: 33.7, maxX: 38.3, minZ: -12.8, maxZ: -11.2, minY: 0, maxY: 2 });

  const buildEscalator = (id: string, xPos: number, dirZ: number, startY: number, endY: number) => {
    const stepMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.35 });
    const railEscMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });
    const steps: THREE.Mesh[] = [];
    const numSteps = 14;
    for (let i = 0; i < numSteps; i++) {
      const t = i / numSteps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.25, 0.9), stepMat);
      const sz = dirZ < 0 ? THREE.MathUtils.lerp(-16, -28, t) : THREE.MathUtils.lerp(-28, -16, t);
      const sy = THREE.MathUtils.lerp(startY, endY, t);
      step.position.set(xPos, sy, sz);
      steps.push(step);
      root.add(step);
    }
    for (const dx of [-1.05, 1.05]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 13.2), railEscMat);
      side.position.set(xPos + dx, (startY + endY) / 2 + 0.55, -22);
      side.rotation.x = dirZ < 0 ? 0.41 : -0.41;
      root.add(side);
    }
    escalators.push({
      id,
      minX: xPos - 1.0,
      maxX: xPos + 1.0,
      startZ: -16,
      endZ: -28,
      startY,
      endY,
      dirZ,
      steps,
    });
  };
  buildEscalator('esc_up', 22.5, -1, 0.1, 5.2);
  buildEscalator('esc_down', 26.0, 1, 5.2, 0.1);

  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const stair = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.34, 0.8), graniteMat);
    stair.position.set(40.5, t * 5.2 + 0.17, -16 - t * 12);
    root.add(stair);
  }

  // Helper to build functional Glass Panoramic Elevators (for Mall AND Skyscrapers!)
  const createBuildingElevator = (
    id: string,
    buildingName: string,
    ex: number,
    ez: number,
    maxShaftHeight: number,
    floors: ElevatorContextInfo['floors']
  ): BuildingElevator => {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.6, maxShaftHeight, 3.6), glassWallMat);
    shaft.position.set(ex, maxShaftHeight / 2, ez);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, maxShaftHeight, 0.18), railMat);
    frameL.position.set(ex - 1.75, maxShaftHeight / 2, ez + 1.75);
    const frameR = frameL.clone();
    frameR.position.set(ex + 1.75, maxShaftHeight / 2, ez + 1.75);

    const cab = new THREE.Group();
    cab.position.set(ex, 0.05, ez);
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 3.2), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35 }));
    const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 3.2), glassWallMat);
    cabFrame.position.y = 1.5;
    const cabLight = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.12, 1.8),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 0.9 })
    );
    cabLight.position.y = 2.85;
    cab.add(cabFloor, cabFrame, cabLight);

    const signTex = createBilingualSignTexture('升降機 · ELEVATOR', buildingName, '#0f172a', '#fde047', '#38bdf8', maxAnisotropy);
    const callSign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.16), new THREE.MeshStandardMaterial({ map: signTex }));
    callSign.position.set(ex, 3.3, ez + 1.85);
    root.add(shaft, frameL, frameR, cab, callSign);

    const elObj: BuildingElevator = {
      info: { id, buildingName, floors },
      cab,
      currentY: 0.05,
      targetY: 0.05,
      targetFloor: 0,
      x: ex,
      z: ez,
    };
    elevators.push(elObj);
    return elObj;
  };

  const mallElevator = createBuildingElevator('elev_mall', 'Harbour Mall', 33, -34, 11.4, [
    { floor: 0, label: 'Planta Baja (G)', desc: 'Entrada, Conserje y Escaleras', heightY: 0.05 },
    { floor: 1, label: 'Entreplanta (1F)', desc: 'Mirador del Atrio', heightY: 2.6 },
    { floor: 2, label: '2ª Planta (2F)', desc: 'Galería de Compras', heightY: 5.2 },
    { floor: 3, label: 'Azotea Mall (Roof)', desc: 'Terraza Panorámica (10.8m)', heightY: 10.8 },
  ]);

  const addIndoorShopper = (spec: IndoorNpcSpawnSpec) => {
    const avatar = createArticulatedAvatar(
      {
        skinColor: npcs.length % 2 === 0 ? '#eab696' : '#f1c27d',
        hairColor: '#1c1917',
        shirtColor: spec.shirtColor,
        pantsColor: '#1e293b',
        shoeColor: '#0f172a',
        isFemaleExec: spec.isFemaleExec,
        handItem: spec.handItem || 'bag',
      },
      spec.shirtColor
    );
    avatar.root.position.set(spec.x, spec.y, spec.z);
    root.add(avatar.root);
    npcs.push({
      profile: {
        id: spec.id,
        name: spec.name,
        occupation: spec.occupation,
        personality: `Cliente o dependiente amable en ${spec.landmark}, habla cantonés, inglés y español`,
        archetype: spec.staticPose ? 'clerk' : spec.isFemaleExec ? 'exec_female' : 'tourist',
        landmark: spec.landmark,
        isGroupOrPhone: !spec.staticPose && spec.handItem === 'phone',
        worldX: spec.x,
        worldY: spec.y,
        worldZ: spec.z,
      },
      avatar,
      baseX: spec.x,
      baseZ: spec.z,
      walkRadius: spec.walkRadius,
      walkSpeed: spec.staticPose ? 0 : 0.55,
      angle: npcs.length * 0.9,
      phase: npcs.length * 0.7,
      staticPose: spec.staticPose,
      isOutdoor: false,
    });
  };

  // Scaled Interior Shops inside Harbour Promenade Mall (Ground G + 2F Gallery)
  const addHarbourMallShop = (
    sx: number,
    sy: number,
    sz: number,
    facingYaw: number,
    zhTitle: string,
    enTitle: string,
    accentHex: string
  ) => {
    const shopGrp = new THREE.Group();
    shopGrp.position.set(sx, sy, sz);
    shopGrp.rotation.y = facingYaw;
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 3.6, 3.6),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, transparent: true, opacity: 0.25 })
    );
    shell.position.y = 1.8;
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 3.5, 0.22),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.55 })
    );
    backWall.position.set(0, 1.75, -1.65);
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.0, 0.7),
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35 })
    );
    counter.position.set(0, 0.5, 0.35);
    const shelfL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.5), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
    shelfL.position.set(-1.7, 1.1, -1.2);
    const shelfR = shelfL.clone();
    shelfR.position.set(1.7, 1.1, -1.2);
    const sTex = createBilingualSignTexture(zhTitle, enTitle, '#090d16', '#f8fafc', accentHex, maxAnisotropy);
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.75, 0.16),
      new THREE.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: '#ffffff', emissiveIntensity: 0.45 })
    );
    fascia.position.set(0, 3.25, 1.72);
    shopGrp.add(shell, backWall, counter, shelfL, shelfR, fascia);
    root.add(shopGrp);
  };

  addHarbourMallShop(17.6, 0.1, -10.5, Math.PI / 2, '維港名錶', 'LUXURY WATCHES', '#f59e0b');
  addHarbourMallShop(17.6, 0.1, -33.5, Math.PI / 2, '香港數碼匯', 'HK TECH & CAMERAS', '#38bdf8');
  addHarbourMallShop(44.4, 0.1, -33.5, -Math.PI / 2, '茶香伴手禮', 'TEA & SOUVENIRS', '#10b981');
  addHarbourMallShop(20.0, 5.2, -34.0, 0, '潮流時裝館', 'DESIGNER FASHION', '#ec4899');
  addHarbourMallShop(43.2, 5.2, -9.2, Math.PI, '皇室烘焙閣', 'GOURMET BAKERY', '#fbbf24');

  addIndoorShopper({
    id: 'mall_watch_clerk',
    name: 'Ken · Relojería Harbour Mall',
    occupation: 'Dependiente Luxury Watches',
    landmark: 'Harbour Promenade Mall (G)',
    x: 18.0,
    y: 0.1,
    z: -10.5,
    walkRadius: 0.4,
    staticPose: true,
    shirtColor: '#0f172a',
    handItem: 'none',
  });
  addIndoorShopper({
    id: 'mall_tech_shopper',
    name: 'Leo · Cliente Tecnología',
    occupation: 'Fotógrafo buscando lentes',
    landmark: 'Harbour Promenade Mall (G)',
    x: 20.5,
    y: 0.1,
    z: -33.0,
    walkRadius: 2.2,
    shirtColor: '#0284c7',
    handItem: 'bag',
  });
  addIndoorShopper({
    id: 'mall_bakery_clerk',
    name: 'Yuki · Pastelería 2F',
    occupation: 'Barista Gourmet Bakery',
    landmark: 'Harbour Promenade Mall (2F)',
    x: 43.2,
    y: 5.2,
    z: -9.8,
    walkRadius: 0.5,
    staticPose: true,
    isFemaleExec: true,
    shirtColor: '#f59e0b',
    handItem: 'coffee',
  });

  const hkExpansion = buildHkRealWorldExpansion({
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
  });

  // 6. SUBWAY: FIXED TST MTR STAIRS + NEW NORTH POINT EXIT STAIRS + REALISTIC 7-ELEVEN STORES
  const mtrRedTex = createMtrMosaicTexture(maxAnisotropy, '#b91c1c');
  const mtrOrangeTex = createMtrMosaicTexture(maxAnisotropy, '#ea580c');
  const mtrWallMat = new THREE.MeshStandardMaterial({ map: mtrRedTex, roughness: 0.55 });
  const mtrNorthWallMat = new THREE.MeshStandardMaterial({ map: mtrOrangeTex, roughness: 0.55 });
  const mtrFloorMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4 });

  // TST MTR Exit A1 Glass Cube & 18 Steps + Side Handrails (strictly outside stair X: -30.2..-21.8!)
  const mtrSignTex = createBilingualSignTexture('港鐵 尖沙咀站 A1出口', 'MTR TSIM SHA TSUI EXIT A1', '#0f172a', '#f8fafc', '#ef4444', maxAnisotropy);
  const mtrCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.5, 0.6),
    new THREE.MeshStandardMaterial({ map: mtrSignTex, emissiveMap: mtrSignTex, emissive: '#ffffff', emissiveIntensity: 0.7 })
  );
  mtrCanopy.position.set(-26, 3.6, -7.5);
  const cubeGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const cubeRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.18, 5.2), cubeGlassMat);
  cubeRoof.position.set(-26, 4.45, -10.0);
  const a1SideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.9, 5.0), cubeGlassMat);
  a1SideGlassL.position.set(-30.3, 2.0, -10.0);
  const a1SideGlassR = a1SideGlassL.clone();
  a1SideGlassR.position.x = -21.7;
  const a1PhotoPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 3.6, 0.45),
    createPhotoPanelMaterial('/assets/aistudio/Entrance_and_exit_A1_tts_c019210b.jpg', mtrSignTex, 0.45, maxAnisotropy)
  );
  a1PhotoPost.position.set(-21.6, 1.8, -7.4);
  root.add(mtrCanopy, cubeRoof, a1SideGlassL, a1SideGlassR, a1PhotoPost);

  const buildMtrStaircase = (cx: number) => {
    for (let i = 0; i < 18; i++) {
      const t = i / 18;
      const step = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 0.78), graniteMat);
      step.position.set(cx, -t * 5.5 - 0.16, -8.5 - t * 11.5);
      step.receiveShadow = true;
      root.add(step);
    }
    for (const dx of [-3.4, 3.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 13.4), railMat);
      rail.position.set(cx + dx, -2.35, -14.2);
      rail.rotation.x = 0.43;
      root.add(rail);
    }
  };
  buildMtrStaircase(-26);

  // North Point MTR Exit B1 Orange-Tile Arch & 18 Steps ON HONG KONG ISLAND EAST (X = 84, Z = 184..196, descending South to Y = -5.5!)
  const npCanopyTex = createBilingualSignTexture('港鐵 北角站 B1出口', 'MTR NORTH POINT EXIT B1', '#7c2d12', '#fef08a', '#f97316', maxAnisotropy);
  const npCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.5, 0.6),
    new THREE.MeshStandardMaterial({ map: npCanopyTex, emissiveMap: npCanopyTex, emissive: '#ffffff', emissiveIntensity: 0.75 })
  );
  npCanopy.position.set(84, 3.6, 183.6);
  const b1SideTileL = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 3.6, 4.4),
    createPhotoPanelMaterial('/assets/aistudio/North_Point_Station_Exit_B1_b0ef06be.jpg', npCanopyTex, 0.35, maxAnisotropy)
  );
  b1SideTileL.position.set(79.6, 1.9, 185.8);
  const b1SideTileR = b1SideTileL.clone();
  b1SideTileR.position.x = 88.4;
  root.add(npCanopy, b1SideTileL, b1SideTileR);

  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.36, 0.78), graniteMat);
    step.position.set(84, 0.04 - t * 5.65, 184.6 + t * 11.4);
    step.receiveShadow = true;
    root.add(step);
  }
  for (const dx of [-3.4, 3.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 13.4), railMat);
    rail.position.set(84 + dx, -2.25, 190.2);
    rail.rotation.x = -0.43;
    root.add(rail);
  }

  // Helper: Realistic Walk-In 7-Eleven Store with Snack Aisles, Hot Food Fishball/Siumai Warmer & Drink Coolers
  const seven11Tex = createSevenElevenTexture(maxAnisotropy);
  const seven11BannerMat = createPhotoPanelMaterial('/assets/aistudio/711_cb33e45f.webp', seven11Tex, 0.45, maxAnisotropy);
  const buildRealistic7Eleven = (cx: number, cy: number, cz: number, withShell = false) => {
    const shop = new THREE.Group();
    shop.position.set(cx, cy, cz);

    if (withShell) {
      const shellFloor = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 7.2), mtrFloorMat);
      shellFloor.position.set(0, 0.04, 0);
      const shellRoof = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.25, 7.4), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 }));
      shellRoof.position.set(0, 3.85, 0);
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 7.2), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }));
      wL.position.set(-4.15, 1.9, 0);
      const wR = wL.clone();
      wR.position.x = 4.15;
      const wB = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.8, 0.32), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }));
      wB.position.set(0, 1.9, -3.45);
      shop.add(shellFloor, shellRoof, wL, wR, wB);
      colliders.push(
        { minX: cx - 4.4, maxX: cx - 3.9, minZ: cz - 3.6, maxZ: cz + 3.6, minY: cy, maxY: cy + 4 },
        { minX: cx + 3.9, maxX: cx + 4.4, minZ: cz - 3.6, maxZ: cz + 3.6, minY: cy, maxY: cy + 4 },
        { minX: cx - 4.4, maxX: cx + 4.4, minZ: cz - 3.7, maxZ: cz - 3.2, minY: cy, maxY: cy + 4 }
      );
    }

    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 1.1), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    counter.position.set(0.2, 0.52, 1.4);
    const posReg = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.4, 0.4),
      new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.45 })
    );
    posReg.position.set(-0.6, 1.25, 1.4);

    // Hot Food Fishball / Siumai Steamer Counter & 7CAFÉ Sign
    const steamer = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.48, 0.72),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', emissive: '#f59e0b', emissiveIntensity: 0.25, metalness: 0.6 })
    );
    steamer.position.set(1.4, 1.28, 1.4);
    const hotFoodSignTex = createBilingualSignTexture('7仔食檔 · 魚蛋燒賣 $11', '7CAFÉ · HOT SNACKS', '#991b1b', '#fef08a', '#22c55e', maxAnisotropy);
    const hotFoodSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.75),
      new THREE.MeshStandardMaterial({ map: hotFoodSignTex, emissiveMap: hotFoodSignTex, emissive: '#ffffff', emissiveIntensity: 0.4 })
    );
    hotFoodSign.position.set(1.6, 2.35, 1.45);

    const banner = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.5, 0.3), seven11BannerMat);
    banner.position.set(0, 3.45, withShell ? 3.55 : 2.2);

    const coolerMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.5, roughness: 0.15 });
    const coolerBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.5, 0.7), coolerMat);
    coolerBack.position.set(0, 1.25, -2.25);

    const drinkColors = ['#ef4444', '#22c55e', '#f59e0b', '#0284c7', '#a855f7'];
    for (let row = 0; row < 2; row++) {
      for (let i = -3; i <= 3; i++) {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.34, 8),
          new THREE.MeshStandardMaterial({ color: drinkColors[(i + row + 6) % drinkColors.length], roughness: 0.2 })
        );
        bottle.position.set(i * 0.78, 1.05 + row * 0.58, -1.78);
        shop.add(bottle);
      }
    }

    const aisleMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.55 });
    const snackBoxColors = ['#ef4444', '#f59e0b', '#38bdf8', '#ec4899'];
    for (const ax of [-1.9, 1.9]) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 0.72), aisleMat);
      rack.position.set(ax, 0.75, -0.2);
      shop.add(rack);
      for (let sx = -0.6; sx <= 0.6; sx += 0.4) {
        const pkg = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.32, 0.24),
          new THREE.MeshStandardMaterial({ color: snackBoxColors[Math.abs(Math.round(sx * 10 + ax)) % snackBoxColors.length], roughness: 0.35 })
        );
        pkg.position.set(ax + sx, 1.66, -0.2);
        shop.add(pkg);
      }
    }

    shop.add(counter, posReg, steamer, hotFoodSign, banner, coolerBack);
    root.add(shop);
  };

  // TST MTR Concourse (X: -48..-10, Z: -56..-19, Y = -5.5) with open south stairwell at X: -30..-22
  const mtrConcourseFloor = new THREE.Mesh(new THREE.BoxGeometry(38, 0.4, 38), mtrFloorMat);
  mtrConcourseFloor.position.set(-29, -5.7, -38);
  mtrConcourseFloor.receiveShadow = true;
  const mtrBackWall = new THREE.Mesh(new THREE.BoxGeometry(38, 5.2, 0.5), mtrWallMat);
  mtrBackWall.position.set(-29, -3.0, -56.5);
  const mtrLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 38), mtrWallMat);
  mtrLeftWall.position.set(-47.8, -3.0, -38);
  const mtrRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 38), mtrWallMat);
  mtrRightWall.position.set(-10.2, -3.0, -38);
  const mtrCeiling = new THREE.Mesh(new THREE.BoxGeometry(38, 0.3, 35), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 }));
  mtrCeiling.position.set(-29, -0.4, -39.5);
  root.add(mtrConcourseFloor, mtrBackWall, mtrLeftWall, mtrRightWall, mtrCeiling);

  if (!isSoftwareGl) {
    const mtrLight = new THREE.PointLight('#f8fafc', 1.8, 36, 1.2);
    mtrLight.position.set(-29, -1.6, -34);
    root.add(mtrLight);
  }
  buildRealistic7Eleven(-41, -5.5, -26);

  // North Point MTR Concourse ON HK ISLAND EAST (X: 66..104, Z: 196..232, Y = -5.5) WITH OPEN STAIR GAP AT X: 80..88!
  const npFloor = new THREE.Mesh(new THREE.BoxGeometry(38, 0.4, 38), mtrFloorMat);
  npFloor.position.set(85, -5.7, 214);
  const npBackWall = new THREE.Mesh(new THREE.BoxGeometry(38, 5.2, 0.5), mtrNorthWallMat);
  npBackWall.position.set(85, -3.0, 232.5);
  const npFrontWallL = new THREE.Mesh(new THREE.BoxGeometry(14, 5.2, 0.5), mtrNorthWallMat);
  npFrontWallL.position.set(73, -3.0, 196.2);
  const npFrontWallR = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 0.5), mtrNorthWallMat);
  npFrontWallR.position.set(96, -3.0, 196.2);
  const npLeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 38), mtrNorthWallMat);
  npLeftWall.position.set(66.2, -3.0, 214);
  const npRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 38), mtrNorthWallMat);
  npRightWall.position.set(103.8, -3.0, 214);
  const npCeiling = new THREE.Mesh(new THREE.BoxGeometry(38, 0.3, 35), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 }));
  npCeiling.position.set(85, -0.4, 215.5);
  const npSignTex = createBilingualSignTexture('北角站 · NORTH POINT', 'ISLAND LINE · HK ISLAND', '#7c2d12', '#fef08a', '#f97316', maxAnisotropy);
  const npSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 1.8, 0.3),
    new THREE.MeshStandardMaterial({ map: npSignTex, emissiveMap: npSignTex, emissive: '#ffffff', emissiveIntensity: 0.55 })
  );
  npSign.position.set(85, -1.8, 231.8);
  npSign.rotation.y = Math.PI;
  root.add(npFloor, npBackWall, npFrontWallL, npFrontWallR, npLeftWall, npRightWall, npCeiling, npSign);

  if (!isSoftwareGl) {
    const npLight = new THREE.PointLight('#fef3c7', 1.8, 38, 1.2);
    npLight.position.set(85, -1.6, 210);
    root.add(npLight);
  }
  buildRealistic7Eleven(73, -5.5, 204);

  // Walk-In Street 7-Eleven near Nathan Rd (TST) & New Walk-In HK Island 7-Eleven (Central East)
  buildRealistic7Eleven(-15, 0, -28, true);
  buildRealistic7Eleven(64, 0.2, 213, true);

  // Ticket Machine & MTR Turnstiles (TST + North Point HK Island)
  const tMachine = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.1, 0.9),
    new THREE.MeshStandardMaterial({ color: '#2563eb', emissive: '#3b82f6', emissiveIntensity: 0.35 })
  );
  tMachine.position.set(-18, -4.45, -26);
  root.add(tMachine);

  for (let tx = -33; tx <= -23; tx += 2.5) {
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 1.6), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 }));
    gate.position.set(tx, -4.95, -34);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.32),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 0.6 })
    );
    pad.position.set(tx, -4.36, -33.4);
    root.add(gate, pad);
  }
  for (let tx = 79; tx <= 89; tx += 2.5) {
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 1.6), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 }));
    gate.position.set(tx, -4.95, 210);
    root.add(gate);
  }

  // Operational MTR Train at Platform
  const mtrTrainGroup = new THREE.Group();
  mtrTrainGroup.position.set(-29, -5.5, -48);
  const trainSilver = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65, roughness: 0.28 });
  const trainRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
  for (const carX of [-11, 0, 11]) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.2, 3.1), trainSilver);
    car.position.set(carX, 1.75, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.44, 0.55, 3.14), trainRed);
    stripe.position.set(carX, 2.35, 0);
    const win = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.0, 3.16), glassWallMat);
    win.position.set(carX, 1.9, 0);
    mtrTrainGroup.add(car, stripe, win);
  }
  root.add(mtrTrainGroup);

  // 7. REALISTIC PHOTO-CLAD SKYSCRAPERS WITH CRYSTAL GLASS, GLASS ENTRANCE DOORS, MULTI-FLOOR ELEVATORS (G, 1F..5F, ROOF) & BAY-VIEW INTERIORS
  const buildingSpecs: Array<{
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    base: string;
    lit: string;
    photo: string;
    neon: string;
    neonColor: string;
    elevatorAt: { ex: number; ez: number; label: string };
  }> = [
    {
      id: 'b_hotel_peninsula',
      x: -66,
      z: -24,
      w: 20,
      d: 18,
      h: 32,
      base: '#1e293b',
      lit: '#fde68a',
      photo: '/assets/aistudio/hktssuei_7ff55e2f.webp',
      neon: '半島豪庭 · HOTEL PENINSULA',
      neonColor: '#f59e0b',
      elevatorAt: { ex: -53.8, ez: -24, label: 'Torre Hotel Península' },
    },
    {
      id: 'b_dimsum_kowloon',
      x: -66,
      z: -66,
      w: 22,
      d: 20,
      h: 40,
      base: '#0f172a',
      lit: '#bae6fd',
      photo: '/assets/aistudio/tssuei2_addc4bac.jpg',
      neon: '九龍茶樓 · KOWLOON DIM SUM',
      neonColor: '#ef4444',
      elevatorAt: { ex: -52.8, ez: -66, label: 'Torre Kowloon Dim Sum' },
    },
    {
      id: 'b_tst_west_block',
      x: -24,
      z: -66,
      w: 22,
      d: 18,
      h: 36,
      base: '#334155',
      lit: '#fef08a',
      photo: '/assets/aistudio/hkmuseo_bf13f181.webp',
      neon: '龍城商業大廈 · DRAGON PLAZA',
      neonColor: '#38bdf8',
      elevatorAt: { ex: -24, ez: -54.8, label: 'Dragon Plaza TST' },
    },
    {
      id: 'b_tst_center',
      x: 26,
      z: -66,
      w: 24,
      d: 18,
      h: 44,
      base: '#1e293b',
      lit: '#bae6fd',
      photo: '/assets/aistudio/promedae_89c6a21d.webp',
      neon: '尖沙咀中心 · TST TOWER',
      neonColor: '#38bdf8',
      elevatorAt: { ex: 26, ez: -54.8, label: 'Rascacielos TST Tower' },
    },
    {
      id: 'b_harbour_cafe',
      x: 66,
      z: -22,
      w: 18,
      d: 24,
      h: 34,
      base: '#0f172a',
      lit: '#fde68a',
      photo: '/assets/aistudio/sturbucks_cae98414.jpg',
      neon: '維港餐廳 · HARBOUR CAFE',
      neonColor: '#fb7185',
      elevatorAt: { ex: 54.8, ez: -22, label: 'Torre Café del Puerto' },
    },
    {
      id: 'b_chatham_east',
      x: 66,
      z: -66,
      w: 20,
      d: 20,
      h: 38,
      base: '#334155',
      lit: '#fef08a',
      photo: '/assets/aistudio/promedae_tssuei_d20dd4dc.jpg',
      neon: '海防廣場 · CHATHAM PLAZA',
      neonColor: '#34d399',
      elevatorAt: { ex: 66, ez: -53.8, label: 'Chatham Harbour Plaza' },
    },
    {
      id: 'b_canton_west',
      x: -116,
      z: -26,
      w: 16,
      d: 16,
      h: 36,
      base: '#0f172a',
      lit: '#bae6fd',
      photo: '/assets/aistudio/Tsim-Sha-Tsui-Promenade-and-Salisbury-Garden_616600e3.jpg',
      neon: '廣東道匯 · CANTON PIER SUITES',
      neonColor: '#38bdf8',
      elevatorAt: { ex: -105.8, ez: -26, label: 'Canton Pier Suites' },
    },
    {
      id: 'b_hk_central_tower',
      x: -44,
      z: 188,
      w: 18,
      d: 14,
      h: 46,
      base: '#0c4a6e',
      lit: '#fde68a',
      photo: '/assets/aistudio/hkisla1_6faa3cdd.jpg',
      neon: '中環海濱大廈 · CENTRAL BAY',
      neonColor: '#f59e0b',
      elevatorAt: { ex: -44, ez: 178.2, label: 'Central Bay Tower (HK Island)' },
    },
    {
      id: 'b_haiphong_plaza',
      x: -46,
      z: -108,
      w: 22,
      d: 18,
      h: 38,
      base: '#1e293b',
      lit: '#bae6fd',
      photo: '/assets/aistudio/hktssuei_7ff55e2f.webp',
      neon: '海防商業中心 · HAIPHONG MANSION',
      neonColor: '#38bdf8',
      elevatorAt: { ex: -32.8, ez: -108, label: 'Haiphong Mansion (TST North)' },
    },
    {
      id: 'b_miramar_austin',
      x: 46,
      z: -146,
      w: 22,
      d: 18,
      h: 44,
      base: '#0f172a',
      lit: '#fde68a',
      photo: '/assets/aistudio/offices_9c788f6d.webp',
      neon: '美麗華柯士甸 · MIRA AUSTIN',
      neonColor: '#f59e0b',
      elevatorAt: { ex: 32.8, ez: -146, label: 'Mira Place Austin (TST North)' },
    },
    {
      id: 'b_desvoeux_arcades',
      x: -28,
      z: 213,
      w: 20,
      d: 14,
      h: 42,
      base: '#1e1b4b',
      lit: '#bae6fd',
      photo: '/assets/aistudio/hkisla2_ff1c4900.jpg',
      neon: '德輔廣場 · DES VOEUX ARCADE',
      neonColor: '#38bdf8',
      elevatorAt: { ex: -15.8, ez: 213, label: 'Des Voeux Arcade (HK Island)' },
    },
    {
      id: 'b_queens_central',
      x: 22,
      z: 213,
      w: 20,
      d: 14,
      h: 48,
      base: '#0f172a',
      lit: '#fde68a',
      photo: '/assets/aistudio/hkisla4_6f66c64b.webp',
      neon: "皇后大道中 · QUEEN'S CENTRAL",
      neonColor: '#a855f7',
      elevatorAt: { ex: 34.2, ez: 213, label: "Queen's Galleria (HK Island)" },
    },
    {
      id: 'b_hk_roast_bistro',
      x: -60,
      z: 213,
      w: 20,
      d: 16,
      h: 36,
      base: '#450a0a',
      lit: '#fde68a',
      photo: '/assets/aistudio/hkisla1_6faa3cdd.jpg',
      neon: '中環燒味冰室 · CENTRAL ROAST BISTRO',
      neonColor: '#f59e0b',
      elevatorAt: { ex: -47.8, ez: 213, label: 'Central Roast Bistro Tower (HK Island)' },
    },
  ];

  // Reusable Multi-Floor Bay-View Office / Modo Lego Interior Stage
  const activeFloorRig = createActiveBuildingFloorRig(maxAnisotropy);
  crystalMaterials.push(activeFloorRig.crystalWindows);
  root.add(activeFloorRig.group);

  const roofDeckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72 });
  const awningMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.5, roughness: 0.35 });
  const helipadMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.3 });
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });

  const shopfrontTex = createTileableShopfrontTexture(
    'dimsum',
    '九龍茶樓 · 維港冰室',
    'KOWLOON SHOPS & DINING',
    maxAnisotropy
  );
  const shopfrontMat = new THREE.MeshStandardMaterial({ map: shopfrontTex, roughness: 0.4, metalness: 0.15 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5, metalness: 0.35 });
  const restFloorMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.38 });
  const restWallMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 });
  const tableWoodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.55 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.72 });

  // Helper to build a real 3D clickable Dim Sum / Cha Chaan Teng dish on a table
  const addClickableDish = (
    dishIdx: number,
    restaurantId: string,
    restaurantName: string,
    dx: number,
    dy: number,
    dz: number
  ) => {
    const item = DIM_SUM_MENU[dishIdx];
    const dishGrp = new THREE.Group();
    dishGrp.position.set(dx, dy, dz);

    if (item.key === 'milktea' || item.key === 'lemontea') {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.09, 0.28, 10),
        new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.25 })
      );
      cup.position.y = 0.14;
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.03, 12), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
      dishGrp.add(saucer, cup);
    } else {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.14, 14), bambooMat);
      basket.position.y = 0.07;
      for (let p = 0; p < 3; p++) {
        const a = (p / 3) * Math.PI * 2;
        const bun = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 8),
          new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.35 })
        );
        bun.position.set(Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12);
        dishGrp.add(bun);
      }
      dishGrp.add(basket);
    }

    const labelTex = createBilingualSignTexture(item.nameZh, `$${item.priceHkd} · CLICK`, '#090d16', '#fde047', '#38bdf8', maxAnisotropy);
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.32),
      new THREE.MeshStandardMaterial({ map: labelTex, emissiveMap: labelTex, emissive: '#ffffff', emissiveIntensity: 0.45, side: THREE.DoubleSide })
    );
    labelMesh.position.set(0, 0.48, 0);
    dishGrp.add(labelMesh);
    root.add(dishGrp);

    dimSumDishes.push({
      spec: {
        id: `dish_${restaurantId}_${item.key}`,
        restaurantId,
        restaurantName,
        nameZh: item.nameZh,
        jyutping: item.jyutping,
        nameEs: item.nameEs,
        nameEn: item.nameEn,
        priceHkd: item.priceHkd,
        orderPhraseZh: item.orderPhraseZh,
        orderPhraseJyutping: item.orderPhraseJyutping,
        x: dx,
        y: dy,
        z: dz,
      },
      mesh: dishGrp,
    });
  };

  buildingSpecs.forEach((b, bIdx) => {
    const tex = createBuildingFacadeTexture(b.base, b.lit, 0.85, maxAnisotropy);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: b.lit,
      emissiveIntensity: 0.19,
      roughness: 0.45,
      metalness: 0.25,
    });
    const crystalSkin = createCrystalGlassMaterial(bIdx % 2 === 0 ? '#bae6fd' : '#7dd3fc', '#0ea5e9', 0.16, 0.22);
    crystalMaterials.push(crystalSkin);
    neonMaterials.push(mat);

    const isWalkInRestaurant =
      b.id === 'b_hotel_peninsula' || b.id === 'b_harbour_cafe' || b.id === 'b_hk_roast_bistro';

    if (isWalkInRestaurant) {
      // Upper tower starts cleanly above the 3.85m walk-in street-level restaurant hall!
      const upperH = b.h - 3.85;
      const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, upperH, b.d), mat);
      upperMesh.position.set(b.x, 3.85 + upperH / 2, b.z);
      upperMesh.castShadow = !isSoftwareGl && bIdx < 3;
      upperMesh.receiveShadow = true;
      root.add(upperMesh);

      const baseY = b.z > 150 ? 0.2 : 0;
      const openSouth = b.z < 150;
      const frontDoorZ = openSouth ? b.z + b.d / 2 - 0.2 : b.z - b.d / 2 + 0.2;
      const backWallZ = openSouth ? b.z - b.d / 2 + 0.25 : b.z + b.d / 2 - 0.25;

      // Walk-in Dining Hall Interior (3.85m ceiling)
      const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.5, 0.14, b.d - 0.5), restFloorMat);
      hallFloor.position.set(b.x, baseY + 0.06, b.z);
      hallFloor.receiveShadow = true;
      const hallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.85, b.d), restWallMat);
      hallLeft.position.set(b.x - b.w / 2 + 0.25, baseY + 1.92, b.z);
      const hallRight = hallLeft.clone();
      hallRight.position.x = b.x + b.w / 2 - 0.25;
      const hallBack = new THREE.Mesh(new THREE.BoxGeometry(b.w, 3.85, 0.45), restWallMat);
      hallBack.position.set(b.x, baseY + 1.92, backWallZ);

      const doorHalfSpan = (b.w - 5.2) / 2;
      const frontLeftWall = new THREE.Mesh(new THREE.BoxGeometry(doorHalfSpan, 3.85, 0.4), shopfrontMat);
      frontLeftWall.position.set(b.x - b.w / 2 + doorHalfSpan / 2, baseY + 1.92, frontDoorZ);
      const frontRightWall = frontLeftWall.clone();
      frontRightWall.position.x = b.x + b.w / 2 - doorHalfSpan / 2;
      root.add(hallFloor, hallLeft, hallRight, hallBack, frontLeftWall, frontRightWall);

      // Interior warm dining room lighting
      if (!isSoftwareGl) {
        const hallLight = new THREE.PointLight('#fde68a', 1.4, 24, 1.2);
        hallLight.position.set(b.x, baseY + 3.3, b.z);
        root.add(hallLight);
      }

      // Perimeter colliders keeping 5.2m doorway completely open for walking in!
      colliders.push({ minX: b.x - b.w / 2, maxX: b.x - b.w / 2 + 0.6, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2, minY: baseY, maxY: baseY + 3.85 });
      colliders.push({ minX: b.x + b.w / 2 - 0.6, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2, minY: baseY, maxY: baseY + 3.85 });
      colliders.push({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: backWallZ - 0.35, maxZ: backWallZ + 0.35, minY: baseY, maxY: baseY + 3.85 });
      colliders.push({ minX: b.x - b.w / 2, maxX: b.x - 2.6, minZ: frontDoorZ - 0.35, maxZ: frontDoorZ + 0.35, minY: baseY, maxY: baseY + 3.85 });
      colliders.push({ minX: b.x + 2.6, maxX: b.x + b.w / 2, minZ: frontDoorZ - 0.35, maxZ: frontDoorZ + 0.35, minY: baseY, maxY: baseY + 3.85 });
      colliders.push({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2, minY: baseY + 3.9, maxY: b.h - 0.3 });

      // Detailed Bilingual Illustrated Wall Menu Board + 3 Dining Tables + Rich Variety of Foods & Drinks
      const isKowloonDimSum = b.id === 'b_hotel_peninsula';
      const isHkBistro = b.id === 'b_hk_roast_bistro';
      const menuTex = createCanvasTexture(768, 384, (ctx, w, h) => {
        ctx.fillStyle = isHkBistro ? '#3f0e0e' : isKowloonDimSum ? '#450a0a' : '#0c4a6e';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 8;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          isHkBistro
            ? '中環燒味冰室 · MENU HONG KONG'
            : isKowloonDimSum
            ? '九龍茶樓 · MENÚ DIM SUM Y TÉ'
            : '維港冰室 · CHA CHAAN TENG',
          w / 2,
          56
        );
        ctx.font = 'bold 24px monospace';
        ctx.textAlign = 'left';
        const rows = isHkBistro
          ? [
              '🍖 脆皮燒鵝飯 · Ganso Asado ..... HK$68',
              '🍜 鮮蝦雲吞麵 · Fideos Wonton ... HK$46',
              '🥐 鮮油菠蘿包 · Pan Piña ........ HK$16',
              '🧋 絲襪奶茶   · Té con Leche .... HK$24',
            ]
          : isKowloonDimSum
          ? [
              '🥟 晶瑩蝦餃   · Har Gow ......... HK$42',
              '🥟 蟹籽燒賣   · Siu Mai ......... HK$38',
              '🥯 蜜汁叉燒包 · Char Siu Bao .... HK$34',
              '🧋 絲襪奶茶   · Té con Leche .... HK$24',
            ]
          : [
              '🥧 香脆蛋撻   · Egg Tart ........ HK$18',
              '🧋 絲襪奶茶   · Té con Leche .... HK$24',
              '🍋 凍檸茶     · Té Limón Frío ... HK$22',
              '🥐 鮮油菠蘿包 · Pan Piña ........ HK$16',
            ];
        rows.forEach((line, rIdx) => {
          ctx.fillStyle = rIdx % 2 === 0 ? '#f8fafc' : '#bae6fd';
          ctx.fillText(line, 44, 128 + rIdx * 58);
        });
      }, { maxAnisotropy });

      const menuWallSign = new THREE.Mesh(
        new THREE.PlaneGeometry(8.2, 2.25),
        new THREE.MeshStandardMaterial({ map: menuTex, emissiveMap: menuTex, emissive: '#ffffff', emissiveIntensity: 0.42 })
      );
      menuWallSign.position.set(b.x, baseY + 2.35, openSouth ? backWallZ + 0.32 : backWallZ - 0.32);
      if (!openSouth) menuWallSign.rotation.y = Math.PI;
      root.add(menuWallSign);

      const chairCushionMat = new THREE.MeshStandardMaterial({
        color: isHkBistro ? '#ea580c' : isKowloonDimSum ? '#b91c1c' : '#0284c7',
        roughness: 0.62,
      });
      const tableOffsets: Array<[number, number, number]> = isHkBistro
        ? [
            [-4.2, 1.5, 6],
            [4.2, 1.5, 7],
            [0, -1.8, 8],
          ]
        : [
            [-4.2, -1.8, isKowloonDimSum ? 0 : 3],
            [4.2, -1.8, isKowloonDimSum ? 1 : 4],
            [0, -4.4, isKowloonDimSum ? 2 : 5],
          ];
      tableOffsets.forEach(([ox, oz, dIdx], tSeq) => {
        const tx = b.x + ox;
        const tz = b.z + oz;
        const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 16), tableWoodMat);
        tbl.position.set(tx, baseY + 0.78, tz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.76, 10), awningMat);
        leg.position.set(tx, baseY + 0.38, tz);
        root.add(tbl, leg);

        // Decorative side drinks/plates on every table for visual variety
        const sideCup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.06, 0.22, 8),
          new THREE.MeshStandardMaterial({ color: tSeq % 2 === 0 ? '#f59e0b' : '#b45309', roughness: 0.25 })
        );
        sideCup.position.set(tx + 0.46, baseY + 0.93, tz + 0.22);
        const teapot = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 10, 8),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2 })
        );
        teapot.position.set(tx - 0.44, baseY + 0.92, tz - 0.24);
        root.add(sideCup, teapot);

        // 4 Dining Chairs positioned around every table
        for (let c = 0; c < 4; c++) {
          const ang = (c / 4) * Math.PI * 2 + Math.PI / 4;
          const cx = tx + Math.cos(ang) * 1.28;
          const cz = tz + Math.sin(ang) * 1.28;
          const chairGrp = new THREE.Group();
          chairGrp.position.set(cx, baseY + 0.08, cz);
          chairGrp.rotation.y = Math.atan2(tx - cx, tz - cz);
          const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.44), chairCushionMat);
          cSeat.position.y = 0.44;
          const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.07), tableWoodMat);
          cBack.position.set(0, 0.72, -0.19);
          for (const [lx, lz] of [
            [-0.18, -0.17],
            [0.18, -0.17],
            [-0.18, 0.17],
            [0.18, 0.17],
          ] as [number, number][]) {
            const cLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), awningMat);
            cLeg.position.set(lx, 0.21, lz);
            chairGrp.add(cLeg);
          }
          chairGrp.add(cSeat, cBack);
          root.add(chairGrp);
        }

        // Warm hanging pendant lantern above each table
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 12, 10),
          new THREE.MeshStandardMaterial({
            color: isKowloonDimSum || isHkBistro ? '#ef4444' : '#fde047',
            emissive: isKowloonDimSum || isHkBistro ? '#f97316' : '#f59e0b',
            emissiveIntensity: 1.15,
          })
        );
        lantern.position.set(tx, baseY + 3.15, tz);
        root.add(lantern);

        colliders.push({ minX: tx - 0.9, maxX: tx + 0.9, minZ: tz - 0.9, maxZ: tz + 0.9, minY: baseY, maxY: baseY + 1.2 });
        addClickableDish(
          dIdx,
          b.id,
          isHkBistro
            ? '中環燒味冰室 · Central Roast Bistro'
            : isKowloonDimSum
            ? '九龍茶樓 · Kowloon Dim Sum Palace'
            : '維港冰室 · Victoria Cha Chaan Teng',
          tx,
          baseY + 0.84,
          tz
        );
      });

      // Cashier / Bar Counter + Octopus Reader + Side Booth Benches inside Restaurants
      const counterMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.85), tableWoodMat);
      counterMesh.position.set(b.x + 5.2, 0.56, b.z - b.d / 2 + 2.0);
      const octPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.1, 0.26),
        new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#fb923c', emissiveIntensity: 0.85 })
      );
      octPad.position.set(b.x + 3.6, 1.14, b.z - b.d / 2 + 2.1);
      const boothBenchL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.88, 5.2), chairCushionMat);
      boothBenchL.position.set(b.x - b.w / 2 + 1.0, 0.48, b.z - 1.2);
      root.add(counterMesh, octPad, boothBenchL);
    } else {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.castShadow = !isSoftwareGl && bIdx < 5;
      mesh.receiveShadow = true;
      root.add(mesh);

      // Street-level Tileable 7-Eleven/Bakery/Cha-Chaan-Teng Shopfront Facade
      const sfBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.18, 4.1, b.d + 0.18), shopfrontMat);
      sfBand.position.set(b.x, 2.05, b.z);
      root.add(sfBand);

      colliders.push({
        minX: b.x - b.w / 2,
        maxX: b.x + b.w / 2,
        minZ: b.z - b.d / 2,
        maxZ: b.z + b.d / 2,
        minY: 0,
        maxY: b.h - 0.3,
      });
    }

    // Architectural Balcony Ledges & Cornices every 10m for HK street depth
    for (let cy = 4.2; cy < b.h - 3; cy += 10) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.45, 0.35, b.d + 0.45), corniceMat);
      cornice.position.set(b.x, cy, b.z);
      root.add(cornice);
    }

    // Shimmery Crystal Curtain Overlayer on Upper Floors
    const crystalOverlay = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.14, b.h - 4.2, b.d + 0.14), crystalSkin);
    crystalOverlay.position.set(b.x, b.h / 2 + 2.0, b.z);
    root.add(crystalOverlay);

    // Nighttime Office Floor Light Bands that periodically switch off/on individually
    if (b.h >= 24) {
      for (let fl = 0; fl < 2; fl++) {
        const offMat = new THREE.MeshStandardMaterial({
          color: '#0f172a',
          emissive: b.lit,
          emissiveIntensity: 0.03,
          roughness: 0.28,
        });
        const offBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.19, 1.5, b.d + 0.19), offMat);
        offBand.position.set(b.x, 9.5 + fl * (b.h * 0.34), b.z);
        root.add(offBand);
        nightOfficeLights.push({
          mat: offMat,
          baseEmissive: 0.65,
          isOn: (bIdx + fl) % 3 !== 1,
          nextToggleAt: 3 + ((bIdx * 5 + fl * 7) % 14),
        });
      }
    }

    // Real Uploaded Hong Kong Photo Cladding on Main Street/Harbour Face
    const faceZ = b.z > 150 ? b.z - b.d / 2 - 0.12 : b.z + b.d / 2 + 0.12;
    const photoMat = createPhotoPanelMaterial(b.photo, tex, 0.3, maxAnisotropy, true);
    const photoPanel = new THREE.Mesh(new THREE.PlaneGeometry(b.w * 0.88, Math.min(20, b.h * 0.56)), photoMat);
    photoPanel.position.set(b.x, b.h * 0.46 + 2.0, faceZ);
    if (b.z > 150) photoPanel.rotation.y = Math.PI;
    root.add(photoPanel);

    // Double Glass Entrance Door + Canopy Awning (open vestibule on walk-in restaurants)
    const doorZ = b.z > 150 ? b.z - b.d / 2 - 0.2 : b.z + b.d / 2 + 0.2;
    if (!isWalkInRestaurant) {
      const lobbyGlass = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(8.5, b.w * 0.52), 3.6, 0.35),
        new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.42, roughness: 0.12 })
      );
      lobbyGlass.position.set(b.x, 1.85, doorZ);
      const doubleDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.75, 0.44), doorFrameMat);
      doubleDoorFrame.position.set(b.x, 1.4, doorZ + (b.z > 150 ? -0.05 : 0.05));
      const doorSplit = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.7, 0.48), awningMat);
      doorSplit.position.set(b.x, 1.4, doorZ + (b.z > 150 ? -0.06 : 0.06));
      root.add(lobbyGlass, doubleDoorFrame, doorSplit);
    } else {
      // Open walk-in door frame columns left/right of 5m entryway
      for (const dx of [-2.6, 2.6]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.3, 0.35), doorFrameMat);
        post.position.set(b.x + dx, 1.65, doorZ);
        root.add(post);
      }
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(Math.min(9.5, b.w * 0.58), 0.25, 2.2), awningMat);
    canopy.position.set(b.x, 3.85, doorZ + (b.z > 150 ? -1.0 : 1.0));
    root.add(canopy);

    // Extra Side & Rear Double Glass Entrance Doors + Canopies + EXIT/入口 Signs on Offices, Shops & Restaurants
    const sideGlassMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: '#38bdf8',
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.35,
    });
    const exitSignMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#059669',
      emissiveIntensity: 1.1,
      roughness: 0.25,
    });
    // Left & Right side doors
    for (const sideSign of [-1, 1] as const) {
      const sideX = b.x + sideSign * (b.w / 2 + 0.16);
      const sDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.75, 2.9), doorFrameMat);
      sDoorFrame.position.set(sideX, 1.4, b.z);
      const sDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.35, 2.4), sideGlassMat);
      sDoorGlass.position.set(sideX + sideSign * 0.02, 1.42, b.z);
      const sDoorSplit = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.4, 0.1), awningMat);
      sDoorSplit.position.set(sideX + sideSign * 0.04, 1.42, b.z);
      const sCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.2, 4.2), awningMat);
      sCanopy.position.set(sideX + sideSign * 0.72, 3.2, b.z);
      const sExit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.85), exitSignMat);
      sExit.position.set(sideX + sideSign * 0.12, 2.92, b.z);
      root.add(sDoorFrame, sDoorGlass, sDoorSplit, sCanopy, sExit);
    }
    // Rear service / office entrance door
    const rearZ = b.z > 150 ? b.z + b.d / 2 + 0.18 : b.z - b.d / 2 - 0.18;
    const rearOutSign = b.z > 150 ? 1 : -1;
    const rDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.68, 0.34), doorFrameMat);
    rDoorFrame.position.set(b.x, 1.36, rearZ);
    const rDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.3, 0.38), sideGlassMat);
    rDoorGlass.position.set(b.x, 1.38, rearZ + rearOutSign * 0.02);
    const rCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 1.35), awningMat);
    rCanopy.position.set(b.x, 3.12, rearZ + rearOutSign * 0.68);
    const rExit = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.18), exitSignMat);
    rExit.position.set(b.x, 2.86, rearZ + rearOutSign * 0.12);
    root.add(rDoorFrame, rDoorGlass, rCanopy, rExit);

    // Rooftop Observation Surface + Perimeter Parapets + Helipad "H" + Mast
    const roofPad = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.6, 0.16, b.d - 0.6), roofDeckMat);
    roofPad.position.set(b.x, b.h + 0.08, b.z);
    roofPad.receiveShadow = true;
    root.add(roofPad);

    const hRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.1, 20), helipadMat);
    hRing.rotation.x = -Math.PI / 2;
    hRing.position.set(b.x, b.h + 0.18, b.z);
    root.add(hRing);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 5.5, 6), railMat);
    mast.position.set(b.x - b.w * 0.35, b.h + 2.75, b.z - b.d * 0.35);
    root.add(mast);

    for (const [px, pz, pw, pd] of [
      [b.x, b.z + b.d / 2 - 0.15, b.w, 0.28],
      [b.x, b.z - b.d / 2 + 0.15, b.w, 0.28],
      [b.x - b.w / 2 + 0.15, b.z, 0.28, b.d],
      [b.x + b.w / 2 - 0.15, b.z, 0.28, b.d],
    ] as [number, number, number, number][]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.95, pd), roofRailMat);
      parapet.position.set(px, b.h + 0.52, pz);
      root.add(parapet);
    }

    const roofY = b.h + 0.16;
    rooftops.push({
      id: b.id,
      name: `Azotea · ${b.elevatorAt.label}`,
      minX: b.x - b.w / 2 + 0.4,
      maxX: b.x + b.w / 2 - 0.4,
      minZ: b.z - b.d / 2 + 0.4,
      maxZ: b.z + b.d / 2 - 0.4,
      roofY,
    });

    const bridgeW = Math.abs(b.elevatorAt.ex - b.x) > b.w / 2 ? 4.4 : 3.8;
    const bridgeD = Math.abs(b.elevatorAt.ez - b.z) > b.d / 2 ? 4.4 : 3.8;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(bridgeW, 0.28, bridgeD), roofDeckMat);
    bridge.position.set(
      (b.elevatorAt.ex + THREE.MathUtils.clamp(b.elevatorAt.ex, b.x - b.w / 2, b.x + b.w / 2)) / 2,
      roofY - 0.12,
      (b.elevatorAt.ez + THREE.MathUtils.clamp(b.elevatorAt.ez, b.z - b.d / 2, b.z + b.d / 2)) / 2
    );
    root.add(bridge);

    // 7-Stop Panoramic Elevator (G, 1F, 2F, 3F, 4F, 5F, Top Azotea)
    const floorStep = (b.h - 2) / 5.5;
    createBuildingElevator(`elev_${b.id}`, b.elevatorAt.label, b.elevatorAt.ex, b.elevatorAt.ez, roofY + 2.8, [
      { floor: 0, label: 'Planta Calle (G)', desc: 'Puerta Cristal y Vestíbulo', heightY: 0.05 },
      { floor: 1, label: 'Piso 1 (1F · Suite Esmeralda)', desc: 'Oficinas Cristal y Puertas 101–103', heightY: Number((floorStep * 1).toFixed(1)) },
      { floor: 2, label: 'Piso 2 (2F · Suite Cian)', desc: 'Oficinas Vista Bahía y Salas 201–203', heightY: Number((floorStep * 2).toFixed(1)) },
      { floor: 3, label: 'Piso 3 (3F · Suite Índigo)', desc: 'Estudio Ejecutivo 301–303', heightY: Number((floorStep * 3).toFixed(1)) },
      { floor: 4, label: 'Piso 4 (4F · Suite Coral)', desc: 'Habitaciones Color Coral 401–403', heightY: Number((floorStep * 4).toFixed(1)) },
      { floor: 5, label: 'Piso 5 (5F · Penthouse Oro)', desc: 'Ático Panorámico 501–503', heightY: Number((floorStep * 5).toFixed(1)) },
      { floor: 6, label: `Azotea (${b.h}m · Top)`, desc: 'Vistas 360° Hong Kong y Fuegos', heightY: roofY },
    ]);

    const nTex = createBilingualSignTexture(
      b.neon.split('·')[0].trim(),
      b.neon.split('·')[1]?.trim() || 'HONG KONG',
      '#090d16',
      b.neonColor,
      b.neonColor,
      maxAnisotropy
    );
    const nMat = new THREE.MeshStandardMaterial({
      map: nTex,
      emissiveMap: nTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.85,
    });
    neonMaterials.push(nMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.2, 0.35), nMat);
    sign.position.set(b.x, 7.5, doorZ + (b.z > 150 ? -0.45 : 0.45));
    if (b.z > 150) sign.rotation.y = Math.PI;
    // Vertical protruding Hong Kong street blade sign
    const bladeSign = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.4, 2.1), nMat);
    bladeSign.position.set(b.x + b.w * 0.36, 10.5, doorZ + (b.z > 150 ? -1.4 : 1.4));
    root.add(sign, bladeSign);
  });

  // 8. SOFT LAYERED CLOUDS & FLYING VICTORIA HARBOUR BIRDS (SEAGULLS & WHITE EGRETS)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.98,
    transparent: true,
    opacity: 0.88,
  });
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const puffs = 4 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 2.8 + ((p + i) % 3) * 1.15;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat);
      puff.position.set((p - puffs * 0.45) * 3.1, (p % 2) * 0.95, ((p * 2) % 3 - 1) * 1.35);
      puff.scale.set(1.45, 0.56, 1.12);
      cg.add(puff);
    }
    cg.position.set(-130 + i * 22, 54 + (i % 4) * 6.5, -55 + (i % 5) * 38);
    root.add(cg);
    clouds.push(cg);
  }
  // High-altitude cloud deck above Victoria Peak (Y = 96..136m) for flying Tesla cloud exploration
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const puffs = 4 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 4.2 + ((p + i) % 3) * 1.45;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), cloudMat);
      puff.position.set((p - puffs * 0.45) * 4.4, (p % 2) * 1.2, ((p * 2) % 3 - 1) * 1.8);
      puff.scale.set(1.65, 0.52, 1.25);
      cg.add(puff);
    }
    cg.position.set(-175 + i * 32, 96 + (i % 5) * 9.5, -40 + (i % 6) * 76);
    root.add(cg);
    clouds.push(cg);
  }

  const birdBodyMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
  const birdWingTipMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72 });
  const birdBeakMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 });
  for (let i = 0; i < 18; i++) {
    const bg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 6), birdBodyMat);
    body.rotation.x = Math.PI / 2;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), birdBeakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.z = 0.31;
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.22), birdWingTipMat);
    leftWing.position.set(-0.28, 0.02, 0.04);
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.22), birdWingTipMat);
    rightWing.position.set(0.28, 0.02, 0.04);
    bg.add(body, beak, leftWing, rightWing);
    root.add(bg);
    birds.push({
      group: bg,
      leftWing,
      rightWing,
      cx: -65 + (i % 5) * 34,
      cz: 42 + (i % 4) * 26,
      rx: 22 + (i % 4) * 12,
      rz: 14 + (i % 3) * 9,
      alt: 18 + (i % 5) * 4.5,
      speed: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.06),
      phase: i * 0.9,
      flapSpeed: 6.2 + (i % 3) * 1.4,
    });
  }

  // 9. DRIVABLE & AI CIRCULATING VEHICLES (8 KMB BUSES AT U-TERMINUS + 5-STOP LOOP, TAXIS, TESLA EV, HIACE VAN, GT SPORT, BIKES, MOTOS, YACHTS)
  // Full Circular KMB Bus Routes covering Salisbury, Peking, Haiphong & Austin Roads with staggered spacing
  const makeBusFiveStopRoute = (bayZ: number, extendNorth = false): Array<{ x: number; z: number; isStop?: boolean }> =>
    extendNorth
      ? [
          { x: -136, z: bayZ },
          { x: -140, z: 10.5 },
          { x: -112, z: 8.2 },
          { x: -68, z: 8.2, isStop: true }, // Stop 2: Clock Tower
          { x: -26, z: 8.2, isStop: true }, // Stop 3: Salisbury 7-Eleven
          { x: 52, z: 8.2, isStop: true }, // Stop 4: Avenue of Stars / Chatham
          { x: 88, z: 8.2 },
          { x: 88, z: -126 },
          { x: 36, z: -158.2 },
          { x: -34, z: -126, isStop: true }, // Stop 6: Haiphong Rd
          { x: -92, z: -126 },
          { x: -92, z: 13.0 },
          { x: -114, z: 13.8 },
          { x: -136, z: 14.5 },
          { x: -138, z: bayZ },
          { x: -124, z: bayZ, isStop: true },
        ]
      : [
          { x: -136, z: bayZ },
          { x: -140, z: 10.5 },
          { x: -112, z: 8.2 },
          { x: -68, z: 8.2, isStop: true }, // Stop 2: Clock Tower
          { x: -26, z: 8.2, isStop: true }, // Stop 3: Salisbury 7-Eleven
          { x: 52, z: 8.2, isStop: true }, // Stop 4: Avenue of Stars / Chatham
          { x: 88, z: 8.2 },
          { x: 88, z: -45.5 },
          { x: 24, z: -45.5, isStop: true }, // Stop 5: Peking Road / TST Tower
          { x: -58, z: -45.5, isStop: true }, // Stop 5B: Canton Dim Sum
          { x: -92, z: -45.5 },
          { x: -92, z: 13.0 },
          { x: -114, z: 13.8 },
          { x: -136, z: 14.5 },
          { x: -138, z: bayZ },
          { x: -124, z: bayZ, isStop: true }, // Stop 1: Return to Terminus Bay
        ];

  const lineConfigs: Array<{
    line: string;
    dest: string;
    variant: 'red' | 'green';
    bayZ: number;
    initCycle: number;
    loopWp: number;
    extendNorth: boolean;
  }> = [
    { line: '1', dest: '竹園 CHUK YUEN', variant: 'red', bayZ: 17.5, initCycle: 288, loopWp: 3, extendNorth: false },
    { line: '1A', dest: '秀茂坪 SAU MAU PING', variant: 'red', bayZ: 21.5, initCycle: 215, loopWp: 7, extendNorth: true },
    { line: '2', dest: '蘇屋 SO UK EV', variant: 'green', bayZ: 25.5, initCycle: 140, loopWp: 10, extendNorth: true },
    { line: '6', dest: '荔枝角 LAI CHI KOK EV', variant: 'green', bayZ: 29.5, initCycle: 70, loopWp: 12, extendNorth: false },
  ];

  const terminusBuses: DrivableVehicle[] = [];
  lineConfigs.forEach((cfg, bIdx) => {
    const route = makeBusFiveStopRoute(cfg.bayZ, cfg.extendNorth);
    // Bus A: Waiting / Boarding inside U-shaped Bus Terminus Bay
    const bayBus = createKmbBus(`bus_${cfg.line.toLowerCase()}_bay`, -124, cfg.bayZ, -Math.PI / 2, cfg.variant, cfg.line, cfg.dest);
    bayBus.aiState = { route, waypointIdx: 0, baseSpeed: 6.2 + (bIdx % 2) * 0.4, stopTimer: 0, occupied: true };
    if (bayBus.busRuntime) {
      bayBus.busRuntime.bayIndex = bIdx;
      bayBus.busRuntime.cycleTimer = cfg.initCycle;
      bayBus.busRuntime.status = 'bay_waiting';
      bayBus.busRuntime.bayPos = { x: -124, z: cfg.bayZ, yaw: -Math.PI / 2 };
      bayBus.busRuntime.bayRoute = route;
      if (cfg.initCycle > 280) {
        bayBus.busRuntime.status = 'boarding';
        triggerBusBoardingWave(bayBus, 4);
      }
    }

    // Bus B: Active on the circular street route (staggered well apart)
    const wpStart = route[cfg.loopWp % route.length];
    const wpNext = route[(cfg.loopWp + 1) % route.length];
    const startYaw = Math.atan2(wpNext.x - wpStart.x, wpNext.z - wpStart.z);
    const loopBus = createKmbBus(`bus_${cfg.line.toLowerCase()}_loop`, wpStart.x, wpStart.z, startYaw, cfg.variant, cfg.line, cfg.dest);
    loopBus.aiState = { route, waypointIdx: (cfg.loopWp + 1) % route.length, baseSpeed: 6.5 + bIdx * 0.25, stopTimer: 0, occupied: true };
    if (loopBus.busRuntime) {
      loopBus.busRuntime.bayIndex = bIdx;
      loopBus.busRuntime.cycleTimer = 0;
      loopBus.busRuntime.status = 'en_route';
      loopBus.busRuntime.bayPos = { x: -124, z: cfg.bayZ, yaw: -Math.PI / 2 };
      loopBus.busRuntime.bayRoute = route;
    }

    terminusBuses.push(bayBus, loopBus);
  });

  const taxiLoopA: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: 6, z: 13.0 },
    { x: -92, z: 13.0 },
    { x: -92, z: -45.5 },
    { x: 0, z: -45.5 },
    { x: 0, z: 13.0 },
  ];
  const taxiLoopB: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: 3.8, z: -16 },
    { x: 3.8, z: -88 },
    { x: 88, z: -88 },
    { x: 88, z: 8.2 },
    { x: 3.8, z: 8.2 },
  ];

  const taxi1 = createHkTaxi('taxi_red_1', 6, 13.0, -Math.PI / 2, 'red', false);
  taxi1.aiState = { route: taxiLoopA, waypointIdx: 1, baseSpeed: 8.0, stopTimer: 0, occupied: false, isAvailableTaxi: true };
  const taxi2 = createHkTaxi('taxi_red_2', 3.8, -16, 0, 'red', true);
  taxi2.aiState = { route: taxiLoopB, waypointIdx: 1, baseSpeed: 8.4, stopTimer: 0, occupied: true, isAvailableTaxi: false };
  const taxi3 = createHkTaxi('taxi_joie_1', -52, 8.2, Math.PI / 2, 'joie', false);
  taxi3.aiState = { route: taxiLoopA, waypointIdx: 3, baseSpeed: 7.8, stopTimer: 0, occupied: false, isAvailableTaxi: true };
  const taxi4 = createHkTaxi('taxi_red_4', 76, -45.5, -Math.PI / 2, 'red', true);
  taxi4.aiState = { route: taxiLoopB, waypointIdx: 3, baseSpeed: 8.2, stopTimer: 0, occupied: true, isAvailableTaxi: false };

  // 4 Authentic Hong Kong Green+Beige & Red+Beige Minibuses (小巴) on Street Loops with Stops
  const minibusGreenRouteA: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: -102, z: 8.2, isStop: true }, // Green Minibus 8 Stand
    { x: 0, z: 8.2 },
    { x: 72, z: 8.2, isStop: true },
    { x: 88, z: 8.2 },
    { x: 88, z: -45.5 },
    { x: 10, z: -45.5, isStop: true },
    { x: -92, z: -45.5 },
    { x: -92, z: 13.0 },
  ];
  const minibusGreenRouteB: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: 72, z: 8.2, isStop: true }, // Green Minibus 26 Stand
    { x: 88, z: 8.2 },
    { x: 88, z: -126 },
    { x: -34, z: -126, isStop: true },
    { x: -92, z: -126 },
    { x: -92, z: 13.0 },
    { x: -102, z: 8.2, isStop: true },
  ];
  const minibusRedRouteA: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: -90, z: -36, isStop: true }, // Red Minibus Mong Kok Stand on Canton Rd
    { x: -90, z: -126 },
    { x: 0, z: -126 },
    { x: 0, z: -45.5 },
    { x: -58, z: -45.5, isStop: true },
    { x: -90, z: -45.5 },
  ];
  const minibusRedRouteB: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: 10, z: -45.5, isStop: true }, // Red Minibus Hung Hom Stand on Peking Rd
    { x: -86, z: -45.5 },
    { x: -86, z: 13.0 },
    { x: 72, z: 13.0 },
    { x: 88, z: 8.2 },
    { x: 88, z: -45.5 },
  ];

  const mbGreen8 = createHkMinibus('minibus_gmb_8', -102, 8.2, Math.PI / 2, 'green_beige', '8', '尖沙咀碼頭 · HERITAGE');
  mbGreen8.aiState = { route: minibusGreenRouteA, waypointIdx: 1, baseSpeed: 7.4, stopTimer: 0, occupied: true };
  const mbGreen26 = createHkMinibus('minibus_gmb_26', 72, 8.2, Math.PI / 2, 'green_beige', '26', '柯士甸道 · AUSTIN');
  mbGreen26.aiState = { route: minibusGreenRouteB, waypointIdx: 1, baseSpeed: 7.5, stopTimer: 0, occupied: true };
  const mbRedMk = createHkMinibus('minibus_red_mk', -90, -36, Math.PI, 'red_beige', '旺角', '旺角 · MONG KOK');
  mbRedMk.aiState = { route: minibusRedRouteA, waypointIdx: 1, baseSpeed: 7.8, stopTimer: 0, occupied: true };
  const mbRedHh = createHkMinibus('minibus_red_hh', 10, -45.5, -Math.PI / 2, 'red_beige', '紅磡', '紅磡 · HUNG HOM');
  mbRedHh.aiState = { route: minibusRedRouteB, waypointIdx: 1, baseSpeed: 7.6, stopTimer: 0, occupied: true };

  // Bridge + HK Island Circular Loop Vehicles (Trucks, Buses, Minibuses, Vans, Sedans, Taxis & Motorbikes in Both Lanes)
  const bridgeSouthRoute: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: 132.4, z: 12 },
    { x: 132.4, z: 188 },
    { x: 132.4, z: 228 },
    { x: 48, z: 228, isStop: true },
    { x: -8, z: 228 },
    { x: -92, z: 228 },
    { x: -92, z: 294 },
    { x: 14, z: 294, isStop: true },
    { x: 139.6, z: 294 },
    { x: 139.6, z: 198, isStop: true },
    { x: 139.6, z: 12 },
    { x: 88, z: 12 },
    { x: 88, z: -45.5 },
    { x: 132.4, z: -45.5 },
  ];
  const hkCircularRouteCw: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: -86, z: 198 },
    { x: -16, z: 198, isStop: true },
    { x: 64, z: 198, isStop: true },
    { x: 134, z: 198 },
    { x: 134, z: 294 },
    { x: 24, z: 294, isStop: true },
    { x: -90, z: 294 },
    { x: -90, z: 228, isStop: true },
  ];
  const hkCircularRouteCcw: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: 138, z: 292 },
    { x: 48, z: 292 },
    { x: -88, z: 292 },
    { x: -88, z: 195 },
    { x: 8, z: 195, isStop: true },
    { x: 138, z: 195 },
    { x: 138, z: 12 },
    { x: 88, z: 12 },
    { x: 88, z: 8.2 },
    { x: 132, z: 8.2 },
    { x: 132, z: 195 },
    { x: 132, z: 228 },
    { x: 138, z: 228 },
  ];

  const bridgeTruck1 = createHkTruck('truck_harbour_1', 132.4, 58, 0, '#1d4ed8', '貨運快線 · HK CARGO');
  bridgeTruck1.group.position.y = bridgeDeckHeight(58);
  bridgeTruck1.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 7.4, stopTimer: 0, occupied: true };

  const bridgeTruck2 = createHkTruck('truck_harbour_2', 139.6, 134, Math.PI, '#dc2626', '九龍物流 · KOWLOON LOGI');
  bridgeTruck2.group.position.y = bridgeDeckHeight(134);
  bridgeTruck2.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 7.6, stopTimer: 0, occupied: true };

  const hkBus101 = createKmbBus('bus_hk_101', -16, 198, Math.PI / 2, 'red', '101', '中環過海 · CENTRAL');
  hkBus101.group.position.y = 0.2;
  hkBus101.aiState = { route: hkCircularRouteCw, waypointIdx: 2, baseSpeed: 6.4, stopTimer: 0, occupied: true };

  const hkBus905 = createKmbBus('bus_hk_905', 139.6, 94, Math.PI, 'green', '905', '灣仔半山 · MID-LEVELS');
  hkBus905.group.position.y = bridgeDeckHeight(94);
  hkBus905.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 6.8, stopTimer: 0, occupied: true };

  const hkMinibusGreen = createHkMinibus('minibus_hk_gmb_1', 24, 294, -Math.PI / 2, 'green_beige', '1', '山頂半山 · MID-LEVELS');
  hkMinibusGreen.group.position.y = 0.2;
  hkMinibusGreen.aiState = { route: hkCircularRouteCw, waypointIdx: 6, baseSpeed: 7.5, stopTimer: 0, occupied: true };

  const hkMinibusRed = createHkMinibus('minibus_hk_red_1', 132.4, 152, 0, 'red_beige', '西環', '西環中環 · CENTRAL');
  hkMinibusRed.group.position.y = bridgeDeckHeight(152);
  hkMinibusRed.aiState = { route: hkCircularRouteCcw, waypointIdx: 11, baseSpeed: 7.8, stopTimer: 0, occupied: true };

  const bridgeVan = createHkVan('van_bridge_1', 139.6, 48, Math.PI);
  bridgeVan.group.position.y = bridgeDeckHeight(48);
  bridgeVan.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 8.6, stopTimer: 0, occupied: true };

  const hkSportLoop = createSportSedan('sport_hk_loop_1', -45, 228, Math.PI / 2, '#0ea5e9');
  hkSportLoop.group.position.y = 0.2;
  hkSportLoop.aiState = { route: hkCircularRouteCw, waypointIdx: 4, baseSpeed: 9.2, stopTimer: 0, occupied: true };

  const hkTaxiLoop = createHkTaxi('taxi_hk_island_1', 48, 228, Math.PI, 'red', false);
  hkTaxiLoop.group.position.y = 0.2;
  hkTaxiLoop.aiState = { route: hkCircularRouteCw, waypointIdx: 5, baseSpeed: 8.1, stopTimer: 0, occupied: false, isAvailableTaxi: true };

  const bridgeMotoNorth = createDeliveryMotorbike('moto_bridge_n', 131.8, 108, 0);
  bridgeMotoNorth.group.position.y = bridgeDeckHeight(108);
  bridgeMotoNorth.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 10.2, stopTimer: 0, occupied: true };

  const bridgeMotoSouth = createDeliveryMotorbike('moto_bridge_s', 140.4, 72, Math.PI);
  bridgeMotoSouth.group.position.y = bridgeDeckHeight(72);
  bridgeMotoSouth.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 10.4, stopTimer: 0, occupied: true };

  const hkNorthPointBusRoute: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: -124, z: 198, isStop: true },
    { x: 14, z: 198, isStop: true },
    { x: 118, z: 198, isStop: true },
    { x: 194, z: 198, isStop: true },
    { x: 252, z: 198, isStop: true },
    { x: 296, z: 198 },
    { x: 296, z: 228 },
    { x: 194, z: 228, isStop: true },
    { x: -124, z: 228 },
  ];
  const hkNorthPointBus10 = createKmbBus('bus_hk_10_np', 194, 198, Math.PI / 2, 'red', '10', '北角碼頭 · NORTH POINT PIER');
  hkNorthPointBus10.group.position.y = 0.2;
  hkNorthPointBus10.aiState = { route: hkNorthPointBusRoute, waypointIdx: 4, baseSpeed: 6.8, stopTimer: 0, occupied: true };

  const hkEastTaxi = createHkTaxi('taxi_hk_north_point', 252, 228, -Math.PI / 2, 'red', false);
  hkEastTaxi.group.position.y = 0.2;
  hkEastTaxi.aiState = { route: hkNorthPointBusRoute, waypointIdx: 7, baseSpeed: 8.6, stopTimer: 0, occupied: false, isAvailableTaxi: true };

  // Extra Streets Expansion: TST (Granville Circuit, Mody Lane Cross, Cameron Rd) & HK Island (Lockhart, Gloucester, Cotton Tree, North Point Link)
  const extraDashMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  const extraCurbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 });
  const addExtraRoad = (cx: number, cz: number, length: number, width: number, y: number, alongX: boolean) => {
    const rw = alongX ? length : width;
    const rd = alongX ? width : length;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.04, rd), asphaltMat);
    strip.position.set(cx, y, cz);
    strip.receiveShadow = true;
    root.add(strip);
    const dashCount = Math.max(2, Math.floor(length / 7.5));
    for (let di = 0; di < dashCount; di++) {
      const t = (di + 0.5) / dashCount - 0.5;
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? 3.2 : 0.22, 0.048, alongX ? 0.22 : 3.2),
        extraDashMat
      );
      dash.position.set(alongX ? cx + t * (length - 4) : cx, y + 0.015, alongX ? cz : cz + t * (length - 4));
      root.add(dash);
    }
    // Sidewalk curb borders
    for (const cs of [-1, 1] as const) {
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? length : 0.35, 0.11, alongX ? 0.35 : length),
        extraCurbMat
      );
      curb.position.set(alongX ? cx : cx + cs * (width / 2 + 0.18), y + 0.04, alongX ? cz + cs * (width / 2 + 0.18) : cz);
      root.add(curb);
    }
  };
  // TST / Kowloon new streets
  addExtraRoad(68, -82, 46, 7.6, 0.018, true);   // Granville Circuit (加連威老道)
  addExtraRoad(44, -32, 88, 7.2, 0.018, true);   // Mody Lane Cross (麼地道東)
  addExtraRoad(2, -94, 96, 8.2, 0.018, true);    // Cameron Road (金馬倫道)
  // HK Island new streets
  addExtraRoad(128, 212, 86, 8.0, 0.205, true);  // Lockhart Road Link (駱克道)
  addExtraRoad(142, 186, 94, 8.0, 0.205, true);  // Gloucester Harbour Link (告士打道)
  addExtraRoad(12, 246, 96, 8.4, 0.205, false);  // Cotton Tree Drive (紅棉路)
  addExtraRoad(252, 178, 84, 7.8, 0.205, true);  // North Point Harbour Link (北角海旁道)

  // Extra Double-Decker KMB Buses (TST, HK Island & Cross-Harbour Bridge both ways)
  const tstBusRouteEast: Array<{ x: number; z: number; isStop?: boolean }> = [
    { x: -116, z: 12, isStop: true },
    { x: -24, z: 12, isStop: true },
    { x: 64, z: 12, isStop: true },
    { x: 88, z: 12 },
    { x: 88, z: -45.5 },
    { x: -24, z: -45.5, isStop: true },
    { x: -116, z: -45.5 },
  ];
  const extraBus260X = createKmbBus('bus_kmb_260x', -62, 12, Math.PI / 2, 'red', '260X', '尖沙咀東 · TST EAST');
  extraBus260X.aiState = { route: tstBusRouteEast, waypointIdx: 1, baseSpeed: 6.4, stopTimer: 0, occupied: true };
  const extraBus1A = createKmbBus('bus_kmb_1a', 52, -45.5, -Math.PI / 2, 'green', '1A', '星光大道 · STAR FERRY');
  extraBus1A.aiState = { route: tstBusRouteEast, waypointIdx: 5, baseSpeed: 6.1, stopTimer: 0, occupied: true };
  const extraBusBridgeN = createKmbBus('bus_kmb_112_br', 132.4, 122, 0, 'red', '112', '銅鑼灣過海 · CWB');
  extraBusBridgeN.group.position.y = bridgeDeckHeight(122);
  extraBusBridgeN.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 6.6, stopTimer: 0, occupied: true };
  const extraBusBridgeS = createKmbBus('bus_kmb_104_br', 139.6, 42, Math.PI, 'green', '104', '九龍尖沙咀 · TST');
  extraBusBridgeS.group.position.y = bridgeDeckHeight(42);
  extraBusBridgeS.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 6.7, stopTimer: 0, occupied: true };
  const extraBusHk72 = createKmbBus('bus_hk_72', 82, 228, -Math.PI / 2, 'red', '72', '銅鑼灣 · CAUSEWAY BAY');
  extraBusHk72.group.position.y = 0.2;
  extraBusHk72.aiState = { route: hkCircularRouteCw, waypointIdx: 6, baseSpeed: 6.3, stopTimer: 0, occupied: true };
  const extraBusNp23 = createKmbBus('bus_hk_23_np', 120, 198, Math.PI / 2, 'green', '23', '北角 · NORTH POINT');
  extraBusNp23.group.position.y = 0.2;
  extraBusNp23.aiState = { route: hkNorthPointBusRoute, waypointIdx: 3, baseSpeed: 6.5, stopTimer: 0, occupied: true };

  // Extra HK Minibuses (3 Green GMB + 3 Red RMB including Bridge Crossings)
  const extraGmb6 = createHkMinibus('minibus_gmb_6_tst', 14, 12, Math.PI / 2, 'green_beige', '6', '黃埔 · WHAMPOA');
  extraGmb6.aiState = { route: tstBusRouteEast, waypointIdx: 2, baseSpeed: 7.7, stopTimer: 0, occupied: true };
  const extraGmb40 = createHkMinibus('minibus_gmb_40_br', 132.4, 34, 0, 'green_beige', '40', '赤柱 · STANLEY');
  extraGmb40.group.position.y = bridgeDeckHeight(34);
  extraGmb40.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 8.0, stopTimer: 0, occupied: true };
  const extraGmb69 = createHkMinibus('minibus_gmb_69_np', 224, 198, Math.PI / 2, 'green_beige', '69', '北角碼頭 · NP PIER');
  extraGmb69.group.position.y = 0.2;
  extraGmb69.aiState = { route: hkNorthPointBusRoute, waypointIdx: 5, baseSpeed: 7.9, stopTimer: 0, occupied: true };
  const extraRmbMk2 = createHkMinibus('minibus_rmb_mk_br', 139.6, 166, Math.PI, 'red_beige', '旺角', '旺角 · MONG KOK');
  extraRmbMk2.group.position.y = bridgeDeckHeight(166);
  extraRmbMk2.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 8.2, stopTimer: 0, occupied: true };
  const extraRmbCwb = createHkMinibus('minibus_rmb_cwb', -42, 198, Math.PI / 2, 'red_beige', '銅鑼灣', '銅鑼灣 · CWB');
  extraRmbCwb.group.position.y = 0.2;
  extraRmbCwb.aiState = { route: hkCircularRouteCw, waypointIdx: 2, baseSpeed: 7.8, stopTimer: 0, occupied: true };
  const extraRmbKt = createHkMinibus('minibus_rmb_kt', -84, -45.5, Math.PI / 2, 'red_beige', '觀塘', '觀塘 · KWUN TONG');
  extraRmbKt.aiState = { route: tstBusRouteEast, waypointIdx: 4, baseSpeed: 7.6, stopTimer: 0, occupied: true };

  // GoGoVan Branded Delivery Vans (Moving across Bridge, TST, HK Island + Parked Drivable)
  const gogoBridgeS = createGoGoVan('gogovan_bridge_s', 132.4, 82, 0);
  gogoBridgeS.group.position.y = bridgeDeckHeight(82);
  gogoBridgeS.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 9.0, stopTimer: 0, occupied: true };
  const gogoBridgeN = createGoGoVan('gogovan_bridge_n', 139.6, 118, Math.PI);
  gogoBridgeN.group.position.y = bridgeDeckHeight(118);
  gogoBridgeN.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 9.2, stopTimer: 0, occupied: true };
  const gogoTstAi = createGoGoVan('gogovan_tst_ai', -34, 8.2, -Math.PI / 2);
  gogoTstAi.aiState = { route: tstBusRouteEast, waypointIdx: 0, baseSpeed: 8.4, stopTimer: 0, occupied: true };
  const gogoHkAi = createGoGoVan('gogovan_hk_ai', 52, 198, Math.PI / 2);
  gogoHkAi.group.position.y = 0.2;
  gogoHkAi.aiState = { route: hkCircularRouteCw, waypointIdx: 3, baseSpeed: 8.6, stopTimer: 0, occupied: true };
  const gogoParked = createGoGoVan('gogovan_parked_1', 64, 15.2, -Math.PI / 2);

  // Extra Bridge Traffic Cars & Taxis (Smooth continuous two-way movement)
  const bridgeTaxiS = createHkTaxi('taxi_bridge_extra_s', 132.4, 142, 0, 'red', false);
  bridgeTaxiS.group.position.y = bridgeDeckHeight(142);
  bridgeTaxiS.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 8.9, stopTimer: 0, occupied: false, isAvailableTaxi: true };
  const bridgeTaxiN = createHkTaxi('taxi_bridge_extra_n', 139.6, 62, Math.PI, 'red', false);
  bridgeTaxiN.group.position.y = bridgeDeckHeight(62);
  bridgeTaxiN.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 9.1, stopTimer: 0, occupied: false, isAvailableTaxi: true };
  const bridgeSportS = createSportSedan('sport_bridge_extra_s', 132.4, 168, 0, '#f59e0b');
  bridgeSportS.group.position.y = bridgeDeckHeight(168);
  bridgeSportS.aiState = { route: bridgeSouthRoute, waypointIdx: 1, baseSpeed: 10.6, stopTimer: 0, occupied: true };
  const bridgeSportN = createSportSedan('sport_bridge_extra_n', 139.6, 152, Math.PI, '#10b981');
  bridgeSportN.group.position.y = bridgeDeckHeight(152);
  bridgeSportN.aiState = { route: bridgeSouthRoute, waypointIdx: 10, baseSpeed: 10.4, stopTimer: 0, occupied: true };

  // GoGoVan Courier Driver standing near parked GoGoVan with parcel box
  const gogoCourier = createArticulatedAvatar({
    skinColor: '#eab696',
    hairColor: '#1c1917',
    shirtColor: '#059669',
    pantsColor: '#0f172a',
    shoeColor: '#1e293b',
    handItem: 'bag',
  });
  gogoCourier.root.position.set(60.5, 0, 16.5);
  gogoCourier.root.rotation.y = Math.PI / 2;
  root.add(gogoCourier.root);

  const vehicles: DrivableVehicle[] = [
    ...terminusBuses,
    mbGreen8,
    mbGreen26,
    mbRedMk,
    mbRedHh,
    extraBus260X,
    extraBus1A,
    extraBusBridgeN,
    extraBusBridgeS,
    extraBusHk72,
    extraBusNp23,
    extraGmb6,
    extraGmb40,
    extraGmb69,
    extraRmbMk2,
    extraRmbCwb,
    extraRmbKt,
    gogoBridgeS,
    gogoBridgeN,
    gogoTstAi,
    gogoHkAi,
    gogoParked,
    bridgeTaxiS,
    bridgeTaxiN,
    bridgeSportS,
    bridgeSportN,
    bridgeTruck1,
    bridgeTruck2,
    hkBus101,
    hkBus905,
    hkNorthPointBus10,
    hkEastTaxi,
    hkMinibusGreen,
    hkMinibusRed,
    bridgeVan,
    hkSportLoop,
    hkTaxiLoop,
    bridgeMotoNorth,
    bridgeMotoSouth,
    taxi1,
    taxi2,
    taxi3,
    taxi4,
    createTeslaCar('tesla_model_y_1', 22, 13.2, Math.PI / 2, '#f8fafc'),
    createTeslaCar('tesla_model_y_2', -90, -20, 0, '#1e3a8a'),
    createTeslaVariant('tesla_model_3_hk', 'model_3', 38, 13.2, Math.PI / 2, '#0ea5e9'),
    createTeslaVariant('tesla_model_s_plaid_hk', 'model_s_plaid', -32, 13.2, Math.PI / 2, '#dc2626'),
    createTeslaVariant('tesla_model_x_hk', 'model_x', 62, 18.6, Math.PI / 2, '#f8fafc'),
    createTeslaVariant('tesla_cybertruck_hk', 'cybertruck', 102, 18.6, Math.PI / 2, '#94a3b8'),
    createBydVehicle('byd_yangwang_u9_bay', 'yangwang_u9', 150, 12.2, Math.PI),
    createBydVehicle('byd_yangwang_u8_bay', 'yangwang_u8', 162, 12.2, Math.PI),
    createBydVehicle('byd_seal_bay', 'seal', 174, 12.2, Math.PI),
    createBydVehicle('byd_han_bay', 'han', 184, 12.2, Math.PI),
    createBydVehicle('byd_tang_bay', 'tang', 140, 21.2, Math.PI / 2),
    createBydVehicle('byd_atto3_bay', 'atto3', 158, 21.2, Math.PI / 2),
    createBydVehicle('byd_dolphin_bay', 'dolphin', 176, 21.2, Math.PI / 2),
    createHkVan('van_hk_express_1', 48, 8.2, -Math.PI / 2),
    createSportSedan('sport_gt_1', -12, -45.5, Math.PI / 2, '#dc2626'),
    createCityBicycle('bike_tst_1', -8, 19.2, Math.PI / 4),
    createCityBicycle('bike_tst_2', 24, 18.8, -Math.PI / 3),
    createDeliveryMotorbike('moto_delivery_1', -14, 14.5, Math.PI / 2),
    createPilotableYacht('yacht_pier_1', 48.5, 59.5, 0),
    createPilotableYacht('yacht_pier_2', -62, 59.5, 0),
    createPilotableYacht('yacht_cwb_shelter', 176, 144.5, Math.PI),
  ];
  vehicles.forEach((v) => root.add(v.group));

  // Giant BYD Flagship Dealership, Expanded Ocean/Islands, Streets & Real-Scale Ro-Ro Car Carrier
  const bydDealership = buildBydDealership(166, -6);
  root.add(bydDealership.group);
  const streetExpansion = buildExpandedStreetsAndDetails(asphaltMat);
  root.add(streetExpansion.group);
  const expandedOceanGroup = buildExpandedOceanAndIslands(waterMat);
  root.add(expandedOceanGroup);
  const bydRoRo = buildBydRoRoShip(-192, 88);
  root.add(bydRoRo.group);

  // Moving AI Food Delivery Riders along Salisbury Road
  const makeAiDeliveryRider = (startX: number, z: number, dir: 1 | -1, speed: number) => {
    const bike = createDeliveryMotorbike(`ai_moto_${startX}`, startX, z, dir === 1 ? Math.PI / 2 : -Math.PI / 2);
    const riderAvatar = createArticulatedAvatar({
      skinColor: '#eab696',
      hairColor: '#0f172a',
      shirtColor: '#ec4899',
      pantsColor: '#1e293b',
      shoeColor: '#0f172a',
    });
    riderAvatar.root.position.set(0, 0.25, -0.08);
    riderAvatar.leftLeg.rotation.x = -0.65;
    riderAvatar.rightLeg.rotation.x = -0.65;
    riderAvatar.leftArm.rotation.x = -0.85;
    riderAvatar.rightArm.rotation.x = -0.85;
    bike.group.add(riderAvatar.root);
    root.add(bike.group);
    aiRiders.push({ group: bike.group, x: startX, z, dir, minX: -120, maxX: 98, speed });
  };
  makeAiDeliveryRider(-40, 12.8, 1, 9.5);
  makeAiDeliveryRider(35, 8.0, -1, 10.5);

  const centralNorthPointWaypoints = [
    { x: 12, z: 145 },
    { x: 119, z: 142 },
    { x: 185, z: 140 },
    { x: 252, z: 142 },
    { x: 185, z: 136 },
    { x: 119, z: 138 },
  ];
  const northPointCentralReturnWaypoints = [
    { x: 252, z: 142 },
    { x: 185, z: 136 },
    { x: 119, z: 138 },
    { x: 12, z: 145 },
    { x: 119, z: 142 },
    { x: 185, z: 140 },
  ];

  const vessels: HarbourVessel[] = [
    createHarbourVessel('vessel_sunferry_central_np_1', 'sun_ferry', 12, 145, 1, centralNorthPointWaypoints),
    createHarbourVessel('vessel_sunferry_central_np_2', 'sun_ferry', 252, 142, -1, northPointCentralReturnWaypoints),
    createHarbourVessel('vessel_sunferry_hunghom_np', 'sun_ferry', 195, 58, 1, [
      { x: 195, z: 58 },
      { x: 252, z: 139 },
    ]),
    createHarbourVessel('vessel_starferry_tst_central', 'star_ferry', -118, 59, 1, [
      { x: -118, z: 59 },
      { x: -48, z: 146 },
    ]),
    createHarbourVessel('vessel_starferry_tst_wanchai', 'star_ferry', -110, 62, 1, [
      { x: -110, z: 62 },
      { x: 119, z: 144 },
    ]),
    createHarbourVessel('vessel_ferry_1', 'star_ferry', -40, 72, 1),
    createHarbourVessel('vessel_yacht_1', 'yacht', 35, 84, -1),
    createHarbourVessel('vessel_police_1', 'police', -85, 94, 1),
    createHarbourVessel('vessel_fishing_1', 'fishing', 60, 102, -1),
    createHarbourVessel('vessel_cargo_1', 'container', -20, 114, 1),
    createHarbourVessel('vessel_cargo_2', 'container', 85, 124, -1),
    createHarbourVessel('vessel_cargo_3', 'container', -115, 134, 1),
    createHarbourVessel('vessel_cargo_4', 'container', 210, 118, -1),
    createHarbourVessel('vessel_cargo_5', 'container', -75, 129, 1),
    createHarbourVessel('vessel_cargo_6', 'container', 155, 88, -1),
    // Extra Victoria Harbour Vessels (Boats, Ferries, Yachts, Police & Sampans: 15 -> 23)
    createHarbourVessel('vessel_starferry_extra_1', 'star_ferry', -72, 82, 1),
    createHarbourVessel('vessel_sunferry_extra_1', 'sun_ferry', 72, 74, -1),
    createHarbourVessel('vessel_yacht_extra_1', 'yacht', -14, 68, 1),
    createHarbourVessel('vessel_yacht_extra_2', 'yacht', 112, 92, -1),
    createHarbourVessel('vessel_police_extra_1', 'police', 184, 78, -1),
    createHarbourVessel('vessel_fishing_extra_1', 'fishing', -105, 108, 1),
    createHarbourVessel('vessel_fishing_extra_2', 'fishing', 238, 104, -1),
    createHarbourVessel('vessel_cargo_extra_7', 'container', 26, 136, 1),
  ];
  vessels.push(bydRoRo.vessel);
  vessels.forEach((v) => {
    if (v.id !== bydRoRo.vessel.id) root.add(v.group);
    vehicles.push(createPilotableCockpitFromVessel(v));
  });

  // 10. LIVING NPC ECOSYSTEM
  const npcSpecs: Array<{
    id: string;
    name: string;
    occupation: string;
    personality: string;
    archetype: ActiveNpcProfile['archetype'];
    landmark: string;
    x: number;
    y: number;
    z: number;
    walkRadius: number;
    walkSpeed: number;
    shirt: string;
    pants: string;
    hair: string;
    hand?: 'phone' | 'coffee' | 'bag' | 'camera' | 'none';
    backpack?: boolean;
    glasses?: boolean;
    hasSuitcase?: boolean;
    isFemaleExec?: boolean;
    isGroupOrPhone?: boolean;
    umbrellaColor: string;
    isPhotoEvent?: boolean;
    isOutdoor: boolean;
  }> = [
    {
      id: 'npc_elder_chan',
      name: '陳伯 · Abuelo Chan',
      occupation: 'Vecino veterano de Kowloon',
      personality: 'Sabio, amable, experto en casas de té Dim Sum y la historia del Clock Tower',
      archetype: 'elder',
      landmark: 'Clock Tower (尖沙咀鐘樓)',
      x: -89,
      y: 0,
      z: 27,
      walkRadius: 4.5,
      walkSpeed: 0.55,
      shirt: '#cbd5e1',
      pants: '#334155',
      hair: '#e2e8f0',
      hand: 'none',
      glasses: true,
      umbrellaColor: '#1e293b',
      isOutdoor: true,
    },
    {
      id: 'npc_exec_may',
      name: 'May · Ejecutiva Central',
      occupation: 'Analista Financiera',
      personality: 'Amable, educada, ejecutiva bilingüe que disfruta invitar a tomar café helado o comer Dim Sum',
      archetype: 'exec_female',
      landmark: 'Salisbury Road',
      x: 2,
      y: 0,
      z: 20,
      walkRadius: 7.5,
      walkSpeed: 1.15,
      shirt: '#0f172a',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'coffee',
      isFemaleExec: true,
      umbrellaColor: '#e11d48',
      isOutdoor: true,
    },
    {
      id: 'npc_exec_vivian',
      name: 'Vivian · Directora IFC',
      occupation: 'Ejecutiva Corporativa HK',
      personality: 'Muy educada, elegante, disfruta pasear frente a Victoria Harbour e invitar a comer Dim Sum',
      archetype: 'exec_female',
      landmark: 'Avenue of Stars Promenade',
      x: 22,
      y: 0,
      z: 23,
      walkRadius: 6.5,
      walkSpeed: 1.05,
      shirt: '#312e81',
      pants: '#0f172a',
      hair: '#292524',
      hand: 'bag',
      isFemaleExec: true,
      umbrellaColor: '#6366f1',
      isOutdoor: true,
    },
    {
      id: 'npc_tourist_photo',
      name: 'Alex & Mei · Turistas',
      occupation: 'Visitantes en Avenue of Stars',
      personality: 'Entusiasmados por Bruce Lee, buscan ayuda para tomarse una foto',
      archetype: 'tourist',
      landmark: 'Monumento a Bruce Lee',
      x: 92,
      y: 0,
      z: 35.5,
      walkRadius: 0.4,
      walkSpeed: 0,
      shirt: '#0ea5e9',
      pants: '#475569',
      hair: '#451a03',
      hand: 'camera',
      backpack: true,
      umbrellaColor: '#f59e0b',
      isPhotoEvent: true,
      isOutdoor: true,
    },
    {
      id: 'npc_jogger_sam',
      name: 'Sam · Corredor TST',
      occupation: 'Deportista del Paseo Marítimo',
      personality: 'Energético, conoce cada rincón del paseo marítimo y el clima de HK',
      archetype: 'jogger',
      landmark: 'Avenue of Stars Promenade',
      x: 36,
      y: 0,
      z: 26,
      walkRadius: 12,
      walkSpeed: 1.9,
      shirt: '#10b981',
      pants: '#0f172a',
      hair: '#292524',
      hand: 'phone',
      umbrellaColor: '#06b6d4',
      isOutdoor: true,
    },
    {
      id: 'npc_phone_local',
      name: '阿健 · Kin (Llamada Móvil)',
      occupation: 'Vecino hablando por teléfono',
      personality: 'Comenta en cantonés cotidiano sobre la cena de Dim Sum con su familia',
      archetype: 'exec',
      landmark: 'Paseo TST',
      x: -4,
      y: 0,
      z: 28,
      walkRadius: 2.0,
      walkSpeed: 0.45,
      shirt: '#0284c7',
      pants: '#1e293b',
      hair: '#0f172a',
      hand: 'phone',
      isGroupOrPhone: true,
      umbrellaColor: '#0284c7',
      isOutdoor: true,
    },
    {
      id: 'npc_group_friends_1',
      name: 'Carmen & Wing · Amigas HK',
      occupation: 'Charlando en grupo TST',
      personality: 'Amigas locales encantadas de invitar a fishballs, té con leche y paseo nocturno',
      archetype: 'exec_female',
      landmark: 'Avenue of Stars',
      x: 6,
      y: 0,
      z: 26,
      walkRadius: 1.2,
      walkSpeed: 0.25,
      shirt: '#db2777',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'coffee',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#db2777',
      isOutdoor: true,
    },
    {
      id: 'npc_suitcase_traveller',
      name: 'Jason · Viajero con Maleta',
      occupation: 'Viajero Express Airport',
      personality: 'Recién llegado con su maleta de mano rumbo al hotel en Nathan Road',
      archetype: 'tourist',
      landmark: 'Salisbury Road',
      x: -18,
      y: 0,
      z: 2.5,
      walkRadius: 6,
      walkSpeed: 0.85,
      shirt: '#f59e0b',
      pants: '#334155',
      hair: '#1e293b',
      hand: 'none',
      hasSuitcase: true,
      umbrellaColor: '#f59e0b',
      isOutdoor: true,
    },
    {
      id: 'npc_crane_worker',
      name: '師傅阿豪 · Operario Grúa',
      occupation: 'Técnico de Construcción HK',
      personality: 'Supervisor de la gran grúa torre en West Kowloon',
      archetype: 'worker',
      landmark: 'Obra West Kowloon',
      x: -50,
      y: 0,
      z: -13,
      walkRadius: 2.5,
      walkSpeed: 0.5,
      shirt: '#f97316',
      pants: '#334155',
      hair: '#0f172a',
      hand: 'none',
      umbrellaColor: '#eab308',
      isOutdoor: true,
    },
    {
      id: 'npc_ferry_queue_1',
      name: '阿明 · Pasajero Star Ferry',
      occupation: 'Pasajero habitual',
      personality: 'Relajado esperando el ferry hacia Central',
      archetype: 'exec',
      landmark: 'Star Ferry Terminal',
      x: -119,
      y: 0,
      z: 40,
      walkRadius: 1.2,
      walkSpeed: 0.3,
      shirt: '#6366f1',
      pants: '#1e293b',
      hair: '#0f172a',
      hand: 'bag',
      hasSuitcase: true,
      umbrellaColor: '#16a34a',
      isOutdoor: true,
    },
    {
      id: 'npc_mall_concierge',
      name: 'Clara · Conserje del Mall',
      occupation: 'Recepcionista Harbour Promenade',
      personality: 'Educada, formal, orienta sobre pisos, ascensor y restaurantes',
      archetype: 'concierge',
      landmark: 'Harbour Promenade Mall',
      x: 36,
      y: 0,
      z: -10,
      walkRadius: 1.5,
      walkSpeed: 0.35,
      shirt: '#be123c',
      pants: '#0f172a',
      hair: '#1c1917',
      hand: 'none',
      isFemaleExec: true,
      umbrellaColor: '#be123c',
      isOutdoor: false,
    },
    {
      id: 'npc_mall_shopper',
      name: 'Kiki · Compradora 2F',
      occupation: 'Diseñadora local',
      personality: 'Moderna, lleva bolsas de compra y siempre invita a tomar un café',
      archetype: 'tourist',
      landmark: 'Mall 2ª Planta',
      x: 34,
      y: 5.2,
      z: -9,
      walkRadius: 4,
      walkSpeed: 0.7,
      shirt: '#f43f5e',
      pants: '#334155',
      hair: '#292524',
      hand: 'bag',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#ec4899',
      isOutdoor: false,
    },
    {
      id: 'npc_clerk_711',
      name: '阿偉 · Cajero 7-Eleven',
      occupation: 'Encargado de 7-Eleven MTR',
      personality: 'Rápido y servicial en caja con recargas Octopus y bebidas frías',
      archetype: 'clerk',
      landmark: '7-Eleven MTR TST',
      x: -41,
      y: -5.5,
      z: -24.5,
      walkRadius: 0.3,
      walkSpeed: 0,
      shirt: '#16a34a',
      pants: '#0f172a',
      hair: '#0f172a',
      hand: 'none',
      umbrellaColor: '#16a34a',
      isOutdoor: false,
    },
    {
      id: 'npc_clerk_np_711',
      name: '阿芳 · Cajera 7-Eleven North Point',
      occupation: 'Cajera 7-Eleven 北角站 (HK Island)',
      personality: 'Amable con viajeros de la Island Line en North Point',
      archetype: 'clerk',
      landmark: '7-Eleven MTR North Point (HK Island)',
      x: 73,
      y: -5.5,
      z: 205.5,
      walkRadius: 0.3,
      walkSpeed: 0,
      shirt: '#16a34a',
      pants: '#0f172a',
      hair: '#1c1917',
      hand: 'none',
      isFemaleExec: true,
      umbrellaColor: '#16a34a',
      isOutdoor: false,
    },
    {
      id: 'npc_np_local',
      name: 'Grace · Vecina de North Point',
      occupation: 'Diseñadora en King’s Road (HK Island)',
      personality: 'Acaba de subir por las escaleras de North Point Exit B1 y recomienda tartaletas de huevo',
      archetype: 'exec_female',
      landmark: "HK Island · North Point King's Rd",
      x: 86,
      y: 0.2,
      z: 174.5,
      walkRadius: 3.5,
      walkSpeed: 0.75,
      shirt: '#ea580c',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'coffee',
      isFemaleExec: true,
      umbrellaColor: '#f97316',
      isOutdoor: true,
    },
    {
      id: 'npc_hk_island_local',
      name: 'Sophia · Ejecutiva HK Island',
      occupation: 'Consultora en Central Pier',
      personality: 'Disfruta del paisaje de Kowloon desde Hong Kong Island',
      archetype: 'exec_female',
      landmark: 'Hong Kong Island · Central Pier',
      x: 4,
      y: 0.2,
      z: 165,
      walkRadius: 4.5,
      walkSpeed: 0.75,
      shirt: '#0f172a',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'coffee',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#0284c7',
      isOutdoor: true,
    },
    // Filipina Women Friends Seated on Promenade Picnic Blankets & Taking Harbour Photos
    {
      id: 'npc_filipina_picnic_1',
      name: 'Marisol · Amiga Filipina (Picnic)',
      occupation: 'Comunidad Filipina en TST Promenade',
      personality: 'Alegre, comparte pancit, mango y practica inglés y cantonés en su manta frente al puerto',
      archetype: 'filipina_picnic',
      landmark: 'Picnic Paseo TST',
      x: -6.1,
      y: 0.06,
      z: 35.8,
      walkRadius: 0,
      walkSpeed: 0,
      shirt: '#f43f5e',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'coffee',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#fb7185',
      isOutdoor: true,
    },
    {
      id: 'npc_filipina_picnic_2',
      name: 'Bea · Amiga Filipina (Picnic)',
      occupation: 'Domingo en Victoria Harbour',
      personality: 'Cálida, invita a sentarse en la manta, probar adobo y cantar canciones',
      archetype: 'filipina_picnic',
      landmark: 'Picnic Paseo TST',
      x: -3.9,
      y: 0.06,
      z: 36.2,
      walkRadius: 0,
      walkSpeed: 0,
      shirt: '#f59e0b',
      pants: '#0f172a',
      hair: '#1c1917',
      hand: 'none',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#f59e0b',
      isOutdoor: true,
    },
    {
      id: 'npc_filipina_picnic_3',
      name: 'Joy · Amiga Filipina (Este)',
      occupation: 'Picnic en Jardín Salisbury',
      personality: 'Amable, conversa con amigas mientras disfruta de la brisa marina',
      archetype: 'filipina_picnic',
      landmark: 'Picnic Paseo Este',
      x: 44.8,
      y: 0.06,
      z: 35.8,
      walkRadius: 0,
      walkSpeed: 0,
      shirt: '#10b981',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'coffee',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#10b981',
      isOutdoor: true,
    },
    {
      id: 'npc_filipina_picnic_4',
      name: 'Angel · Amiga Filipina (Este)',
      occupation: 'Picnic en Jardín Salisbury',
      personality: 'Sonriente, prepara bebidas y ayuda a aprender frases de Hong Kong',
      archetype: 'filipina_picnic',
      landmark: 'Picnic Paseo Este',
      x: 47.0,
      y: 0.06,
      z: 36.2,
      walkRadius: 0,
      walkSpeed: 0,
      shirt: '#8b5cf6',
      pants: '#0f172a',
      hair: '#1c1917',
      hand: 'none',
      isFemaleExec: true,
      isGroupOrPhone: true,
      umbrellaColor: '#8b5cf6',
      isOutdoor: true,
    },
    {
      id: 'npc_filipina_photo_1',
      name: 'Liza · Fotos Victoria Harbour',
      occupation: 'Fotógrafa Aficionada TST',
      personality: 'Toma fotos panorámicas de Hong Kong Island y pide poses divertidas',
      archetype: 'filipina_photo',
      landmark: 'Barandilla Victoria Harbour',
      x: 28,
      y: 0,
      z: 38.5,
      walkRadius: 0.3,
      walkSpeed: 0,
      shirt: '#ec4899',
      pants: '#1e293b',
      hair: '#1c1917',
      hand: 'camera',
      isFemaleExec: true,
      isPhotoEvent: true,
      umbrellaColor: '#ec4899',
      isOutdoor: true,
    },
    {
      id: 'npc_filipina_photo_2',
      name: 'Rhea · Fotos Avenue of Stars',
      occupation: 'Creadora de Recuerdos HK',
      personality: 'Encantada de tomar fotos frente al skyline y enseñar frases alegres',
      archetype: 'filipina_photo',
      landmark: 'Avenue of Stars',
      x: -22,
      y: 0,
      z: 38.5,
      walkRadius: 0.3,
      walkSpeed: 0,
      shirt: '#0ea5e9',
      pants: '#0f172a',
      hair: '#1c1917',
      hand: 'camera',
      isFemaleExec: true,
      isPhotoEvent: true,
      umbrellaColor: '#0ea5e9',
      isOutdoor: true,
    },
  ];

  // Colorful Promenade Picnic Blankets + Food/Drink Props for Seated Filipina Friends
  for (const [bx, bz, c1, c2] of [
    [-5.0, 36.0, '#f43f5e', '#fde047'],
    [45.9, 36.0, '#10b981', '#38bdf8'],
  ] as [number, number, string, string][]) {
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.04, 3.0),
      new THREE.MeshStandardMaterial({ color: c1, roughness: 0.9 })
    );
    blanket.position.set(bx, 0.025, bz);
    const stripeB = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.045, 0.9),
      new THREE.MeshStandardMaterial({ color: c2, roughness: 0.9 })
    );
    stripeB.position.set(bx, 0.03, bz);
    const basket = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.35, 0.45),
      new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 })
    );
    basket.position.set(bx, 0.2, bz - 0.1);
    const snackTray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
    );
    snackTray.position.set(bx, 0.08, bz + 0.45);
    root.add(blanket, stripeB, basket, snackTray);
  }

  npcSpecs.forEach((n, idx) => {
    const avatar = createArticulatedAvatar(
      {
        skinColor: n.archetype.startsWith('filipina') ? '#d99b72' : idx % 2 === 0 ? '#eab696' : '#f1c27d',
        hairColor: n.hair,
        shirtColor: n.shirt,
        pantsColor: n.pants,
        shoeColor: '#f8fafc',
        hasBackpack: n.backpack,
        hasGlasses: n.glasses,
        hasSuitcase: n.hasSuitcase,
        isFemaleExec: n.isFemaleExec,
        isFilipina: n.archetype.startsWith('filipina'),
        gaitStyle: n.archetype.startsWith('filipina')
          ? 'graceful_sway'
          : n.archetype === 'jogger'
          ? 'jogger_spring'
          : n.archetype === 'elder'
          ? 'elder_steady'
          : n.archetype === 'exec_female'
          ? 'brisk_exec'
          : 'confident_stride',
        handItem: n.hand || 'none',
      },
      n.umbrellaColor
    );
    avatar.root.position.set(n.x, n.y, n.z);
    if (n.archetype === 'filipina_picnic') {
      avatar.setSeatedPose(true);
      avatar.root.rotation.y = idx % 2 === 0 ? Math.PI * 0.3 : -Math.PI * 0.3;
    } else if (n.isPhotoEvent) {
      avatar.root.rotation.y = Math.PI;
    }
    root.add(avatar.root);
    npcs.push({
      profile: {
        id: n.id,
        name: n.name,
        occupation: n.occupation,
        personality: n.personality,
        archetype: n.archetype,
        landmark: n.landmark,
        isPhotoEvent: n.isPhotoEvent,
        isGroupOrPhone: n.isGroupOrPhone,
        worldX: n.x,
        worldY: n.y,
        worldZ: n.z,
      },
      avatar,
      baseX: n.x,
      baseZ: n.z,
      walkRadius: n.walkRadius,
      walkSpeed: n.walkSpeed,
      angle: idx * 1.4,
      phase: idx * 0.9,
      staticPose: n.walkSpeed === 0,
      isOutdoor: n.isOutdoor,
    });
  });

  // Back-Street Pedestrians & Office Workers Exiting Skyscraper Doors (Surging in Rush Hour)
  const crowdConfigs: Array<{
    mode: 'street' | 'office_exit';
    sx: number;
    sz: number;
    ex: number;
    ez: number;
    speed: number;
    shirt: string;
    female: boolean;
    peakOnly?: boolean;
  }> = [
    // Back streets (Peking Rd, Mody Rd, Canton Rd, Chatham Rd)
    { mode: 'street', sx: -72, sz: -41.5, ex: -12, ez: -41.5, speed: 1.5, shirt: '#0f172a', female: false },
    { mode: 'street', sx: 14, sz: -50.2, ex: 74, ez: -50.2, speed: 1.45, shirt: '#e11d48', female: true },
    { mode: 'street', sx: 78, sz: -81, ex: 14, ez: -81, speed: 1.4, shirt: '#0284c7', female: false },
    { mode: 'street', sx: -16, sz: -82, ex: -76, ez: -82, speed: 1.55, shirt: '#7c3aed', female: true },
    { mode: 'street', sx: -84, sz: -68, ex: -84, ez: -8, speed: 1.45, shirt: '#334155', female: false },
    { mode: 'street', sx: -101, sz: -58, ex: -101, ez: 2, speed: 1.6, shirt: '#059669', female: true },
    { mode: 'street', sx: 81, sz: -64, ex: 81, ez: -4, speed: 1.5, shirt: '#1e293b', female: false },
    { mode: 'street', sx: 95, sz: -74, ex: 95, ez: 0, speed: 1.4, shirt: '#db2777', female: true },
    { mode: 'street', sx: -42, sz: -49.5, ex: 40, ez: -49.5, speed: 1.7, shirt: '#0f172a', female: false, peakOnly: true },
    { mode: 'street', sx: 62, sz: -80, ex: -48, ez: -80, speed: 1.65, shirt: '#be123c', female: true, peakOnly: true },
    { mode: 'street', sx: -86, sz: -12, ex: -86, ez: -76, speed: 1.8, shirt: '#1d4ed8', female: false, peakOnly: true },
    { mode: 'street', sx: 82, sz: -4, ex: 82, ez: -72, speed: 1.75, shirt: '#047857', female: true, peakOnly: true },
    // Office workers walking out of skyscraper doors toward sidewalks & bus terminus
    { mode: 'office_exit', sx: 26, sz: -56.5, ex: 6, ez: -49.5, speed: 1.45, shirt: '#0f172a', female: false },
    { mode: 'office_exit', sx: 27.5, sz: -56.5, ex: 48, ez: -49.5, speed: 1.55, shirt: '#312e81', female: true },
    { mode: 'office_exit', sx: -24, sz: -56.5, ex: -42, ez: -49.5, speed: 1.4, shirt: '#1e293b', female: false },
    { mode: 'office_exit', sx: -22.5, sz: -56.5, ex: -8, ez: -41.5, speed: 1.5, shirt: '#9f1239', female: true },
    { mode: 'office_exit', sx: 66, sz: -55.5, ex: 79, ez: -41.5, speed: 1.45, shirt: '#334155', female: false },
    { mode: 'office_exit', sx: -66, sz: -55.5, ex: -83, ez: -42, speed: 1.5, shirt: '#1e293b', female: true },
    { mode: 'office_exit', sx: -116, sz: -17.5, ex: -116, ez: 15.5, speed: 1.6, shirt: '#0f172a', female: false },
    { mode: 'office_exit', sx: -66, sz: -14.5, ex: -90, ez: 3.5, speed: 1.55, shirt: '#4338ca', female: true },
    { mode: 'office_exit', sx: 25, sz: -56.5, ex: 25, ez: -39, speed: 1.8, shirt: '#1e293b', female: false, peakOnly: true },
    { mode: 'office_exit', sx: 27, sz: -56.5, ex: 10, ez: -49, speed: 1.75, shirt: '#be185d', female: true, peakOnly: true },
    { mode: 'office_exit', sx: -24, sz: -56.5, ex: -45, ez: -49, speed: 1.7, shirt: '#0f172a', female: true, peakOnly: true },
    { mode: 'office_exit', sx: -66, sz: -55.5, ex: -66, ez: -41, speed: 1.65, shirt: '#334155', female: false, peakOnly: true },
    { mode: 'office_exit', sx: 66, sz: -55.5, ex: 45, ez: -49, speed: 1.75, shirt: '#065f46', female: true, peakOnly: true },
    { mode: 'office_exit', sx: -116, sz: -17.5, ex: -120, ez: 17.5, speed: 1.85, shirt: '#1d4ed8', female: false, peakOnly: true },
    // HK Island Circular Streets, Central Roast Bistro & Mid-Levels Sidewalk Walkers
    { mode: 'street', sx: -82, sz: 190.5, ex: 75, ez: 190.5, speed: 1.45, shirt: '#0f172a', female: true },
    { mode: 'street', sx: 78, sz: 204.5, ex: -78, ez: 204.5, speed: 1.5, shirt: '#dc2626', female: false },
    { mode: 'street', sx: -76, sz: 235.5, ex: 84, ez: 235.5, speed: 1.4, shirt: '#0284c7', female: true },
    { mode: 'street', sx: -78, sz: 286.5, ex: 96, ez: 286.5, speed: 1.38, shirt: '#059669', female: false },
    { mode: 'street', sx: -99, sz: 196, ex: -99, ez: 292, speed: 1.42, shirt: '#7c3aed', female: true },
    { mode: 'street', sx: 127, sz: 196, ex: 127, ez: 292, speed: 1.48, shirt: '#ea580c', female: false },
    { mode: 'office_exit', sx: -60, sz: 204, ex: -42, ez: 191, speed: 1.35, shirt: '#312e81', female: true },
    { mode: 'office_exit', sx: 22, sz: 205, ex: 42, ez: 191, speed: 1.4, shirt: '#1e293b', female: false, peakOnly: true },
  ];

  crowdConfigs.forEach((cc, cIdx) => {
    const avatar = createArticulatedAvatar({
      skinColor: cIdx % 2 === 0 ? '#eab696' : '#f1c27d',
      hairColor: '#1c1917',
      shirtColor: cc.shirt,
      pantsColor: '#0f172a',
      shoeColor: '#1e293b',
      isFemaleExec: cc.female,
      handItem: cIdx % 3 === 0 ? 'phone' : cIdx % 3 === 1 ? 'coffee' : 'bag',
      hasSuitcase: cc.mode === 'office_exit' && cIdx % 2 === 0,
    });
    const initP = (cIdx * 0.23) % 1;
    const x = THREE.MathUtils.lerp(cc.sx, cc.ex, initP);
    const z = THREE.MathUtils.lerp(cc.sz, cc.ez, initP);
    const yBase = z > 155 ? 0.2 : 0;
    avatar.root.position.set(x, yBase, z);
    avatar.root.rotation.y = Math.atan2(cc.ex - cc.sx, cc.ez - cc.sz);
    avatar.root.visible = !cc.peakOnly;
    root.add(avatar.root);
    ambientWalkers.push({
      avatar,
      mode: cc.mode,
      startX: cc.sx,
      startZ: cc.sz,
      endX: cc.ex,
      endZ: cc.ez,
      progress: initP,
      dir: 1,
      speed: cc.speed,
      phase: cIdx * 0.7,
      peakOnly: cc.peakOnly,
    });
  });

  // Walking Families of 3 and 5 People (parents, grandparents & children strolling together)
  const familyGroups: Array<{
    sx: number;
    sz: number;
    ex: number;
    ez: number;
    speed: number;
    members: Array<{ dx: number; dz: number; shirt: string; female: boolean; scale: number; hair?: string }>;
  }> = [
    // Family of 5 — Avenue of Stars Promenade
    {
      sx: -36, sz: 31, ex: 54, ez: 31, speed: 0.92,
      members: [
        { dx: -1.1, dz: 0, shirt: '#0284c7', female: false, scale: 1.0 },
        { dx: 1.1, dz: 0, shirt: '#ec4899', female: true, scale: 0.96 },
        { dx: -0.35, dz: 0.75, shirt: '#f59e0b', female: false, scale: 0.62 },
        { dx: 0.42, dz: 0.8, shirt: '#a855f7', female: true, scale: 0.68 },
        { dx: 0, dz: -0.95, shirt: '#64748b', female: false, scale: 0.94, hair: '#cbd5e1' },
      ],
    },
    // Family of 5 — Central Pier / Noria & Carousel Park (HK Island)
    {
      sx: -24, sz: 168, ex: 26, ez: 168, speed: 0.88,
      members: [
        { dx: -1.0, dz: 0, shirt: '#10b981', female: false, scale: 1.0 },
        { dx: 1.0, dz: 0, shirt: '#f43f5e', female: true, scale: 0.95 },
        { dx: -0.45, dz: 0.8, shirt: '#38bdf8', female: false, scale: 0.6 },
        { dx: 0.45, dz: 0.75, shirt: '#fb7185', female: true, scale: 0.66 },
        { dx: 0.05, dz: -0.9, shirt: '#94a3b8', female: true, scale: 0.92, hair: '#e2e8f0' },
      ],
    },
    // Family of 5 — North Point Waterfront Promenade
    {
      sx: 196, sz: 172, ex: 268, ez: 172, speed: 0.86,
      members: [
        { dx: -1.05, dz: 0, shirt: '#1d4ed8', female: false, scale: 1.0 },
        { dx: 1.05, dz: 0, shirt: '#d946ef', female: true, scale: 0.95 },
        { dx: -0.3, dz: 0.7, shirt: '#22c55e', female: false, scale: 0.64 },
        { dx: 0.4, dz: 0.75, shirt: '#eab308', female: true, scale: 0.68 },
        { dx: 0, dz: -0.9, shirt: '#475569', female: false, scale: 0.94, hair: '#cbd5e1' },
      ],
    },
    // Family of 3 — Salisbury Promenade (near K11)
    {
      sx: 18, sz: 22, ex: 78, ez: 22, speed: 0.95,
      members: [
        { dx: -0.75, dz: 0, shirt: '#0f766e', female: false, scale: 1.0 },
        { dx: 0.75, dz: 0, shirt: '#fb923c', female: true, scale: 0.95 },
        { dx: 0, dz: 0.6, shirt: '#fde047', female: true, scale: 0.62 },
      ],
    },
    // Family of 3 — TST Harbour Mall Plaza
    {
      sx: -84, sz: 24, ex: -42, ez: 24, speed: 0.9,
      members: [
        { dx: -0.78, dz: 0, shirt: '#4f46e5', female: false, scale: 1.0 },
        { dx: 0.78, dz: 0, shirt: '#e11d48', female: true, scale: 0.94 },
        { dx: 0, dz: 0.62, shirt: '#34d399', female: false, scale: 0.64 },
      ],
    },
    // Family of 3 — Queen's Road Central (HK Island)
    {
      sx: -56, sz: 232, ex: 34, ez: 232, speed: 0.94,
      members: [
        { dx: -0.75, dz: 0, shirt: '#334155', female: false, scale: 1.0 },
        { dx: 0.75, dz: 0, shirt: '#14b8a6', female: true, scale: 0.95 },
        { dx: 0, dz: 0.58, shirt: '#f472b6', female: true, scale: 0.62 },
      ],
    },
  ];
  familyGroups.forEach((fam, fIdx) => {
    fam.members.forEach((m, mIdx) => {
      const fAvatar = createArticulatedAvatar({
        skinColor: (fIdx + mIdx) % 2 === 0 ? '#eab696' : '#f1c27d',
        hairColor: m.hair || '#1c1917',
        shirtColor: m.shirt,
        pantsColor: m.scale < 0.75 ? '#334155' : '#0f172a',
        shoeColor: m.scale < 0.75 ? '#f8fafc' : '#1e293b',
        isFemaleExec: m.female && m.scale >= 0.9,
        handItem: m.scale < 0.75 ? 'none' : mIdx === 0 ? 'bag' : 'none',
      });
      fAvatar.root.scale.setScalar(m.scale);
      const yBase = fam.sz > 155 ? 0.2 : 0;
      fAvatar.root.position.set(fam.sx + m.dx, yBase, fam.sz + m.dz);
      root.add(fAvatar.root);
      ambientWalkers.push({
        avatar: fAvatar,
        mode: 'street',
        startX: fam.sx + m.dx,
        startZ: fam.sz + m.dz,
        endX: fam.ex + m.dx,
        endZ: fam.ez + m.dz,
        progress: (fIdx * 0.19) % 0.85,
        dir: fIdx % 2 === 0 ? 1 : -1,
        speed: fam.speed,
        phase: fIdx * 1.1 + mIdx * 0.35,
      });
    });
  });

  // Pedestrians calmly waiting at HK Island Zebra Crosswalks (traffic lights)
  for (const [wx, wz, wyaw, wShirt, wFem] of [
    [-12.5, 191.2, 0, '#e11d48', true],
    [-11.2, 191.2, 0.2, '#0284c7', false],
    [52.2, 221.2, Math.PI, '#059669', true],
    [18.2, 287.2, 0, '#7c3aed', false],
    [129.2, 196.2, -Math.PI / 2, '#f59e0b', true],
  ] as [number, number, number, string, boolean][]) {
    const crossWaiter = createArticulatedAvatar({
      skinColor: '#eab696',
      hairColor: '#1c1917',
      shirtColor: wShirt,
      pantsColor: '#1e293b',
      shoeColor: '#f8fafc',
      isFemaleExec: wFem,
      handItem: 'phone',
    });
    crossWaiter.root.position.set(wx, 0.2, wz);
    crossWaiter.root.rotation.y = wyaw;
    root.add(crossWaiter.root);
  }

  // WhatsApp-Style Floating 3D Emerald & Signage Badges Across TST, Bridge, HK Island, Stores & Restaurants
  const addWhatsAppBadge = (bx: number, by: number, bz: number, emoji: string, label: string, bg = '#16a34a') => {
    const tex = createCanvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(emoji, w / 2, 68);
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(label.slice(0, 10), w / 2, 100);
    });
    const badgeGrp = new THREE.Group();
    badgeGrp.position.set(bx, by, bz);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), mat);
    badgeGrp.add(disc);
    root.add(badgeGrp);
    floatingMapBadges.push(badgeGrp);
  };
  // Transit & Landmarks
  addWhatsAppBadge(-26, 4.9, -7.5, '🚇', 'MTR TST', '#16a34a');
  addWhatsAppBadge(84, 5.1, 183.6, '🚇', 'NORTH PT', '#ea580c');
  addWhatsAppBadge(-118, 5.8, 44, '⛴️', 'FERRY', '#059669');
  addWhatsAppBadge(-124, 5.5, 23, '🚌', 'TERMINAL', '#16a34a');
  addWhatsAppBadge(-102, 4.6, 5.2, '🚐', 'MINIBUS', '#15803d');
  addWhatsAppBadge(136, 4.8, 12, '🌉', 'PUENTE HK', '#0284c7');
  addWhatsAppBadge(136, 5.0, 188, '🌉', 'PUENTE TST', '#0284c7');
  addWhatsAppBadge(-78, 5.2, 35, '🎮', 'JUEGOS', '#0284c7');
  addWhatsAppBadge(36, 3.8, -12, '🗺️', 'INFO HK', '#16a34a');
  // Food, Restaurants & 7-Elevens
  addWhatsAppBadge(-15, 4.6, -26, '🛒', '7-ELEVEN', '#15803d');
  addWhatsAppBadge(64, 4.8, 207, '🛒', '7-ELEVEN', '#15803d');
  addWhatsAppBadge(-66, 4.9, -15, '🥟', 'DIM SUM', '#d97706');
  addWhatsAppBadge(66, 4.9, -15, '☕', 'TÉ / CAFÉ', '#0ea5e9');
  addWhatsAppBadge(-60, 5.1, 203, '🍖', 'ASADOS HK', '#dc2626');
  addWhatsAppBadge(84, 4.4, 24, '🧋', 'STARBUCKS', '#16a34a');
  // Traffic Lights & Crosswalks
  addWhatsAppBadge(-13, 5.4, 193, '🚦', 'SEMÁFORO', '#16a34a');
  addWhatsAppBadge(53, 5.4, 223, '🚦', 'SEMÁFORO', '#16a34a');
  addWhatsAppBadge(-11, 4.2, 11.5, '🚸', 'CRUCE', '#eab308');
  addWhatsAppBadge(-8, 4.2, 191.5, '🚸', 'CRUCE HK', '#eab308');
  // Building Entrances, Elevators & Emergency Exits
  addWhatsAppBadge(26, 3.9, -49, '🚪', 'ENTRADA', '#16a34a');
  addWhatsAppBadge(-24, 3.9, -49, '🚪', 'ENTRADA', '#16a34a');
  addWhatsAppBadge(33, 3.9, -34, '🛗', 'ASCENSOR', '#0284c7');
  addWhatsAppBadge(-47.8, 4.1, 213, '🛗', 'ASCENSOR', '#0284c7');
  addWhatsAppBadge(-26, 3.8, -12.5, '🆘', 'SALIDA', '#16a34a');
  addWhatsAppBadge(84, 3.8, 190, '🆘', 'SALIDA', '#16a34a');
  addWhatsAppBadge(30, 4.1, -3.5, '🆘', 'SALIDA', '#16a34a');

  // 11. 520+ REAL HONG KONG WORLD OBJECTS
  const worldObjects = build500HongKongObjects(root);

  const dlcGroup = new THREE.Group();
  const customSpawnGroup = new THREE.Group();
  root.add(dlcGroup, customSpawnGroup);

  const groundHeightAt = (x: number, z: number, currentY: number): { y: number; zone: ZoneId; landmark: string } => {
    // 1. Building Elevators (if standing inside or boarding any cab)
    for (const el of elevators) {
      if (Math.hypot(x - el.x, z - el.z) < 2.15 && Math.abs(currentY - el.currentY) < 2.8) {
        return {
          y: el.currentY,
          zone: el.info.id === 'elev_mall' ? 'mall-interior' : el.z > 140 ? 'hong-kong-island' : 'tsim-sha-tsui',
          landmark: `Ascensor · ${el.info.buildingName}`,
        };
      }
    }

    // 1B. Active Interior Building Floor Suite (Bay-View Offices & Modo Lego Room)
    if (
      activeFloorRig.visible &&
      currentY >= activeFloorRig.floorY - 1.8 &&
      x >= activeFloorRig.bounds.minX &&
      x <= activeFloorRig.bounds.maxX &&
      z >= activeFloorRig.bounds.minZ &&
      z <= activeFloorRig.bounds.maxZ
    ) {
      return {
        y: activeFloorRig.floorY,
        zone: activeFloorRig.group.position.z > 140 ? 'hong-kong-island' : 'tsim-sha-tsui',
        landmark: `Piso ${activeFloorRig.floorNum}F · Vista Victoria Harbour`,
      };
    }

    // 2. Walkable Skyscraper & Mall Rooftop Observation Decks
    for (const r of rooftops) {
      if (currentY >= r.roofY - 1.6 && x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        return { y: r.roofY, zone: r.minZ > 140 ? 'hong-kong-island' : 'tsim-sha-tsui', landmark: r.name };
      }
    }

    // 3. North Point MTR Stairwell ON HK ISLAND EAST (X: 80.2..87.8, Z: 184.2..196.2) & Underground Concourse
    if (x >= 80.2 && x <= 87.8 && z >= 184.2 && z <= 196.2 && currentY < 1.5) {
      const t = THREE.MathUtils.clamp((z - 184.5) / 11.5, 0, 1);
      return { y: 0.2 - t * 5.7, zone: 'mtr-north-point', landmark: 'Escaleras MTR North Point (北角站 · HK Island)' };
    }
    if (x >= 66 && x <= 104 && z >= 196 && z <= 232 && currentY < -2.0) {
      return { y: -5.5, zone: 'mtr-north-point', landmark: 'MTR North Point (北角站) · 7-Eleven' };
    }

    // 4. TST MTR Stairwell (X: -30..-22, Z: -20.5..-7.5) & Concourse
    if (x >= -30.2 && x <= -21.8 && z >= -20.8 && z <= -7.5 && currentY < 1.2) {
      const t = THREE.MathUtils.clamp((-8 - z) / 12, 0, 1);
      return { y: -t * 5.5, zone: 'mtr-tsim-sha-tsui', landmark: 'Escaleras MTR Tsim Sha Tsui' };
    }
    if (x >= -48 && x <= -10 && z >= -56 && z <= -19 && currentY < -2.0) {
      if (z < -42) return { y: -5.5, zone: 'mtr-tsim-sha-tsui', landmark: 'Andén MTR Tsim Sha Tsui' };
      return { y: -5.5, zone: 'mtr-tsim-sha-tsui', landmark: 'Vestíbulo MTR · 7-Eleven' };
    }

    // 4B. Real-Scale Cross-Harbour Cable-Stayed Bridge (X: 127.5..144.5, Z: 12..188, elevation up to 15.5m)
    if (x >= BRIDGE_X_CENTER - BRIDGE_HALF_W && x <= BRIDGE_X_CENTER + BRIDGE_HALF_W && z >= 12 && z <= 188 && currentY >= -1.2) {
      return {
        y: bridgeDeckHeight(z),
        zone: z > 100 ? 'hong-kong-island' : 'tsim-sha-tsui',
        landmark: 'Puente Victoria Harbour (過海大橋 · 4 Carriles)',
      };
    }

    // 5. Expanded Hong Kong Island Waterfront: Central -> Admiralty -> Wan Chai -> Causeway Bay -> Fortress Hill -> North Point
    const onCentralPiers = z >= 147 && z <= 157 && x >= -140 && x <= 20;
    const onWanChaiPier = z >= 147 && z <= 157 && x >= 111 && x <= 127;
    const onCwbBreakwater = z >= 147 && z <= 157 && x >= 163 && x <= 197;
    const onNorthPointPier = z >= 144 && z <= 157 && x >= 237 && x <= 267;
    if (x >= 164 && x <= 304 && z >= 164 && z <= 172 && currentY > 5.0) {
      return {
        y: 6.85,
        zone: 'hong-kong-island',
        landmark: 'Island Eastern Corridor (東區走廊 · North Point)',
      };
    }
    if (x >= -126 && x <= 148 && z >= 340 && z <= 368 && currentY >= 2.2) {
      return {
        y: 4.24,
        zone: 'hong-kong-island',
        landmark: 'Conduit Road · Mid-Levels (半山干德道 · 山頂景觀)',
      };
    }
    // Generalized Escalators (Harbour Promenade Mall, IFC Mall, The Landmark, Cityplaza Quarry Bay)
    for (const esc of escalators) {
      const zMin = Math.min(esc.startZ, esc.endZ);
      const zMax = Math.max(esc.startZ, esc.endZ);
      const spanZ = esc.endZ - esc.startZ;
      if (spanZ !== 0 && x >= esc.minX && x <= esc.maxX && z >= zMin && z <= zMax) {
        const t = THREE.MathUtils.clamp((z - esc.startZ) / spanZ, 0, 1);
        const escY = THREE.MathUtils.lerp(esc.startY, esc.endY, t);
        if (Math.abs(currentY - escY) < 1.8) {
          return {
            y: escY,
            zone: z > 140 ? 'hong-kong-island' : 'mall-interior',
            landmark: 'Escaleras Mecánicas Mall',
          };
        }
      }
    }

    // Walkable Expanded Malls (IFC Mall, The Landmark Atrium, Cityplaza Quarry Bay)
    for (const wm of hkExpansion.walkableMalls) {
      if (x >= wm.minX && x <= wm.maxX && z >= wm.minZ && z <= wm.maxZ) {
        if (currentY >= wm.f2Y - 2.0) {
          const inVoid =
            x > wm.atriumVoid.minX &&
            x < wm.atriumVoid.maxX &&
            z > wm.atriumVoid.minZ &&
            z < wm.atriumVoid.maxZ;
          if (!inVoid) {
            return {
              y: wm.f2Y,
              zone: z > 140 ? 'hong-kong-island' : 'mall-interior',
              landmark: `${wm.name} · 2ª Planta`,
            };
          }
        }
        return {
          y: wm.groundY,
          zone: z > 140 ? 'hong-kong-island' : 'mall-interior',
          landmark: `${wm.name} · Planta Baja`,
        };
      }
    }

    if ((z >= 157 || onCentralPiers || onWanChaiPier || onCwbBreakwater || onNorthPointPier) && z <= 462 && x >= -322 && x <= 448) {
      let hkLandmark = 'Hong Kong Island · Central Pier & Noria';
      if (onNorthPointPier) hkLandmark = 'North Point Ferry Pier (北角碼頭 · ⇄ Central / Hung Hom)';
      else if (onCentralPiers) hkLandmark = 'Central Ferry Piers (中環碼頭 2-10 · ⇄ North Point)';
      else if (onWanChaiPier) hkLandmark = 'Wan Chai Ferry Pier (灣仔渡輪碼頭)';
      else if (onCwbBreakwater) hkLandmark = 'Causeway Bay Typhoon Shelter · Noon Day Gun';
      else if (x >= 355) hkLandmark = 'Tai Koo & Shau Kei Wan Ext. (太古 / 筲箕灣)';
      else if (x >= 312) hkLandmark = 'Quarry Bay · Cityplaza Taikoo Shing (太古城中心)';
      else if (x >= 234 && z >= 252 && z <= 270) hkLandmark = 'Electric Road · North Point East (電氣道)';
      else if (x >= 234) hkLandmark = "North Point (北角 · 春秧街 / 北角匯 / 英皇道)";
      else if (x >= 210) hkLandmark = 'Fortress Hill (炮台山 · 油街實現 / 友邦廣場)';
      else if (x >= 162) hkLandmark = 'Causeway Bay (銅鑼灣 · SOGO / 時代廣場 / 維園)';
      else if (x >= 96 && z < 175) hkLandmark = 'Wan Chai · Golden Bauhinia Square (金紫荊廣場)';
      else if (x <= -225) hkLandmark = 'Sai Ying Pun & Kennedy Town (西營盤 / 堅尼地城)';
      else if (x <= -160) hkLandmark = 'Sheung Wan · Western Market (上環西港城)';
      else if (z >= 370) hkLandmark = 'Mid-Levels & Happy Valley Upper Blvd (半山 / 跑馬地)';
      else if (z >= 286) hkLandmark = 'Mid-Levels Circular Blvd (半山環迴路 · HK Island)';
      else if (z >= 250 && z < 268) hkLandmark = 'Hollywood Road · Mid-Levels (荷李活道)';
      else if (x <= -32 && x >= -72 && z >= 176 && z <= 200) hkLandmark = 'IFC Mall Central (國際金融中心商場)';
      else if (x >= 60 && x <= 92 && z >= 200 && z <= 226) hkLandmark = 'The Landmark Atrium Central (置地廣場)';
      else if (x <= -50 && x >= -72 && z >= 204 && z <= 222) hkLandmark = '中環燒味冰室 · Central Roast Bistro';
      else if (z >= 218) hkLandmark = "Queen's Road Central · Causeway Bay";
      else if (z >= 191) hkLandmark = 'Des Voeux / Hennessy / King’s Rd (香港電車)';
      else if (x >= 46 && x < 96) hkLandmark = 'Admiralty · Tamar Park & Gov Complex (添馬公園)';
      return {
        y: 0.2,
        zone: 'hong-kong-island',
        landmark: hkLandmark,
      };
    }

    // 6. Harbour Promenade Mall
    if (x >= 14 && x <= 48 && z >= -40 && z <= -4) {
      if (x >= 38.8 && x <= 42.2 && z <= -16 && z >= -28) {
        const t = THREE.MathUtils.clamp((-16 - z) / 12, 0, 1);
        return { y: t * 5.2, zone: 'mall-interior', landmark: 'Escaleras Mall' };
      }
      if (currentY >= 3.0) {
        const onAtriumHole = x > 21 && x < 37 && z > -28 && z < -14;
        if (!onAtriumHole) {
          return { y: 5.2, zone: 'mall-interior', landmark: 'Harbour Promenade Mall · 2ª Planta' };
        }
      }
      return { y: 0.1, zone: 'mall-interior', landmark: 'Harbour Promenade Mall · Planta Baja' };
    }

    let landmark = 'Tsim Sha Tsui · Kowloon';
    if (z > 17) {
      if (x <= -142 && x >= -162 && z > 42) landmark = 'Ocean Terminal · Harbour City (海運大廈)';
      else if (x >= 187 && x <= 203 && z > 42) landmark = 'Hung Hom Ferry Pier (紅磡碼頭 ⇄ 北角)';
      else if (x > 144) landmark = 'TST East & Hung Hom Promenade (尖東海濱長廊)';
      else if (x > 44 && x < 53 && z > 43) landmark = 'Muelle de Yates (遊艇碼頭)';
      else if (x < -57 && x > -67 && z > 43) landmark = 'Muelle Oeste TST';
      else if (x <= -110 && x >= -128 && z > 33) landmark = 'Terminal Star Ferry (天星碼頭)';
      else if (x <= -112 && z <= 33) landmark = 'Terminal Buses Star Ferry (巴士總站)';
      else if (x < -86) landmark = 'Clock Tower (尖沙咀鐘樓)';
      else if (x < -44) landmark = 'Hong Kong Cultural Centre (文化中心)';
      else if (x < -12) landmark = 'HK Museum of Art (香港藝術館)';
      else if (x < 50) landmark = 'Salisbury Garden & Dockside';
      else if (x < 72) landmark = 'Estátua Golden Goddess · Film Awards';
      else landmark = 'Avenue of Stars · Bruce Lee & Starbucks';
    } else if (z > 4) {
      landmark = 'Salisbury Road (梳士巴利道)';
    } else if (x <= -102 && z >= -15 && z <= 4) {
      landmark = '1881 Heritage · Former Marine Police HQ';
    } else if (x <= -32 && x >= -84 && z <= -132 && z >= -158) {
      landmark = 'Kowloon Park (九龍公園 · Bird Lake)';
    } else if (x <= -12 && x >= -30 && z <= -133 && z >= -151) {
      landmark = 'Kowloon Mosque (九龍清真寺)';
    } else if (x >= 100 && z <= -95 && z >= -158) {
      landmark = 'HK Science Museum & Museum of History';
    } else if (x >= 100 && z <= -52 && z >= -80) {
      landmark = 'Centenary Garden (百週年紀念公園)';
    } else if (x >= 216) {
      landmark = 'Cheong Wan Rd · Hung Hom Station (暢運道 · 紅磡站)';
    } else if (x >= 158) {
      landmark = 'Tsim Sha Tsui East · Hung Hom (紅磡體育館)';
    } else if (z < -190) {
      landmark = 'Jordan · Nathan Rd North & Temple St (佐敦 / 廟街)';
    } else if (x <= -175) {
      landmark = 'West Kowloon Cultural Promenade (西九龍海濱)';
    } else if (z < -176) {
      landmark = 'Kimberley Road · Knutsford Terrace (金巴利道)';
    } else if (x <= -144 && x >= -162) {
      landmark = 'Kowloon Park Drive (九龍公園徑)';
    } else if (z < -150) {
      landmark = 'Austin Road · Granville Ave (柯士甸道)';
    } else if (z < -118) {
      landmark = 'Haiphong Road (海防道)';
    } else if (z < -82) {
      landmark = 'Mody Road / Cameron Ave';
    } else if (z < -40 && z > -51) {
      landmark = 'Peking Road (北京道)';
    } else if (Math.abs(x) < 10) {
      landmark = 'Nathan Road (彌敦道)';
    } else if (Math.abs(x + 92) < 8) {
      landmark = 'Canton Road · Harbour City (廣東道)';
    } else if (Math.abs(x - 88) < 8) {
      landmark = 'Chatham Road South';
    } else if (x <= -56 && x >= -76 && z <= -15 && z >= -33) {
      landmark = '九龍茶樓 · Kowloon Dim Sum Palace';
    } else if (x >= 57 && x <= 75 && z <= -10 && z >= -34) {
      landmark = '維港冰室 · Victoria Cha Chaan Teng';
    }

    return { y: 0, zone: 'tsim-sha-tsui', landmark };
  };

  const resolveHorizontalCollision = (x: number, y: number, z: number, radius: number, isBoat = false): { x: number; z: number } => {
    if (isBoat) {
      return {
        x: THREE.MathUtils.clamp(x, -180, 305),
        z: THREE.MathUtils.clamp(z, 46, 154),
      };
    }

    // Active Sky-Suite Interior Walkable Bounds when elevated inside a building floor
    if (activeFloorRig.visible && y >= activeFloorRig.floorY - 1.5 && y < activeFloorRig.floorY + 3.5) {
      const elMinX = Math.min(activeFloorRig.bounds.minX, activeFloorRig.group.position.x - 10);
      const elMaxX = Math.max(activeFloorRig.bounds.maxX, activeFloorRig.group.position.x + 10);
      const elMinZ = Math.min(activeFloorRig.bounds.minZ, activeFloorRig.group.position.z - 10);
      const elMaxZ = Math.max(activeFloorRig.bounds.maxZ, activeFloorRig.group.position.z + 10);
      return {
        x: THREE.MathUtils.clamp(x, elMinX, elMaxX),
        z: THREE.MathUtils.clamp(z, elMinZ, elMaxZ),
      };
    }

    // Cross-Harbour Cable-Stayed Bridge Span & Approaches (X: 127.5..144.5, Z: 12..188)
    if (x >= BRIDGE_X_CENTER - BRIDGE_HALF_W && x <= BRIDGE_X_CENTER + BRIDGE_HALF_W && z >= 12 && z <= 188 && y >= -0.8) {
      return {
        x: THREE.MathUtils.clamp(x, BRIDGE_X_CENTER - BRIDGE_HALF_W + 0.55 + radius, BRIDGE_X_CENTER + BRIDGE_HALF_W - 0.55 - radius),
        z: THREE.MathUtils.clamp(z, 11.8, 188.4),
      };
    }

    // Hong Kong Island Waterfront: Central -> Wan Chai -> Causeway Bay -> Fortress Hill -> North Point (Z > 144)
    if (z > 144) {
      const inNpStairCorridor = x >= 80.2 && x <= 87.8 && z >= 183.5 && z <= 196.8;
      if (y < 0.05 && inNpStairCorridor) {
        return {
          x: THREE.MathUtils.clamp(x, 81.2, 86.8),
          z: THREE.MathUtils.clamp(z, 183.5, 197.5),
        };
      }
      if (y < -2.0) {
        return {
          x: THREE.MathUtils.clamp(x, 67.2, 102.8),
          z: THREE.MathUtils.clamp(z, 197.0, 231.2),
        };
      }
      let hkx = THREE.MathUtils.clamp(x, -206, 360);
      const onPierApron =
        (hkx >= -140 && hkx <= 20) ||
        (hkx >= 111 && hkx <= 127) ||
        (hkx >= 163 && hkx <= 197) ||
        (hkx >= 237 && hkx <= 267);
      const minHkZ = onPierApron ? 145.5 : 158.5;
      let hkz = THREE.MathUtils.clamp(z, minHkZ, 412);
      for (const c of colliders) {
        if (c.maxZ < 142 || y + 1.6 < c.minY || y > c.maxY) continue;
        if (hkx + radius > c.minX && hkx - radius < c.maxX && hkz + radius > c.minZ && hkz - radius < c.maxZ) {
          const dl = Math.abs(hkx + radius - c.minX);
          const dr = Math.abs(c.maxX - (hkx - radius));
          const dt = Math.abs(hkz + radius - c.minZ);
          const db = Math.abs(c.maxZ - (hkz - radius));
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) hkx = c.minX - radius;
          else if (m === dr) hkx = c.maxX + radius;
          else if (m === dt) hkz = c.minZ - radius;
          else hkz = c.maxZ + radius;
        }
      }
      return { x: hkx, z: hkz };
    }

    // TST MTR Stairwell Corridor (EXEMPT from underground Z-clamp so player climbs smoothly up to street!)
    const inTstStairCorridor = x >= -30.2 && x <= -21.8 && z >= -22.2 && z <= -7.2;
    if (y < -0.45 && inTstStairCorridor) {
      return {
        x: THREE.MathUtils.clamp(x, -29.2, -22.8),
        z: THREE.MathUtils.clamp(z, -24, -7.0),
      };
    }

    // Underground TST MTR bounds (outside stair exit corridor)
    if (y < -2.0) {
      return {
        x: THREE.MathUtils.clamp(x, -46.8, -11.2),
        z: THREE.MathUtils.clamp(z, -55.2, -20.2),
      };
    }

    let nx = THREE.MathUtils.clamp(x, -205, 246);
    let nz = THREE.MathUtils.clamp(z, -189, 64);

    // Waterfront Promenade edge at Z = 43.3 (except piers & Cross-Harbour Bridge approach)
    const onOceanTerminalPier = nx >= -161 && nx <= -143 && nz <= 63;
    const onStarFerryPier = nx >= -125 && nx <= -111 && nz <= 57;
    const onYachtPierEast = nx >= 45.8 && nx <= 51.2 && nz <= 57.5;
    const onYachtPierWest = nx >= -64.7 && nx <= -59.3 && nz <= 57.5;
    const onHungHomPier = nx >= 187 && nx <= 203 && nz <= 57.5;
    const onBridgeEntrance = nx >= BRIDGE_X_CENTER - BRIDGE_HALF_W && nx <= BRIDGE_X_CENTER + BRIDGE_HALF_W;

    if (!onOceanTerminalPier && !onStarFerryPier && !onYachtPierEast && !onYachtPierWest && !onHungHomPier && !onBridgeEntrance && y >= -0.5) {
      nz = Math.min(nz, 43.3);
    }

    for (const c of colliders) {
      if (y + 1.6 < c.minY || y > c.maxY) continue;
      if (nx + radius > c.minX && nx - radius < c.maxX && nz + radius > c.minZ && nz - radius < c.maxZ) {
        const dl = Math.abs(nx + radius - c.minX);
        const dr = Math.abs(c.maxX - (nx - radius));
        const dt = Math.abs(nz + radius - c.minZ);
        const db = Math.abs(c.maxZ - (nz - radius));
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) nx = c.minX - radius;
        else if (m === dr) nx = c.maxX + radius;
        else if (m === dt) nz = c.minZ - radius;
        else nz = c.maxZ + radius;
      }
    }

    return { x: nx, z: nz };
  };

  // 12 Collectible 3D Hidden Mystery Chests across TST, Mall, MTR, North Point & HK Island
  const hiddenBoxMeshes: Array<{ spec: HiddenBoxSpec; group: THREE.Group; collected: boolean }> = [];
  const boxGoldMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    metalness: 0.78,
    roughness: 0.25,
  });
  const boxBodyMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.45, metalness: 0.25 });
  const boxGlowMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.4, depthWrite: false });
  neonMaterials.push(boxGoldMat);

  for (const spec of HIDDEN_BOXES_LIST) {
    const grp = new THREE.Group();
    grp.position.set(spec.x, spec.y, spec.z);
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.62), boxBodyMat);
    const chestLid = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.66), boxGoldMat);
    chestLid.position.y = 0.34;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.68), boxGoldMat);
    clasp.position.y = 0.14;
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.88, 20), boxGlowMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.35;
    grp.add(chestBody, chestLid, clasp, halo);
    root.add(grp);
    hiddenBoxMeshes.push({ spec, group: grp, collected: false });
  }

  const setFoundHiddenBoxes = (ids: string[]) => {
    const idSet = new Set(ids);
    for (const item of hiddenBoxMeshes) {
      const done = idSet.has(item.spec.id);
      item.collected = done;
      item.group.visible = !done;
    }
  };

  const detectNearbyAction = (x: number, y: number, z: number): ContextActionType | null => {
    // 0. Uncollected Hidden Mystery Chests
    for (const boxItem of hiddenBoxMeshes) {
      if (!boxItem.collected) {
        const d = Math.hypot(x - boxItem.spec.x, z - boxItem.spec.z);
        if (d < 2.4 && Math.abs(y - boxItem.spec.y) < 2.5) {
          return { type: 'hidden_box', box: boxItem.spec };
        }
      }
    }

    // 0B. Salisbury Cultural Games Pavilion (Board Games & Minigames)
    if (Math.hypot(x + 78, z - 35) < 4.9 && Math.abs(y) < 1.5) {
      return { type: 'board_games' };
    }

    // 0C. 3D Dim Sum & Cha Chaan Teng Table Dishes
    for (const d of dimSumDishes) {
      if (Math.hypot(x - d.spec.x, z - d.spec.z) < 2.25 && Math.abs(y - d.spec.y) < 1.8) {
        return {
          type: 'dimsum_table',
          restaurantId: d.spec.restaurantId,
          restaurantName: d.spec.restaurantName,
          dish: d.spec,
        };
      }
    }

    // 1. Building & Mall Elevators (accessible at Ground, Mid Floors & Rooftops!)
    for (const el of elevators) {
      if (Math.hypot(x - el.x, z - el.z) < 3.1 && Math.abs(y - el.currentY) < 4.5) {
        return { type: 'elevator', elevator: el.info };
      }
    }

    // 2. Operable Construction Cranes
    for (const cr of cranes) {
      if (Math.hypot(x - cr.baseX, z - cr.baseZ) < 4.5 && Math.abs(y) < 1.5) {
        return { type: 'operate_crane', craneId: cr.id };
      }
    }

    // 3. Celebrity Star Plaques on Avenue of Stars
    for (const sp of STAR_PLAQUES) {
      if (Math.hypot(x - sp.x, z - sp.z) < 2.3 && Math.abs(y) < 1.0) {
        return { type: 'star_plaque', plaque: sp };
      }
    }

    // 4. NPCs
    let closestNpc: WorldNpcInstance | null = null;
    let closestDist = 3.6;
    for (const n of npcs) {
      const d = Math.hypot(x - n.profile.worldX, z - n.profile.worldZ);
      if (d < closestDist && Math.abs(y - n.profile.worldY) < 2.2) {
        closestDist = d;
        closestNpc = n;
      }
    }
    if (closestNpc) {
      if (closestNpc.profile.isPhotoEvent) {
        return { type: 'photo_event', npc: closestNpc.profile };
      }
      return { type: 'talk', npc: closestNpc.profile };
    }

    // 5. 7-Eleven Stores (TST MTR, TST Street, North Point MTR, HK Island Street)
    if (
      (Math.hypot(x + 41, z + 26) < 4.5 && y < -2) ||
      (Math.hypot(x + 15, z + 25) < 4.5 && Math.abs(y) < 1.8) ||
      (Math.hypot(x - 73, z - 204) < 4.5 && y < -2) ||
      (Math.hypot(x - 64, z - 213) < 4.8 && Math.abs(y - 0.2) < 2.0)
    ) {
      return { type: 'shop_7eleven' };
    }

    // 6. MTR Station Facilities
    if (Math.hypot(x + 18, z + 26) < 3.0 && y < -2) {
      return { type: 'ticket_machine' };
    }
    if (y < -2 && ((Math.abs(z + 34) < 2.5 && x >= -35 && x <= -21) || (Math.abs(z - 210) < 2.5 && x >= 78 && x <= 90))) {
      return { type: 'turnstile' };
    }
    if (y < -2 && ((z < -41 && x >= -46 && x <= -12) || (z > 220 && x >= 67 && x <= 103))) {
      return { type: 'mtr_board', station: z > 150 ? 'north-point' : 'tsim-sha-tsui' };
    }

    // 7. Star Ferry Pier (TST, Central Pier 7/North Point Pier, North Point Twin Piers & Hung Hom Pier)
    if (
      Math.abs(y) < 1.5 &&
      (Math.hypot(x + 118, z - 48) < 6.8 ||
        Math.hypot(x - 12, z - 150) < 7.2 ||
        Math.hypot(x - 252, z - 148) < 9.5 ||
        Math.hypot(x - 195, z - 51) < 6.8 ||
        Math.hypot(x + 48, z - 154) < 6.8)
    ) {
      return { type: 'star_ferry_board' };
    }

    // 8. Concierge Map
    if (Math.hypot(x - 36, z + 12) < 3.5 && Math.abs(y) < 1.5) {
      return { type: 'tourist_info' };
    }

    // 8B. Hong Kong Observation Wheel (Gold VIP Direct Boarding Gate beside X = -22, Z = 170..176)
    if (Math.hypot(x + 22, z - 170) < 6.8 && Math.abs(y) < 3.0) {
      return { type: 'noria_board', queueCount: noria.activeQueueCount };
    }

    // 9. Drivable Vehicles & Moored Yachts (including Cross-Harbour Bridge & Bus/Minibus Seat Selection)
    for (const v of vehicles) {
      const triggerR = v.kind === 'yacht' ? 6.5 : v.radius + 1.9;
      if (Math.hypot(x - v.group.position.x, z - v.group.position.z) < triggerR && Math.abs(y - v.group.position.y) < 2.5) {
        return {
          type: 'drive',
          vehicleId: v.id,
          vehicleName: v.name,
          kind: v.kind,
          isBusOrMinibus: Boolean(v.seatOptions?.length),
        };
      }
    }

    return null;
  };

  const detectLocalPromptZone = (
    x: number,
    y: number,
    z: number,
    nearbyAction: ContextActionType | null
  ): LocalPromptZoneInfo | null => {
    // 1. Walk-In Restaurants -> Waitresses automatically ask seating / headcount questions (5 options)
    if (x >= -75.5 && x <= -56.5 && z >= -32.5 && z <= -15.5 && Math.abs(y) < 2.2) {
      return {
        key: 'rest_kowloon_dimsum',
        kind: 'restaurant_seating',
        speakerName: '阿玲 · Mesera 九龍茶樓',
        venueName: '九龍茶樓 · Kowloon Dim Sum Palace',
      };
    }
    if (x >= 57.5 && x <= 74.5 && z >= -33.5 && z <= -10.5 && Math.abs(y) < 2.2) {
      return {
        key: 'rest_victoria_cct',
        kind: 'restaurant_seating',
        speakerName: 'May · Mesera 維港冰室',
        venueName: '維港冰室 · Victoria Cha Chaan Teng',
      };
    }
    if (x >= -69.5 && x <= -50.5 && z >= 205.5 && z <= 220.5 && Math.abs(y - 0.2) < 2.2) {
      return {
        key: 'rest_central_bistro',
        kind: 'restaurant_seating',
        speakerName: 'Shirley · Mesera 中環燒味冰室',
        venueName: '中環燒味冰室 · Central Roast Bistro',
      };
    }
    if (nearbyAction?.type === 'dimsum_table') {
      return {
        key: `rest_${nearbyAction.restaurantId}`,
        kind: 'restaurant_seating',
        speakerName: `Mesera · ${nearbyAction.restaurantName.split('·')[0].trim()}`,
        venueName: nearbyAction.restaurantName,
      };
    }

    // 2. 7-Eleven Stores across TST MTR, TST Street, North Point MTR & HK Island
    if (Math.hypot(x + 41, z + 26) < 4.8 && y < -2) {
      return { key: '711_tst_mtr', kind: 'shop_7eleven', speakerName: '阿偉 · Cajero 7-Eleven MTR', venueName: '7-Eleven MTR Tsim Sha Tsui' };
    }
    if (Math.hypot(x + 15, z + 25) < 4.8 && Math.abs(y) < 2.0) {
      return { key: '711_tst_street', kind: 'shop_7eleven', speakerName: '嘉敏 · Cajera 7-Eleven TST', venueName: '7-Eleven Nathan Rd' };
    }
    if (Math.hypot(x - 73, z - 204) < 4.8 && y < -2) {
      return { key: '711_np_mtr', kind: 'shop_7eleven', speakerName: '阿芳 · Cajera 7-Eleven North Point', venueName: '7-Eleven MTR North Point' };
    }
    if (Math.hypot(x - 64, z - 213) < 5.0 && Math.abs(y - 0.2) < 2.2) {
      return { key: '711_hk_central', kind: 'shop_7eleven', speakerName: '阿豪 · Cajero 7-Eleven Central', venueName: '7-Eleven Hong Kong Island' };
    }

    // 3. Mall Shops & Boutiques (Harbour Promenade Mall, IFC Mall, Landmark, Cityplaza)
    const inTstMall = x >= 14 && x <= 48 && z >= -40 && z <= -4;
    const inHkMall = hkExpansion.walkableMalls.find((wm) => x >= wm.minX && x <= wm.maxX && z >= wm.minZ && z <= wm.maxZ);
    if (nearbyAction && (nearbyAction.type === 'talk' || nearbyAction.type === 'photo_event')) {
      const npc = nearbyAction.npc;
      const dist = Math.hypot(x - npc.worldX, z - npc.worldZ);
      if (npc.id.includes('clerk') || npc.id.includes('concierge') || inTstMall || inHkMall) {
        if (dist < 3.6) {
          return {
            key: `shop_npc_${npc.id}`,
            kind: 'mall_shop',
            speakerName: npc.name,
            venueName: inHkMall?.name || (inTstMall ? 'Harbour Promenade Mall' : npc.landmark),
          };
        }
      }
      if (dist < 2.55) {
        return {
          key: `npc_${npc.id}`,
          kind: 'street_npc',
          speakerName: npc.name,
          venueName: npc.landmark,
        };
      }
    }
    if (inTstMall || inHkMall) {
      const mallId = inHkMall ? inHkMall.id : 'tst_mall';
      const mallName = inHkMall ? inHkMall.name : 'Harbour Promenade Mall';
      return {
        key: `mall_zone_${mallId}`,
        kind: 'mall_shop',
        speakerName: `Dependienta · ${mallName}`,
        venueName: mallName,
      };
    }

    // 4. Transit Points & HK Observation Wheel
    if (nearbyAction?.type === 'noria_board') {
      return {
        key: 'transit_noria_vip',
        kind: 'transit',
        speakerName: 'Anfitriona · 香港摩天輪',
        venueName: 'Hong Kong Observation Wheel (Gold VIP)',
      };
    }
    if (nearbyAction?.type === 'star_ferry_board') {
      return {
        key: 'transit_star_ferry',
        kind: 'transit',
        speakerName: 'Capitán Star Ferry (天星小輪)',
        venueName: 'Star Ferry Pier Victoria Harbour',
      };
    }
    if (nearbyAction?.type === 'mtr_board' || nearbyAction?.type === 'ticket_machine' || nearbyAction?.type === 'turnstile') {
      return {
        key: `transit_${nearbyAction.type}`,
        kind: 'transit',
        speakerName: 'Asistente MTR (港鐵站務員)',
        venueName: z > 150 ? 'MTR North Point' : 'MTR Tsim Sha Tsui',
      };
    }

    return null;
  };

  const applyDlcPacks = (packs: DownloadedPackRecord[]) => {
    while (dlcGroup.children.length > 0) {
      dlcGroup.remove(dlcGroup.children[0]);
    }
    const hdPack = packs.find((p) => p.id === 'hd_details_pack');
    if (hdPack?.data?.enhancements?.extraNeonSigns) {
      for (const ns of hdPack.data.enhancements.extraNeonSigns) {
        const tex = createBilingualSignTexture(
          ns.text.split('·')[0].trim(),
          ns.text.split('·')[1]?.trim() || 'HK',
          '#090d16',
          ns.color,
          ns.color,
          maxAnisotropy
        );
        const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.95 });
        const m = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.8, 0.3), mat);
        m.position.set(ns.x, ns.y, ns.z);
        dlcGroup.add(m);
      }
    }

    const npcPack = packs.find((p) => p.id === 'tst_npcs_props_pack');
    if (npcPack?.data?.extraNpcs) {
      for (const en of npcPack.data.extraNpcs) {
        if (npcs.some((existing) => existing.profile.id === en.id)) continue;
        const avatar = createArticulatedAvatar(
          {
            skinColor: '#eab696',
            hairColor: '#1c1917',
            shirtColor: en.shirtColor,
            pantsColor: en.pantsColor,
            shoeColor: '#f8fafc',
            handItem: 'coffee',
          },
          '#f59e0b'
        );
        avatar.root.position.set(en.x, 0, en.z);
        root.add(avatar.root);
        npcs.push({
          profile: {
            id: en.id,
            name: en.name,
            occupation: en.occupation,
            personality: en.personality,
            archetype: 'custom',
            landmark: 'Tsim Sha Tsui DLC',
            worldX: en.x,
            worldY: 0,
            worldZ: en.z,
          },
          avatar,
          baseX: en.x,
          baseZ: en.z,
          walkRadius: 3.5,
          walkSpeed: 0.65,
          angle: 0.5,
          phase: 1.2,
          isOutdoor: true,
        });
      }
    }
  };

  const setLightGlowIntensity = (level: number) => {
    lightGlowMultiplier = THREE.MathUtils.clamp(level, 0.2, 2.2);
  };

  let lastAppliedNightFactor = -1;
  let lastAppliedGlow = -1;
  const setDayNightVisuals = (nightFactor: number) => {
    if (
      Math.abs(nightFactor - lastAppliedNightFactor) < 0.008 &&
      Math.abs(lightGlowMultiplier - lastAppliedGlow) < 0.008
    ) {
      return;
    }
    lastAppliedNightFactor = nightFactor;
    lastAppliedGlow = lightGlowMultiplier;
    lampLights.forEach((pl) => {
      pl.intensity = nightFactor * 1.95 * lightGlowMultiplier;
    });
    neonMaterials.forEach((mat) => {
      mat.emissiveIntensity = (0.14 + nightFactor * 0.72) * lightGlowMultiplier;
    });
  };

  const setRainVisuals = (isRaining: boolean) => {
    asphaltMat.roughness = isRaining ? 0.14 : 0.72;
    asphaltMat.envMapIntensity = isRaining ? 1.8 : 0.75;
    asphaltMat.needsUpdate = true;
    npcs.forEach((n) => {
      if (n.isOutdoor) {
        n.avatar.setUmbrellaOpen(isRaining);
      }
    });
  };

  const updateTrafficSignals = (elapsed: number): 'green' | 'amber' | 'red' => {
    const cycle = elapsed % 16;
    const state: 'green' | 'amber' | 'red' = cycle < 7 ? 'green' : cycle < 9 ? 'amber' : 'red';
    trafficSignals.forEach((sig) => {
      sig.greenMat.emissiveIntensity = state === 'green' ? 1.6 : 0.08;
      sig.amberMat.emissiveIntensity = state === 'amber' ? 1.6 : 0.08;
      sig.redMat.emissiveIntensity = state === 'red' ? 1.6 : 0.08;
    });
    return state;
  };

  let lastLedUpdateAt = -1;
  const lastLedTextByScreen = new Map<object, string>();
  const updateBusStopLedScreens = (elapsed: number) => {
    if (elapsed - lastLedUpdateAt < 1.0) return;
    lastLedUpdateAt = elapsed;

    for (const scr of busStopScreens) {
      let statusLine = 'NEXT 02:15';
      let statusColor = '#38bdf8';

      // Inspect active KMB buses matching this stop's route line or bay
      let bestDist = Infinity;
      let matchingBus: DrivableVehicle | null = null;
      for (const veh of vehicles) {
        if (!veh.busRuntime) continue;
        if (scr.bayIndex >= 0 && veh.busRuntime.bayIndex === scr.bayIndex) {
          const d = Math.hypot(veh.group.position.x - scr.x, veh.group.position.z - scr.z);
          if (d < bestDist) {
            bestDist = d;
            matchingBus = veh;
          }
        } else if (scr.bayIndex < 0 && veh.busRuntime.lineNumber === scr.line) {
          const d = Math.hypot(veh.group.position.x - scr.x, veh.group.position.z - scr.z);
          if (d < bestDist) {
            bestDist = d;
            matchingBus = veh;
          }
        }
      }

      if (matchingBus?.busRuntime) {
        const rt = matchingBus.busRuntime;
        if (rt.status === 'boarding' && scr.bayIndex >= 0) {
          statusLine = 'SUBIENDO · BOARDING';
          statusColor = '#4ade80';
        } else if (rt.status === 'bay_waiting' && scr.bayIndex >= 0) {
          const rem = Math.max(0, Math.round(rt.cycleDuration - 16 - rt.cycleTimer));
          const mm = String(Math.floor(rem / 60)).padStart(2, '0');
          const ss = String(rem % 60).padStart(2, '0');
          statusLine = `SALIDA EN ${mm}:${ss}`;
          statusColor = '#fde047';
        } else if (bestDist < 18) {
          statusLine = 'LLEGANDO · ARRIVING';
          statusColor = '#4ade80';
        } else {
          const etaSec = Math.max(4, Math.round(bestDist / 6.2));
          const mm = String(Math.floor(etaSec / 60)).padStart(2, '0');
          const ss = String(etaSec % 60).padStart(2, '0');
          statusLine = `PRÓXIMO BUS ${mm}:${ss}`;
          statusColor = '#fbbf24';
        }
      }

      const cacheKey = `${statusLine}|${statusColor}`;
      if (lastLedTextByScreen.get(scr) === cacheKey) continue;
      lastLedTextByScreen.set(scr, cacheKey);

      const { ctx, canvas, tex } = scr;
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 34px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`KMB ${scr.line} · ${scr.stopName}`, 22, 68);
      ctx.fillStyle = statusColor;
      ctx.font = 'bold 38px monospace';
      ctx.fillText(statusLine, 22, 138);
      tex.needsUpdate = true;
    }
  };

  const updateSpecialLights = (elapsed: number, nightFactor: number) => {
    // 1. Shimmery Crystal Glass Glints across TST & HK Island Skyscrapers
    for (const cm of crystalMaterials) {
      if (cm.userData.shader) {
        cm.userData.shader.uniforms.uGlintPhase.value = elapsed;
      }
      cm.envMapIntensity = 1.65 * lightGlowMultiplier;
    }

    // 2. Observation Wheel (Noria) Dynamic Color-Changing Neon Show
    const wheelHue = (elapsed * 0.08) % 1;
    rimMat.emissive.setHSL(wheelHue, 0.92, 0.55);
    innerRimMat.emissive.setHSL((wheelHue + 0.38) % 1, 0.9, 0.55);
    cabinGlowMat.emissive.setHSL((wheelHue + 0.65) % 1, 0.85, 0.58);
    const wheelPower = (0.45 + nightFactor * 1.45) * lightGlowMultiplier;
    rimMat.emissiveIntensity = wheelPower;
    innerRimMat.emissiveIntensity = wheelPower * 0.9;
    cabinGlowMat.emissiveIntensity = (0.4 + nightFactor * 1.1) * lightGlowMultiplier;

    // 3. Bank of China Symphony of Lights X-Brace Color Cycling
    const bocHue = (elapsed * 0.06) % 1;
    bocTrussMat.emissive.setHSL(bocHue, 0.9, 0.56);
    bocTrussAccentMat.emissive.setHSL((bocHue + 0.5) % 1, 0.9, 0.55);
    bocTrussMat.emissiveIntensity = (0.35 + nightFactor * 1.3) * lightGlowMultiplier;
    bocTrussAccentMat.emissiveIntensity = (0.35 + nightFactor * 1.25) * lightGlowMultiplier;

    // 4. WhatsApp-style 3D Floating Map Badges gentle bob & spin
    floatingMapBadges.forEach((b, idx) => {
      b.rotation.y = elapsed * 1.1 + idx * 0.6;
      b.position.y += Math.sin(elapsed * 2.5 + idx) * 0.002;
    });

    // 5. Spinning Colorful 3D Carousel with Galloping Horses & Child Riders
    carouselGroup.rotation.y = elapsed * 0.42;
    carouselHorses.forEach((ch) => {
      ch.group.position.y = ch.baseY + Math.sin(elapsed * 2.6 + ch.phase) * 0.28;
    });

    // 6. Nighttime Office Window Bands Switching Off & On Individually
    for (const nol of nightOfficeLights) {
      if (nightFactor > 0.25) {
        if (elapsed >= nol.nextToggleAt) {
          nol.isOn = !nol.isOn;
          nol.nextToggleAt = elapsed + 5 + Math.random() * 11;
        }
        nol.mat.emissiveIntensity = nol.isOn ? nol.baseEmissive * nightFactor * lightGlowMultiplier : 0.015;
      } else {
        nol.mat.emissiveIntensity = 0.03;
      }
    }

    // 7. Smooth 60fps Central Ding Ding Trams (Eastbound & Westbound), North Point Tram, Peak Tram & Giant Mall LED Ads
    hkTramGroup.position.x = 22 + Math.sin(elapsed * 0.14) * 66;
    centralWestTramGroup.position.x = 22 - Math.sin(elapsed * 0.125 + 1.05) * 68;
    hkExpansion.northPointTramGroup.position.x = 230 + Math.sin(elapsed * 0.14 + 1.2) * 70;
    const ptPhase = 0.5 + 0.5 * Math.sin(elapsed * 0.16);
    hkExpansion.peakTramGroup.position.set(
      18,
      THREE.MathUtils.lerp(7.5, 72.5, ptPhase),
      THREE.MathUtils.lerp(348, 396, ptPhase)
    );
    hkExpansion.peakTramGroup.rotation.x = -0.94;
    hkExpansion.updateLedAds(elapsed, nightFactor);
    hkExpansion.fountainRings.forEach((fr, fi) => {
      const wave = (elapsed * 0.9 + fi * 0.5) % 1;
      fr.scale.setScalar(0.75 + wave * 0.55);
    });
  };

  const updateRushHourQueue = (gameTimeHours: number): number => {
    const h = ((gameTimeHours % 24) + 24) % 24;
    const isPeak = (h >= 7.5 && h <= 9.5) || (h >= 17.5 && h <= 19.5);
    const isDay = h > 9.5 && h < 17.5;
    const count = isPeak ? 40 : isDay ? 24 : 12;

    // Observation Wheel dynamic queue: strictly 3, 5, 8, or 15 riders depending on time of day
    const wheelQueueLen =
      h >= 19.5 && h < 22.5
        ? 15
        : (h >= 12 && h < 14) || (h >= 17 && h < 19.5)
        ? 8
        : (h >= 7 && h < 12) || (h >= 14 && h < 17)
        ? 5
        : 3;
    noria.activeQueueCount = wheelQueueLen;
    noria.queueAvatars.forEach((av, idx) => {
      av.root.visible = idx < wheelQueueLen;
    });

    // Carousel kids & watching parents count adjusts gently by time of day
    const showAllKids = h >= 8 && h < 22;
    let shownKids = 0;
    carouselHorses.forEach((ch) => {
      if (ch.kidAvatar) {
        shownKids++;
        ch.kidAvatar.root.visible = showAllKids || shownKids <= 2;
      }
    });
    carouselParents.forEach((p, idx) => {
      p.root.visible = showAllKids || idx < 2;
    });

    // Update each street bus stop, minibus stand & terminus bay queue cleanly (1-by-1 consumed riders hidden)
    for (const sq of stopQueues) {
      const maxForStop = isPeak
        ? sq.riders.length
        : isDay
        ? Math.ceil(sq.riders.length * 0.65)
        : Math.max(1, Math.floor(sq.riders.length * 0.35));
      sq.riders.forEach((r, idx) => {
        r.avatar.root.visible = idx >= sq.consumedCount && idx < maxForStop;
      });
    }

    ambientWalkers.forEach((aw) => {
      if (aw.peakOnly) {
        aw.avatar.root.visible = isPeak;
      }
    });
    return count;
  };

  let currentActiveBuildingId = '';
  let currentActiveFloorNum = 0;

  const selectBuildingFloor = (elevatorId: string, floor: number, legoRooms: LegoRoomSpec[]) => {
    const el = elevators.find((e) => e.info.id === elevatorId);
    if (!el) return;
    const opt = el.info.floors.find((f) => f.floor === floor) || el.info.floors[0];
    el.targetFloor = opt.floor;
    el.targetY = opt.heightY;

    const bId = elevatorId.replace('elev_', '');
    const bSpec = LEGO_BUILDINGS.find((b) => b.id === bId) || null;
    currentActiveBuildingId = bId;
    currentActiveFloorNum = opt.floor;
    const matchingRoom = legoRooms.find((r) => r.buildingId === bId && r.floor === opt.floor) || null;
    updateActiveFloorRig(activeFloorRig, bSpec, opt.floor, opt.heightY, matchingRoom, maxAnisotropy);
  };

  const syncLegoRooms = (legoRooms: LegoRoomSpec[]) => {
    if (!activeFloorRig.visible || !currentActiveBuildingId) return;
    const bSpec = LEGO_BUILDINGS.find((b) => b.id === currentActiveBuildingId) || null;
    const el = elevators.find((e) => e.info.id === `elev_${currentActiveBuildingId}`);
    const opt = el?.info.floors.find((f) => f.floor === currentActiveFloorNum);
    const matchingRoom = legoRooms.find((r) => r.buildingId === currentActiveBuildingId && r.floor === currentActiveFloorNum) || null;
    updateActiveFloorRig(activeFloorRig, bSpec, currentActiveFloorNum, opt ? opt.heightY : activeFloorRig.floorY, matchingRoom, maxAnisotropy);
  };

  const getNpcWorldPosition = (npcId: string): { x: number; y: number; z: number; yaw: number } | null => {
    const found = npcs.find((n) => n.profile.id === npcId);
    if (!found) return null;
    return {
      x: found.avatar.root.position.x,
      y: found.avatar.root.position.y,
      z: found.avatar.root.position.z,
      yaw: found.avatar.root.rotation.y,
    };
  };

  const world: TSTZoneWorld = {
    root,
    skyDome,
    birds,
    stopQueues,
    waterMat,
    asphaltMat,
    colliders,
    escalators,
    elevators,
    rooftops,
    vehicles,
    vessels,
    npcs,
    cranes,
    trafficSignals,
    aiRiders,
    airplanes,
    fireworks,
    observationWheel,
    noria,
    carouselGroup,
    busPassengers,
    busTerminusQueue,
    busStopScreens,
    ambientWalkers,
    dimSumDishes,
    starPlaques: STAR_PLAQUES,
    worldObjects,
    slidingDoors: { left: doorL, right: doorR, centerX: 30, centerZ: -4.2, openAmount: 0 },
    elevator: mallElevator,
    activeFloorRig,
    mtrTrain: { group: mtrTrainGroup, baseZ: -48, offsetX: 0, phase: 'docked', timer: 0 },
    clouds,
    lampLights,
    neonMaterials,
    crystalMaterials,
    floatingMapBadges,
    dlcGroup,
    customSpawnGroup,
    hiddenBoxMeshes,
    bydDealership,
    bydRoRo,
    streetExpansion,
    setFoundHiddenBoxes,
    groundHeightAt,
    resolveHorizontalCollision,
    detectNearbyAction,
    detectLocalPromptZone,
    applyDlcPacks,
    setDayNightVisuals,
    setLightGlowIntensity,
    setRainVisuals,
    updateTrafficSignals,
    updateSpecialLights,
    updateBusStopLedScreens,
    updateRushHourQueue,
    selectBuildingFloor,
    syncLegoRooms,
    getNpcWorldPosition,
  };

  return world;
}

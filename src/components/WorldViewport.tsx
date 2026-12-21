import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  areInteriorHdAssetsCached,
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  preloadInteriorHdPack,
  setMaterialQualityTier,
} from '../game/materials';
import { createArticulatedAvatar, ArticulatedAvatar } from '../game/models/avatarBuilder';
import { buildSandboxAssetMesh } from '../game/models/sandboxGenerator';
import {
  cycleTeslaLed,
  DrivableVehicle,
  setTeslaFlying,
  setTeslaLed,
  triggerBusAlightingWave,
  triggerBusBoardingWave,
  updateKmbBusRuntime,
  updateTeslaTabletCanvas,
} from '../game/models/vehicles';
import { buildTSTZone, OperableCrane, StopQueueGroup, TSTZoneWorld } from '../game/zones/tsim-sha-tsui/buildTSTZone';
import { ESCORT_VENUES, EscortVenue, getAmbientNpcGreeting } from '../game/dialogue/dialogueEngine';
import { LEGO_BUILDINGS } from '../game/lego/legoCatalog';
import { soundEngine } from '../game/audio/soundEngine';
import { loadSceneChunkSnapshot, saveSceneChunkSnapshot } from '../storage/indexedDb';
import {
  BusSeatOption,
  CameraMode,
  CompanionEscortInfo,
  CoopPeerState,
  DialoguePhrase,
  DimSumDishSpec,
  DownloadedPackRecord,
  LegoRoomSpec,
  LocalPromptZoneInfo,
  PlayerSpeechBubbleState,
  ProjectedObjectMarker,
  SandboxAssetSpec,
  SpeechBubbleState,
  TaxiDestinationOption,
  UserProfileRecord,
  WorldHudSnapshot,
  ZoneId,
} from '../game/types';

// Pre-allocated math helpers (zero GC inside animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _rayOrigin = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export interface VirtualInputRef {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
  jumpRequested: boolean;
  descendRequested: boolean;
  nitroRequested: boolean;
}

export interface WorldViewportHandle {
  teleportToLandmark: (x: number, y: number, z: number, yaw?: number) => void;
  setElevatorFloor: (elevatorId: string, floor: number) => void;
  toggleDriveVehicle: (vehicleId?: string, seatId?: string) => void;
  setVehicleSeat: (seatId: string) => void;
  toggleTeslaCamView: () => 'cabin' | 'dash';
  getVehicleSeats: (vehicleId: string) => BusSeatOption[];
  honkVehicleHorn: () => void;
  cycleVehicleSpeedTier: () => 1 | 2 | 3;
  toggleTeslaNitro: () => boolean;
  setTeslaNitro: (active: boolean) => void;
  toggleOperateCrane: (craneId?: string) => void;
  nudgeCrane: (dYaw: number, dTrolley: number, dHook: number) => void;
  setPhotoSequencePose: (active: boolean) => void;
  spawnSandboxAssetInStreet: (spec: SandboxAssetSpec) => void;
  capturePhotoSnapshot: () => string | null;
  getPlayerTransform: () => { x: number; y: number; z: number; yaw: number; zone: ZoneId };
  refreshNpcBubblePhrase: (npcId: string, phrase: DialoguePhrase) => void;
  startCompanionEscort: (npcId: string, venueId: string) => void;
  stopCompanionEscort: () => void;
  showPlayerBubble: (text: string) => void;
  launchManualFireworks: () => void;
  toggleTeslaLed: () => { on: boolean; colorName: string; colorHex: string };
  toggleTeslaFly: () => boolean;
  cycleTeslaMusic: () => void;
  syncLegoRooms: (rooms: LegoRoomSpec[]) => void;
  inviteNpcToLegoRoom: (npcId: string, room: LegoRoomSpec, activity: 'coffee' | 'eat' | 'chat') => void;
  driveTaxiToDestination: (vehicleId: string, dest: TaxiDestinationOption) => void;
  teleportToNpc: (npcId: string) => boolean;
  boardTesla: () => void;
  toggleRideNoria: () => boolean;
}

interface WorldViewportProps {
  initialPos: { x: number; y: number; z: number };
  initialYaw: number;
  cameraMode: CameraMode;
  gameTimeHours: number;
  isRaining: boolean;
  fireworksManualActive: boolean;
  menuPaused: boolean;
  profile: UserProfileRecord;
  customLibrary: SandboxAssetSpec[];
  installedPacks: DownloadedPackRecord[];
  legoRooms?: LegoRoomSpec[];
  activeMusicTrackName?: string;
  onCycleMusicTrack?: () => void;
  coopPeers?: CoopPeerState[];
  foundHiddenBoxes?: string[];
  virtualInputRef: React.MutableRefObject<VirtualInputRef>;
  onHudUpdate: (snapshot: WorldHudSnapshot) => void;
  onTriggerContextAction: () => void;
  onToggleCamera: () => void;
  onOpenTaxiMenu?: (vehicleId: string) => void;
  onDimSumDishOrdered?: (dish: DimSumDishSpec) => void;
  onInteriorLoadingChange?: (loading: boolean) => void;
}

export const WorldViewport = React.forwardRef<WorldViewportHandle, WorldViewportProps>(
  (
    {
      initialPos,
      initialYaw,
      cameraMode,
      gameTimeHours,
      isRaining,
      fireworksManualActive,
      menuPaused,
      profile,
      customLibrary,
      installedPacks,
      legoRooms = [],
      activeMusicTrackName = 'HK Synth Radio',
      onCycleMusicTrack,
      coopPeers = [],
      foundHiddenBoxes = [],
      virtualInputRef,
      onHudUpdate,
      onTriggerContextAction,
      onToggleCamera,
      onOpenTaxiMenu,
      onDimSumDishOrdered,
      onInteriorLoadingChange,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglNotice, setWebglNotice] = useState<string | null>(null);
    const [retryNonce, setRetryNonce] = useState(0);

    const cameraModeRef = useRef(cameraMode);
    cameraModeRef.current = cameraMode;
    const gameTimeRef = useRef(gameTimeHours);
    gameTimeRef.current = gameTimeHours;
    const isRainingRef = useRef(isRaining);
    isRainingRef.current = isRaining;
    const fireworksManualRef = useRef(fireworksManualActive);
    fireworksManualRef.current = fireworksManualActive;
    const menuPausedRef = useRef(menuPaused);
    menuPausedRef.current = menuPaused;
    const profileRef = useRef(profile);
    profileRef.current = profile;
    const installedPacksRef = useRef(installedPacks);
    installedPacksRef.current = installedPacks;
    const customLibraryRef = useRef(customLibrary);
    customLibraryRef.current = customLibrary;
    const legoRoomsRef = useRef<LegoRoomSpec[]>(legoRooms);
    legoRoomsRef.current = legoRooms;
    const activeMusicRef = useRef<string>(activeMusicTrackName);
    activeMusicRef.current = activeMusicTrackName;
    const onCycleMusicRef = useRef(onCycleMusicTrack);
    onCycleMusicRef.current = onCycleMusicTrack;
    const coopPeersRef = useRef<CoopPeerState[]>(coopPeers);
    coopPeersRef.current = coopPeers;
    const foundHiddenBoxesRef = useRef<string[]>(foundHiddenBoxes);
    foundHiddenBoxesRef.current = foundHiddenBoxes;
    const onHudUpdateRef = useRef(onHudUpdate);
    onHudUpdateRef.current = onHudUpdate;
    const onActionRef = useRef(onTriggerContextAction);
    onActionRef.current = onTriggerContextAction;
    const onCamToggleRef = useRef(onToggleCamera);
    onCamToggleRef.current = onToggleCamera;
    const onOpenTaxiMenuRef = useRef(onOpenTaxiMenu);
    onOpenTaxiMenuRef.current = onOpenTaxiMenu;
    const onDimSumDishOrderedRef = useRef(onDimSumDishOrdered);
    onDimSumDishOrderedRef.current = onDimSumDishOrdered;
    const onInteriorLoadingChangeRef = useRef(onInteriorLoadingChange);
    onInteriorLoadingChangeRef.current = onInteriorLoadingChange;

    const engineRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      isSoftwareGl: boolean;
      maxAnisotropy: number;
      world: TSTZoneWorld;
      playerAvatar: ArticulatedAvatar;
      tapRing: THREE.Mesh;
      tapTarget: { x: number; z: number } | null;
      activeEscort: {
        npcId: string;
        npcName: string;
        venue: EscortVenue;
        arrived: boolean;
        walkChatterTimer: number;
      } | null;
      activeTaxiRide: {
        vehicleId: string;
        dest: TaxiDestinationOption;
        arrived: boolean;
      } | null;
      playerSpeech: { text: string; expiresAt: number } | null;
      spawnedAssetIds: string[];
      photoPoseActive: boolean;
      lastDrivenTeslaId: string | null;
      droneState: {
        active: boolean;
        x: number;
        y: number;
        z: number;
        yaw: number;
        pitch: number;
      };
      playerState: {
        x: number;
        y: number;
        z: number;
        vy: number;
        yaw: number;
        camYaw: number;
        cabLookYaw: number;
        camPitch: number;
        onGround: boolean;
        drivingVehicle: DrivableVehicle | null;
        vehicleSeat: BusSeatOption | null;
        teslaCamView: 'cabin' | 'dash';
        operatingCrane: OperableCrane | null;
        ridingNoria: boolean;
        zone: ZoneId;
        landmark: string;
      };
      npcPhrases: Map<string, DialoguePhrase>;
    } | null>(null);

    const spawnAssetInternal = (
      eng: NonNullable<typeof engineRef.current>,
      spec: SandboxAssetSpec,
      spawnX: number,
      spawnY: number,
      spawnZ: number,
      yaw: number,
      recordId = true
    ) => {
      if (spec.category === 'npc') {
        const avatar = createArticulatedAvatar(
          {
            skinColor: '#eab696',
            hairColor: spec.accentColor || '#1e1b18',
            shirtColor: spec.primaryColor || '#0ea5e9',
            pantsColor: spec.secondaryColor || '#1e293b',
            shoeColor: '#f8fafc',
            handItem: 'phone',
          },
          spec.accentColor || '#f59e0b'
        );
        avatar.root.position.set(spawnX, spawnY, spawnZ);
        avatar.root.rotation.y = yaw + Math.PI;
        eng.world.customSpawnGroup.add(avatar.root);

        const phrase: DialoguePhrase = {
          cantoneseTrad: spec.npcPhraseTrad || '你好呀！歡迎嚟到尖沙咀！',
          cantoneseSimp: spec.npcPhraseTrad || '你好呀！欢迎来到尖沙咀！',
          jyutping: spec.npcPhraseJyutping || 'nei5 hou2 aa3! fun1 jing4 lai4 dou3 zim1 saa1 zeoi2!',
          pinyin: 'nǐ hǎo ya! huānyíng láidào Jiānshāzuǐ!',
          english: spec.npcPhraseEn || 'Hello! Welcome to Tsim Sha Tsui!',
          spanish: spec.npcPhraseEs || '¡Hola! ¡Bienvenido a Tsim Sha Tsui!',
          source: 'offline',
        };
        const npcId = `custom_npc_${spec.id}`;
        eng.npcPhrases.set(npcId, phrase);
        if (!eng.world.npcs.some((n) => n.profile.id === npcId)) {
          eng.world.npcs.push({
            profile: {
              id: npcId,
              name: spec.name,
              occupation: spec.npcOccupation || 'Personaje Sandbox',
              personality: spec.npcPersonality || 'Creado por el jugador en el Taller Creativo',
              archetype: 'custom',
              landmark: eng.playerState.landmark,
              worldX: spawnX,
              worldY: spawnY,
              worldZ: spawnZ,
            },
            avatar,
            baseX: spawnX,
            baseZ: spawnZ,
            walkRadius: 2.2,
            walkSpeed: 0.5,
            angle: 0,
            phase: 0,
            isOutdoor: true,
          });
        }
      } else {
        const mesh = buildSandboxAssetMesh(spec);
        mesh.position.set(spawnX, spawnY, spawnZ);
        mesh.rotation.y = yaw + Math.PI;
        eng.world.customSpawnGroup.add(mesh);
      }

      if (recordId && !eng.spawnedAssetIds.includes(spec.id)) {
        eng.spawnedAssetIds.push(spec.id);
        saveSceneChunkSnapshot({
          zoneId: eng.playerState.zone,
          spawnedAssetIds: eng.spawnedAssetIds,
          cachedThumbnails: spec.thumbnailDataUrl ? { [spec.id]: spec.thumbnailDataUrl } : {},
          elevatorFloor: eng.world.elevator.targetFloor,
          craneYaw: eng.world.cranes[0]?.yaw || 0,
          craneTrolley: eng.world.cranes[0]?.trolleyOffset || 10,
          craneHookY: eng.world.cranes[0]?.hookDrop || 9,
          updatedAt: Date.now(),
        }).catch(() => undefined);
      }
    };

    useImperativeHandle(ref, () => ({
      teleportToLandmark(x, y, z, yaw) {
        const eng = engineRef.current;
        if (!eng) return;
        const prevZone = eng.playerState.zone;
        saveSceneChunkSnapshot({
          zoneId: prevZone,
          spawnedAssetIds: eng.spawnedAssetIds,
          cachedThumbnails: {},
          elevatorFloor: eng.world.elevator.targetFloor,
          craneYaw: eng.world.cranes[0]?.yaw || 0,
          craneTrolley: eng.world.cranes[0]?.trolleyOffset || 10,
          craneHookY: eng.world.cranes[0]?.hookDrop || 9,
          updatedAt: Date.now(),
        }).catch(() => undefined);

        soundEngine.stopVehicleAudio();
        eng.playerState.drivingVehicle = null;
        eng.playerState.vehicleSeat = null;
        eng.playerState.ridingNoria = false;
        eng.playerAvatar.setSeatedPose(false);
        eng.playerAvatar.headGroup.visible = true;
        eng.playerState.operatingCrane = null;
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.activeEscort = null;
        eng.playerState.x = x;
        eng.playerState.y = y;
        eng.playerState.z = z;
        eng.playerState.vy = 0;
        if (yaw !== undefined) {
          eng.playerState.yaw = yaw;
          eng.playerState.camYaw = yaw;
        }
      },
      setElevatorFloor(elevatorId, floor) {
        const eng = engineRef.current;
        if (!eng) return;
        if (floor > 0 && !areInteriorHdAssetsCached()) {
          onInteriorLoadingChangeRef.current?.(true);
          preloadInteriorHdPack(eng.maxAnisotropy)
            .catch(() => undefined)
            .finally(() => onInteriorLoadingChangeRef.current?.(false));
        }
        eng.world.selectBuildingFloor(elevatorId, floor, legoRoomsRef.current);
      },
      getVehicleSeats(vehicleId) {
        const v = engineRef.current?.world.vehicles.find((veh) => veh.id === vehicleId);
        return v?.seatOptions ? [...v.seatOptions] : [];
      },
      setVehicleSeat(seatId) {
        const eng = engineRef.current;
        const v = eng?.playerState.drivingVehicle;
        if (!eng || !v || !v.seatOptions?.length) return;
        const chosen = v.seatOptions.find((s) => s.id === seatId) || v.seatOptions[0];
        eng.playerState.vehicleSeat = chosen;
        eng.playerState.cabLookYaw = 0;
        eng.playerState.camPitch = 0.06;
      },
      toggleTeslaCamView() {
        const eng = engineRef.current;
        if (!eng) return 'cabin';
        eng.playerState.teslaCamView = eng.playerState.teslaCamView === 'cabin' ? 'dash' : 'cabin';
        return eng.playerState.teslaCamView;
      },
      toggleDriveVehicle(vehicleId, seatId) {
        const eng = engineRef.current;
        if (!eng) return;
        if (eng.playerState.drivingVehicle && !seatId) {
          const v = eng.playerState.drivingVehicle;
          if (v.teslaProps) {
            v.teslaProps.nosActive = false;
            v.teslaProps.nosFlames.forEach((m) => (m.visible = false));
            v.teslaProps.nosTrails.forEach((m) => (m.visible = false));
            v.teslaProps.nosDashBtnMat.emissiveIntensity = 0.75;
            eng.lastDrivenTeslaId = v.id;
          }
          eng.playerState.drivingVehicle = null;
          eng.playerState.vehicleSeat = null;
          eng.activeTaxiRide = null;
          soundEngine.stopVehicleAudio();
          eng.playerAvatar.root.visible = true;
          eng.playerAvatar.setSeatedPose(false);
          eng.playerAvatar.headGroup.visible = true;

          if (v.kind === 'yacht') {
            if (v.group.position.z > 145) {
              eng.playerState.x = THREE.MathUtils.clamp(v.group.position.x, -50, 50);
              eng.playerState.z = 162;
              eng.playerState.y = 0.2;
            } else {
              eng.playerState.x = v.group.position.x > 0 ? 48.5 : -62;
              eng.playerState.z = 51;
              eng.playerState.y = 0;
            }
          } else {
            const exitX = v.group.position.x + Math.cos(v.group.rotation.y) * (v.radius + 1.2);
            const exitZ = v.group.position.z - Math.sin(v.group.rotation.y) * (v.radius + 1.2);
            const resolvedExit = eng.world.resolveHorizontalCollision(exitX, v.group.position.y, exitZ, 0.42, false);
            const groundExit = eng.world.groundHeightAt(resolvedExit.x, resolvedExit.z, v.group.position.y);
            eng.playerState.x = resolvedExit.x;
            eng.playerState.z = resolvedExit.z;
            eng.playerState.y = groundExit.y;
          }
          return;
        }
        const target = eng.world.vehicles.find((v) => v.id === vehicleId);
        if (target) {
          eng.playerState.operatingCrane = null;
          eng.playerState.ridingNoria = false;
          eng.activeEscort = null;
          eng.activeTaxiRide = null;
          eng.tapTarget = null;
          eng.tapRing.visible = false;
          eng.playerState.drivingVehicle = target;
          eng.playerState.vehicleSeat = target.seatOptions?.length
            ? target.seatOptions.find((s) => s.id === seatId) || target.seatOptions[0]
            : null;
          eng.playerState.cabLookYaw = 0;
          eng.playerState.camPitch = target.kind === 'tesla' ? 0.14 : 0.08;
          if (target.kind === 'tesla') {
            eng.playerState.teslaCamView = 'cabin';
            eng.lastDrivenTeslaId = target.id;
          }
          eng.playerAvatar.setSeatedPose(
            target.kind !== 'bicycle' && target.kind !== 'motorbike' && target.kind !== 'yacht'
          );
          eng.playerAvatar.root.visible =
            target.kind === 'bicycle' ||
            target.kind === 'motorbike' ||
            target.kind === 'yacht' ||
            target.kind === 'tesla' ||
            Boolean(eng.playerState.vehicleSeat && eng.playerState.vehicleSeat.deck !== 'driver');
          if (target.kind === 'taxi' && target.aiState?.isAvailableTaxi && !target.aiState.occupied) {
            onOpenTaxiMenuRef.current?.(target.id);
          }
        }
      },
      honkVehicleHorn() {
        const v = engineRef.current?.playerState.drivingVehicle;
        if (v) soundEngine.playVehicleHorn(v.kind);
      },
      cycleVehicleSpeedTier() {
        const v = engineRef.current?.playerState.drivingVehicle;
        if (!v) return 2;
        const nextTier: 1 | 2 | 3 = (v.speedTier ?? 2) === 1 ? 2 : (v.speedTier ?? 2) === 2 ? 3 : 1;
        v.speedTier = nextTier;
        return nextTier;
      },
      toggleTeslaNitro() {
        const eng = engineRef.current;
        const v =
          eng?.playerState.drivingVehicle?.teslaProps
            ? eng.playerState.drivingVehicle
            : eng?.world.vehicles.find((veh) => veh.id === eng.lastDrivenTeslaId) ||
              eng?.world.vehicles.find((veh) => veh.kind === 'tesla');
        if (!v?.teslaProps) return false;
        const next = !v.teslaProps.nosActive;
        v.teslaProps.nosActive = next;
        v.teslaProps.nosDashBtnMat.emissiveIntensity = next ? 2.6 : 0.75;
        if (next) soundEngine.startNitroAudio();
        else soundEngine.stopNitroAudio();
        return next;
      },
      setTeslaNitro(active: boolean) {
        const eng = engineRef.current;
        const v =
          eng?.playerState.drivingVehicle?.teslaProps
            ? eng.playerState.drivingVehicle
            : eng?.world.vehicles.find((veh) => veh.id === eng.lastDrivenTeslaId) ||
              eng?.world.vehicles.find((veh) => veh.kind === 'tesla');
        if (!v?.teslaProps) return;
        if (v.teslaProps.nosActive === active) return;
        v.teslaProps.nosActive = active;
        v.teslaProps.nosDashBtnMat.emissiveIntensity = active ? 2.6 : 0.75;
        if (active) soundEngine.startNitroAudio();
        else soundEngine.stopNitroAudio();
      },
      toggleOperateCrane(craneId) {
        const eng = engineRef.current;
        if (!eng) return;
        if (eng.playerState.operatingCrane) {
          eng.playerState.operatingCrane = null;
          return;
        }
        const crane = eng.world.cranes.find((c) => c.id === craneId);
        if (crane) {
          eng.playerState.drivingVehicle = null;
          eng.playerState.ridingNoria = false;
          soundEngine.stopVehicleAudio();
          eng.playerState.operatingCrane = crane;
        }
      },
      nudgeCrane(dYaw, dTrolley, dHook) {
        const crane = engineRef.current?.playerState.operatingCrane;
        if (!crane) return;
        crane.yaw += dYaw;
        crane.trolleyOffset = THREE.MathUtils.clamp(crane.trolleyOffset + dTrolley, 3, 17);
        crane.hookDrop = THREE.MathUtils.clamp(crane.hookDrop + dHook, 2, 21);
      },
      setPhotoSequencePose(active) {
        const eng = engineRef.current;
        if (!eng) return;
        eng.photoPoseActive = active;
        eng.playerAvatar.poseHoldingCamera(active);
        if (active) {
          eng.playerState.camYaw = Math.PI;
          eng.playerState.camPitch = 0.08;
        }
      },
      spawnSandboxAssetInStreet(spec) {
        const eng = engineRef.current;
        if (!eng) return;
        const ps = eng.playerState;
        const forwardX = Math.sin(ps.yaw);
        const forwardZ = Math.cos(ps.yaw);
        spawnAssetInternal(eng, spec, ps.x + forwardX * 2.8, ps.y, ps.z + forwardZ * 2.8, ps.yaw, true);
      },
      capturePhotoSnapshot() {
        const eng = engineRef.current;
        if (!eng) return null;
        eng.renderer.render(eng.scene, eng.camera);
        return eng.renderer.domElement.toDataURL('image/jpeg', 0.85);
      },
      getPlayerTransform() {
        const eng = engineRef.current;
        if (!eng) return { x: initialPos.x, y: initialPos.y, z: initialPos.z, yaw: initialYaw, zone: 'tsim-sha-tsui' };
        return {
          x: Number(eng.playerState.x.toFixed(2)),
          y: Number(eng.playerState.y.toFixed(2)),
          z: Number(eng.playerState.z.toFixed(2)),
          yaw: Number(eng.playerState.yaw.toFixed(2)),
          zone: eng.playerState.zone,
        };
      },
      refreshNpcBubblePhrase(npcId, phrase) {
        engineRef.current?.npcPhrases.set(npcId, phrase);
      },
      startCompanionEscort(npcId, venueId) {
        const eng = engineRef.current;
        if (!eng) return;
        const npc = eng.world.npcs.find((n) => n.profile.id === npcId);
        const venue = ESCORT_VENUES.find((v) => v.id === venueId) || ESCORT_VENUES[0];
        if (!npc) return;
        eng.playerState.drivingVehicle = null;
        eng.playerState.operatingCrane = null;
        soundEngine.stopVehicleAudio();
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.activeEscort = {
          npcId,
          npcName: npc.profile.name,
          venue,
          arrived: false,
          walkChatterTimer: 5.5,
        };
      },
      stopCompanionEscort() {
        if (engineRef.current) {
          engineRef.current.activeEscort = null;
        }
      },
      showPlayerBubble(text) {
        const eng = engineRef.current;
        if (!eng) return;
        eng.playerSpeech = {
          text,
          expiresAt: performance.now() + 5500,
        };
      },
      launchManualFireworks() {
        const eng = engineRef.current;
        if (!eng) return;
        eng.world.fireworks.launchBurstNow(() => soundEngine.playFireworkBurst());
      },
      toggleTeslaLed() {
        const eng = engineRef.current;
        const v =
          eng?.playerState.drivingVehicle?.teslaProps
            ? eng.playerState.drivingVehicle
            : eng?.world.vehicles.find((veh) => veh.id === eng.lastDrivenTeslaId) ||
              eng?.world.vehicles.find((veh) => veh.kind === 'tesla');
        if (!v || !v.teslaProps) return { on: false, colorName: 'Apagado', colorHex: '#475569' };
        const res = cycleTeslaLed(v);
        soundEngine.playWhatsAppChime();
        return { on: res.on, colorName: res.colorName, colorHex: res.colorHex };
      },
      toggleTeslaFly() {
        const eng = engineRef.current;
        const v =
          eng?.playerState.drivingVehicle?.teslaProps
            ? eng.playerState.drivingVehicle
            : eng?.world.vehicles.find((veh) => veh.id === eng.lastDrivenTeslaId) ||
              eng?.world.vehicles.find((veh) => veh.kind === 'tesla');
        if (!v || !v.teslaProps) return false;
        const next = !v.teslaProps.flying;
        setTeslaFlying(v, next);
        soundEngine.playFireworkBurst();
        return next;
      },
      cycleTeslaMusic() {
        onCycleMusicRef.current?.();
      },
      syncLegoRooms(rooms) {
        legoRoomsRef.current = rooms;
        engineRef.current?.world.syncLegoRooms(rooms);
      },
      inviteNpcToLegoRoom(npcId, room, activity) {
        const eng = engineRef.current;
        if (!eng) return;
        const bSpec = LEGO_BUILDINGS.find((b) => b.id === room.buildingId);
        if (!bSpec) return;

        soundEngine.stopVehicleAudio();
        eng.playerState.drivingVehicle = null;
        eng.playerState.operatingCrane = null;
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.activeEscort = null;

        const mergedRooms = [...legoRoomsRef.current.filter((r) => !(r.buildingId === room.buildingId && r.floor === room.floor)), room];
        legoRoomsRef.current = mergedRooms;
        eng.world.selectBuildingFloor(bSpec.elevatorId, room.floor, mergedRooms);

        const el = eng.world.elevators.find((e) => e.info.id === bSpec.elevatorId);
        const opt = el?.info.floors.find((f) => f.floor === room.floor);
        const suiteY = opt ? opt.heightY : Math.max(4, room.floor * 5.2);
        if (el) {
          el.currentY = suiteY;
          el.targetY = suiteY;
          el.cab.position.y = suiteY;
        }

        const rigX = eng.world.activeFloorRig.group.position.x || bSpec.baseX;
        const rigZ = eng.world.activeFloorRig.group.position.z || bSpec.baseZ;

        eng.playerState.x = rigX - 1.4;
        eng.playerState.y = suiteY;
        eng.playerState.z = rigZ + 0.8;
        eng.playerState.vy = 0;
        eng.playerState.yaw = Math.PI * 0.5;

        const npc = eng.world.npcs.find((n) => n.profile.id === npcId);
        if (npc) {
          npc.baseX = rigX + 1.4;
          npc.baseZ = rigZ + 0.8;
          npc.avatar.root.position.set(rigX + 1.4, suiteY, rigZ + 0.8);
          npc.avatar.root.rotation.y = -Math.PI * 0.5;
          npc.profile.worldX = rigX + 1.4;
          npc.profile.worldY = suiteY;
          npc.profile.worldZ = rigZ + 0.8;

          const lines: Record<'coffee' | 'eat' | 'chat', DialoguePhrase> = {
            coffee: {
              cantoneseTrad: '嘩！你間維港景房間好靚呀！我哋飲杯港式奶茶定手沖咖啡？',
              cantoneseSimp: '哗！你间维港景房间好靓呀！我哋饮杯港式奶茶定手冲咖啡？',
              jyutping: 'waa3! nei5 gaan1 wai4 gong2 ging2 fong4 gaan1 hou2 leng3 aa3! ngo5 dei6 jam2 bui1 gong2 sik1 naai5 caa4 ding6 sau2 cung1 gaa3 fe1?',
              pinyin: 'wā! nǐ zhè jiān wéigǎng jǐng fángjiān hǎo piàoliang! wǒmen hē bēi gǎngshì nǎichá háishì shǒuchōng kāfēi?',
              english: 'Wow! Your Victoria Harbour view suite is gorgeous! Shall we drink HK milk tea or pour-over coffee?',
              spanish: '¡Guau! ¡Tu suite con vistas a Victoria Harbour es preciosa! ¿Tomamos té con leche o café juntos?',
              source: 'offline',
            },
            eat: {
              cantoneseTrad: '多謝你請我嚟你屋企食嘢！呢度望住維港食點心真係正！',
              cantoneseSimp: '多谢你请我嚟你屋企食嘢！呢度望住维港食点心真系正！',
              jyutping: 'do1 ze6 nei5 ceng2 ngo5 lai4 nei5 uk1 kei2 sik6 je5! ni1 dou6 mong6 zyu6 wai4 gong2 sik6 dim2 sam1 zan1 hai6 zeng3!',
              pinyin: 'xièxie nǐ qǐng wǒ lái nǐ jiā chīfàn! zhèlǐ kànzhe wéigǎng chī diǎnxīn zhēn bàng!',
              english: 'Thanks for inviting me to your home for a meal! Eating Dim Sum overlooking Victoria Harbour is amazing!',
              spanish: '¡Gracias por invitarme a comer a tu casa! ¡Comer Dim Sum mirando Victoria Harbour es increíble!',
              source: 'offline',
            },
            chat: {
              cantoneseTrad: '好開心上嚟你樓上個廳傾計！你最鍾意香港邊個地方？',
              cantoneseSimp: '好开心上嚟你楼上个厅倾计！你最钟意香港边个地方？',
              jyutping: 'hou2 hoi1 sam1 soeng5 lai4 nei5 lau4 soeng6 go3 teng1 king1 gai2! nei5 zeoi3 zung1 ji3 hoeng1 gong2 bin1 go3 dei6 fong1?',
              pinyin: 'hěn kāixīn shànglái nǐ lóushàng kètīng liáotiān! nǐ zuì xǐhuān Xiānggǎng nǎge dìfang?',
              english: 'So happy to come up to your lounge and chat! Which place in Hong Kong is your favorite?',
              spanish: '¡Qué alegría subir a charlar a tu salón! ¿Qué lugar de Hong Kong te gusta más?',
              source: 'offline',
            },
          };
          eng.npcPhrases.set(npc.profile.id, lines[activity]);
        }
      },
      driveTaxiToDestination(vehicleId, dest) {
        const eng = engineRef.current;
        if (!eng) return;
        const taxi = eng.world.vehicles.find((v) => v.id === vehicleId) || eng.playerState.drivingVehicle;
        if (!taxi) return;
        eng.playerState.operatingCrane = null;
        eng.activeEscort = null;
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.playerState.drivingVehicle = taxi;
        eng.playerAvatar.root.visible = false;
        if (taxi.taxiHireSignMat) {
          taxi.taxiHireSignMat.color.set('#ef4444');
          taxi.taxiHireSignMat.emissive.set('#dc2626');
        }
        eng.activeTaxiRide = {
          vehicleId: taxi.id,
          dest,
          arrived: false,
        };
      },
      teleportToNpc(npcId) {
        const eng = engineRef.current;
        if (!eng) return false;
        const npc = eng.world.npcs.find((n) => n.profile.id === npcId);
        if (!npc) return false;
        soundEngine.stopVehicleAudio();
        eng.playerState.drivingVehicle = null;
        eng.playerState.operatingCrane = null;
        eng.playerState.ridingNoria = false;
        eng.activeTaxiRide = null;
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.activeEscort = null;
        eng.playerAvatar.root.visible = true;

        const nx = npc.avatar.root.position.x;
        const ny = npc.avatar.root.position.y;
        const nz = npc.avatar.root.position.z;
        const npcYaw = npc.avatar.root.rotation.y;
        const rawPx = nx + Math.sin(npcYaw) * 1.18;
        const rawPz = nz + Math.cos(npcYaw) * 1.18;
        const safe = ny < 0.5 ? eng.world.resolveHorizontalCollision(rawPx, ny, rawPz, 0.42) : { x: rawPx, z: rawPz };

        eng.playerState.x = safe.x;
        eng.playerState.y = ny;
        eng.playerState.z = safe.z;
        eng.playerState.vy = 0;

        // Orient player directly toward NPC so frontal 1m dialogue bubble opens immediately
        const faceNpcYaw = Math.atan2(nx - safe.x, nz - safe.z);
        eng.playerState.yaw = faceNpcYaw;
        eng.playerState.camYaw = faceNpcYaw + Math.PI;
        return true;
      },
      boardTesla() {
        const eng = engineRef.current;
        if (!eng || eng.playerState.drivingVehicle) return;
        const tesla =
          eng.world.vehicles.find((v) => v.id === eng.lastDrivenTeslaId) ||
          eng.world.vehicles.find((v) => v.kind === 'tesla');
        if (!tesla) return;
        eng.playerState.operatingCrane = null;
        eng.playerState.ridingNoria = false;
        eng.activeEscort = null;
        eng.activeTaxiRide = null;
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.playerState.drivingVehicle = tesla;
        eng.playerState.vehicleSeat = tesla.seatOptions?.length ? tesla.seatOptions[0] : null;
        eng.playerState.cabLookYaw = 0;
        eng.playerState.camPitch = 0.14;
        eng.playerState.teslaCamView = 'cabin';
        eng.lastDrivenTeslaId = tesla.id;
        eng.playerAvatar.setSeatedPose(true);
        eng.playerAvatar.root.visible = true;
      },
      toggleRideNoria() {
        const eng = engineRef.current;
        if (!eng) return false;
        if (eng.playerState.ridingNoria) {
          eng.playerState.ridingNoria = false;
          eng.playerAvatar.setSeatedPose(false);
          eng.playerAvatar.root.visible = true;
          eng.playerAvatar.headGroup.visible = true;
          eng.playerState.x = -19.2;
          eng.playerState.y = 1.2;
          eng.playerState.z = 169.5;
          eng.playerState.vy = 0;
          return false;
        }
        soundEngine.stopVehicleAudio();
        eng.playerState.drivingVehicle = null;
        eng.playerState.vehicleSeat = null;
        eng.playerState.operatingCrane = null;
        eng.activeTaxiRide = null;
        eng.tapTarget = null;
        eng.tapRing.visible = false;
        eng.activeEscort = null;
        eng.playerState.ridingNoria = true;
        eng.playerAvatar.setSeatedPose(true);
        eng.playerAvatar.root.visible = true;
        return true;
      },
    }));

    // Main WebGL Lifecycle (mounted once - decoupled from menu open/close)
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const initialQuality = profileRef.current.graphicsQuality || 'medium';
      setMaterialQualityTier(initialQuality);
      const getCappedPixelRatio = (q: string) =>
        isSoftwareGl || q === 'low'
          ? 1
          : q === 'medium'
          ? Math.min(window.devicePixelRatio, 1.25)
          : Math.min(window.devicePixelRatio, 1.5);

      const renderer = createSafeWebGLRenderer({
        antialias: !isSoftwareGl,
        preserveDrawingBuffer: false,
      });
      if (!renderer) {
        setWebglNotice('No se pudo crear el contexto gráfico WebGL. Cierra otras pestañas 3D y pulsa Reintentar.');
        return;
      }
      setWebglNotice(null);

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(getCappedPixelRatio(initialQuality));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      let contextLost = false;
      let composerFailed = false;
      let cubeCamFailed = false;
      const handleContextLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        composerFailed = true;
        setWebglNotice('Contexto gráfico WebGL pausado por memoria. Restaurando vista 3D...');
      };
      const handleContextRestored = () => {
        contextLost = false;
        composerFailed = false;
        cubeCamFailed = false;
        setWebglNotice(null);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#8ec5f8');
      scene.fog = new THREE.FogExp2('#a8d2f8', 0.00145);

      let baseEnvTexture: THREE.Texture | null = null;
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        baseEnvTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = baseEnvTexture;
        pmrem.dispose();
      } catch {
        baseEnvTexture = null;
      }

      // Small near plane (0.08) so 1st-person vehicle dashboards & steering wheels render cleanly without clipping; far=980 for Victoria Peak & cloud vistas
      const camera = new THREE.PerspectiveCamera(
        64,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.08,
        980
      );

      let composer: EffectComposer | null = null;
      let bloomPass: UnrealBloomPass | null = null;
      let gaussianGlowPass: ShaderPass | null = null;
      if (!isSoftwareGl && initialQuality !== 'low') {
        try {
          composer = new EffectComposer(renderer);
          composer.addPass(new RenderPass(scene, camera));
          bloomPass = new UnrealBloomPass(
            new THREE.Vector2(
              Math.max(256, Math.floor(container.clientWidth / 2)),
              Math.max(256, Math.floor(container.clientHeight / 2))
            ),
            0.26,
            0.72,
            0.76
          );
          composer.addPass(bloomPass);

          // Soft 9-tap Gaussian Halation + Luminosity Lift + Cinematic Contrast/Vignette Shader
          const GaussianGlowShader = {
            uniforms: {
              tDiffuse: { value: null },
              uResolution: {
                value: new THREE.Vector2(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight)),
              },
              uIntensity: { value: 0.16 },
              uSaturation: { value: 1.09 },
            },
            vertexShader: /* glsl */ `
              varying vec2 vUv;
              void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              uniform sampler2D tDiffuse;
              uniform vec2 uResolution;
              uniform float uIntensity;
              uniform float uSaturation;
              varying vec2 vUv;

              void main() {
                vec2 texel = (1.0 / max(uResolution, vec2(1.0))) * 2.1;
                vec3 base = texture2D(tDiffuse, vUv).rgb;

                // Separable-style 9-tap Gaussian kernel for soft dreamy HK glow
                vec3 blur = base * 0.227027;
                blur += texture2D(tDiffuse, vUv + vec2( texel.x, 0.0)).rgb * 0.12;
                blur += texture2D(tDiffuse, vUv + vec2(-texel.x, 0.0)).rgb * 0.12;
                blur += texture2D(tDiffuse, vUv + vec2(0.0,  texel.y)).rgb * 0.12;
                blur += texture2D(tDiffuse, vUv + vec2(0.0, -texel.y)).rgb * 0.12;
                blur += texture2D(tDiffuse, vUv + vec2( texel.x,  texel.y)).rgb * 0.073243;
                blur += texture2D(tDiffuse, vUv + vec2(-texel.x,  texel.y)).rgb * 0.073243;
                blur += texture2D(tDiffuse, vUv + vec2( texel.x, -texel.y)).rgb * 0.073243;
                blur += texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb * 0.073243;

                float lum = dot(blur, vec3(0.2126, 0.7152, 0.0722));
                float haloMask = smoothstep(0.48, 1.05, lum);
                vec3 color = base + blur * haloMask * uIntensity;

                // Gentle vibrancy & subtle luminosity curve
                float cLum = dot(color, vec3(0.2126, 0.7152, 0.0722));
                color = mix(vec3(cLum), color, uSaturation);
                color = max(vec3(0.0), color);

                // Subtle optical vignette
                vec2 d = vUv - 0.5;
                float vig = 1.0 - dot(d, d) * 0.28;
                color *= clamp(vig, 0.78, 1.0);

                gl_FragColor = vec4(color, 1.0);
              }
            `,
          };
          gaussianGlowPass = new ShaderPass(GaussianGlowShader);
          composer.addPass(gaussianGlowPass);
          composer.addPass(new OutputPass());
        } catch {
          composer?.dispose();
          composer = null;
          bloomPass = null;
          gaussianGlowPass = null;
          composerFailed = true;
        }
      }

      let cubeRT: THREE.WebGLCubeRenderTarget | null = null;
      let cubeCam: THREE.CubeCamera | null = null;
      if (!isSoftwareGl) {
        try {
          cubeRT = new THREE.WebGLCubeRenderTarget(128, {
            generateMipmaps: true,
            minFilter: THREE.LinearMipmapLinearFilter,
          });
          cubeCam = new THREE.CubeCamera(0.5, 320, cubeRT);
        } catch {
          cubeRT = null;
          cubeCam = null;
          cubeCamFailed = true;
        }
      }

      const hemiLight = new THREE.HemisphereLight('#cffafe', '#334155', 0.84);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight('#fffbeb', 1.32);
      sunLight.position.set(45, 72, 35);
      sunLight.castShadow = !isSoftwareGl;
      const shadowDim = initialQuality === 'low' ? 512 : initialQuality === 'ultra' ? 1536 : 1024;
      sunLight.shadow.mapSize.set(shadowDim, shadowDim);
      sunLight.shadow.camera.near = 6;
      sunLight.shadow.camera.far = 230;
      const d = 88;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.00035;
      sunLight.shadow.normalBias = 0.025;
      sunLight.shadow.radius = 3.2;
      scene.add(sunLight);
      scene.add(sunLight.target);

      const rimLight = new THREE.DirectionalLight('#67e8f9', 0.54);
      rimLight.position.set(-48, 34, -56);
      scene.add(rimLight);

      const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
      const world = buildTSTZone(maxAnisotropy, isSoftwareGl);
      world.setFoundHiddenBoxes(foundHiddenBoxesRef.current);
      scene.add(world.root);
      if (!isSoftwareGl) {
        try {
          renderer.compile(scene, camera);
        } catch {
          // Safe fallback if driver rejects early shader compile
        }
      }

      const coopAvatars = new Map<string, { avatar: ArticulatedAvatar; walkCycle: number }>();

      // Tap-to-walk destination indicator ring (Age of Empires style)
      const tapRing = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.72, 24),
        new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      tapRing.rotation.x = -Math.PI / 2;
      tapRing.visible = false;
      scene.add(tapRing);

      const rainCount = isSoftwareGl ? 300 : 900;
      const rainPositions = new Float32Array(rainCount * 3);
      for (let i = 0; i < rainCount; i++) {
        rainPositions[i * 3] = (Math.random() - 0.5) * 90;
        rainPositions[i * 3 + 1] = Math.random() * 26;
        rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rainMat = new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.22, transparent: true, opacity: 0.65 });
      const rainPoints = new THREE.Points(rainGeo, rainMat);
      rainPoints.visible = false;
      scene.add(rainPoints);

      const playerAvatar = createArticulatedAvatar(
        {
          skinColor: profile.skinColor,
          hairColor: profile.hairColor,
          shirtColor: profile.shirtColor,
          pantsColor: profile.pantsColor,
          shoeColor: profile.shoeColor,
        },
        '#f59e0b'
      );
      playerAvatar.root.position.set(initialPos.x, initialPos.y, initialPos.z);
      playerAvatar.root.rotation.y = initialYaw;
      scene.add(playerAvatar.root);

      const playerState = {
        x: initialPos.x,
        y: initialPos.y,
        z: initialPos.z,
        vy: 0,
        yaw: initialYaw,
        camYaw: initialYaw,
        cabLookYaw: 0,
        camPitch: 0.24,
        onGround: true,
        drivingVehicle: null as DrivableVehicle | null,
        vehicleSeat: null as BusSeatOption | null,
        teslaCamView: 'cabin' as 'cabin' | 'dash',
        operatingCrane: null as OperableCrane | null,
        ridingNoria: false,
        zone: 'tsim-sha-tsui' as ZoneId,
        landmark: 'Tsim Sha Tsui · Avenue of Stars',
      };

      const npcPhrases = new Map<string, DialoguePhrase>();
      world.npcs.forEach((n) => {
        npcPhrases.set(n.profile.id, getAmbientNpcGreeting(n.profile, isRainingRef.current, installedPacksRef.current));
      });

      const engObj = {
        scene,
        camera,
        renderer,
        isSoftwareGl,
        maxAnisotropy,
        world,
        playerAvatar,
        tapRing,
        tapTarget: null as { x: number; z: number } | null,
        activeEscort: null as {
          npcId: string;
          npcName: string;
          venue: EscortVenue;
          arrived: boolean;
          walkChatterTimer: number;
        } | null,
        activeTaxiRide: null as {
          vehicleId: string;
          dest: TaxiDestinationOption;
          arrived: boolean;
        } | null,
        playerSpeech: null as { text: string; expiresAt: number } | null,
        spawnedAssetIds: [] as string[],
        photoPoseActive: false,
        lastDrivenTeslaId: null as string | null,
        droneState: {
          active: false,
          x: initialPos.x,
          y: Math.max(24, initialPos.y + 24),
          z: initialPos.z + 18,
          yaw: initialYaw,
          pitch: 0.25,
        },
        playerState,
        npcPhrases,
      };
      engineRef.current = engObj;

      loadSceneChunkSnapshot('tsim-sha-tsui').then((snap) => {
        if (!snap) return;
        world.elevator.targetFloor = snap.elevatorFloor ?? 0;
        const opt = world.elevator.info.floors.find((f) => f.floor === world.elevator.targetFloor);
        world.elevator.targetY = opt ? opt.heightY : 0.05;
        if (world.cranes[0]) {
          world.cranes[0].yaw = snap.craneYaw ?? 0.3;
          world.cranes[0].trolleyOffset = snap.craneTrolley ?? 10;
          world.cranes[0].hookDrop = snap.craneHookY ?? 9;
        }
        if (Array.isArray(snap.spawnedAssetIds)) {
          snap.spawnedAssetIds.forEach((assetId, idx) => {
            const spec = customLibraryRef.current.find((it) => it.id === assetId);
            if (spec && (spec.category === 'npc' || spec.anchor === 'ground')) {
              spawnAssetInternal(engObj, spec, -8 + idx * 2.5, 0, 22, 0, false);
              engObj.spawnedAssetIds.push(assetId);
            }
          });
        }
      });

      // Avoid synchronous full-scene shader compilation so initial world render starts smoothly without stalling.

      const keys: Record<string, boolean> = {};
      let isDragging = false;
      let downX = 0;
      let downY = 0;
      let lastPointerX = 0;
      let lastPointerY = 0;

      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        if (menuPausedRef.current) return;
        keys[e.code] = true;
        if (e.code === 'KeyV') onCamToggleRef.current();
        if (e.code === 'KeyE') onActionRef.current();
        if (e.code === 'KeyH' && playerState.drivingVehicle) {
          soundEngine.playVehicleHorn(playerState.drivingVehicle.kind);
        }
        if (e.code === 'KeyN' && !e.repeat && playerState.drivingVehicle?.teslaProps) {
          const tp = playerState.drivingVehicle.teslaProps;
          tp.nosActive = !tp.nosActive;
          tp.nosDashBtnMat.emissiveIntensity = tp.nosActive ? 2.6 : 0.75;
          if (tp.nosActive) soundEngine.startNitroAudio();
          else soundEngine.stopNitroAudio();
        }
        if (e.code === 'KeyG' && !e.repeat && playerState.drivingVehicle) {
          const v = playerState.drivingVehicle;
          v.speedTier = (v.speedTier ?? 2) === 1 ? 2 : (v.speedTier ?? 2) === 2 ? 3 : 1;
        }
        if (
          e.code === 'Space' &&
          cameraModeRef.current !== 'drone' &&
          playerState.onGround &&
          !playerState.drivingVehicle &&
          !playerState.operatingCrane
        ) {
          playerState.vy = 6.8;
          playerState.onGround = false;
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys[e.code] = false;
      };

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        downX = e.clientX;
        downY = e.clientY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        if (cameraModeRef.current === 'drone') {
          engObj.droneState.yaw -= dx * 0.006;
          engObj.droneState.pitch = THREE.MathUtils.clamp(engObj.droneState.pitch + dy * 0.005, -Math.PI * 0.48, Math.PI * 0.48);
        } else if (playerState.drivingVehicle && cameraModeRef.current === 'first') {
          playerState.cabLookYaw = THREE.MathUtils.clamp(playerState.cabLookYaw - dx * 0.0055, -Math.PI * 0.92, Math.PI * 0.92);
          playerState.camPitch = THREE.MathUtils.clamp(playerState.camPitch + dy * 0.005, -Math.PI * 0.45, Math.PI * 0.45);
        } else {
          playerState.camYaw -= dx * 0.006;
          playerState.camPitch = THREE.MathUtils.clamp(playerState.camPitch + dy * 0.005, -Math.PI * 0.48, Math.PI * 0.48);
        }
      };
      const onPointerUp = (e: PointerEvent) => {
        if (!isDragging) return;
        isDragging = false;

        const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (
          moveDist < 8 &&
          !menuPausedRef.current &&
          cameraModeRef.current !== 'drone' &&
          !playerState.drivingVehicle &&
          !playerState.operatingCrane &&
          !engObj.photoPoseActive
        ) {
          const rect = renderer.domElement.getBoundingClientRect();
          _rayOrigin.set(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          );
          _raycaster.setFromCamera(_rayOrigin, camera);

          // 1. Check direct click on 3D Dim Sum & Cha Chaan Teng dishes on tables!
          if (world.dimSumDishes.length > 0) {
            const dishHits = _raycaster.intersectObjects(
              world.dimSumDishes.map((d) => d.mesh),
              true
            );
            if (dishHits.length > 0) {
              let obj: THREE.Object3D | null = dishHits[0].object;
              while (obj) {
                const matched = world.dimSumDishes.find((d) => d.mesh === obj);
                if (matched) {
                  if (Math.hypot(matched.spec.x - playerState.x, matched.spec.z - playerState.z) < 7.5) {
                    onDimSumDishOrderedRef.current?.(matched.spec);
                    return;
                  }
                  break;
                }
                obj = obj.parent;
              }
            }
          }

          // 2. Age of Empires Tap-to-Walk check
          if (profileRef.current.controlMode === 'tap_to_walk') {
            _groundPlane.constant = -playerState.y;
            if (_raycaster.ray.intersectPlane(_groundPlane, _v1)) {
              const dFromPlayer = Math.hypot(_v1.x - playerState.x, _v1.z - playerState.z);
              if (dFromPlayer > 0.5 && dFromPlayer < 110) {
                const clamped = world.resolveHorizontalCollision(_v1.x, playerState.y, _v1.z, 0.42);
                engObj.tapTarget = { x: clamped.x, z: clamped.z };
                engObj.tapRing.position.set(clamped.x, playerState.y + 0.06, clamped.z);
                engObj.tapRing.visible = true;
              }
            }
          }
        }
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      let viewportW = Math.max(1, container.clientWidth);
      let viewportH = Math.max(1, container.clientHeight);
      const onResize = () => {
        if (!container) return;
        viewportW = Math.max(1, container.clientWidth);
        viewportH = Math.max(1, container.clientHeight);
        camera.aspect = viewportW / viewportH;
        camera.updateProjectionMatrix();
        renderer.setSize(viewportW, viewportH);
        composer?.setSize(viewportW, viewportH);
        bloomPass?.resolution.set(Math.max(256, Math.floor(viewportW / 2)), Math.max(256, Math.floor(viewportH / 2)));
        if (gaussianGlowPass) {
          gaussianGlowPass.uniforms.uResolution.value.set(viewportW, viewportH);
        }
      };
      window.addEventListener('resize', onResize);

      let frameCounter = 0;
      let rushHourCount = world.updateRushHourQueue(gameTimeRef.current);
      let interiorPreloadTriggered = false;
      let lastSunGridX = NaN;
      let lastSunGridZ = NaN;
      let lastStreamX = NaN;
      let lastStreamZ = NaN;
      let lastGlowSent = -1;

      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;
      let hudTimer = 0;
      let tabletTimer = 0;
      let walkCycle = 0;
      let pedalCycle = 0;
      let lastRainApplied = !isRainingRef.current;

      const daySky = new THREE.Color('#9ed0fa');
      const sunsetSky = new THREE.Color('#e39068');
      const nightSky = new THREE.Color('#0c1529');
      const rainSky = new THREE.Color('#4b5a6e');
      const tmpSky = new THREE.Color();
      const activeStopQueueByVeh = new Map<string, StopQueueGroup | null>();

      const afterDraw = (cb: () => void): void => {
        if (disposed || contextLost) {
          frameId = window.setTimeout(cb, 120);
          return;
        }
        const rawGl = renderer.getContext();
        const maybeWebGL2 = rawGl as Partial<WebGL2RenderingContext> | null;
        if (!maybeWebGL2 || typeof maybeWebGL2.fenceSync !== 'function' || typeof maybeWebGL2.getSyncParameter !== 'function' || typeof maybeWebGL2.deleteSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const gl = rawGl as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const ESCORT_WALK_LINES: Array<{ trad: string; simp: string; jyut: string; py: string; en: string; es: string }> = [
        {
          trad: '睇吓維多利亞港嘅風景幾靚，我哋就快到喇！',
          simp: '睇下维多利亚港嘅风景几靓，我哋就快到喇！',
          jyut: 'tai2 haa5 wai4 do1 lei6 aa3 gong2 ge3 fung1 ging2 gei2 leng3, ngo5 dei6 zau6 faai3 dou3 laa3!',
          py: 'kànxià Wéiduōlìyàgǎng de fēngjǐng duōměi, wǒmen kuài dào le!',
          en: 'Look how lovely Victoria Harbour is, we are almost there!',
          es: '¡Mira qué bonito está Victoria Harbour, ya casi llegamos!',
        },
        {
          trad: '平時我放工都會行呢條街，呢頭啲茶餐廳好正！',
          simp: '平时我放工都会行呢条街，呢头啲茶餐厅好正！',
          jyut: 'ping4 si4 ngo5 fong3 gung1 dou1 wui5 haang4 ni1 tiu4 gaai1, ni1 tau4 di1 caa4 caan1 teng1 hou2 zeng3!',
          py: 'píngshí wǒ xiàbān dōu huì zǒu zhè tiáo jiē, zhèbiān de chá cāntīng hěn bàng!',
          en: 'I always walk down this block after work, the Cha Chaan Tengs here are awesome!',
          es: 'Siempre camino por esta cuadra al salir del trabajo, ¡los cafés de aquí son geniales!',
        },
        {
          trad: '你想唔想試下港式凍奶茶定係熱辣辣嘅點心？',
          simp: '你想唔想试下港式冻奶茶定系热辣辣嘅点心？',
          jyut: 'nei5 soeng2 m4 soeng2 si3 haa5 gong2 sik1 dung3 naai5 caa4 ding6 hai6 jit6 laat6 laat6 ge3 dim2 sam1?',
          py: 'nǐ xiǎng bù xiǎng cháng yīxià gǎngshì bīng nǎichá háishì rè téngténg de diǎnxīn?',
          en: 'Would you like to try HK iced milk tea or piping hot Dim Sum?',
          es: '¿Prefieres probar un té con leche helado o unos Dim Sum bien calentitos?',
        },
      ];

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;
        const isPaused = menuPausedRef.current;

        // 1. Atmosphere & Real/In-game Hong Kong 20:00 Fireworks Schedule
        const hr = gameTimeRef.current;
        const rainNow = isRainingRef.current;
        let nightFactor = 0;
        if (hr >= 19 || hr < 5.5) nightFactor = 1;
        else if (hr >= 17 && hr < 19) nightFactor = (hr - 17) / 2;
        else if (hr >= 5.5 && hr < 7.5) nightFactor = 1 - (hr - 5.5) / 2;

        if (hr >= 17 && hr < 19) tmpSky.copy(sunsetSky).lerp(nightSky, nightFactor);
        else if (hr >= 5.5 && hr < 7.5) tmpSky.copy(nightSky).lerp(daySky, 1 - nightFactor);
        else tmpSky.copy(daySky).lerp(nightSky, nightFactor);
        if (rainNow) tmpSky.lerp(rainSky, 0.55);

        (scene.background as THREE.Color).copy(tmpSky);
        const fogObj = scene.fog as THREE.FogExp2;
        fogObj.color.copy(tmpSky);
        const altClearFactor = playerState.y > 40 || cameraModeRef.current === 'drone' ? 0.62 : 1;
        fogObj.density = (rainNow ? 0.0021 : 0.00145) * altClearFactor;
        sunLight.intensity = THREE.MathUtils.lerp(1.32, 0.32, nightFactor) * (rainNow ? 0.66 : 1);
        const sunGridX = Math.round(playerState.x / 2) * 2;
        const sunGridZ = Math.round(playerState.z / 2) * 2;
        if (sunGridX !== lastSunGridX || sunGridZ !== lastSunGridZ) {
          lastSunGridX = sunGridX;
          lastSunGridZ = sunGridZ;
          sunLight.target.position.set(sunGridX, 0, sunGridZ);
          sunLight.position.set(sunGridX + 48, 74, sunGridZ + 36);
        }
        hemiLight.intensity = THREE.MathUtils.lerp(0.84, 0.38, nightFactor);
        rimLight.intensity = THREE.MathUtils.lerp(0.54, 0.42, nightFactor);
        const curGlow = profileRef.current.lightGlowIntensity ?? 0.78;
        if (Math.abs(curGlow - lastGlowSent) > 0.005) {
          lastGlowSent = curGlow;
          world.setLightGlowIntensity(curGlow);
        }
        world.setDayNightVisuals(nightFactor);
        world.skyDome.update(hr, nightFactor, rainNow ? 1 : 0, camera.position.x, camera.position.z, elapsed);
        world.updateSpecialLights(elapsed, nightFactor);
        world.updateBusStopLedScreens(elapsed);
        if (world.bydRoRo) {
          world.bydRoRo.update(hr, elapsed, dt);
        }
        if (world.bydDealership) {
          world.bydDealership.turntables.forEach((tt, idx) => {
            tt.rotation.y = elapsed * (0.28 + idx * 0.04);
          });
          world.bydDealership.staffAvatars.forEach((av, idx) => {
            av.updateFaceAnimation(dt, elapsed, idx === 1, 0);
          });
        }
        if (
          world.streetExpansion &&
          (frameCounter % 20 === 0 || Math.hypot(playerState.x - lastStreamX, playerState.z - lastStreamZ) >= 4)
        ) {
          lastStreamX = playerState.x;
          lastStreamZ = playerState.z;
          world.streetExpansion.updateStreaming(playerState.x, playerState.z, false);
        }

        // Real Hong Kong Time (UTC+8) 20:00 Symphony of Lights / Fireworks OR Game 20:00..21:20 OR Manual toggle
        const nowDate = new Date();
        const hkUtc8Hour = (nowDate.getUTCHours() + 8) % 24;
        const hkUtc8Min = nowDate.getUTCMinutes();
        const realHkShowWindow = hkUtc8Hour === 20 && hkUtc8Min < 20;
        const gameShowWindow = hr >= 20.0 && hr <= 21.25;
        const fireworksActive = fireworksManualRef.current || gameShowWindow || realHkShowWindow;

        if (rainNow !== lastRainApplied) {
          lastRainApplied = rainNow;
          world.setRainVisuals(rainNow);
          playerAvatar.setUmbrellaOpen(rainNow && playerState.zone === 'tsim-sha-tsui' && !playerState.drivingVehicle);
          rainPoints.visible = rainNow;
        }

        if (rainNow && !isPaused) {
          rainPoints.position.set(playerState.x, 0, playerState.z);
          const posAttr = rainGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < rainCount; i++) {
            let py = posAttr.getY(i) - dt * 22;
            if (py < 0) py = 25;
            posAttr.setY(i, py);
          }
          posAttr.needsUpdate = true;
        }

        // 2. Water, Observation Wheel, Airplanes, Fireworks, Fleet & AI Riders
        if (world.waterMat.userData.shader) {
          world.waterMat.userData.shader.uniforms.uTime.value = elapsed;
        }
        world.observationWheel.rotation.z = elapsed * 0.08;
        const wheelCounterRot = -world.observationWheel.rotation.z;
        for (const cp of world.noria.cabinPivots) {
          cp.rotation.z = wheelCounterRot;
        }
        const trafficSignal = world.updateTrafficSignals(elapsed);
        rushHourCount = world.updateRushHourQueue(hr);

        if (!isPaused) {
          world.fireworks.update(dt, fireworksActive, () => soundEngine.playFireworkBurst());

          // Airplanes cruising across Victoria Harbour sky
          world.airplanes.forEach((ap) => {
            const ang = elapsed * ap.speed + ap.phase;
            const px = ap.centerX + Math.cos(ang) * ap.radiusX;
            const pz = ap.centerZ + Math.sin(ang) * ap.radiusZ;
            const vx = -Math.sin(ang) * ap.radiusX * ap.speed;
            const vz = Math.cos(ang) * ap.radiusZ * ap.speed;
            ap.group.position.set(px, ap.altitude + Math.sin(elapsed * 0.7 + ap.phase) * 1.2, pz);
            ap.group.rotation.y = Math.atan2(vx, vz);
            ap.group.rotation.z = ap.speed > 0 ? -0.14 : 0.14;
            ap.strobeMat.emissiveIntensity = Math.sin(elapsed * 7.5 + ap.phase) > 0.75 ? 3.2 : 0.2;
          });

          world.clouds.forEach((c, idx) => {
            c.position.x += dt * (0.38 + (idx % 3) * 0.16);
            if (c.position.x > 335) c.position.x = -215;
          });

          // Animate Victoria Harbour flying seagulls & egrets
          world.birds.forEach((b) => {
            const ang = elapsed * b.speed + b.phase;
            const bx = b.cx + Math.cos(ang) * b.rx;
            const bz = b.cz + Math.sin(ang) * b.rz;
            const vx = -Math.sin(ang) * b.rx * b.speed;
            const vz = Math.cos(ang) * b.rz * b.speed;
            const by = b.alt + Math.sin(elapsed * 1.4 + b.phase) * 0.9;
            b.group.position.set(bx, by, bz);
            b.group.rotation.y = Math.atan2(vx, vz);
            b.group.rotation.z = b.speed > 0 ? -0.18 : 0.18;
            const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.58;
            b.leftWing.rotation.z = flap;
            b.rightWing.rotation.z = -flap;
          });

          world.vessels.forEach((v) => {
            if (v.waypoints && v.waypoints.length >= 2) {
              const idx = v.waypointIdx ?? 1;
              const target = v.waypoints[idx % v.waypoints.length];
              const dx = target.x - v.group.position.x;
              const dz = target.z - v.group.position.z;
              const dist = Math.hypot(dx, dz);
              const step = v.speed * dt;
              if (dist <= Math.max(1.2, step)) {
                v.group.position.x = target.x;
                v.group.position.z = target.z;
                v.waypointIdx = (idx + 1) % v.waypoints.length;
              } else {
                v.group.position.x += (dx / dist) * step;
                v.group.position.z += (dz / dist) * step;
                v.group.rotation.y = Math.atan2(dx, dz);
              }
            } else {
              v.group.position.x += v.direction * v.speed * dt;
              if (v.direction === 1 && v.group.position.x > v.xMax) v.group.position.x = v.xMin;
              if (v.direction === -1 && v.group.position.x < v.xMin) v.group.position.x = v.xMax;
            }
            v.group.position.y = -0.2 + Math.sin(elapsed * 1.4 + v.baseZ) * 0.08;
            v.wakeMeshes.forEach((wm, wi) => {
              const wave = (elapsed * 1.5 + v.wakeTimers[wi]) % 1.0;
              wm.scale.setScalar(0.85 + wave * 0.45);
              (wm.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.55;
            });
          });

          const findNearestStopQueue = (vx: number, vz: number, isMini: boolean): StopQueueGroup | null => {
            let best: StopQueueGroup | null = null;
            let bestD = 15.5;
            for (const sq of world.stopQueues) {
              if (sq.isMinibus !== isMini) continue;
              const d = Math.hypot(vx - sq.x, vz - sq.z);
              if (d < bestD) {
                bestD = d;
                best = sq;
              }
            }
            return best;
          };

          // Circulating AI KMB Buses, HK Minibuses & HK Taxis with Doors, Sound & 1-by-1 Static Queue Boarding
          for (const veh of world.vehicles) {
            if (veh.busRuntime) {
              updateKmbBusRuntime(
                veh,
                dt,
                elapsed,
                { x: playerState.x, y: playerState.y, z: playerState.z },
                () => soundEngine.playOctopusDoot(),
                (opening) => soundEngine.playBusDoorAirSound(opening),
                () => {
                  const sq = activeStopQueueByVeh.get(veh.id);
                  if (sq && sq.consumedCount < sq.riders.length) {
                    sq.consumedCount += 1;
                  }
                }
              );
            }

            const ai = veh.aiState;
            const playerIsDriver =
              playerState.drivingVehicle?.id === veh.id &&
              (!playerState.vehicleSeat || playerState.vehicleSeat.deck === 'driver');
            if (!ai || playerIsDriver) continue;

            // KMB 5-minute staggered bay wait -> boarding -> 5-stop loop -> alight & swap
            const rt = veh.busRuntime;
            if (rt && rt.bayIndex >= 0) {
              if (rt.status === 'bay_waiting') {
                rt.cycleTimer += dt;
                rt.doorTargetOpen = false;
                veh.speed = THREE.MathUtils.damp(veh.speed, 0, 8, dt);
                veh.group.position.x = THREE.MathUtils.damp(veh.group.position.x, rt.bayPos.x, 4, dt);
                veh.group.position.z = THREE.MathUtils.damp(veh.group.position.z, rt.bayPos.z, 4, dt);
                let yDiff = rt.bayPos.yaw - veh.group.rotation.y;
                while (yDiff > Math.PI) yDiff -= Math.PI * 2;
                while (yDiff < -Math.PI) yDiff += Math.PI * 2;
                veh.group.rotation.y += yDiff * Math.min(1, dt * 4);
                if (rt.cycleTimer >= rt.cycleDuration - 16) {
                  rt.status = 'boarding';
                  const sq = findNearestStopQueue(veh.group.position.x, veh.group.position.z, false);
                  if (sq) {
                    sq.consumedCount = 0;
                    activeStopQueueByVeh.set(veh.id, sq);
                  }
                  const freeSeats = rt.seats.filter((s) => !s.occupied).length;
                  const avail = sq ? sq.riders.filter((r) => r.avatar.root.visible).length : 4;
                  triggerBusBoardingWave(veh, Math.min(freeSeats, Math.max(1, avail), 5));
                }
                continue;
              }
              if (rt.status === 'boarding') {
                rt.cycleTimer += dt;
                veh.speed = 0;
                const dwellElapsed = rt.cycleTimer - (rt.cycleDuration - 16);
                const ridersBusy =
                  rt.pendingBoardCount > 0 ||
                  rt.actors.some((a) => a.phase !== 'seated' && a.phase !== 'alighting');
                if (!ridersBusy) {
                  rt.doorTargetOpen = false;
                }
                const doorClosed = rt.doorOpenProgress <= 0.08;
                if ((dwellElapsed >= 5.0 && !ridersBusy && doorClosed) || rt.cycleTimer >= rt.cycleDuration) {
                  rt.doorTargetOpen = false;
                  rt.cycleTimer = 0;
                  rt.status = 'en_route';
                  ai.waypointIdx = 0;
                  ai.stopTimer = 0;
                }
                continue;
              }
            }

            if (ai.stopTimer > 0) {
              ai.stopTimer = Math.max(0, ai.stopTimer - dt);
              veh.speed = THREE.MathUtils.damp(veh.speed, 0, 6, dt);
              if (rt) {
                const ridersBusy =
                  rt.pendingBoardCount > 0 ||
                  rt.actors.some((a) => a.phase === 'to_door' || a.phase === 'tap_octopus' || a.phase === 'alighting');
                if (ridersBusy) {
                  rt.doorTargetOpen = true;
                  ai.stopTimer = Math.max(ai.stopTimer, 0.9);
                } else {
                  rt.doorTargetOpen = false;
                }
              }
              continue;
            }
            const wp = ai.route[ai.waypointIdx];
            if (!wp) continue;
            const dx = wp.x - veh.group.position.x;
            const dz = wp.z - veh.group.position.z;
            const dist = Math.hypot(dx, dz);

            const nearIntersectionRed =
              trafficSignal === 'red' &&
              veh.group.position.y < 1.2 &&
              ((Math.abs(veh.group.position.z - 10.5) < 5.0 &&
                ((Math.abs(veh.group.position.x) > 8 && Math.abs(veh.group.position.x) < 15) ||
                  Math.abs(veh.group.position.x + 86) < 4 ||
                  Math.abs(veh.group.position.x - 82) < 4)) ||
                (Math.abs(veh.group.position.z - 198) < 4.5 && Math.abs(veh.group.position.x + 13) < 4) ||
                (Math.abs(veh.group.position.z - 228) < 4.5 && Math.abs(veh.group.position.x - 53) < 4) ||
                (Math.abs(veh.group.position.z - 294) < 4.5 && Math.abs(veh.group.position.x - 43) < 4));

            // Yield with realistic Hong Kong lane gap so buses & minibuses never bunch or overlap (on same height level)
            let blockedAhead = false;
            const fwdX = Math.sin(veh.group.rotation.y);
            const fwdZ = Math.cos(veh.group.rotation.y);
            for (const other of world.vehicles) {
              if (other.id === veh.id || other.kind === 'yacht' || other.kind === 'bicycle') continue;
              if (Math.abs(other.group.position.y - veh.group.position.y) > 3.5) continue;
              const ox = other.group.position.x - veh.group.position.x;
              const oz = other.group.position.z - veh.group.position.z;
              const oDist = Math.hypot(ox, oz);
              const clearance =
                veh.kind === 'bus' && other.kind === 'bus'
                  ? veh.busRuntime?.isMinibus || other.busRuntime?.isMinibus
                    ? 4.4
                    : 7.8
                  : 2.8;
              if (oDist < veh.radius + other.radius + clearance && oDist > 0.01) {
                const aheadDot = (ox / oDist) * fwdX + (oz / oDist) * fwdZ;
                if (aheadDot > 0.35) {
                  blockedAhead = true;
                  break;
                }
              }
            }

            if (dist < 2.1) {
              if (rt && rt.bayIndex >= 0 && ai.waypointIdx === ai.route.length - 1) {
                // Returned to Star Ferry U-bay: park, alight riders, replenish queues & trigger partner bus boarding
                rt.status = 'bay_waiting';
                rt.cycleTimer = 0;
                ai.waypointIdx = 0;
                ai.stopTimer = 0;
                triggerBusAlightingWave(veh, 3);
                for (const sq of world.stopQueues) {
                  if (!sq.isMinibus) sq.consumedCount = Math.max(0, sq.consumedCount - 3);
                }
                for (const partner of world.vehicles) {
                  if (
                    partner.id !== veh.id &&
                    partner.busRuntime &&
                    partner.busRuntime.bayIndex === rt.bayIndex &&
                    partner.busRuntime.status === 'bay_waiting'
                  ) {
                    partner.busRuntime.status = 'boarding';
                    partner.busRuntime.cycleTimer = Math.max(partner.busRuntime.cycleTimer, partner.busRuntime.cycleDuration - 14);
                    const bsq = findNearestStopQueue(partner.group.position.x, partner.group.position.z, false);
                    if (bsq) {
                      bsq.consumedCount = 0;
                      activeStopQueueByVeh.set(partner.id, bsq);
                    }
                    const freeP = partner.busRuntime.seats.filter((s) => !s.occupied).length;
                    triggerBusBoardingWave(partner, Math.min(freeP, 4));
                  }
                }
              } else {
                if (wp.isStop) {
                  ai.stopTimer = 4.6;
                  if (rt) {
                    const sq = findNearestStopQueue(wp.x, wp.z, Boolean(rt.isMinibus));
                    if (sq) {
                      if (sq.consumedCount >= sq.riders.length) {
                        sq.consumedCount = 0;
                      }
                      activeStopQueueByVeh.set(veh.id, sq);
                    }
                    const occupiedCount = rt.seats.filter((s) => s.occupied).length;
                    if (occupiedCount >= rt.maxCapacity - 2) {
                      triggerBusAlightingWave(veh, rt.isMinibus ? 2 : 3);
                    }
                    const freeSeats = rt.seats.filter((s) => !s.occupied).length;
                    const visibleWaiting = sq ? sq.riders.filter((r) => r.avatar.root.visible).length : 2;
                    const boardN = Math.min(freeSeats, visibleWaiting, rt.isMinibus ? 3 : 4);
                    if (boardN > 0) {
                      triggerBusBoardingWave(veh, boardN);
                    } else if (occupiedCount > 2) {
                      triggerBusAlightingWave(veh, 2);
                    }
                  }
                }
                ai.waypointIdx = (ai.waypointIdx + 1) % ai.route.length;
              }
            } else if (!nearIntersectionRed && !blockedAhead) {
              const targetYaw = Math.atan2(dx, dz);
              let yDiff = targetYaw - veh.group.rotation.y;
              while (yDiff > Math.PI) yDiff -= Math.PI * 2;
              while (yDiff < -Math.PI) yDiff += Math.PI * 2;
              veh.group.rotation.y += yDiff * Math.min(1, dt * 3.8);
              veh.speed = THREE.MathUtils.damp(veh.speed, ai.baseSpeed, 4, dt);
              veh.group.position.x += Math.sin(veh.group.rotation.y) * veh.speed * dt;
              veh.group.position.z += Math.cos(veh.group.rotation.y) * veh.speed * dt;
              if (veh.kind !== 'yacht') {
                const vg = world.groundHeightAt(veh.group.position.x, veh.group.position.z, veh.group.position.y);
                veh.group.position.y = vg.y;
                if (veh.group.position.x >= 127 && veh.group.position.x <= 145 && veh.group.position.z >= 12 && veh.group.position.z <= 188) {
                  const sFwdX = Math.sin(veh.group.rotation.y);
                  const sFwdZ = Math.cos(veh.group.rotation.y);
                  const yA = world.groundHeightAt(veh.group.position.x + sFwdX * 1.5, veh.group.position.z + sFwdZ * 1.5, vg.y).y;
                  const yB = world.groundHeightAt(veh.group.position.x - sFwdX * 1.5, veh.group.position.z - sFwdZ * 1.5, vg.y).y;
                  veh.group.rotation.x = THREE.MathUtils.clamp(-Math.atan2(yA - yB, 3.0), -0.38, 0.38);
                } else {
                  veh.group.rotation.x = 0;
                }
              }
              veh.wheels.forEach((w) => {
                w.rotation.x += veh.speed * dt * 1.8;
              });
            } else {
              veh.speed = THREE.MathUtils.damp(veh.speed, 0, 7, dt);
            }
          }

          world.aiRiders.forEach((r) => {
            const nearStopLine = Math.abs(r.x) > 10 && Math.abs(r.x) < 15 && trafficSignal === 'red';
            if (!nearStopLine) {
              r.x += r.dir * r.speed * dt;
              if (r.dir === 1 && r.x > r.maxX) r.x = r.minX;
              if (r.dir === -1 && r.x < r.minX) r.x = r.maxX;
            }
            r.group.position.set(r.x, 0, r.z);
          });

          // Waiting stop commuters sit calmly on benches or stand statically in neat queues (culled when far)
          world.busPassengers.forEach((bp, idx) => {
            if (!bp.avatar.root.visible) return;
            bp.avatar.root.position.x = bp.baseX;
            bp.avatar.root.position.z = bp.baseZ;
            if (bp.seated) {
              bp.avatar.leftLeg.rotation.x = -Math.PI / 2;
              bp.avatar.rightLeg.rotation.x = -Math.PI / 2;
            } else {
              bp.avatar.leftLeg.rotation.x = 0;
              bp.avatar.rightLeg.rotation.x = 0;
            }
            if (Math.hypot(bp.baseX - playerState.x, bp.baseZ - playerState.z) < 34) {
              bp.avatar.updateFaceAnimation(dt, elapsed, idx % 3 === 0, 0);
            }
          });

          world.ambientWalkers.forEach((aw) => {
            if (!aw.avatar.root.visible) return;
            const span = Math.max(1, Math.hypot(aw.endX - aw.startX, aw.endZ - aw.startZ));
            aw.progress += (aw.dir * aw.speed * dt) / span;
            if (aw.mode === 'office_exit') {
              if (aw.progress >= 1) {
                aw.progress = 0;
              }
            } else {
              if (aw.progress >= 1) {
                aw.progress = 1;
                aw.dir = -1;
              } else if (aw.progress <= 0) {
                aw.progress = 0;
                aw.dir = 1;
              }
            }
            const curX = THREE.MathUtils.lerp(aw.startX, aw.endX, aw.progress);
            const curZ = THREE.MathUtils.lerp(aw.startZ, aw.endZ, aw.progress);
            aw.avatar.root.position.set(curX, curZ > 155 ? 0.2 : 0, curZ);
            if (Math.hypot(curX - playerState.x, curZ - playerState.z) < 68) {
              const moveDx = (aw.endX - aw.startX) * aw.dir;
              const moveDz = (aw.endZ - aw.startZ) * aw.dir;
              aw.avatar.root.rotation.y = Math.atan2(moveDx, moveDz);
              aw.avatar.applyGait(elapsed, aw.speed, aw.phase);
            }
          });

          // 3. Sliding Mall Doors, Escalators, All Building Elevators & MTR Train
          const distToDoor = Math.hypot(playerState.x - world.slidingDoors.centerX, playerState.z - world.slidingDoors.centerZ);
          const doorTarget = distToDoor < 4.5 ? 1.85 : 0;
          world.slidingDoors.openAmount = THREE.MathUtils.damp(world.slidingDoors.openAmount, doorTarget, 7, dt);
          world.slidingDoors.left.position.x = 28.75 - world.slidingDoors.openAmount;
          world.slidingDoors.right.position.x = 31.25 + world.slidingDoors.openAmount;

          world.escalators.forEach((esc) => {
            const num = esc.steps.length;
            esc.steps.forEach((step, idx) => {
              const offset = ((idx / num) + elapsed * 0.16) % 1;
              const sz = THREE.MathUtils.lerp(esc.startZ, esc.endZ, offset);
              const sy = THREE.MathUtils.lerp(esc.startY, esc.endY, offset);
              step.position.z = sz;
              step.position.y = sy;
            });
          });

          for (const el of world.elevators) {
            const prevY = el.currentY;
            const heightDiff = Math.abs(el.targetY - el.currentY);
            if (heightDiff > 0.01) {
              const stepMove = Math.sign(el.targetY - el.currentY) * Math.min(heightDiff, dt * 8.5);
              el.currentY += stepMove;
              el.cab.position.y = el.currentY;
              if (Math.hypot(playerState.x - el.x, playerState.z - el.z) < 2.0 && Math.abs(playerState.y - prevY) < 2.6) {
                playerState.y += el.currentY - prevY;
              }
            }
          }

          world.mtrTrain.timer += dt;
          if (world.mtrTrain.phase === 'docked' && world.mtrTrain.timer > 14) {
            world.mtrTrain.phase = 'departing';
            world.mtrTrain.timer = 0;
          } else if (world.mtrTrain.phase === 'departing') {
            world.mtrTrain.offsetX += dt * 16;
            if (world.mtrTrain.offsetX > 55) {
              world.mtrTrain.offsetX = -55;
              world.mtrTrain.phase = 'arriving';
            }
          } else if (world.mtrTrain.phase === 'arriving') {
            world.mtrTrain.offsetX = THREE.MathUtils.damp(world.mtrTrain.offsetX, 0, 2.2, dt);
            if (Math.abs(world.mtrTrain.offsetX) < 0.15) {
              world.mtrTrain.offsetX = 0;
              world.mtrTrain.phase = 'docked';
              world.mtrTrain.timer = 0;
            }
          }
          world.mtrTrain.group.position.x = -29 + world.mtrTrain.offsetX;

          world.cranes.forEach((cr) => {
            cr.jibPivot.rotation.y = cr.yaw;
            cr.trolleyGroup.position.z = cr.trolleyOffset;
            cr.cableMesh.scale.y = cr.hookDrop;
            cr.cableMesh.position.y = -cr.hookDrop / 2;
            cr.hookGroup.position.y = -cr.hookDrop;
          });

          // 4. Living NPCs (skip normal orbit for NPC currently escorting player)
          const escortId = engObj.activeEscort?.npcId;
          world.npcs.forEach((n) => {
            if (n.profile.id === escortId) return;
            const dToPlayer = Math.hypot(playerState.x - n.profile.worldX, playerState.z - n.profile.worldZ);
            const isTalking = dToPlayer < 4.5 || Boolean(n.profile.isGroupOrPhone);
            if (!n.staticPose) {
              n.angle += dt * n.walkSpeed * 0.35;
              const nx = n.baseX + Math.cos(n.angle) * n.walkRadius;
              const nz = n.baseZ + Math.sin(n.angle) * n.walkRadius;
              const dx = nx - n.avatar.root.position.x;
              const dz = nz - n.avatar.root.position.z;
              n.avatar.root.position.x = nx;
              n.avatar.root.position.z = nz;
              if (Math.hypot(dx, dz) > 0.001) {
                n.avatar.root.rotation.y = Math.atan2(dx, dz);
              }
              const cadence = n.avatar.isFemaleExec ? 5.8 : 5.2;
              const amp = n.avatar.isFemaleExec ? 0.36 : 0.45;
              const swing = Math.sin(elapsed * cadence * n.walkSpeed + n.phase) * amp;
              n.avatar.leftLeg.rotation.x = swing;
              n.avatar.rightLeg.rotation.x = -swing;
              n.avatar.rightArm.rotation.x = swing * 0.55;
            } else if (n.profile.isPhotoEvent) {
              n.avatar.leftArm.rotation.z = -0.5 + Math.sin(elapsed * 4.5) * 0.25;
            }
            if (dToPlayer < 28) {
              n.avatar.updateFaceAnimation(dt, elapsed, isTalking, n.walkSpeed);
            }
            n.profile.worldX = n.avatar.root.position.x;
            n.profile.worldY = n.avatar.root.position.y;
            n.profile.worldZ = n.avatar.root.position.z;
          });

          // Animate uncollected 3D Hidden Mystery Chests
          for (const boxItem of world.hiddenBoxMeshes) {
            if (!boxItem.collected && boxItem.group.visible) {
              boxItem.group.rotation.y += dt * 1.15;
              boxItem.group.position.y = boxItem.spec.y + Math.sin(elapsed * 2.5 + boxItem.spec.x) * 0.08;
            }
          }

          // Sync Real-Time Co-op Friend Avatars in 3D World
          const activePeerIds = new Set<string>();
          for (const peer of coopPeersRef.current) {
            activePeerIds.add(peer.peerId);
            let entry = coopAvatars.get(peer.peerId);
            if (!entry) {
              const avatar = createArticulatedAvatar(
                {
                  skinColor: peer.skinColor || '#eab696',
                  hairColor: peer.hairColor || '#1e1b18',
                  shirtColor: peer.shirtColor || '#2563eb',
                  pantsColor: peer.pantsColor || '#0f172a',
                  shoeColor: peer.shoeColor || '#f8fafc',
                },
                '#22d3ee'
              );
              avatar.root.position.set(peer.x, peer.y, peer.z);
              avatar.root.rotation.y = peer.yaw;
              scene.add(avatar.root);
              entry = { avatar, walkCycle: 0 };
              coopAvatars.set(peer.peerId, entry);
            }
            const cur = entry.avatar.root.position;
            const moveDist = Math.hypot(peer.x - cur.x, peer.z - cur.z);
            cur.x = THREE.MathUtils.lerp(cur.x, peer.x, Math.min(1, dt * 8));
            cur.y = THREE.MathUtils.lerp(cur.y, peer.y, Math.min(1, dt * 8));
            cur.z = THREE.MathUtils.lerp(cur.z, peer.z, Math.min(1, dt * 8));
            entry.avatar.root.rotation.y = peer.yaw;
            if (moveDist > 0.03) {
              entry.walkCycle += dt * 10;
              const swing = Math.sin(entry.walkCycle) * 0.5;
              entry.avatar.leftLeg.rotation.x = swing;
              entry.avatar.rightLeg.rotation.x = -swing;
              entry.avatar.rightArm.rotation.x = swing * 0.55;
            } else {
              entry.avatar.leftLeg.rotation.x = THREE.MathUtils.damp(entry.avatar.leftLeg.rotation.x, 0, 10, dt);
              entry.avatar.rightLeg.rotation.x = THREE.MathUtils.damp(entry.avatar.rightLeg.rotation.x, 0, 10, dt);
            }
            entry.avatar.updateFaceAnimation(dt, elapsed, Boolean(peer.lastBubbleText), moveDist > 0.03 ? 1 : 0);
          }
          for (const [peerId, entry] of coopAvatars.entries()) {
            if (!activePeerIds.has(peerId)) {
              scene.remove(entry.avatar.root);
              coopAvatars.delete(peerId);
            }
          }

          // 5. Player / Vehicle / Crane / Independent Free-Fly Drone Controls
          const vin = virtualInputRef.current;
          let moveForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - vin.moveY;
          let moveRight = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + vin.moveX;
          moveForward = THREE.MathUtils.clamp(moveForward, -1, 1);
          moveRight = THREE.MathUtils.clamp(moveRight, -1, 1);

          if (cameraModeRef.current === 'drone') {
            soundEngine.stopVehicleAudio();
            if (!engObj.droneState.active) {
              engObj.droneState.active = true;
              engObj.droneState.x = camera.position.x;
              engObj.droneState.y = Math.max(8, camera.position.y + (cameraModeRef.current === 'drone' && camera.position.y < 4 ? 14 : 0));
              engObj.droneState.z = camera.position.z;
              engObj.droneState.yaw = playerState.camYaw;
              engObj.droneState.pitch = THREE.MathUtils.clamp(playerState.camPitch, -Math.PI * 0.45, Math.PI * 0.45);
            }
            engObj.droneState.yaw -= vin.lookX * dt * 2.3;
            engObj.droneState.pitch = THREE.MathUtils.clamp(
              engObj.droneState.pitch + vin.lookY * dt * 1.8,
              -Math.PI * 0.48,
              Math.PI * 0.48
            );

            const cosP = Math.cos(engObj.droneState.pitch);
            const fwdX = -Math.sin(engObj.droneState.yaw) * cosP;
            const fwdY = -Math.sin(engObj.droneState.pitch);
            const fwdZ = -Math.cos(engObj.droneState.yaw) * cosP;
            const rightX = Math.cos(engObj.droneState.yaw);
            const rightZ = -Math.sin(engObj.droneState.yaw);

            const droneSprint = keys['ShiftLeft'] || keys['ShiftRight'] || vin.sprint;
            const droneSpeed = droneSprint ? 72 : 22;
            const climbInput =
              (keys['Space'] || vin.jumpRequested ? 1 : 0) -
              (keys['KeyC'] || keys['KeyQ'] || vin.descendRequested ? 1 : 0);
            const mag3d = Math.max(1, Math.hypot(moveForward, moveRight, climbInput));
            const vx = (fwdX * moveForward + rightX * moveRight) / mag3d;
            const vy = (fwdY * moveForward + climbInput) / mag3d;
            const vz = (fwdZ * moveForward + rightZ * moveRight) / mag3d;

            engObj.droneState.x = THREE.MathUtils.clamp(engObj.droneState.x + vx * droneSpeed * dt, -225, 375);
            engObj.droneState.y = THREE.MathUtils.clamp(engObj.droneState.y + vy * droneSpeed * dt, 1.2, 260);
            engObj.droneState.z = THREE.MathUtils.clamp(engObj.droneState.z + vz * droneSpeed * dt, -205, 440);

            playerAvatar.leftLeg.rotation.x = THREE.MathUtils.damp(playerAvatar.leftLeg.rotation.x, 0, 10, dt);
            playerAvatar.rightLeg.rotation.x = THREE.MathUtils.damp(playerAvatar.rightLeg.rotation.x, 0, 10, dt);
            playerAvatar.rightArm.rotation.x = THREE.MathUtils.damp(playerAvatar.rightArm.rotation.x, 0, 10, dt);
            playerAvatar.updateFaceAnimation(dt, elapsed, Boolean(engObj.playerSpeech), 0);
          } else {
            engObj.droneState.active = false;
            if (playerState.drivingVehicle && cameraModeRef.current === 'first') {
              playerState.cabLookYaw = THREE.MathUtils.clamp(playerState.cabLookYaw - vin.lookX * dt * 2.0, -Math.PI * 0.92, Math.PI * 0.92);
              playerState.camPitch = THREE.MathUtils.clamp(playerState.camPitch + vin.lookY * dt * 1.6, -Math.PI * 0.45, Math.PI * 0.45);
            } else {
              playerState.camYaw -= vin.lookX * dt * 2.3;
              playerState.camPitch = THREE.MathUtils.clamp(playerState.camPitch + vin.lookY * dt * 1.8, -Math.PI * 0.48, Math.PI * 0.48);
            }

            playerAvatar.updateFaceAnimation(dt, elapsed, Boolean(engObj.playerSpeech), Math.hypot(moveForward, moveRight));

            if (playerState.operatingCrane) {
            soundEngine.stopVehicleAudio();
            const cr = playerState.operatingCrane;
            cr.yaw -= moveRight * dt * 0.75;
            cr.trolleyOffset = THREE.MathUtils.clamp(cr.trolleyOffset + moveForward * dt * 4.5, 3, 17);
            if (keys['Space']) cr.hookDrop = THREE.MathUtils.clamp(cr.hookDrop - dt * 4.5, 2, 21);
            if (keys['ShiftLeft'] || keys['ShiftRight']) cr.hookDrop = THREE.MathUtils.clamp(cr.hookDrop + dt * 4.5, 2, 21);
            playerState.landmark = `Operando · ${cr.name}`;
          } else if (playerState.ridingNoria) {
            soundEngine.stopVehicleAudio();
            world.observationWheel.updateMatrixWorld(true);
            _v1.copy(world.noria.vipSeatLocal);
            world.noria.vipCabinPivot.localToWorld(_v1);
            playerState.x = _v1.x;
            playerState.y = _v1.y;
            playerState.z = _v1.z;
            playerState.vy = 0;
            playerState.zone = 'hong-kong-island';
            playerState.landmark = 'Pase Gold VIP · Hong Kong Observation Wheel';
            playerAvatar.setSeatedPose(true);
            playerAvatar.root.position.copy(_v1);
            playerAvatar.root.rotation.y = Math.PI;
            playerAvatar.setUmbrellaOpen(false);
          } else if (playerState.drivingVehicle) {
            const v = playerState.drivingVehicle;
            const isPassengerSeat = Boolean(playerState.vehicleSeat && playerState.vehicleSeat.deck !== 'driver');
            if (isPassengerSeat) {
              // Passenger mode: bus/minibus continues AI route automatically while player enjoys the view
              soundEngine.stopVehicleAudio();
            } else if (engObj.activeTaxiRide && engObj.activeTaxiRide.vehicleId === v.id) {
              const dest = engObj.activeTaxiRide.dest;
              const dx = dest.x - v.group.position.x;
              const dz = dest.z - v.group.position.z;
              const dist = Math.hypot(dx, dz);
              if (dist < 2.2) {
                engObj.activeTaxiRide = null;
                v.speed = 0;
                v.group.position.set(dest.x, dest.y, dest.z);
                v.group.rotation.y = dest.yaw;
                if (v.taxiHireSignMat) {
                  v.taxiHireSignMat.color.set('#22c55e');
                  v.taxiHireSignMat.emissive.set('#16a34a');
                }
                playerState.drivingVehicle = null;
                playerState.vehicleSeat = null;
                soundEngine.stopVehicleAudio();
                playerAvatar.root.visible = true;
                playerAvatar.setSeatedPose(false);
                playerAvatar.headGroup.visible = true;
                playerState.x = dest.x + Math.cos(dest.yaw) * (v.radius + 1.2);
                playerState.z = dest.z - Math.sin(dest.yaw) * (v.radius + 1.2);
                playerState.y = dest.y;
                playerState.yaw = dest.yaw;
              } else {
                const targetYaw = Math.atan2(dx, dz);
                let yDiff = targetYaw - v.group.rotation.y;
                while (yDiff > Math.PI) yDiff -= Math.PI * 2;
                while (yDiff < -Math.PI) yDiff += Math.PI * 2;
                v.group.rotation.y += yDiff * Math.min(1, dt * 6);
                v.speed = THREE.MathUtils.damp(v.speed, 16.5, 4, dt);
                v.group.position.x += Math.sin(v.group.rotation.y) * v.speed * dt;
                v.group.position.z += Math.cos(v.group.rotation.y) * v.speed * dt;
                v.group.position.y = world.groundHeightAt(v.group.position.x, v.group.position.z, v.group.position.y).y;
                v.wheels.forEach((w) => {
                  w.rotation.x += v.speed * dt * 1.8;
                });
              }
            } else {
              const isFlyingTesla = Boolean(v.kind === 'tesla' && v.teslaProps?.flying);
              const speedMult = (v.speedTier ?? 2) === 1 ? 0.72 : (v.speedTier ?? 2) === 3 ? 1.65 : 1.15;
              const nosOn = Boolean(v.teslaProps && (v.teslaProps.nosActive || vin.nitroRequested));
              const nosBoost = nosOn ? 1.78 : 1.0;
              const effMaxSpeed = (isFlyingTesla ? v.maxSpeed * 1.58 : v.maxSpeed) * speedMult * nosBoost;
              const targetThrust = nosOn && moveForward === 0 ? effMaxSpeed : moveForward * effMaxSpeed;
              v.speed = THREE.MathUtils.damp(v.speed, targetThrust, nosOn ? 4.8 : moveForward !== 0 ? 2.8 : 4.5, dt);
              const steerInput = Math.abs(v.speed) > 0.15 || moveForward !== 0 || isFlyingTesla ? -moveRight * v.turnSpeed * dt * (v.speed >= 0 ? 1 : -1) : 0;
              v.group.rotation.y += steerInput;

              if (v.steeringWheel) {
                v.steeringWheel.rotation.z = THREE.MathUtils.damp(v.steeringWheel.rotation.z, -moveRight * 0.65, 10, dt);
              }

              if (v.teslaProps) {
                const tp = v.teslaProps;
                tp.nosDashBtnMat.emissive.set(nosOn ? '#67e8f9' : '#0284c7');
                tp.nosDashBtnMat.emissiveIntensity = nosOn ? 2.6 : 0.75;
                tp.nosFlames.forEach((nf, ni) => {
                  nf.visible = nosOn;
                  if (nosOn) {
                    const fScale = 1.05 + Math.sin(elapsed * 38 + ni * 1.7) * 0.34;
                    nf.scale.set(fScale, 1.1 + Math.abs(v.speed) * 0.025, fScale);
                  }
                });
                tp.nosTrails.forEach((nt, ni) => {
                  nt.visible = nosOn && Math.abs(v.speed) > 4;
                  if (nt.visible) {
                    const tWave = 0.88 + Math.sin(elapsed * 26 + ni * 2.1) * 0.28;
                    nt.scale.set(tWave, 0.85 + Math.abs(v.speed) * 0.022, 1);
                  }
                });
                const targetFov = nosOn ? 77 : isFlyingTesla ? 68 : 64;
                if (Math.abs(camera.fov - targetFov) > 0.05) {
                  camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
                  camera.updateProjectionMatrix();
                }
              }

              const nx = v.group.position.x + Math.sin(v.group.rotation.y) * v.speed * dt;
              const nz = v.group.position.z + Math.cos(v.group.rotation.y) * v.speed * dt;

              if (isFlyingTesla) {
                const ascend =
                  (keys['Space'] || vin.jumpRequested ? 1 : 0) -
                  (keys['ShiftLeft'] || keys['ShiftRight'] || vin.descendRequested ? 1 : 0);
                const groundMin = world.groundHeightAt(nx, nz, v.group.position.y).y + 0.12;
                const nextY = THREE.MathUtils.clamp(
                  v.group.position.y + ascend * 18 * dt + (ascend === 0 && v.group.position.y < groundMin + 1.0 ? 3.5 * dt : 0),
                  groundMin,
                  155
                );
                v.group.position.y = nextY;
                v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, -ascend * 0.14, 6, dt);
                if (nextY > groundMin + 2.2) {
                  v.group.position.x = THREE.MathUtils.clamp(nx, -480, 540);
                  v.group.position.z = THREE.MathUtils.clamp(nz, -220, 460);
                } else {
                  const resolved = world.resolveHorizontalCollision(nx, nextY, nz, v.radius * 0.7, false);
                  v.group.position.x = resolved.x;
                  v.group.position.z = resolved.z;
                }
                v.teslaProps?.hoverFlames.forEach((fl, fi) => {
                  const pulse = 0.85 + Math.sin(elapsed * 22 + fi) * 0.25;
                  fl.scale.set(pulse, 0.9 + Math.abs(v.speed) * 0.03, pulse);
                });
              } else {
                let rx = nx;
                let rz = nz;
                // Soft elastic vehicle-to-vehicle separation on same height level
                if (v.kind !== 'yacht') {
                  for (const ov of world.vehicles) {
                    if (ov.id === v.id || ov.kind === 'yacht') continue;
                    if (Math.abs(ov.group.position.y - v.group.position.y) > 3.5) continue;
                    const sdx = rx - ov.group.position.x;
                    const sdz = rz - ov.group.position.z;
                    const sDist = Math.hypot(sdx, sdz);
                    const minSep = (v.radius + ov.radius) * 0.65;
                    if (sDist < minSep && sDist > 0.01) {
                      const push = minSep - sDist;
                      rx += (sdx / sDist) * push;
                      rz += (sdz / sDist) * push;
                      v.speed *= 0.65;
                    }
                  }
                }
                const resolved = world.resolveHorizontalCollision(rx, v.group.position.y, rz, v.radius * 0.7, v.kind === 'yacht');
                v.group.position.x = resolved.x;
                v.group.position.z = resolved.z;
                if (v.kind !== 'yacht') {
                  const vg = world.groundHeightAt(resolved.x, resolved.z, v.group.position.y);
                  v.group.position.y = vg.y;
                  if (resolved.x >= 127 && resolved.x <= 145 && resolved.z >= 12 && resolved.z <= 188) {
                    const fX = Math.sin(v.group.rotation.y);
                    const fZ = Math.cos(v.group.rotation.y);
                    const yA = world.groundHeightAt(resolved.x + fX * 1.5, resolved.z + fZ * 1.5, vg.y).y;
                    const yB = world.groundHeightAt(resolved.x - fX * 1.5, resolved.z - fZ * 1.5, vg.y).y;
                    v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, THREE.MathUtils.clamp(-Math.atan2(yA - yB, 3.0), -0.38, 0.38), 10, dt);
                  } else {
                    v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, 0, 8, dt);
                  }
                } else {
                  v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, 0, 8, dt);
                }
                v.wheels.forEach((w) => {
                  w.rotation.x += v.speed * dt * 1.8;
                });
              }

              if (v.kind === 'tesla' && v.teslaProps) {
                tabletTimer += dt;
                if (tabletTimer >= 0.1) {
                  tabletTimer = 0;
                  const vx = v.group.position.x;
                  const vz = v.group.position.z;
                  const nearNpcs = [
                    ...world.npcs
                      .filter((n) => Math.hypot(n.profile.worldX - vx, n.profile.worldZ - vz) < 28)
                      .map((n) => ({ x: n.profile.worldX, z: n.profile.worldZ, name: n.profile.name })),
                    ...world.ambientWalkers
                      .filter((aw) => aw.avatar.root.visible && Math.hypot(aw.avatar.root.position.x - vx, aw.avatar.root.position.z - vz) < 28)
                      .slice(0, 8)
                      .map((aw) => ({ x: aw.avatar.root.position.x, z: aw.avatar.root.position.z, name: 'Peatón HK' })),
                  ].slice(0, 16);
                  const nearVehs = world.vehicles
                    .filter((ov) => ov.id !== v.id && Math.hypot(ov.group.position.x - vx, ov.group.position.z - vz) < 30)
                    .map((ov) => ({ x: ov.group.position.x, z: ov.group.position.z }));
                  const nearObjects = world.worldObjects
                    .filter((obj) => Math.hypot(obj.x - vx, obj.z - vz) < 28)
                    .slice(0, 16)
                    .map((obj) => ({ x: obj.x, z: obj.z, name: obj.nameEs || obj.nameEn }));
                  updateTeslaTabletCanvas(v, nearNpcs, nearVehs, activeMusicRef.current, nearObjects);
                }
              }
            }

            if (!isPassengerSeat) {
              soundEngine.updateVehicleAudio(v.kind, Math.abs(v.speed), v.maxSpeed);
            }

            if (v.kind === 'yacht' && v.wakeMeshes && v.wakeTimers) {
              v.group.position.y = -0.22 + Math.sin(elapsed * 1.8) * 0.08;
              v.wakeMeshes.forEach((wm, wi) => {
                const wave = (elapsed * 1.8 + v.wakeTimers![wi]) % 1.0;
                wm.scale.setScalar(0.8 + wave * 0.5);
                (wm.material as THREE.MeshBasicMaterial).opacity = Math.abs(v.speed) > 0.4 ? (1 - wave) * 0.65 : 0.12;
              });
            }

            playerState.x = v.group.position.x;
            playerState.y = v.kind === 'yacht' ? 2.1 : v.group.position.y;
            playerState.z = v.group.position.z;
            playerState.yaw = v.group.rotation.y;

            if (v.kind === 'bicycle') {
              playerAvatar.setSeatedPose(false);
              if (v.handlebarGroup) v.handlebarGroup.rotation.y = THREE.MathUtils.damp(v.handlebarGroup.rotation.y, -moveRight * 0.42, 10, dt);
              if (v.pedalGroup) v.pedalGroup.rotation.x += v.speed * dt * 2.2;
              pedalCycle += v.speed * dt * 2.2;
              playerAvatar.root.position.set(
                v.group.position.x - Math.sin(v.group.rotation.y) * 0.16,
                v.group.position.y + 0.38,
                v.group.position.z - Math.cos(v.group.rotation.y) * 0.16
              );
              playerAvatar.root.rotation.y = v.group.rotation.y;
              playerAvatar.leftLeg.rotation.x = -0.68 + Math.sin(pedalCycle) * 0.42;
              playerAvatar.rightLeg.rotation.x = -0.68 - Math.sin(pedalCycle) * 0.42;
              playerAvatar.leftArm.rotation.x = -0.88;
              playerAvatar.rightArm.rotation.x = -0.88;
            } else if (v.kind === 'motorbike') {
              playerAvatar.setSeatedPose(false);
              playerAvatar.root.position.set(v.group.position.x, v.group.position.y + 0.25, v.group.position.z);
              playerAvatar.root.rotation.y = v.group.rotation.y;
              playerAvatar.leftLeg.rotation.x = -0.65;
              playerAvatar.rightLeg.rotation.x = -0.65;
              playerAvatar.leftArm.rotation.x = -0.85;
              playerAvatar.rightArm.rotation.x = -0.85;
            } else if (v.kind === 'yacht') {
              playerAvatar.setSeatedPose(false);
              playerAvatar.root.position.set(v.group.position.x, 2.38, v.group.position.z);
              playerAvatar.root.rotation.y = v.group.rotation.y;
            } else {
              playerAvatar.setSeatedPose(true);
              const seatLoc = playerState.vehicleSeat ? playerState.vehicleSeat.offset : v.seatOffset;
              _v1.set(seatLoc.x, seatLoc.y - (v.kind === 'tesla' ? 0.12 : 0), seatLoc.z);
              v.group.localToWorld(_v1);
              playerAvatar.root.position.copy(_v1);
              playerAvatar.root.rotation.y = v.group.rotation.y;
            }

            if (v.kind === 'yacht') {
              playerState.zone = v.group.position.z > 130 ? 'hong-kong-island' : 'tsim-sha-tsui';
              playerState.landmark = `Navegando · ${v.name}`;
            } else {
              const vehGround = world.groundHeightAt(v.group.position.x, v.group.position.z, v.group.position.y);
              playerState.zone = vehGround.zone;
              playerState.landmark = isPassengerSeat
                ? `${playerState.vehicleSeat?.labelEs || 'Pasajero'} · ${v.name}`
                : `Conduciendo · ${v.name} · ${vehGround.landmark.split('·')[0].trim()}`;
            }
          } else {
            soundEngine.stopVehicleAudio();
            if (Math.abs(camera.fov - 64) > 0.05) {
              camera.fov = THREE.MathUtils.damp(camera.fov, 64, 8, dt);
              camera.updateProjectionMatrix();
            }

            if (vin.jumpRequested && playerState.onGround) {
              playerState.vy = 6.8;
              playerState.onGround = false;
              vin.jumpRequested = false;
            }

            const sprinting = keys['ShiftLeft'] || keys['ShiftRight'] || vin.sprint;
            const inputMag = Math.hypot(moveForward, moveRight);
            if (inputMag > 0.08 && engObj.tapTarget) {
              engObj.tapTarget = null;
              engObj.tapRing.visible = false;
            }

            let autoDirX = 0;
            let autoDirZ = 0;
            let autoSpeed = 0;

            if (engObj.activeEscort && !engObj.activeEscort.arrived) {
              // Automatic Companion Escort Walk (hands-free so player can write in bubbles & watch the walk)
              const dx = engObj.activeEscort.venue.x - playerState.x;
              const dz = engObj.activeEscort.venue.z - playerState.z;
              const dist = Math.hypot(dx, dz);
              if (dist < 2.2) {
                engObj.activeEscort.arrived = true;
                const escNpc = world.npcs.find((n) => n.profile.id === engObj.activeEscort!.npcId);
                if (escNpc) {
                  escNpc.baseX = escNpc.avatar.root.position.x;
                  escNpc.baseZ = escNpc.avatar.root.position.z;
                  npcPhrases.set(escNpc.profile.id, {
                    cantoneseTrad: `到咗「${engObj.activeEscort.venue.name}」喇！我哋入去飲杯嘢、食啲好嘢吖！`,
                    cantoneseSimp: `到咗「${engObj.activeEscort.venue.name}」喇！我哋入去饮杯嘢、食啲好嘢吖！`,
                    jyutping: 'dou3 zo2 laa3! ngo5 dei6 jap6 heoi3 jam2 bui1 je5, sik6 di1 hou2 je5 aa1!',
                    pinyin: 'dào le! wǒmen jìnqù hē bēi dōngxī, chī diǎn hǎochī de ba!',
                    english: `We arrived at ${engObj.activeEscort.venue.name}! Let's grab a drink and eat something delicious!`,
                    spanish: `¡Ya llegamos a ${engObj.activeEscort.venue.name}! ¡Vamos a tomar algo y comer rico juntos!`,
                    source: 'offline',
                  });
                }
              } else {
                autoDirX = dx / dist;
                autoDirZ = dz / dist;
                autoSpeed = 3.5;

                // Companion ambient chatter during walk
                engObj.activeEscort.walkChatterTimer -= dt;
                if (engObj.activeEscort.walkChatterTimer <= 0) {
                  engObj.activeEscort.walkChatterTimer = 8.0;
                  const line = ESCORT_WALK_LINES[Math.floor(Math.random() * ESCORT_WALK_LINES.length)];
                  npcPhrases.set(engObj.activeEscort.npcId, {
                    cantoneseTrad: line.trad,
                    cantoneseSimp: line.simp,
                    jyutping: line.jyut,
                    pinyin: line.py,
                    english: line.en,
                    spanish: line.es,
                    source: 'offline',
                  });
                }
              }
            } else if (engObj.tapTarget) {
              // Age of Empires Tap-to-Walk Navigation
              const dx = engObj.tapTarget.x - playerState.x;
              const dz = engObj.tapTarget.z - playerState.z;
              const dist = Math.hypot(dx, dz);
              if (dist < 0.45) {
                engObj.tapTarget = null;
                engObj.tapRing.visible = false;
              } else {
                autoDirX = dx / dist;
                autoDirZ = dz / dist;
                autoSpeed = 5.4;
                engObj.tapRing.position.y = playerState.y + 0.06;
                engObj.tapRing.rotation.z = elapsed * 2.5;
              }
            }

            if (inputMag > 0.05) {
              const speed = sprinting ? 9.6 : 5.4;
              const sinY = Math.sin(playerState.camYaw);
              const cosY = Math.cos(playerState.camYaw);
              const dirX = (-sinY * moveForward + cosY * moveRight) / Math.max(1, inputMag);
              const dirZ = (-cosY * moveForward - sinY * moveRight) / Math.max(1, inputMag);

              const targetYaw = Math.atan2(dirX, dirZ);
              let diff = targetYaw - playerState.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              playerState.yaw += diff * Math.min(1, dt * 12);

              const nextX = playerState.x + dirX * speed * Math.min(1, inputMag) * dt;
              const nextZ = playerState.z + dirZ * speed * Math.min(1, inputMag) * dt;
              const resolved = world.resolveHorizontalCollision(nextX, playerState.y, nextZ, 0.42);
              playerState.x = resolved.x;
              playerState.z = resolved.z;

              walkCycle += dt * (sprinting ? 14 : 9);
              const swing = Math.sin(walkCycle) * 0.55;
              playerAvatar.leftLeg.rotation.x = swing;
              playerAvatar.rightLeg.rotation.x = -swing;
              if (!engObj.photoPoseActive) {
                playerAvatar.leftArm.rotation.x = rainNow && playerState.zone === 'tsim-sha-tsui' ? -0.95 : -swing * 0.6;
                playerAvatar.rightArm.rotation.x = swing * 0.6;
              }
            } else if (autoSpeed > 0) {
              const targetYaw = Math.atan2(autoDirX, autoDirZ);
              let diff = targetYaw - playerState.yaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              playerState.yaw += diff * Math.min(1, dt * 10);

              const nextX = playerState.x + autoDirX * autoSpeed * dt;
              const nextZ = playerState.z + autoDirZ * autoSpeed * dt;
              const resolved = world.resolveHorizontalCollision(nextX, playerState.y, nextZ, 0.42);
              playerState.x = resolved.x;
              playerState.z = resolved.z;

              walkCycle += dt * 8.2;
              const swing = Math.sin(walkCycle) * 0.52;
              playerAvatar.leftLeg.rotation.x = swing;
              playerAvatar.rightLeg.rotation.x = -swing;
              if (!engObj.photoPoseActive) {
                playerAvatar.leftArm.rotation.x = rainNow && playerState.zone === 'tsim-sha-tsui' ? -0.95 : -swing * 0.55;
                playerAvatar.rightArm.rotation.x = swing * 0.55;
              }
            } else {
              playerAvatar.leftLeg.rotation.x = THREE.MathUtils.damp(playerAvatar.leftLeg.rotation.x, 0, 10, dt);
              playerAvatar.rightLeg.rotation.x = THREE.MathUtils.damp(playerAvatar.rightLeg.rotation.x, 0, 10, dt);
              if (!engObj.photoPoseActive) {
                playerAvatar.rightArm.rotation.x = THREE.MathUtils.damp(playerAvatar.rightArm.rotation.x, 0, 10, dt);
              }
            }

            for (const esc of world.escalators) {
              const zMin = Math.min(esc.startZ, esc.endZ);
              const zMax = Math.max(esc.startZ, esc.endZ);
              const spanZ = esc.endZ - esc.startZ;
              if (spanZ !== 0 && playerState.x >= esc.minX && playerState.x <= esc.maxX && playerState.z >= zMin && playerState.z <= zMax) {
                const expectedY = THREE.MathUtils.lerp(
                  esc.startY,
                  esc.endY,
                  THREE.MathUtils.clamp((playerState.z - esc.startZ) / spanZ, 0, 1)
                );
                if (Math.abs(playerState.y - expectedY) < 1.2) {
                  playerState.z += esc.dirZ * 1.9 * dt;
                }
              }
            }

            const groundInfo = world.groundHeightAt(playerState.x, playerState.z, playerState.y);
            playerState.zone = groundInfo.zone;
            playerState.landmark = groundInfo.landmark;

            if (
              !interiorPreloadTriggered &&
              (groundInfo.landmark.includes('九龍茶樓') || groundInfo.landmark.includes('維港冰室'))
            ) {
              interiorPreloadTriggered = true;
              if (!areInteriorHdAssetsCached()) {
                onInteriorLoadingChangeRef.current?.(true);
                preloadInteriorHdPack(maxAnisotropy)
                  .catch(() => undefined)
                  .finally(() => onInteriorLoadingChangeRef.current?.(false));
              }
            }

            playerState.vy -= 18 * dt;
            playerState.y += playerState.vy * dt;
            if (playerState.y <= groundInfo.y) {
              playerState.y = groundInfo.y;
              playerState.vy = 0;
              playerState.onGround = true;
            } else {
              playerState.onGround = false;
            }

            playerAvatar.root.position.set(playerState.x, playerState.y, playerState.z);
            playerAvatar.root.rotation.y = playerState.yaw;
            playerAvatar.setUmbrellaOpen(rainNow && playerState.zone === 'tsim-sha-tsui');

            // Sync Companion NPC side-by-side position & walk animation when escorting
            if (engObj.activeEscort) {
              const comp = world.npcs.find((n) => n.profile.id === engObj.activeEscort!.npcId);
              if (comp) {
                const sideX = Math.cos(playerState.yaw) * 1.18;
                const sideZ = -Math.sin(playerState.yaw) * 1.18;
                const targetCx = playerState.x + sideX;
                const targetCz = playerState.z + sideZ;
                const curCx = comp.avatar.root.position.x;
                const curCz = comp.avatar.root.position.z;
                const nx = THREE.MathUtils.lerp(curCx, targetCx, Math.min(1, dt * 6));
                const nz = THREE.MathUtils.lerp(curCz, targetCz, Math.min(1, dt * 6));
                const stepDist = Math.hypot(nx - curCx, nz - curCz);
                comp.avatar.root.position.set(nx, playerState.y, nz);
                if (!engObj.activeEscort.arrived && stepDist > 0.004) {
                  comp.avatar.root.rotation.y = playerState.yaw;
                  const swingC = Math.sin(walkCycle + 0.6) * 0.45;
                  comp.avatar.leftLeg.rotation.x = swingC;
                  comp.avatar.rightLeg.rotation.x = -swingC;
                  comp.avatar.rightArm.rotation.x = swingC * 0.5;
                } else {
                  comp.avatar.root.rotation.y = Math.atan2(playerState.x - nx, playerState.z - nz);
                  comp.avatar.leftLeg.rotation.x = THREE.MathUtils.damp(comp.avatar.leftLeg.rotation.x, 0, 10, dt);
                  comp.avatar.rightLeg.rotation.x = THREE.MathUtils.damp(comp.avatar.rightLeg.rotation.x, 0, 10, dt);
                }
                comp.avatar.updateFaceAnimation(dt, elapsed, true, stepDist > 0.004 ? 1 : 0);
                comp.profile.worldX = nx;
                comp.profile.worldY = playerState.y;
                comp.profile.worldZ = nz;
              }
            }
          }
          }
        } else {
          soundEngine.stopVehicleAudio();
        }

        // 6. Camera Mode (Drone Free-Fly / Crane / First-Person Cockpit / First-Person Walk / Third-Person)
        if (cameraModeRef.current === 'drone') {
          playerAvatar.headGroup.visible = true;
          playerAvatar.root.visible = !playerState.drivingVehicle || playerState.drivingVehicle.kind !== 'taxi';
          camera.position.set(engObj.droneState.x, engObj.droneState.y, engObj.droneState.z);
          const lookDist = 18;
          const cosP = Math.cos(engObj.droneState.pitch);
          _v1.set(
            engObj.droneState.x - Math.sin(engObj.droneState.yaw) * cosP * lookDist,
            engObj.droneState.y - Math.sin(engObj.droneState.pitch) * lookDist,
            engObj.droneState.z - Math.cos(engObj.droneState.yaw) * cosP * lookDist
          );
          camera.lookAt(_v1);
        } else if (playerState.operatingCrane) {
          const cr = playerState.operatingCrane;
          const dist = 30;
          const desiredX = cr.baseX + Math.sin(playerState.camYaw) * dist;
          const desiredZ = cr.baseZ + Math.cos(playerState.camYaw) * dist;
          _v2.set(desiredX, 34, desiredZ);
          camera.position.lerp(_v2, 1 - Math.exp(-8 * dt));
          _v1.set(cr.baseX, 16, cr.baseZ);
          camera.lookAt(_v1);
        } else if (cameraModeRef.current === 'first') {
          if (playerState.drivingVehicle) {
            const v = playerState.drivingVehicle;
            if (v.kind === 'tesla') {
              const isCabin = playerState.teslaCamView === 'cabin';
              playerAvatar.root.visible = isCabin;
              playerAvatar.headGroup.visible = true;
              if (isCabin && v.cabinCameraOffset) {
                _v2.copy(v.cabinCameraOffset);
              } else {
                _v2.set(0.14, 1.24, -0.14);
              }
            } else if (playerState.vehicleSeat) {
              playerAvatar.root.visible = playerState.vehicleSeat.deck !== 'driver';
              playerAvatar.headGroup.visible = false;
              _v2.set(
                playerState.vehicleSeat.eyeOffset.x,
                playerState.vehicleSeat.eyeOffset.y,
                playerState.vehicleSeat.eyeOffset.z
              );
            } else {
              playerAvatar.root.visible = false;
              playerAvatar.headGroup.visible = true;
              _v2.copy(v.driverEyeOffset);
            }
            v.group.localToWorld(_v2);
            camera.position.copy(_v2);
            const lookHeading = v.group.rotation.y + playerState.cabLookYaw;
            const lookDist = 12;
            _v1.set(
              _v2.x + Math.sin(lookHeading) * Math.cos(playerState.camPitch) * lookDist,
              _v2.y - Math.sin(playerState.camPitch) * lookDist,
              _v2.z + Math.cos(lookHeading) * Math.cos(playerState.camPitch) * lookDist
            );
            camera.lookAt(_v1);
          } else if (playerState.ridingNoria) {
            playerAvatar.root.visible = false;
            playerAvatar.headGroup.visible = true;
            const eyeY = playerState.y + 1.24;
            camera.position.set(playerState.x, eyeY, playerState.z);
            const lookDist = 14;
            _v1.set(
              playerState.x - Math.sin(playerState.camYaw) * Math.cos(playerState.camPitch) * lookDist,
              eyeY - Math.sin(playerState.camPitch) * lookDist,
              playerState.z - Math.cos(playerState.camYaw) * Math.cos(playerState.camPitch) * lookDist
            );
            camera.lookAt(_v1);
          } else {
            playerAvatar.root.visible = false;
            playerAvatar.headGroup.visible = true;
            const eyeY = playerState.y + 1.62;
            camera.position.set(playerState.x, eyeY, playerState.z);
            const lookDist = 10;
            _v1.set(
              playerState.x - Math.sin(playerState.camYaw) * Math.cos(playerState.camPitch) * lookDist,
              eyeY - Math.sin(playerState.camPitch) * lookDist,
              playerState.z - Math.cos(playerState.camYaw) * Math.cos(playerState.camPitch) * lookDist
            );
            camera.lookAt(_v1);
          }
        } else {
          playerAvatar.headGroup.visible = true;
          playerAvatar.root.visible =
            !playerState.drivingVehicle ||
            playerState.drivingVehicle.kind === 'bicycle' ||
            playerState.drivingVehicle.kind === 'motorbike' ||
            playerState.drivingVehicle.kind === 'yacht' ||
            playerState.drivingVehicle.kind === 'tesla' ||
            playerState.drivingVehicle.kind === 'bus' ||
            playerState.drivingVehicle.kind === 'truck';
          const dist = playerState.drivingVehicle
            ? playerState.drivingVehicle.kind === 'yacht'
              ? 15
              : playerState.drivingVehicle.kind === 'bus' || playerState.drivingVehicle.kind === 'truck'
              ? 11.5
              : 7.2
            : 5.2;
          const targetY = playerState.y + (playerState.drivingVehicle ? 1.85 : 1.45);
          const desiredX = playerState.x + Math.sin(playerState.camYaw) * Math.cos(playerState.camPitch) * dist;
          const desiredY = targetY + Math.sin(playerState.camPitch) * dist;
          const desiredZ = playerState.z + Math.cos(playerState.camYaw) * Math.cos(playerState.camPitch) * dist;

          const minCamY = playerState.drivingVehicle?.teslaProps?.flying || playerState.y > 2.0 ? -1.5 : playerState.y + 0.48;
          _v2.set(desiredX, Math.max(minCamY, desiredY), desiredZ);
          camera.position.lerp(_v2, 1 - Math.exp(-12 * dt));
          _v1.set(playerState.x, targetY, playerState.z);
          camera.lookAt(_v1);
        }

        frameCounter++;
        const qTier = profileRef.current.graphicsQuality || 'medium';
        if (!contextLost) {
          const isFlyingHigh = playerState.y > 16 || Boolean(playerState.drivingVehicle?.teslaProps?.flying);
          if (!isSoftwareGl && !cubeCamFailed && !isFlyingHigh && cubeCam && cubeRT && qTier === 'ultra') {
            if (frameCounter % 180 === 1) {
              try {
                const prevAvatarVis = playerAvatar.root.visible;
                playerAvatar.root.visible = false;
                cubeCam.position.set(playerState.x, Math.max(2.4, playerState.y + 1.8), playerState.z);
                cubeCam.update(renderer, scene);
                playerAvatar.root.visible = prevAvatarVis;
                world.waterMat.envMap = cubeRT.texture;
                scene.environment = cubeRT.texture;
              } catch {
                cubeCamFailed = true;
                world.waterMat.envMap = null;
                scene.environment = baseEnvTexture;
              }
            }
          } else if (scene.environment !== baseEnvTexture) {
            world.waterMat.envMap = null;
            scene.environment = baseEnvTexture;
          }

          if (!isSoftwareGl && composer && !composerFailed && qTier !== 'low') {
            try {
              const glow = profileRef.current.lightGlowIntensity ?? 0.78;
              if (bloomPass) {
                const nightBoost = 1 + nightFactor * 0.32;
                bloomPass.strength = (qTier === 'ultra' ? 0.32 : 0.21) * glow * nightBoost;
              }
              if (gaussianGlowPass) {
                gaussianGlowPass.uniforms.uIntensity.value = (qTier === 'ultra' ? 0.22 : 0.14) * glow * (1 + nightFactor * 0.28);
                gaussianGlowPass.uniforms.uResolution.value.set(viewportW, viewportH);
              }
              composer.render();
            } catch {
              composerFailed = true;
              try {
                renderer.render(scene, camera);
              } catch {
                // Keep loop alive until WebGL context recovers
              }
            }
          } else {
            try {
              renderer.render(scene, camera);
            } catch {
              // Keep loop alive until WebGL context recovers
            }
          }
        }

        // 7. Throttled HUD, Dual PS Home Speech Bubbles, Local Voice Bubbles & HK Objects Projection
        hudTimer += dt;
        if (hudTimer >= (isPaused ? 0.25 : 0.085)) {
          hudTimer = 0;
          const w = container.clientWidth;
          const h = container.clientHeight;
          const bubbles: SpeechBubbleState[] = [];
          const miniVoiceBubbles: SpeechBubbleState[] = [];

          // Player horizontal forward unit vector for strict 1-meter frontal NPC bubble detection
          let playerFwdX = Math.sin(playerState.yaw);
          let playerFwdZ = Math.cos(playerState.yaw);
          if (cameraModeRef.current === 'first') {
            if (playerState.drivingVehicle) {
              const heading = playerState.drivingVehicle.group.rotation.y + playerState.cabLookYaw;
              playerFwdX = Math.sin(heading);
              playerFwdZ = Math.cos(heading);
            } else {
              playerFwdX = -Math.sin(playerState.camYaw);
              playerFwdZ = -Math.cos(playerState.camYaw);
            }
          }

          for (const n of world.npcs) {
            const isEscortNpc = engObj.activeEscort?.npcId === n.profile.id;
            const dx = n.profile.worldX - playerState.x;
            const dz = n.profile.worldZ - playerState.z;
            const dist = Math.hypot(dx, dz);
            const dy = Math.abs(playerState.y - n.profile.worldY);

            let isWithinFrontalOneMeter = false;
            if (!isEscortNpc && dist <= 1.35 && dist > 0.01 && dy < 2.2) {
              const toNpcX = dx / dist;
              const toNpcZ = dz / dist;
              const playerFacingNpc = playerFwdX * toNpcX + playerFwdZ * toNpcZ;
              const npcFwdX = Math.sin(n.avatar.root.rotation.y);
              const npcFwdZ = Math.cos(n.avatar.root.rotation.y);
              const npcFacingPlayer = npcFwdX * -toNpcX + npcFwdZ * -toNpcZ;
              isWithinFrontalOneMeter = playerFacingNpc > 0.35 && npcFacingPlayer > 0.25;
            }

            if (isEscortNpc || isWithinFrontalOneMeter) {
              _proj.set(n.profile.worldX, n.profile.worldY + 2.25, n.profile.worldZ);
              _proj.project(camera);
              if (_proj.z < 1 && _proj.z > -1) {
                const sx = ((_proj.x + 1) / 2) * w;
                const sy = ((-_proj.y + 1) / 2) * h;
                if ((sx > 20 && sx < w - 20 && sy > 30 && sy < h - 40) || isEscortNpc) {
                  const clampedSx = THREE.MathUtils.clamp(sx, 175, w - 175);
                  const clampedSy = THREE.MathUtils.clamp(sy, 130, h - 180);
                  const phrase = npcPhrases.get(n.profile.id) || getAmbientNpcGreeting(n.profile, rainNow, installedPacksRef.current);
                  const entry: SpeechBubbleState = {
                    npcId: n.profile.id,
                    npcName: n.profile.name,
                    occupation: n.profile.occupation,
                    screenX: isEscortNpc ? clampedSx : sx,
                    screenY: isEscortNpc ? clampedSy : sy,
                    visible: true,
                    distance: dist,
                    isMiniVoice: !isEscortNpc && Boolean(n.profile.isGroupOrPhone),
                    isPhotoEvent: n.profile.isPhotoEvent,
                    phrase,
                  };
                  if (entry.isMiniVoice) {
                    miniVoiceBubbles.push(entry);
                  } else {
                    bubbles.push(entry);
                  }
                }
              }
            }
          }

          // Co-op Friend Peer Bubbles (visible when close/frontal or when friend sent a fresh live message)
          const nowMs = Date.now();
          for (const peer of coopPeersRef.current) {
            const pDx = peer.x - playerState.x;
            const pDz = peer.z - playerState.z;
            const pDist = Math.hypot(pDx, pDz);
            const hasRecentChat = Boolean(peer.lastBubbleText && peer.lastBubbleAt && nowMs - peer.lastBubbleAt < 9000);
            const frontal = pDist <= 1.5 && pDist > 0.01 && (playerFwdX * (pDx / pDist) + playerFwdZ * (pDz / pDist)) > 0.3;
            if ((hasRecentChat && pDist < 22) || frontal) {
              _proj.set(peer.x, peer.y + 2.35, peer.z);
              _proj.project(camera);
              if (_proj.z < 1 && _proj.z > -1) {
                const sx = THREE.MathUtils.clamp(((_proj.x + 1) / 2) * w, 165, w - 165);
                const sy = THREE.MathUtils.clamp(((-_proj.y + 1) / 2) * h, 110, h - 170);
                const txt = peer.lastBubbleText || '¡Hola! Explorando HK en cooperativo';
                bubbles.push({
                  npcId: `coop_${peer.peerId}`,
                  npcName: `${peer.name} (Co-op)`,
                  occupation: 'Amigo en Línea · Wi-Fi / BT',
                  screenX: sx,
                  screenY: sy,
                  visible: true,
                  distance: pDist,
                  isMiniVoice: false,
                  isCoopPeer: true,
                  phrase: {
                    cantoneseTrad: txt,
                    cantoneseSimp: txt,
                    jyutping: 'Co-op Live Chat',
                    pinyin: 'Co-op Live Chat',
                    english: txt,
                    spanish: txt,
                    source: 'online',
                  },
                });
              }
            }
          }

          bubbles.sort((a, b) => {
            if (engObj.activeEscort?.npcId === a.npcId) return -1;
            if (engObj.activeEscort?.npcId === b.npcId) return 1;
            return a.distance - b.distance;
          });

          // Player's own PS Home overhead bubble when chatting during walk / escort
          let playerBubble: PlayerSpeechBubbleState | null = null;
          if (engObj.playerSpeech && engObj.playerSpeech.expiresAt > performance.now() && !playerState.drivingVehicle) {
            _proj.set(playerState.x, playerState.y + 2.38, playerState.z);
            _proj.project(camera);
            if (_proj.z < 1 && _proj.z > -1) {
              const sx = THREE.MathUtils.clamp(((_proj.x + 1) / 2) * w, 120, w - 120);
              const sy = THREE.MathUtils.clamp(((-_proj.y + 1) / 2) * h, 80, h - 130);
              playerBubble = {
                text: engObj.playerSpeech.text,
                screenX: sx,
                screenY: sy,
                visible: true,
              };
            }
          }

          const objectMarkers: ProjectedObjectMarker[] = [];
          if (!isPaused && !playerState.drivingVehicle && !playerState.operatingCrane) {
            for (const obj of world.worldObjects) {
              const dist = Math.hypot(playerState.x - obj.x, playerState.z - obj.z);
              if (dist < 8.5 && Math.abs(playerState.y - obj.y) < 3.5) {
                _proj.set(obj.x, obj.y, obj.z);
                _proj.project(camera);
                if (_proj.z < 1 && _proj.z > -1) {
                  const sx = ((_proj.x + 1) / 2) * w;
                  const sy = ((-_proj.y + 1) / 2) * h;
                  if (sx > 24 && sx < w - 24 && sy > 50 && sy < h - 70) {
                    objectMarkers.push({ obj, screenX: sx, screenY: sy, distance: dist });
                  }
                }
              }
            }
            objectMarkers.sort((a, b) => a.distance - b.distance);
          }

          let nearbyAction = playerState.operatingCrane
            ? { type: 'exit_crane' as const }
            : playerState.ridingNoria
            ? { type: 'noria_exit' as const }
            : playerState.drivingVehicle
            ? { type: 'exit_vehicle' as const }
            : world.detectNearbyAction(playerState.x, playerState.y, playerState.z);

          if (!nearbyAction && coopPeersRef.current.length > 0) {
            const nearPeer = coopPeersRef.current.find(
              (p) => Math.hypot(p.x - playerState.x, p.z - playerState.z) < 2.6 && Math.abs(p.y - playerState.y) < 2.5
            );
            if (nearPeer) {
              nearbyAction = { type: 'coop_peer', peer: nearPeer };
            }
          }

          const zoneLabelMap: Record<ZoneId, string> = {
            'tsim-sha-tsui': 'Tsim Sha Tsui · Kowloon',
            'mall-interior': 'Harbour Promenade Mall',
            'mtr-tsim-sha-tsui': 'MTR Tsim Sha Tsui (尖沙咀站)',
            'mtr-north-point': 'MTR North Point (北角站)',
            'hong-kong-island': 'Hong Kong Island · Central',
          };

          const companionEscort: CompanionEscortInfo | null = engObj.activeEscort
            ? {
                npcId: engObj.activeEscort.npcId,
                npcName: engObj.activeEscort.npcName,
                venueName: engObj.activeEscort.venue.name,
                venueId: engObj.activeEscort.venue.id,
                arrived: engObj.activeEscort.arrived,
                distanceRemaining: Math.round(
                  Math.hypot(engObj.activeEscort.venue.x - playerState.x, engObj.activeEscort.venue.z - playerState.z)
                ),
              }
            : null;

          const activeTesla = playerState.drivingVehicle
            ? playerState.drivingVehicle.teslaProps
              ? playerState.drivingVehicle
              : null
            : engObj.lastDrivenTeslaId
            ? world.vehicles.find((v) => v.id === engObj.lastDrivenTeslaId) || null
            : null;

          onHudUpdateRef.current({
            zone: playerState.zone,
            zoneLabel: zoneLabelMap[playerState.zone],
            landmark: playerState.landmark,
            gameTimeHours: hr,
            isRaining: rainNow,
            cameraMode: cameraModeRef.current,
            inVehicleId: playerState.drivingVehicle ? playerState.drivingVehicle.id : null,
            inVehicleName: playerState.drivingVehicle ? playerState.drivingVehicle.name : null,
            inVehicleKind: playerState.drivingVehicle ? playerState.drivingVehicle.kind : null,
            inVehicleSeatLabel: playerState.vehicleSeat ? playerState.vehicleSeat.labelEs : null,
            teslaCamView: playerState.teslaCamView,
            vehicleSpeedKmh: playerState.drivingVehicle ? Math.round(Math.abs(playerState.drivingVehicle.speed) * 3.6) : 0,
            teslaLedOn: Boolean(activeTesla?.teslaProps?.ledOn),
            teslaLedColorHex: activeTesla?.teslaProps?.ledColorHex || '#22d3ee',
            teslaLedColorName: activeTesla?.teslaProps?.ledColorName || 'Apagado',
            teslaFlying: Boolean(activeTesla?.teslaProps?.flying),
            teslaNitroActive: Boolean(activeTesla?.teslaProps?.nosActive || (playerState.drivingVehicle?.teslaProps && virtualInputRef.current.nitroRequested)),
            teslaAltitude: Math.max(0, Math.round(activeTesla ? activeTesla.group.position.y : playerState.y)),
            vehicleSpeedTier: playerState.drivingVehicle?.speedTier ?? 2,
            operatingCrane: Boolean(playerState.operatingCrane),
            ridingNoria: playerState.ridingNoria,
            fireworksActive,
            trafficSignal,
            rushHourCount,
            nearbyAction,
            localPromptZone:
              !playerState.drivingVehicle && !playerState.operatingCrane && !playerState.ridingNoria && cameraModeRef.current !== 'drone'
                ? world.detectLocalPromptZone(playerState.x, playerState.y, playerState.z, nearbyAction)
                : null,
            companionEscort,
            playerBubble,
            speechBubbles: bubbles.slice(0, 2),
            miniVoiceBubbles: miniVoiceBubbles.slice(0, 3),
            objectMarkers: objectMarkers.slice(0, 6),
            fps: dt > 0 ? Math.round(1 / dt) : 60,
          });
        }

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        soundEngine.stopVehicleAudio();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        composer?.dispose();
        cubeRT?.dispose();
        baseEnvTexture?.dispose();
        renderer.dispose();
        try {
          renderer.forceContextLoss();
        } catch {
          // Context already released
        }
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [retryNonce]);

    useEffect(() => {
      const q = profile.graphicsQuality || 'medium';
      setMaterialQualityTier(q);
      const eng = engineRef.current;
      if (eng) {
        const pr =
          eng.isSoftwareGl || q === 'low'
            ? 1
            : q === 'medium'
            ? Math.min(window.devicePixelRatio, 1.25)
            : Math.min(window.devicePixelRatio, 1.5);
        eng.renderer.setPixelRatio(pr);
      }
    }, [profile.graphicsQuality]);

    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      const equippedIds = new Set(profile.equippedClothingIds);
      if (profile.equippedHandPropId) equippedIds.add(profile.equippedHandPropId);
      const items = customLibrary.filter((it) => equippedIds.has(it.id));
      eng.playerAvatar.applySandboxEquipment(items);
    }, [profile.equippedClothingIds, profile.equippedHandPropId, customLibrary]);

    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.world.applyDlcPacks(installedPacks);
      eng.world.npcs.forEach((n) => {
        if (!eng.npcPhrases.has(n.profile.id)) {
          eng.npcPhrases.set(n.profile.id, getAmbientNpcGreeting(n.profile, isRainingRef.current, installedPacks));
        }
      });
    }, [installedPacks]);

    useEffect(() => {
      engineRef.current?.world.setFoundHiddenBoxes(foundHiddenBoxes);
    }, [foundHiddenBoxes]);

    useEffect(() => {
      engineRef.current?.world.syncLegoRooms(legoRooms);
    }, [legoRooms]);

    return (
      <div className="w-full h-full relative bg-[#0b0f17]">
        <div ref={mountRef} className="w-full h-full relative" />
        {webglNotice && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/95 p-6 text-slate-100">
            <div className="ffxv-panel w-full max-w-md p-6 space-y-4">
              <p className="font-ffxv text-base font-bold text-[#f6e2ad]">
                Recuperación Gráfica WebGL
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">{webglNotice}</p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setWebglNotice(null);
                    setRetryNonce((n) => n + 1);
                  }}
                  className="ffxv-action-btn flex-1 px-4 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Reintentar vista 3D
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="flex-1 px-4 py-2.5 text-xs font-semibold border border-[#e8cb82]/50 bg-slate-900/90 hover:bg-slate-800 text-[#f6e2ad] cursor-pointer"
                >
                  Recargar juego
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

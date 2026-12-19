export type CameraMode = 'third' | 'first' | 'drone';
export type ControlMode = 'joystick' | 'tap_to_walk';
export type NetworkMode = 'auto' | 'offline';
export type InterfaceLang = 'es' | 'en' | 'zh';
export type GraphicsQuality = 'low' | 'medium' | 'ultra';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2';
export type ZoneId =
  | 'tsim-sha-tsui'
  | 'mall-interior'
  | 'mtr-tsim-sha-tsui'
  | 'mtr-north-point'
  | 'hong-kong-island';

export type AiProviderId = 'gemini' | 'grok' | 'openrouter' | 'deepseek' | 'openai' | 'local_gguf';

export interface AiProviderStatus {
  id: AiProviderId;
  label: string;
  model: string;
  available: boolean;
  priority: number;
}

export interface GgufModelInfo {
  id: string;
  name: string;
  quantization: string;
  sizeBytes: number;
  sizeLabel: string;
  description: string;
}

export interface GgufDownloadRecord {
  id: string;
  name: string;
  totalBytes: number;
  downloadedBytes: number;
  status: 'idle' | 'downloading' | 'paused' | 'completed' | 'error';
  speedMBps: number;
  etaSeconds: number;
  errorMessage?: string;
  updatedAt: number;
}

export interface TouchControlSlot {
  xPct: number; // % from left
  yPct: number; // % from bottom
  scale: number; // 0.6 to 1.6
  opacity?: number; // 0.35 to 1.0
}

export interface TouchControlsLayout {
  moveStick: TouchControlSlot;
  lookStick: TouchControlSlot;
  jumpBtn: TouchControlSlot;
  sprintBtn: TouchControlSlot;
  actionBtn: TouchControlSlot;
}

export interface SubtitleToggles {
  simp: boolean;
  pinyin: boolean;
  en: boolean;
  es: boolean;
}

export interface VocabEntry {
  id: string;
  word: string;
  jyutping: string;
  meaningEs: string;
  meaningEn: string;
  savedAt: number;
  cefrLevel?: CefrLevel;
  srsBox?: number;
  ease?: number;
  nextReviewAt?: number;
  failCount?: number;
  correctCount?: number;
  toneTag?: number;
}

export interface MissionItem {
  id: string;
  titleEs: string;
  titleEn: string;
  titleZh: string;
  descEs: string;
  xpReward: number;
  hkdReward: number;
  completed: boolean;
}

export interface FriendContactRecord {
  npcId: string;
  name: string;
  occupation: string;
  landmark: string;
  addedAt: number;
}

export interface SaveStateRecord {
  id: 'current';
  balanceMigratedV2?: boolean;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  cameraMode: CameraMode;
  octopusBalance: number;
  hasOctopusCard: boolean;
  currentZone: ZoneId;
  mallFloor: number;
  gameTimeHours: number;
  isRaining: boolean;
  xp: number;
  cameraBattery: number;
  completedMissionIds: string[];
  completedStoryStepIds?: string[];
  storyChapterIndex?: number;
  toneDrillsCompleted?: number;
  vocabNotebook: VocabEntry[];
  friendsBook?: FriendContactRecord[];
  activeTrackIndex: number;
  foundHiddenBoxes?: string[];
  boardGameWins?: number;
  coopXpEarned?: number;
  updatedAt: number;
}

export interface UserProfileRecord {
  id: 'profile';
  displayName: string;
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  equippedClothingIds: string[];
  equippedHandPropId: string | null;
  interfaceLang: InterfaceLang;
  graphicsQuality: GraphicsQuality;
  lightGlowIntensity?: number;
  subtitles: SubtitleToggles;
  musicVolume: number;
  sfxVolume: number;
  musicEnabled: boolean;
  localVoicesEnabled: boolean;
  controlMode: ControlMode;
  networkMode: NetworkMode;
  apiFusionEnabled: boolean;
  preferredAiProvider: AiProviderId;
  activeLocalGgufId: string | null;
  touchLayout: TouchControlsLayout;
  hudDockMode?: 'bottom' | 'left' | 'right';
}

export type SandboxCategory = 'clothing' | 'prop' | 'npc';
export type SandboxSubtype =
  | 'jacket'
  | 'sneakers'
  | 'glasses'
  | 'backpack'
  | 'hat'
  | 'watch'
  | 'smartphone'
  | 'camera'
  | 'drink'
  | 'umbrella'
  | 'scooter'
  | 'bench'
  | 'neon_sign'
  | 'local_npc';

export type SandboxAnchor = 'torso' | 'head' | 'eyes' | 'back' | 'wrist' | 'feet' | 'rightHand' | 'ground';

export interface SandboxAssetSpec {
  id: string;
  name: string;
  category: SandboxCategory;
  subtype: SandboxSubtype;
  anchor: SandboxAnchor;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  roughness: number;
  metalness: number;
  scale: number;
  emissiveGlow: boolean;
  detailText?: string;
  npcPersonality?: string;
  npcOccupation?: string;
  npcPhraseTrad?: string;
  npcPhraseJyutping?: string;
  npcPhraseEs?: string;
  npcPhraseEn?: string;
  thumbnailDataUrl?: string;
  createdAt: number;
}

export interface DownloadedPackRecord {
  id: string;
  name: string;
  version: string;
  sizeKb: number;
  installedAt: number;
  data: any;
}

export interface LegoPlacedItem {
  instanceId: string;
  catalogId: string;
  x: number; // local room X (-5.5 to +5.5)
  z: number; // local room Z (-4.5 to +4.5)
  rotY: number; // radians
  color: string;
}

export interface LegoRoomSpec {
  id: string;
  buildingId: string;
  buildingName: string;
  floor: number;
  floorLabel: string;
  wallColor: string;
  floorColor: string;
  items: LegoPlacedItem[];
  updatedAt: number;
}

export interface SceneChunkSnapshot {
  zoneId: ZoneId;
  spawnedAssetIds: string[];
  cachedThumbnails: Record<string, string>;
  elevatorFloor: number;
  craneYaw: number;
  craneTrolley: number;
  craneHookY: number;
  updatedAt: number;
}

export interface DialoguePhrase {
  id?: string;
  category?: 'social' | 'tourist' | 'everyday';
  cantoneseTrad: string;
  cantoneseSimp: string;
  jyutping: string;
  pinyin: string;
  english: string;
  spanish: string;
  vocabWord?: string;
  vocabJyutping?: string;
  vocabMeaningEs?: string;
  vocabMeaningEn?: string;
  source?: 'offline' | 'online' | 'dlc';
  providerUsed?: string;
}

export interface NpcChatMessageItem {
  role: 'user' | 'npc';
  text: string;
  phrase?: DialoguePhrase;
  timestamp: number;
}

export interface NpcChatHistoryRecord {
  npcId: string;
  npcName: string;
  messages: NpcChatMessageItem[];
  savedAt: number;
}

export interface NpcKnowledgeEntry {
  id: string;
  npcId: string;
  questionLower: string;
  questionOriginal: string;
  phrase: DialoguePhrase;
  hits: number;
  updatedAt: number;
}

export interface CoopPeerState {
  peerId: string;
  roomCode: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: string;
  shirtColor: string;
  hairColor?: string;
  skinColor?: string;
  pantsColor?: string;
  shoeColor?: string;
  lastBubbleText?: string;
  lastBubbleAt?: number;
}

export interface CoopChatMessage {
  id: string;
  peerId: string;
  senderName: string;
  text: string;
  lang: string;
  timestamp: number;
}

export interface HiddenBoxSpec {
  id: string;
  nameEs: string;
  nameEn: string;
  nameZh: string;
  hintEs: string;
  hintEn: string;
  hintZh: string;
  x: number;
  y: number;
  z: number;
  xpReward: number;
  hkdReward: number;
  vocabWord: string;
  vocabJyutping: string;
  vocabMeaningEs: string;
  vocabMeaningEn: string;
}

export type BoardGameId =
  | 'billiards'
  | 'foosball'
  | 'ludo'
  | 'checkers'
  | 'chess'
  | 'pingpong'
  | 'quiz'
  | 'jyutping_pairs'
  | 'tictactoe_10'
  | 'tst_places'
  | 'cantonese_tones'
  | 'hidden_boxes';

export interface ActiveNpcProfile {
  id: string;
  name: string;
  occupation: string;
  personality: string;
  archetype:
    | 'elder'
    | 'exec'
    | 'exec_female'
    | 'tourist'
    | 'clerk'
    | 'jogger'
    | 'worker'
    | 'concierge'
    | 'filipina_picnic'
    | 'filipina_photo'
    | 'custom';
  landmark: string;
  isPhotoEvent?: boolean;
  isGroupOrPhone?: boolean;
  isSpeaking?: boolean;
  worldX: number;
  worldY: number;
  worldZ: number;
}

export interface SpeechBubbleState {
  npcId: string;
  npcName: string;
  occupation: string;
  screenX: number;
  screenY: number;
  visible: boolean;
  distance: number;
  isMiniVoice: boolean;
  isPhotoEvent?: boolean;
  isCoopPeer?: boolean;
  phrase: DialoguePhrase;
}

export interface WorldObjectInfo {
  id: string;
  category: string;
  nameZh: string;
  jyutping: string;
  nameEs: string;
  nameEn: string;
  descriptionEs: string;
  x: number;
  y: number;
  z: number;
}

export interface ProjectedObjectMarker {
  obj: WorldObjectInfo;
  screenX: number;
  screenY: number;
  distance: number;
}

export interface StarPlaqueInfo {
  id: string;
  celebrityZh: string;
  celebrityEn: string;
  titleEs: string;
  year: string;
  bioEs: string;
  x: number;
  z: number;
}

export interface ElevatorFloorOption {
  floor: number;
  label: string;
  desc: string;
  heightY: number;
}

export interface ElevatorContextInfo {
  id: string;
  buildingName: string;
  floors: ElevatorFloorOption[];
}

export interface CompanionEscortInfo {
  npcId: string;
  npcName: string;
  venueName: string;
  venueId: string;
  arrived: boolean;
  distanceRemaining: number;
}

export interface PlayerSpeechBubbleState {
  text: string;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface DimSumDishSpec {
  id: string;
  restaurantId: string;
  restaurantName: string;
  nameZh: string;
  jyutping: string;
  nameEs: string;
  nameEn: string;
  priceHkd: number;
  orderPhraseZh: string;
  orderPhraseJyutping: string;
  x: number;
  y: number;
  z: number;
}

export interface TaxiDestinationOption {
  id: string;
  nameEs: string;
  nameEn: string;
  nameZh: string;
  streetLabel: string;
  fareHkd: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface BusSeatOption {
  id: string;
  labelEs: string;
  deck: 'driver' | 'lower' | 'upper';
  offset: { x: number; y: number; z: number };
  eyeOffset: { x: number; y: number; z: number };
}

export type QuizTriggerKind =
  | 'restaurant_seating'
  | 'shop_7eleven'
  | 'mall_shop'
  | 'transit'
  | 'street_npc';

export interface LocalPromptZoneInfo {
  key: string;
  kind: QuizTriggerKind;
  speakerName: string;
  venueName: string;
}

export type ContextActionType =
  | { type: 'talk'; npc: ActiveNpcProfile }
  | { type: 'photo_event'; npc: ActiveNpcProfile }
  | { type: 'drive'; vehicleId: string; vehicleName: string; kind: string; isBusOrMinibus?: boolean }
  | { type: 'exit_vehicle' }
  | { type: 'noria_board'; queueCount: number }
  | { type: 'noria_exit' }
  | { type: 'operate_crane'; craneId: string }
  | { type: 'exit_crane' }
  | { type: 'star_plaque'; plaque: StarPlaqueInfo }
  | { type: 'shop_7eleven' }
  | { type: 'ticket_machine' }
  | { type: 'turnstile' }
  | { type: 'mtr_board'; station: string }
  | { type: 'star_ferry_board' }
  | { type: 'elevator'; elevator: ElevatorContextInfo }
  | { type: 'tourist_info' }
  | { type: 'board_games' }
  | { type: 'dimsum_table'; restaurantId: string; restaurantName: string; dish?: DimSumDishSpec }
  | { type: 'hidden_box'; box: HiddenBoxSpec }
  | { type: 'coop_peer'; peer: CoopPeerState }
  | { type: 'inspect_object'; obj: WorldObjectInfo };

export interface WorldHudSnapshot {
  zone: ZoneId;
  zoneLabel: string;
  landmark: string;
  gameTimeHours: number;
  isRaining: boolean;
  cameraMode: CameraMode;
  inVehicleId?: string | null;
  inVehicleName: string | null;
  inVehicleKind: string | null;
  inVehicleSeatLabel?: string | null;
  teslaCamView?: 'cabin' | 'dash';
  vehicleSpeedKmh: number;
  teslaLedOn?: boolean;
  teslaLedColorHex?: string;
  teslaLedColorName?: string;
  teslaFlying?: boolean;
  teslaNitroActive?: boolean;
  teslaAltitude?: number;
  vehicleSpeedTier?: 1 | 2 | 3;
  operatingCrane: boolean;
  ridingNoria?: boolean;
  fireworksActive: boolean;
  trafficSignal: 'green' | 'amber' | 'red';
  nearbyAction: ContextActionType | null;
  localPromptZone?: LocalPromptZoneInfo | null;
  companionEscort: CompanionEscortInfo | null;
  playerBubble: PlayerSpeechBubbleState | null;
  speechBubbles: SpeechBubbleState[];
  miniVoiceBubbles: SpeechBubbleState[];
  objectMarkers: ProjectedObjectMarker[];
  rushHourCount?: number;
  fps: number;
}

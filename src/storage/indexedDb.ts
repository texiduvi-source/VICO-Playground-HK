import {
  DialoguePhrase,
  DownloadedPackRecord,
  GgufDownloadRecord,
  LegoRoomSpec,
  NpcChatHistoryRecord,
  NpcKnowledgeEntry,
  SandboxAssetSpec,
  SaveStateRecord,
  SceneChunkSnapshot,
  TouchControlsLayout,
  UserProfileRecord,
  ZoneId,
} from '../game/types';

const DB_NAME = 'vico_playground_hk_db';
const DB_VERSION = 4;

export const STORE_SAVE = 'save_state';
export const STORE_PROFILE = 'user_profile';
export const STORE_LIBRARY = 'custom_library';
export const STORE_PACKS = 'downloaded_packs';
export const STORE_DIALOGUE_CACHE = 'dialogue_cache';
export const STORE_SCENE_CHUNKS = 'scene_chunks';
export const STORE_GGUF_MODELS = 'gguf_models';
export const STORE_NPC_CHATS = 'npc_chat_history';
export const STORE_NPC_KB = 'npc_knowledge_base';
export const STORE_HIDDEN_BOXES = 'found_hidden_boxes';
export const STORE_LEGO_ROOMS = 'lego_rooms';

export const INITIAL_OCTOPUS_HKD = 1_000_000_000;

export const DEFAULT_TOUCH_LAYOUT: TouchControlsLayout = {
  moveStick: { xPct: 3, yPct: 14, scale: 0.9, opacity: 0.92 },
  lookStick: { xPct: 80, yPct: 14, scale: 0.9, opacity: 0.92 },
  jumpBtn: { xPct: 62, yPct: 30, scale: 0.85, opacity: 0.94 },
  sprintBtn: { xPct: 30, yPct: 30, scale: 0.85, opacity: 0.94 },
  actionBtn: { xPct: 43, yPct: 16, scale: 0.92, opacity: 0.95 },
};

export const DEFAULT_SAVE_STATE: SaveStateRecord = {
  id: 'current',
  balanceMigratedV2: true,
  playerPos: { x: -4, y: 0, z: 24 },
  playerYaw: Math.PI,
  cameraMode: 'third',
  octopusBalance: INITIAL_OCTOPUS_HKD,
  hasOctopusCard: true,
  currentZone: 'tsim-sha-tsui',
  mallFloor: 0,
  gameTimeHours: 16.5,
  isRaining: false,
  xp: 0,
  cameraBattery: 100,
  completedMissionIds: [],
  completedStoryStepIds: [],
  storyChapterIndex: 0,
  toneDrillsCompleted: 0,
  vocabNotebook: [
    {
      id: 'init_1',
      word: '唔該',
      jyutping: 'm4 goi1',
      meaningEs: 'Por favor / Gracias (por un servicio)',
      meaningEn: 'Please / Thank you (for a service)',
      savedAt: Date.now(),
      cefrLevel: 'A1',
      srsBox: 1,
      ease: 2.5,
      nextReviewAt: Date.now(),
      failCount: 0,
      correctCount: 0,
      toneTag: 1,
    },
    {
      id: 'init_2',
      word: '早晨',
      jyutping: 'zou2 san4',
      meaningEs: 'Buenos días',
      meaningEn: 'Good morning',
      savedAt: Date.now(),
      cefrLevel: 'A1',
      srsBox: 1,
      ease: 2.5,
      nextReviewAt: Date.now(),
      failCount: 0,
      correctCount: 0,
      toneTag: 2,
    },
    {
      id: 'init_3',
      word: '蝦餃',
      jyutping: 'haa1 gaau2',
      meaningEs: 'Empanadilla de gamba al vapor (Har Gow)',
      meaningEn: 'Steamed Shrimp Dumpling (Har Gow)',
      savedAt: Date.now(),
      cefrLevel: 'A1',
      srsBox: 0,
      ease: 2.5,
      nextReviewAt: Date.now(),
      failCount: 0,
      correctCount: 0,
      toneTag: 1,
    },
  ],
  friendsBook: [],
  activeTrackIndex: 0,
  foundHiddenBoxes: [],
  boardGameWins: 0,
  coopXpEarned: 0,
  updatedAt: Date.now(),
};

export const DEFAULT_USER_PROFILE: UserProfileRecord = {
  id: 'profile',
  displayName: 'Viajero HK',
  skinColor: '#eab696',
  hairColor: '#1e1b18',
  shirtColor: '#e11d48',
  pantsColor: '#1e293b',
  shoeColor: '#f8fafc',
  equippedClothingIds: [],
  equippedHandPropId: null,
  interfaceLang: 'es',
  graphicsQuality: 'medium',
  lightGlowIntensity: 0.78,
  subtitles: {
    simp: true,
    pinyin: true,
    en: true,
    es: true,
  },
  musicVolume: 0.35,
  sfxVolume: 0.6,
  musicEnabled: true,
  localVoicesEnabled: true,
  controlMode: 'joystick',
  networkMode: 'auto',
  apiFusionEnabled: true,
  preferredAiProvider: 'gemini',
  activeLocalGgufId: null,
  touchLayout: DEFAULT_TOUCH_LAYOUT,
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SAVE)) {
        db.createObjectStore(STORE_SAVE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PROFILE)) {
        db.createObjectStore(STORE_PROFILE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_LIBRARY)) {
        db.createObjectStore(STORE_LIBRARY, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PACKS)) {
        db.createObjectStore(STORE_PACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DIALOGUE_CACHE)) {
        db.createObjectStore(STORE_DIALOGUE_CACHE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_SCENE_CHUNKS)) {
        db.createObjectStore(STORE_SCENE_CHUNKS, { keyPath: 'zoneId' });
      }
      if (!db.objectStoreNames.contains(STORE_GGUF_MODELS)) {
        db.createObjectStore(STORE_GGUF_MODELS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_NPC_CHATS)) {
        db.createObjectStore(STORE_NPC_CHATS, { keyPath: 'npcId' });
      }
      if (!db.objectStoreNames.contains(STORE_NPC_KB)) {
        db.createObjectStore(STORE_NPC_KB, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_HIDDEN_BOXES)) {
        db.createObjectStore(STORE_HIDDEN_BOXES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_LEGO_ROOMS)) {
        db.createObjectStore(STORE_LEGO_ROOMS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function putRecord<T>(storeName: string, record: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getRecord<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function getAllRecords<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

async function deleteRecord(storeName: string, key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadSaveState(): Promise<SaveStateRecord> {
  try {
    const saved = await getRecord<SaveStateRecord>(STORE_SAVE, 'current');
    if (saved) {
      const merged: SaveStateRecord = { ...DEFAULT_SAVE_STATE, ...saved };
      if (!saved.balanceMigratedV2) {
        merged.octopusBalance = INITIAL_OCTOPUS_HKD;
        merged.hasOctopusCard = true;
        merged.balanceMigratedV2 = true;
        await persistSaveState(merged);
      }
      return merged;
    }
  } catch {
    // fallback if IndexedDB restricted
  }
  return { ...DEFAULT_SAVE_STATE };
}

export async function persistSaveState(state: SaveStateRecord): Promise<void> {
  await putRecord(STORE_SAVE, { ...state, id: 'current', balanceMigratedV2: true, updatedAt: Date.now() });
}

export async function loadUserProfile(): Promise<UserProfileRecord> {
  try {
    const profile = await getRecord<UserProfileRecord>(STORE_PROFILE, 'profile');
    if (profile) {
      const rawLayout = profile.touchLayout;
      const isLegacyOverlappingDefault =
        rawLayout &&
        rawLayout.jumpBtn?.xPct === 72 &&
        rawLayout.jumpBtn?.yPct === 24 &&
        rawLayout.sprintBtn?.xPct === 72 &&
        rawLayout.sprintBtn?.yPct === 14 &&
        rawLayout.lookStick?.xPct === 82 &&
        rawLayout.lookStick?.yPct === 14;
      const resolvedTouchLayout: TouchControlsLayout = isLegacyOverlappingDefault
        ? { ...DEFAULT_TOUCH_LAYOUT }
        : { ...DEFAULT_TOUCH_LAYOUT, ...(rawLayout || {}) };
      return {
        ...DEFAULT_USER_PROFILE,
        ...profile,
        subtitles: { ...DEFAULT_USER_PROFILE.subtitles, ...(profile.subtitles || {}) },
        touchLayout: resolvedTouchLayout,
      };
    }
  } catch {
    // fallback
  }
  return { ...DEFAULT_USER_PROFILE };
}

export async function persistUserProfile(profile: UserProfileRecord): Promise<void> {
  await putRecord(STORE_PROFILE, { ...profile, id: 'profile' });
}

export async function loadCustomLibrary(): Promise<SandboxAssetSpec[]> {
  try {
    const items = await getAllRecords<SandboxAssetSpec>(STORE_LIBRARY);
    return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    return [];
  }
}

export async function saveCustomAsset(asset: SandboxAssetSpec): Promise<void> {
  await putRecord(STORE_LIBRARY, asset);
}

export async function removeCustomAsset(id: string): Promise<void> {
  await deleteRecord(STORE_LIBRARY, id);
}

export async function loadDownloadedPacks(): Promise<DownloadedPackRecord[]> {
  try {
    return await getAllRecords<DownloadedPackRecord>(STORE_PACKS);
  } catch {
    return [];
  }
}

export async function saveDownloadedPack(pack: DownloadedPackRecord): Promise<void> {
  await putRecord(STORE_PACKS, pack);
}

export async function removeDownloadedPack(id: string): Promise<void> {
  await deleteRecord(STORE_PACKS, id);
}

export async function cacheOnlineDialogue(key: string, payload: any): Promise<void> {
  try {
    await putRecord(STORE_DIALOGUE_CACHE, { key, payload, cachedAt: Date.now() });
  } catch {
    // non-fatal
  }
}

export async function getCachedOnlineDialogue(key: string): Promise<any | null> {
  try {
    const row = await getRecord<{ key: string; payload: any }>(STORE_DIALOGUE_CACHE, key);
    return row ? row.payload : null;
  } catch {
    return null;
  }
}

// Scene Chunk Cache & Snapshot Persistence (prevents wiping entities/images between zones/menus)
const memoryChunkCache = new Map<ZoneId, SceneChunkSnapshot>();

export async function saveSceneChunkSnapshot(snapshot: SceneChunkSnapshot): Promise<void> {
  memoryChunkCache.set(snapshot.zoneId, snapshot);
  try {
    await putRecord(STORE_SCENE_CHUNKS, snapshot);
  } catch {
    // ignore
  }
}

export async function loadSceneChunkSnapshot(zoneId: ZoneId): Promise<SceneChunkSnapshot | null> {
  const mem = memoryChunkCache.get(zoneId);
  if (mem) return mem;
  try {
    const row = await getRecord<SceneChunkSnapshot>(STORE_SCENE_CHUNKS, zoneId);
    if (row) memoryChunkCache.set(zoneId, row);
    return row;
  } catch {
    return null;
  }
}

export async function loadAllSceneChunkSnapshots(): Promise<SceneChunkSnapshot[]> {
  try {
    const rows = await getAllRecords<SceneChunkSnapshot>(STORE_SCENE_CHUNKS);
    rows.forEach((r) => memoryChunkCache.set(r.zoneId, r));
    return rows;
  } catch {
    return Array.from(memoryChunkCache.values());
  }
}

// GGUF Model Download State Persistence (Pausable & Resumable)
export async function loadGgufDownloads(): Promise<GgufDownloadRecord[]> {
  try {
    return await getAllRecords<GgufDownloadRecord>(STORE_GGUF_MODELS);
  } catch {
    return [];
  }
}

export async function saveGgufDownload(record: GgufDownloadRecord): Promise<void> {
  await putRecord(STORE_GGUF_MODELS, record);
}

export async function removeGgufDownload(id: string): Promise<void> {
  await deleteRecord(STORE_GGUF_MODELS, id);
}

// Persistent NPC Chat History (Auto-saved every 5 min + on send)
export async function loadNpcChatHistory(npcId: string): Promise<NpcChatHistoryRecord | null> {
  try {
    return await getRecord<NpcChatHistoryRecord>(STORE_NPC_CHATS, npcId);
  } catch {
    return null;
  }
}

export async function saveNpcChatHistory(record: NpcChatHistoryRecord): Promise<void> {
  try {
    await putRecord(STORE_NPC_CHATS, {
      ...record,
      messages: record.messages.slice(-40),
      savedAt: Date.now(),
    });
  } catch {
    // non-fatal
  }
}

export async function loadAllNpcChatHistories(): Promise<NpcChatHistoryRecord[]> {
  try {
    return await getAllRecords<NpcChatHistoryRecord>(STORE_NPC_CHATS);
  } catch {
    return [];
  }
}

// Persistent Self-Learning NPC Knowledge Base (Q&A pairs across all sessions)
export async function saveKnowledgeEntry(
  npcId: string,
  question: string,
  phrase: DialoguePhrase
): Promise<void> {
  const qNorm = question.trim().toLowerCase().slice(0, 140);
  if (qNorm.length < 2 || !phrase?.cantoneseTrad) return;
  const id = `kb_${npcId}_${qNorm.slice(0, 48)}`;
  try {
    const existing = await getRecord<NpcKnowledgeEntry>(STORE_NPC_KB, id);
    const entry: NpcKnowledgeEntry = {
      id,
      npcId,
      questionLower: qNorm,
      questionOriginal: question.trim().slice(0, 160),
      phrase,
      hits: (existing?.hits || 0) + 1,
      updatedAt: Date.now(),
    };
    await putRecord(STORE_NPC_KB, entry);
  } catch {
    // non-fatal
  }
}

export async function loadAllKnowledgeEntries(): Promise<NpcKnowledgeEntry[]> {
  try {
    return await getAllRecords<NpcKnowledgeEntry>(STORE_NPC_KB);
  } catch {
    return [];
  }
}

export async function searchNpcKnowledgeBase(question: string, npcId?: string): Promise<NpcKnowledgeEntry | null> {
  const qNorm = question.trim().toLowerCase();
  if (qNorm.length < 3) return null;
  try {
    const all = await loadAllKnowledgeEntries();
    const qTokens = qNorm.split(/\s+/).filter((t) => t.length > 2);
    let best: { score: number; entry: NpcKnowledgeEntry } | null = null;

    for (const entry of all) {
      let score = 0;
      if (entry.questionLower === qNorm) score += 10;
      else if (entry.questionLower.includes(qNorm) || qNorm.includes(entry.questionLower)) score += 5;
      else if (qTokens.length > 0) {
        const matched = qTokens.filter((tok) => entry.questionLower.includes(tok)).length;
        score += (matched / qTokens.length) * 4;
      }
      if (npcId && entry.npcId === npcId && score > 0) score += 1.5;
      if (score >= 4.2 && (!best || score > best.score)) {
        best = { score, entry };
      }
    }
    return best ? best.entry : null;
  } catch {
    return null;
  }
}

export async function saveFoundHiddenBox(boxId: string): Promise<void> {
  try {
    await putRecord(STORE_HIDDEN_BOXES, { id: boxId, foundAt: Date.now() });
  } catch {
    // ignore
  }
}

export async function loadFoundHiddenBoxes(): Promise<string[]> {
  try {
    const rows = await getAllRecords<{ id: string }>(STORE_HIDDEN_BOXES);
    return rows.map((r) => r.id);
  } catch {
    return [];
  }
}

export async function loadLegoRooms(): Promise<LegoRoomSpec[]> {
  try {
    return await getAllRecords<LegoRoomSpec>(STORE_LEGO_ROOMS);
  } catch {
    return [];
  }
}

export async function saveLegoRoom(room: LegoRoomSpec): Promise<void> {
  await putRecord(STORE_LEGO_ROOMS, { ...room, updatedAt: Date.now() });
}

export async function deleteLegoRoom(id: string): Promise<void> {
  await deleteRecord(STORE_LEGO_ROOMS, id);
}

export interface BackupPayload {
  app: 'VICO_PLAYGROUND_HK';
  version: 2;
  exportedAt: string;
  save_state: SaveStateRecord;
  user_profile: UserProfileRecord;
  custom_library: SandboxAssetSpec[];
  downloaded_packs: DownloadedPackRecord[];
  scene_chunks: SceneChunkSnapshot[];
  npc_chat_history?: NpcChatHistoryRecord[];
  npc_knowledge_base?: NpcKnowledgeEntry[];
  lego_rooms?: LegoRoomSpec[];
}

export async function exportFullBackup(): Promise<BackupPayload> {
  const [
    save_state,
    user_profile,
    custom_library,
    downloaded_packs,
    scene_chunks,
    npc_chat_history,
    npc_knowledge_base,
    lego_rooms,
  ] = await Promise.all([
    loadSaveState(),
    loadUserProfile(),
    loadCustomLibrary(),
    loadDownloadedPacks(),
    loadAllSceneChunkSnapshots(),
    loadAllNpcChatHistories(),
    loadAllKnowledgeEntries(),
    loadLegoRooms(),
  ]);
  return {
    app: 'VICO_PLAYGROUND_HK',
    version: 2,
    exportedAt: new Date().toISOString(),
    save_state,
    user_profile,
    custom_library,
    downloaded_packs,
    scene_chunks,
    npc_chat_history,
    npc_knowledge_base,
    lego_rooms,
  };
}

export async function importFullBackup(raw: unknown): Promise<BackupPayload> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Archivo JSON inválido');
  }
  const data = raw as Partial<BackupPayload>;
  if (data.app !== 'VICO_PLAYGROUND_HK') {
    throw new Error('El backup no pertenece a VICO PLAYGROUND HK');
  }

  const saveState = { ...DEFAULT_SAVE_STATE, ...(data.save_state || {}), id: 'current' as const };
  const profile = {
    ...DEFAULT_USER_PROFILE,
    ...(data.user_profile || {}),
    id: 'profile' as const,
    subtitles: { ...DEFAULT_USER_PROFILE.subtitles, ...(data.user_profile?.subtitles || {}) },
    touchLayout: { ...DEFAULT_TOUCH_LAYOUT, ...(data.user_profile?.touchLayout || {}) },
  };
  await persistSaveState(saveState);
  await persistUserProfile(profile);

  if (Array.isArray(data.custom_library)) {
    for (const item of data.custom_library) {
      if (item && item.id && item.name) {
        await saveCustomAsset(item);
      }
    }
  }
  if (Array.isArray(data.downloaded_packs)) {
    for (const pack of data.downloaded_packs) {
      if (pack && pack.id && pack.name) {
        await saveDownloadedPack(pack);
      }
    }
  }
  if (Array.isArray(data.scene_chunks)) {
    for (const chunk of data.scene_chunks) {
      if (chunk && chunk.zoneId) {
        await saveSceneChunkSnapshot(chunk);
      }
    }
  }
  if (Array.isArray(data.npc_chat_history)) {
    for (const chat of data.npc_chat_history) {
      if (chat && chat.npcId) {
        await saveNpcChatHistory(chat);
      }
    }
  }
  if (Array.isArray(data.npc_knowledge_base)) {
    for (const kb of data.npc_knowledge_base) {
      if (kb && kb.npcId && kb.questionOriginal && kb.phrase) {
        await saveKnowledgeEntry(kb.npcId, kb.questionOriginal, kb.phrase);
      }
    }
  }
  if (Array.isArray(data.lego_rooms)) {
    for (const room of data.lego_rooms) {
      if (room && room.id && room.buildingId) {
        await saveLegoRoom(room);
      }
    }
  }

  return exportFullBackup();
}

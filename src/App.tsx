import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CloudRain,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Save,
  Download,
  UserCog,
  Compass,
  Gamepad2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Aperture,
  X,
  BatteryCharging,
  Focus,
  RotateCcw,
  RotateCw,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Volume2,
  HeartHandshake,
  MousePointerClick,
  Globe,
  Users,
  Dices,
  Layers,
  Lightbulb,
  Music,
  Rocket,
  LayoutGrid,
  Loader2,
  BookUser,
  Flame,
  Gauge,
  PanelBottom,
  PanelLeft,
  PanelRight,
  SlidersHorizontal,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  WorldViewport,
  WorldViewportHandle,
  VirtualInputRef,
} from './components/WorldViewport';
import { SpeechBubbleOverlay } from './components/SpeechBubbleOverlay';
import { TouchControls } from './components/TouchControls';
import { ActiveModalType, GameModals } from './components/GameModals';
import { CoopModal } from './components/CoopModal';
import { BoardGamesModal } from './components/BoardGamesModal';
import { LegoModeModal } from './components/LegoModeModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ZoneLoadingOverlay } from './components/ZoneLoadingOverlay';
import { BydAndMissionPanel } from './components/BydAndMissionPanel';
import { BydModelVariant } from './game/models/bydAndFleet';
import {
  DEFAULT_SAVE_STATE,
  DEFAULT_USER_PROFILE,
  exportFullBackup,
  importFullBackup,
  loadAllNpcChatHistories,
  loadCustomLibrary,
  loadDownloadedPacks,
  loadFoundHiddenBoxes,
  loadGgufDownloads,
  loadLegoRooms,
  loadSaveState,
  loadUserProfile,
  persistSaveState,
  persistUserProfile,
  removeCustomAsset,
  removeDownloadedPack,
  removeGgufDownload,
  saveCustomAsset,
  saveDownloadedPack,
  saveFoundHiddenBox,
  saveGgufDownload,
  saveKnowledgeEntry,
  saveLegoRoom,
  saveNpcChatHistory,
} from './storage/indexedDb';
import {
  AiProviderStatus,
  BoardGameId,
  ContextActionType,
  CoopChatMessage,
  CoopPeerState,
  DialoguePhrase,
  DimSumDishSpec,
  DownloadedPackRecord,
  GgufDownloadRecord,
  GgufModelInfo,
  GraphicsQuality,
  InterfaceLang,
  LegoRoomSpec,
  NpcChatHistoryRecord,
  QuizTriggerKind,
  SandboxAssetSpec,
  SaveStateRecord,
  TaxiDestinationOption,
  UserProfileRecord,
  VocabEntry,
  WorldHudSnapshot,
} from './game/types';
import { BASE_MISSIONS } from './game/missions';
import {
  DIM_SUM_MENU,
  getCefrProgress,
  scheduleVocabReview,
} from './game/education/cantoneseCurriculum';
import {
  buildShuffledQuizRound,
  CANTONESE_QUIZ_500,
  ShuffledQuizRound,
} from './game/education/cantoneseQuizBank500';
import { APP_I18N } from './game/i18n';
import { AMBIENT_TRACKS, soundEngine } from './game/audio/soundEngine';
import { speakText } from './game/audio/ttsEngine';
import { CoopClient, CoopGameEvent } from './game/net/coopClient';
import { HIDDEN_BOXES_LIST } from './game/zones/tsim-sha-tsui/hiddenBoxes';
import { LEGO_BUILDINGS } from './game/lego/legoCatalog';
import { preloadAllGameAssets } from './game/materials';

const LEGO_INVITE_NPCS = [
  { id: 'npc_exec_may', name: 'May · Ejecutiva Central', occupation: 'Analista Financiera' },
  { id: 'npc_exec_vivian', name: 'Vivian · Directora IFC', occupation: 'Ejecutiva Corporativa HK' },
  { id: 'npc_elder_chan', name: '陳伯 · Abuelo Chan', occupation: 'Vecino veterano de Kowloon' },
  { id: 'npc_jogger_sam', name: 'Sam · Corredor TST', occupation: 'Deportista del Paseo Marítimo' },
  { id: 'npc_tourist_photo', name: 'Alex & Mei · Turistas', occupation: 'Visitantes en Avenue of Stars' },
  { id: 'npc_mall_concierge', name: 'Carmen · Conserje Mall', occupation: 'Atención al Cliente' },
  { id: 'npc_hk_island_local', name: 'Chloe · Guía Central Pier', occupation: 'Embajadora de Hong Kong Island' },
  { id: 'npc_np_local', name: '阿明 · Ming (North Point)', occupation: 'Vecino de North Point' },
];

export default function App() {
  const worldRef = useRef<WorldViewportHandle | null>(null);
  const virtualInputRef = useRef<VirtualInputRef>({
    moveX: 0,
    moveY: 0,
    lookX: 0,
    lookY: 0,
    sprint: false,
    jumpRequested: false,
    descendRequested: false,
    nitroRequested: false,
  });

  const [ready, setReady] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState(0);
  const [preloadDetail, setPreloadDetail] = useState('Cargando partida y perfiles en IndexedDB...');
  const [saveState, setSaveState] = useState<SaveStateRecord>(DEFAULT_SAVE_STATE);
  const [profile, setProfile] = useState<UserProfileRecord>(DEFAULT_USER_PROFILE);
  const [customLibrary, setCustomLibrary] = useState<SandboxAssetSpec[]>([]);
  const [installedPacks, setInstalledPacks] = useState<DownloadedPackRecord[]>([]);
  const [legoRooms, setLegoRooms] = useState<LegoRoomSpec[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);

  const [aiProviders, setAiProviders] = useState<AiProviderStatus[]>([]);
  const [ggufModels, setGgufModels] = useState<GgufModelInfo[]>([]);
  const [ggufDownloads, setGgufDownloads] = useState<Record<string, GgufDownloadRecord>>({});
  const activeGgufAbortRef = useRef<Record<string, AbortController>>({});
  const ggufRecordsRef = useRef<Record<string, GgufDownloadRecord>>({});
  ggufRecordsRef.current = ggufDownloads;
  const ggufModelsRef = useRef<GgufModelInfo[]>([]);
  ggufModelsRef.current = ggufModels;

  const [hud, setHud] = useState<WorldHudSnapshot>({
    zone: 'tsim-sha-tsui',
    zoneLabel: 'Tsim Sha Tsui · Kowloon',
    landmark: 'Avenue of Stars · Paseo Marítimo',
    gameTimeHours: 16.5,
    isRaining: false,
    cameraMode: 'third',
    inVehicleName: null,
    inVehicleKind: null,
    vehicleSpeedKmh: 0,
    teslaLedOn: false,
    teslaLedColorHex: '#22d3ee',
    teslaLedColorName: 'Apagado',
    teslaFlying: false,
    operatingCrane: false,
    fireworksActive: false,
    trafficSignal: 'green',
    nearbyAction: null,
    companionEscort: null,
    playerBubble: null,
    speechBubbles: [],
    miniVoiceBubbles: [],
    objectMarkers: [],
    fps: 60,
  });

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [coopModalOpen, setCoopModalOpen] = useState(false);
  const [gamesModalOpen, setGamesModalOpen] = useState(false);
  const [legoModalOpen, setLegoModalOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [interiorLoading, setInteriorLoading] = useState(false);
  const [bydPanelOpen, setBydPanelOpen] = useState(false);

  const [coopRoomCode, setCoopRoomCode] = useState<string | null>(null);
  const [coopMode, setCoopMode] = useState<'wifi' | 'bluetooth' | null>(null);
  const [coopPeers, setCoopPeers] = useState<CoopPeerState[]>([]);
  const [coopMessages, setCoopMessages] = useState<CoopChatMessage[]>([]);
  const [coopStatusNote, setCoopStatusNote] = useState<string | null>(null);
  const [incomingGameEvent, setIncomingGameEvent] = useState<CoopGameEvent | null>(null);
  const coopClientRef = useRef<CoopClient | null>(null);
  const npcChatsRef = useRef<Record<string, NpcChatHistoryRecord>>({});
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const [fireworksManual, setFireworksManual] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 || 'ontouchstart' in window : false
  );
  const [touchEditMode, setTouchEditMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [photoModeActive, setPhotoModeActive] = useState(false);
  const [photoFocused, setPhotoFocused] = useState(false);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [teslaMenuAfterExit, setTeslaMenuAfterExit] = useState(false);
  const [teslaMenuHidden, setTeslaMenuHidden] = useState(false);
  const [teslaMenuDock, setTeslaMenuDock] = useState<'bottom' | 'left' | 'right'>('bottom');
  const [vehicleCleanHud, setVehicleCleanHud] = useState(false);
  const [lastStreetPos, setLastStreetPos] = useState<{ x: number; y: number; z: number; yaw: number } | null>(null);
  const prevVehicleKindRef = useRef<string | null>(null);
  const pendingCoopInviteRef = useRef<string | null>(null);

  const [cantoneseQuiz, setCantoneseQuiz] = useState<{
    zoneKey: string;
    round: ShuffledQuizRound;
    selectedIdx: number | null;
    kind: QuizTriggerKind;
  } | null>(null);
  const [answeredQuizCount, setAnsweredQuizCount] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizFocusIdx, setQuizFocusIdx] = useState(0);
  const activePromptZoneKeyRef = useRef<string | null>(null);
  const usedQuizIdsRef = useRef<Set<string>>(new Set());
  const menuDockMode: 'bottom' | 'left' | 'right' = profile.hudDockMode ?? 'bottom';
  const isVehicleCleanMode = Boolean(hud.inVehicleName) && vehicleCleanHud;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (activeModal || coopModalOpen || gamesModalOpen || legoModalOpen || photoModeActive || saveState.cameraMode === 'drone') {
      return;
    }
    const zone = hud.localPromptZone;
    if (!zone) {
      activePromptZoneKeyRef.current = null;
      setCantoneseQuiz(null);
      return;
    }
    if (zone.key !== activePromptZoneKeyRef.current) {
      activePromptZoneKeyRef.current = zone.key;
      if (usedQuizIdsRef.current.size >= CANTONESE_QUIZ_500.length) {
        usedQuizIdsRef.current.clear();
      }
      const round = buildShuffledQuizRound(zone.kind, usedQuizIdsRef.current, zone.speakerName, zone.venueName);
      usedQuizIdsRef.current.add(round.id);
      setCantoneseQuiz({ zoneKey: zone.key, round, selectedIdx: null, kind: zone.kind });
      setQuizFocusIdx(0);
      if (profileRef.current.localVoicesEnabled !== false) {
        speakText(round.questionZh, 'zh-HK');
      }
    }
  }, [hud.localPromptZone, activeModal, coopModalOpen, gamesModalOpen, legoModalOpen, photoModeActive, saveState.cameraMode]);

  const handleSelectQuizOption = useCallback(
    (idx: number): void => {
      if (!cantoneseQuiz) return;
      const opt = cantoneseQuiz.round.options[idx];
      if (!opt) return;
      unlockAudio();
      speakText(opt.zh, 'zh-HK');
      setQuizFocusIdx(idx);
      if (cantoneseQuiz.selectedIdx === null) {
        setAnsweredQuizCount((c) => c + 1);
        if (opt.isCorrect) {
          soundEngine.playFfxvConfirm();
          setQuizStreak((s) => s + 1);
          const streakBonus = Math.min(20, quizStreak * 3);
          const xpGain = 15 + streakBonus;
          const hkdGain = 8 + Math.round(streakBonus * 0.5);
          setSaveState((prev) => {
            const next: SaveStateRecord = {
              ...prev,
              xp: prev.xp + xpGain,
              octopusBalance: Number((prev.octopusBalance + hkdGain).toFixed(1)),
            };
            persistSaveState(next).catch(() => undefined);
            return next;
          });
          showToast(
            quizStreak >= 1
              ? `Correcto · Racha x${quizStreak + 1} · +${xpGain} XP · +HK$${hkdGain}`
              : `Correcto · +${xpGain} XP · +HK$${hkdGain}`
          );
        } else {
          soundEngine.playFfxvError();
          setQuizStreak(0);
          showToast('Escucha la pronunciación correcta marcada en verde');
        }
      } else {
        soundEngine.playFfxvCursor();
      }
      setCantoneseQuiz((prev) => (prev ? { ...prev, selectedIdx: idx } : prev));
    },
    [cantoneseQuiz, quizStreak, showToast]
  );

  const handleNextQuizQuestion = useCallback((): void => {
    if (!cantoneseQuiz) return;
    unlockAudio();
    soundEngine.playFfxvCursor();
    if (usedQuizIdsRef.current.size >= CANTONESE_QUIZ_500.length) {
      usedQuizIdsRef.current.clear();
    }
    const nextRound = buildShuffledQuizRound(
      cantoneseQuiz.kind,
      usedQuizIdsRef.current,
      cantoneseQuiz.round.speakerName,
      cantoneseQuiz.round.venueName
    );
    usedQuizIdsRef.current.add(nextRound.id);
    setCantoneseQuiz({
      zoneKey: cantoneseQuiz.zoneKey,
      round: nextRound,
      selectedIdx: null,
      kind: cantoneseQuiz.kind,
    });
    setQuizFocusIdx(0);
    speakText(nextRound.questionZh, 'zh-HK');
  }, [cantoneseQuiz]);

  const quizOverlayVisible = Boolean(
    cantoneseQuiz &&
      !activeModal &&
      !coopModalOpen &&
      !gamesModalOpen &&
      !legoModalOpen &&
      !photoModeActive &&
      !hud.inVehicleName &&
      !hud.operatingCrane &&
      saveState.cameraMode !== 'drone'
  );

  useEffect(() => {
    if (!quizOverlayVisible || !cantoneseQuiz) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number(e.key) - 1;
        if (cantoneseQuiz.round.options[idx]) {
          e.preventDefault();
          handleSelectQuizOption(idx);
        }
      } else if (e.key === 'Enter' && cantoneseQuiz.selectedIdx !== null) {
        e.preventDefault();
        handleNextQuizQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quizOverlayVisible, cantoneseQuiz, handleSelectQuizOption, handleNextQuizQuestion]);

  // Real Resumable GGUF Downloader (2GB+ Range streaming with auto-pause & auto-resume)
  const startOrResumeGgufDownload = useCallback(
    async (model: GgufModelInfo) => {
      if (!navigator.onLine) {
        const pausedRec: GgufDownloadRecord = {
          id: model.id,
          name: model.name,
          totalBytes: model.sizeBytes,
          downloadedBytes: ggufRecordsRef.current[model.id]?.downloadedBytes || 0,
          status: 'paused',
          speedMBps: 0,
          etaSeconds: 0,
          errorMessage: 'Sin conexión a internet. Se reanudará automáticamente al volver la red.',
          updatedAt: Date.now(),
        };
        setGgufDownloads((p) => ({ ...p, [model.id]: pausedRec }));
        await saveGgufDownload(pausedRec);
        return;
      }

      if (activeGgufAbortRef.current[model.id]) return;

      const controller = new AbortController();
      activeGgufAbortRef.current[model.id] = controller;

      let downloadedBytes = ggufRecordsRef.current[model.id]?.downloadedBytes || 0;
      const totalBytes = model.sizeBytes;
      const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB HTTP Range blocks

      const updateRec = async (patch: Partial<GgufDownloadRecord>) => {
        const next: GgufDownloadRecord = {
          id: model.id,
          name: model.name,
          totalBytes,
          downloadedBytes,
          status: 'downloading',
          speedMBps: 0,
          etaSeconds: 0,
          updatedAt: Date.now(),
          ...patch,
        };
        setGgufDownloads((prev) => ({ ...prev, [model.id]: next }));
        await saveGgufDownload(next);
      };

      await updateRec({ status: 'downloading', errorMessage: undefined });

      try {
        while (downloadedBytes < totalBytes) {
          if (controller.signal.aborted) {
            await updateRec({ status: 'paused', speedMBps: 0, etaSeconds: 0 });
            delete activeGgufAbortRef.current[model.id];
            return;
          }
          if (!navigator.onLine) {
            await updateRec({
              status: 'paused',
              speedMBps: 0,
              etaSeconds: 0,
              errorMessage: 'Conexión perdida: descarga pausada de forma segura. Esperando red...',
            });
            delete activeGgufAbortRef.current[model.id];
            return;
          }

          const end = Math.min(downloadedBytes + CHUNK_SIZE - 1, totalBytes - 1);
          const t0 = performance.now();
          const resp = await fetch(`/api/gguf/stream/${model.id}`, {
            headers: { Range: `bytes=${downloadedBytes}-${end}` },
            signal: controller.signal,
          });
          if (!resp.ok && resp.status !== 206) {
            throw new Error(`Servidor devolvió HTTP ${resp.status} al descargar ${model.name}`);
          }
          const reader = resp.body?.getReader();
          let chunkBytes = 0;
          if (reader) {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value) chunkBytes += value.byteLength;
            }
          } else {
            const buf = await resp.arrayBuffer();
            chunkBytes = buf.byteLength;
          }

          downloadedBytes = Math.min(totalBytes, downloadedBytes + Math.max(chunkBytes, end - downloadedBytes + 1));
          const elapsedSec = Math.max(0.05, (performance.now() - t0) / 1000);
          const speedMBps = (chunkBytes / (1024 * 1024)) / elapsedSec;
          const remainingBytes = totalBytes - downloadedBytes;
          const etaSeconds = speedMBps > 0.05 ? remainingBytes / (speedMBps * 1024 * 1024) : 0;

          await updateRec({
            downloadedBytes,
            status: downloadedBytes >= totalBytes ? 'completed' : 'downloading',
            speedMBps,
            etaSeconds,
            errorMessage: undefined,
          });
        }

        delete activeGgufAbortRef.current[model.id];
        showToast(`Modelo GGUF listo offline: ${model.name}`);
      } catch (err: unknown) {
        delete activeGgufAbortRef.current[model.id];
        const errObj = err instanceof Error ? err : null;
        const errName = errObj?.name || '';
        const errMsg = errObj?.message || '';
        if (errName === 'AbortError' || !navigator.onLine) {
          await updateRec({
            status: 'paused',
            speedMBps: 0,
            etaSeconds: 0,
            errorMessage: !navigator.onLine ? 'Red desconectada: descarga pausada conservando progreso.' : undefined,
          });
        } else {
          await updateRec({
            status: 'error',
            speedMBps: 0,
            etaSeconds: 0,
            errorMessage: errMsg || 'Error inesperado durante la descarga del modelo GGUF.',
          });
        }
      }
    },
    [showToast]
  );

  const pauseGgufDownload = useCallback((modelId: string) => {
    const ctrl = activeGgufAbortRef.current[modelId];
    if (ctrl) ctrl.abort();
  }, []);

  // Initial load from IndexedDB + AI/GGUF catalogs + Network Auto-Pause/Auto-Resume + Co-op Client
  useEffect(() => {
    Promise.all([
      loadSaveState(),
      loadUserProfile(),
      loadCustomLibrary(),
      loadDownloadedPacks(),
      loadGgufDownloads(),
      loadFoundHiddenBoxes(),
      loadAllNpcChatHistories(),
      loadLegoRooms(),
    ]).then(async ([saved, prof, lib, packs, ggufs, foundBoxes, chatHistories, rooms]) => {
      const mergedBoxes = Array.from(new Set([...(saved.foundHiddenBoxes || []), ...foundBoxes]));
      setSaveState({ ...saved, foundHiddenBoxes: mergedBoxes });
      setProfile(prof);
      setCustomLibrary(lib);
      setInstalledPacks(packs);
      setLegoRooms(rooms || []);
      const recMap: Record<string, GgufDownloadRecord> = {};
      ggufs.forEach((g) => {
        recMap[g.id] = g.status === 'downloading' ? { ...g, status: 'paused' } : g;
      });
      setGgufDownloads(recMap);
      const histMap: Record<string, NpcChatHistoryRecord> = {};
      chatHistories.forEach((h) => {
        histMap[h.npcId] = h;
      });
      npcChatsRef.current = histMap;

      try {
        await Promise.race([
          preloadAllGameAssets(prof.graphicsQuality || 'medium', (pct, detail) => {
            setPreloadProgress(pct);
            setPreloadDetail(detail);
          }),
          new Promise<void>((resolve) => {
            window.setTimeout(resolve, 9000);
          }),
        ]);
      } catch {
        // Fallback smoothly if WebGL/canvas cache warms partially
      }
      setPreloadProgress(100);
      setPreloadDetail('Escena 3D de Hong Kong lista');
      setReady(true);
    });

    if (window.location.protocol !== 'file:') {
      fetch('/api/ai/providers')
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.providers)) setAiProviders(d.providers);
        })
        .catch(() => undefined);

      fetch('/api/gguf/models')
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.models)) setGgufModels(d.models);
        })
        .catch(() => undefined);
    }

    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const onOnline = () => {
      setIsOnline(true);
      // Auto-resume any paused GGUF downloads when connection returns
      Object.values(ggufRecordsRef.current).forEach((rec) => {
        if (rec.status === 'paused' && rec.downloadedBytes > 0 && rec.downloadedBytes < rec.totalBytes) {
          const foundModel = ggufModelsRef.current.find((m) => m.id === rec.id) || {
            id: rec.id,
            name: rec.name,
            quantization: 'GGUF',
            sizeBytes: rec.totalBytes,
            sizeLabel: `${(rec.totalBytes / 1e9).toFixed(2)} GB`,
            description: '',
          };
          startOrResumeGgufDownload(foundModel);
        }
      });
    };

    const onOffline = () => {
      setIsOnline(false);
      // Pause all active GGUF transfers immediately keeping byte offsets
      Object.keys(activeGgufAbortRef.current).forEach((id) => {
        activeGgufAbortRef.current[id]?.abort();
      });
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const client = new CoopClient({
      onRoomReady: ({ roomCode, peers, mode }) => {
        setCoopRoomCode(roomCode);
        setCoopMode(mode);
        setCoopPeers(peers);
        setCoopStatusNote(null);
        showToast(`Sala Co-op activa (${mode.toUpperCase()}): ${roomCode}`);
        setSaveState((prev) => {
          if (prev.completedMissionIds.includes('m_coop_friend')) return prev;
          const m = BASE_MISSIONS.find((x) => x.id === 'm_coop_friend');
          if (!m) return prev;
          const next = {
            ...prev,
            completedMissionIds: [...prev.completedMissionIds, 'm_coop_friend'],
            xp: prev.xp + m.xpReward,
            octopusBalance: prev.octopusBalance + m.hkdReward,
          };
          persistSaveState(next).catch(() => undefined);
          return next;
        });
      },
      onPeersUpdated: (peers) => setCoopPeers([...peers]),
      onChatReceived: (msg) => setCoopMessages((prev) => [...prev.slice(-59), msg]),
      onXpShared: (amount, fromName) => {
        setSaveState((prev) => {
          const next = {
            ...prev,
            xp: prev.xp + amount,
            coopXpEarned: (prev.coopXpEarned || 0) + amount,
          };
          persistSaveState(next).catch(() => undefined);
          return next;
        });
        showToast(`+${amount} XP compartido por ${fromName}`);
      },
      onGameEvent: (evt) => {
        setIncomingGameEvent(evt);
        if (evt.type === 'game:invite') {
          showToast(`${evt.senderName} te invita a jugar (${evt.gameId})`);
          setGamesModalOpen(true);
        }
      },
      onDisconnected: (reason) => {
        setCoopRoomCode(null);
        setCoopMode(null);
        setCoopPeers([]);
        setCoopStatusNote(reason || null);
      },
      onError: (msg) => {
        setCoopStatusNote(msg);
        showToast(msg);
      },
    });
    coopClientRef.current = client;

    // Store ?coop=CODE invitation URL to auto-join cleanly once world/profile are ready
    const inviteCode =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('coop')?.trim().toUpperCase() : null;
    if (inviteCode) {
      pendingCoopInviteRef.current = inviteCode;
    }

    // 5-minute automatic persistence of all NPC chat histories
    const chatAutoSaveId = window.setInterval(() => {
      Object.values(npcChatsRef.current).forEach((rec) => {
        saveNpcChatHistory(rec).catch(() => undefined);
      });
    }, 5 * 60 * 1000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(chatAutoSaveId);
      client.disconnect();
      soundEngine.dispose();
    };
  }, []);

  useEffect(() => {
    if (!ready || !pendingCoopInviteRef.current || !coopClientRef.current) return;
    const code = pendingCoopInviteRef.current;
    pendingCoopInviteRef.current = null;
    const p = profileRef.current;
    coopClientRef.current.joinWifiRoom(
      code,
      {
        name: p.displayName || 'Viajero VICO',
        x: saveState.playerPos.x,
        y: saveState.playerPos.y,
        z: saveState.playerPos.z,
        yaw: saveState.playerYaw,
        zone: saveState.currentZone,
        shirtColor: p.shirtColor,
        hairColor: p.hairColor,
        skinColor: p.skinColor,
        pantsColor: p.pantsColor,
        shoeColor: p.shoeColor,
      },
      true
    );
    setCoopModalOpen(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('coop');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore if history API is restricted
    }
  }, [ready, saveState.playerPos.x, saveState.playerPos.y, saveState.playerPos.z, saveState.playerYaw, saveState.currentZone]);

  useEffect(() => {
    const prevKind = prevVehicleKindRef.current;
    const curKind = hud.inVehicleKind;
    if (prevKind === 'tesla' && !curKind) {
      setTeslaMenuAfterExit(true);
      setTeslaMenuHidden(false);
    } else if (curKind === 'tesla') {
      setTeslaMenuAfterExit(false);
      setTeslaMenuHidden(false);
    } else if (curKind && curKind !== 'tesla') {
      setTeslaMenuAfterExit(false);
    }
    if (!curKind) {
      setVehicleCleanHud(false);
    }
    prevVehicleKindRef.current = curKind;
  }, [hud.inVehicleKind]);

  useEffect(() => {
    if (!coopRoomCode) return;
    const id = window.setInterval(() => {
      const t = worldRef.current?.getPlayerTransform();
      if (t) coopClientRef.current?.sendMove(t);
    }, 140);
    return () => window.clearInterval(id);
  }, [coopRoomCode, coopMode]);

  useEffect(() => {
    soundEngine.setConfig({
      musicEnabled: profile.musicEnabled,
      musicVolume: profile.musicVolume,
      sfxVolume: profile.sfxVolume,
      trackIndex: saveState.activeTrackIndex,
    });
  }, [profile.musicEnabled, profile.musicVolume, profile.sfxVolume, saveState.activeTrackIndex]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSaveState((prev) => ({
        ...prev,
        gameTimeHours: (prev.gameTimeHours + 0.015) % 24,
      }));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const unlockAudio = () => {
    soundEngine.unlockAndStart();
  };

  const copy = APP_I18N[profile.interfaceLang] || APP_I18N.es;

  const recordNpcExchange = useCallback(
    (npcId: string, npcName: string, playerText: string, phrase: DialoguePhrase) => {
      const prev = npcChatsRef.current[npcId] || {
        npcId,
        npcName,
        savedAt: Date.now(),
        messages: [],
      };
      const now = Date.now();
      const nextMessages = [
        ...prev.messages,
        { role: 'user' as const, text: playerText, timestamp: now },
        { role: 'npc' as const, text: phrase.cantoneseTrad, phrase, timestamp: now + 1 },
      ].slice(-60);
      const nextRecord: NpcChatHistoryRecord = {
        npcId,
        npcName,
        savedAt: now,
        messages: nextMessages,
      };
      npcChatsRef.current[npcId] = nextRecord;
      saveNpcChatHistory(nextRecord).catch(() => undefined);
      saveKnowledgeEntry(npcId, playerText, phrase).catch(() => undefined);
    },
    []
  );

  const handleCompleteMission = useCallback(
    (missionId: string) => {
      setSaveState((prev) => {
        if (prev.completedMissionIds.includes(missionId)) return prev;
        const mission = BASE_MISSIONS.find((m) => m.id === missionId);
        if (!mission) return prev;
        soundEngine.playMissionComplete();
        showToast(`Misión completada: ${mission.titleEs} (+${mission.xpReward} XP)`);
        const next: SaveStateRecord = {
          ...prev,
          completedMissionIds: [...prev.completedMissionIds, missionId],
          xp: prev.xp + mission.xpReward,
          octopusBalance: prev.octopusBalance + mission.hkdReward,
        };
        persistSaveState(next).catch(() => undefined);
        return next;
      });
    },
    [showToast]
  );

  const handleCompleteStoryStep = useCallback(
    (stepId: string, xpReward: number) => {
      setSaveState((prev) => {
        const current = prev.completedStoryStepIds || [];
        if (current.includes(stepId)) return prev;
        soundEngine.playMissionComplete();
        showToast(`Paso de historia completado (+${xpReward} XP)`);
        const next: SaveStateRecord = {
          ...prev,
          completedStoryStepIds: [...current, stepId],
          xp: prev.xp + xpReward,
        };
        persistSaveState(next).catch(() => undefined);
        return next;
      });
    },
    [showToast]
  );

  const handleReviewVocab = useCallback(
    (vocabId: string, remembered: boolean) => {
      setSaveState((prev) => {
        const nextNotebook = prev.vocabNotebook.map((v) =>
          v.id === vocabId ? scheduleVocabReview(v, remembered) : v
        );
        const xpGain = remembered ? 10 : 2;
        if (remembered) soundEngine.playSoftTone(820);
        const next: SaveStateRecord = {
          ...prev,
          xp: prev.xp + xpGain,
          vocabNotebook: nextNotebook,
        };
        persistSaveState(next).catch(() => undefined);
        return next;
      });
    },
    []
  );

  const handleRecordToneDrill = useCallback(
    (passed: boolean) => {
      if (!passed) return;
      setSaveState((prev) => {
        const nextDrills = (prev.toneDrillsCompleted || 0) + 1;
        const currentSteps = prev.completedStoryStepIds || [];
        const unlockStory = nextDrills >= 3 && !currentSteps.includes('st_3_tone_practice');
        soundEngine.playSoftTone(880);
        const next: SaveStateRecord = {
          ...prev,
          toneDrillsCompleted: nextDrills,
          xp: prev.xp + 20 + (unlockStory ? 140 : 0),
          completedStoryStepIds: unlockStory ? [...currentSteps, 'st_3_tone_practice'] : currentSteps,
        };
        persistSaveState(next).catch(() => undefined);
        if (unlockStory) {
          showToast('¡3 prácticas tonales completadas! Paso de Historia desbloqueado (+140 XP)');
        }
        return next;
      });
    },
    [showToast]
  );

  useEffect(() => {
    if (!ready) return;
    if (hud.zone === 'hong-kong-island') {
      handleCompleteStoryStep('st_2_central_wheel', 130);
    } else if (hud.landmark.includes('HKMoA') || hud.landmark.includes('Cultural')) {
      handleCompleteStoryStep('st_2_hkcc_hkmoa', 90);
    } else if (hud.landmark.includes('Bruce Lee') || hud.landmark.includes('K11')) {
      handleCompleteStoryStep('st_2_k11_bruce', 110);
    } else if (hud.landmark.includes('Star Ferry') || hud.landmark.includes('Reloj')) {
      handleCompleteStoryStep('st_1_clock_ferry', 110);
    }
  }, [ready, hud.zone, hud.landmark, handleCompleteStoryStep]);

  const handleSaveGameNow = async () => {
    unlockAudio();
    const t = worldRef.current?.getPlayerTransform();
    const next: SaveStateRecord = {
      ...saveState,
      playerPos: t ? { x: t.x, y: t.y, z: t.z } : saveState.playerPos,
      playerYaw: t ? t.yaw : saveState.playerYaw,
      currentZone: t ? t.zone : saveState.currentZone,
      updatedAt: Date.now(),
    };
    setSaveState(next);
    await persistSaveState(next);
    await persistUserProfile(profile);
    soundEngine.playSoftTone(740);
    showToast(copy.savedToast);
  };

  const handleSafeReload = async (): Promise<void> => {
    try {
      const t = worldRef.current?.getPlayerTransform();
      const next: SaveStateRecord = {
        ...saveState,
        playerPos: t ? { x: t.x, y: t.y, z: t.z } : saveState.playerPos,
        playerYaw: t ? t.yaw : saveState.playerYaw,
        currentZone: t ? t.zone : saveState.currentZone,
        updatedAt: Date.now(),
      };
      await Promise.race([
        Promise.all([persistSaveState(next), persistUserProfile(profile)]),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 1200);
        }),
      ]);
    } catch {
      // Reload even if storage is locked
    }
    window.location.reload();
  };

  const cycleMenuDock = (): void => {
    soundEngine.playFfxvCursor();
    const nextDock: 'bottom' | 'left' | 'right' =
      menuDockMode === 'bottom' ? 'left' : menuDockMode === 'left' ? 'right' : 'bottom';
    setDockCollapsed(false);
    handleUpdateProfile({ ...profile, hudDockMode: nextDock });
    showToast(
      nextDock === 'bottom'
        ? 'Menú anclado abajo'
        : nextDock === 'left'
        ? 'Menú anclado a la izquierda'
        : 'Menú anclado a la derecha'
    );
  };

  const handleExportBackup = async () => {
    const payload = await exportFullBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vico-playground-hk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup .json exportado');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const restored = await importFullBackup(parsed);
      setSaveState(restored.save_state);
      setProfile(restored.user_profile);
      setCustomLibrary(restored.custom_library);
      setInstalledPacks(restored.downloaded_packs);
      const restoredRooms = restored.lego_rooms || [];
      setLegoRooms(restoredRooms);
      worldRef.current?.syncLegoRooms(restoredRooms);
      worldRef.current?.teleportToLandmark(
        restored.save_state.playerPos.x,
        restored.save_state.playerPos.y,
        restored.save_state.playerPos.z,
        restored.save_state.playerYaw
      );
      showToast('Backup importado correctamente');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error al importar JSON');
    }
  };

  const handleDownloadHtml5 = async () => {
    if (window.location.protocol === 'file:') {
      showToast('Ya estás ejecutando el juego en modo HTML5 autónomo.');
      return;
    }
    try {
      const resp = await fetch('/api/export-html5');
      if (!resp.ok) throw new Error('Error al empaquetar HTML5 PWA');
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'VICO_PLAYGROUND_HK_HTML5_PWA.zip';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Descargado ZIP PWA con index.html, sw.js, manifest.json e icon.png');
    } catch {
      showToast('No se pudo generar el paquete HTML5 + PWA en este momento.');
    }
  };

  const handleUpdateProfile = (next: UserProfileRecord) => {
    setProfile(next);
    persistUserProfile(next).catch(() => undefined);
  };

  const handleAddFriend = useCallback(
    (npc: { npcId: string; npcName: string; occupation: string; landmark?: string }) => {
      setSaveState((prev) => {
        const current = prev.friendsBook || [];
        if (current.some((f) => f.npcId === npc.npcId)) {
          showToast(`${npc.npcName.split('·')[0].trim()} ya está en tu Agenda de Amigos`);
          return prev;
        }
        soundEngine.playSoftTone(840);
        const next: SaveStateRecord = {
          ...prev,
          friendsBook: [
            {
              npcId: npc.npcId,
              name: npc.npcName,
              occupation: npc.occupation,
              landmark: npc.landmark || 'Tsim Sha Tsui',
              addedAt: Date.now(),
            },
            ...current,
          ],
        };
        persistSaveState(next).catch(() => undefined);
        showToast(`👥 Añadido a tu Agenda: ${npc.npcName.split('·')[0].trim()}`);
        return next;
      });
    },
    [showToast]
  );

  const handleRemoveFriend = useCallback(
    (npcId: string) => {
      setSaveState((prev) => {
        const next: SaveStateRecord = {
          ...prev,
          friendsBook: (prev.friendsBook || []).filter((f) => f.npcId !== npcId),
        };
        persistSaveState(next).catch(() => undefined);
        return next;
      });
      showToast('Contacto eliminado de tu Agenda');
    },
    [showToast]
  );

  const handleTeleportToNpc = useCallback(
    (npcId: string) => {
      const ok = worldRef.current?.teleportToNpc(npcId);
      if (ok) {
        soundEngine.playSoftTone(760);
        const f = (saveState.friendsBook || []).find((x) => x.npcId === npcId);
        showToast(`📍 Yendo donde ${f ? f.name.split('·')[0].trim() : 'tu amigo/a'}`);
      } else {
        showToast('No se pudo localizar al personaje en el mapa');
      }
    },
    [saveState.friendsBook, showToast]
  );

  const handleSaveVocab = (entry: Omit<VocabEntry, 'id' | 'savedAt'>) => {
    setSaveState((prev) => {
      if (prev.vocabNotebook.some((v) => v.word === entry.word)) {
        showToast(`"${entry.word}" ya está en tu libreta`);
        return prev;
      }
      const next: SaveStateRecord = {
        ...prev,
        xp: prev.xp + 15,
        vocabNotebook: [
          {
            ...entry,
            id: `voc_${Date.now()}`,
            savedAt: Date.now(),
          },
          ...prev.vocabNotebook,
        ],
      };
      persistSaveState(next).catch(() => undefined);
      showToast(`Guardado en libreta: ${entry.word} (+15 XP)`);
      return next;
    });
  };

  const handleOctopusPay = (amount: number, reason: string): boolean => {
    if (saveState.octopusBalance < amount) {
      showToast('Saldo insuficiente en Octopus. Recarga en el 7-Eleven.');
      return false;
    }
    soundEngine.playOctopusDoot();
    setSaveState((prev) => {
      const next = { ...prev, octopusBalance: Number((prev.octopusBalance - amount).toFixed(1)) };
      persistSaveState(next).catch(() => undefined);
      return next;
    });
    showToast(`Octopus -HK$${amount.toFixed(1)} · ${reason}`);
    return true;
  };

  const handleOctopusTopUp = (amount: number, buyCard = false) => {
    soundEngine.playOctopusDoot();
    setSaveState((prev) => {
      const next = {
        ...prev,
        hasOctopusCard: prev.hasOctopusCard || buyCard,
        octopusBalance: Number((prev.octopusBalance + amount).toFixed(1)),
      };
      persistSaveState(next).catch(() => undefined);
      return next;
    });
    handleCompleteStoryStep('st_1_octopus', 75);
    showToast(`Octopus recargada +HK$${amount}`);
  };

  const handleDimSumDishOrdered = useCallback(
    (dish: DimSumDishSpec) => {
      unlockAudio();
      if (!handleOctopusPay(dish.priceHkd, `${dish.nameZh} · ${dish.restaurantName}`)) return;
      speakText(dish.orderPhraseZh, 'zh-HK');
      handleSaveVocab({
        word: dish.nameZh,
        jyutping: dish.jyutping,
        meaningEs: dish.nameEs,
        meaningEn: dish.nameEn,
        cefrLevel: 'A1',
      });
      handleCompleteMission('m_ask_dimsum');
      handleCompleteStoryStep('st_1_dimsum', 95);
      showToast(`🍜 ${dish.orderPhraseZh} (${dish.orderPhraseJyutping}) · ${dish.nameEs}`);
    },
    [handleCompleteMission, handleCompleteStoryStep, showToast]
  );

  const handleSelectTaxiDestination = useCallback(
    (vehicleId: string, dest: TaxiDestinationOption) => {
      unlockAudio();
      if (!handleOctopusPay(dest.fareHkd, `Taxi a ${dest.nameZh}`)) return;
      setActiveModal(null);
      worldRef.current?.driveTaxiToDestination(vehicleId, dest);
      speakText(`唔該，去${dest.nameZh}`, 'zh-HK');
      handleCompleteStoryStep('st_3_taxi_ride', 120);
      showToast(`🚕 Rumbo a ${dest.nameEs} (${dest.streetLabel})`);
    },
    [handleCompleteStoryStep, showToast]
  );

  const handleAddSandboxToGame = async (spec: SandboxAssetSpec) => {
    await saveCustomAsset(spec);
    setCustomLibrary((prev) => [spec, ...prev.filter((i) => i.id !== spec.id)]);

    if (spec.category === 'clothing' || (spec.category === 'prop' && spec.anchor === 'rightHand')) {
      if (spec.anchor === 'rightHand') {
        handleUpdateProfile({ ...profile, equippedHandPropId: spec.id });
      } else {
        const nextIds = Array.from(new Set([...profile.equippedClothingIds, spec.id]));
        handleUpdateProfile({ ...profile, equippedClothingIds: nextIds });
      }
      handleCompleteMission('m_sandbox_wear');
      showToast(`"${spec.name}" equipado en tu avatar`);
    } else {
      worldRef.current?.spawnSandboxAssetInStreet(spec);
      showToast(`"${spec.name}" generado frente a ti en Hong Kong`);
    }
    setActiveModal(null);
  };

  const handleSaveSandboxToLibrary = async (spec: SandboxAssetSpec) => {
    await saveCustomAsset(spec);
    setCustomLibrary((prev) => [spec, ...prev.filter((i) => i.id !== spec.id)]);
    soundEngine.playSoftTone(780);
    showToast(`"${spec.name}" guardado en tu Biblioteca Personal`);
  };

  const handleDownloadPack = async (packId: string) => {
    try {
      const resp = await fetch(`/api/packs/${packId}`);
      if (!resp.ok) throw new Error('Error descargando paquete');
      const data = await resp.json();
      const record: DownloadedPackRecord = {
        id: data.id,
        name: data.name,
        version: data.version,
        sizeKb: data.sizeKb,
        installedAt: Date.now(),
        data,
      };
      await saveDownloadedPack(record);
      setInstalledPacks((prev) => [...prev.filter((p) => p.id !== record.id), record]);

      if (Array.isArray(data.extraLibraryItems)) {
        for (const rawItem of data.extraLibraryItems) {
          const itemSpec: SandboxAssetSpec = {
            ...rawItem,
            id: `dlc_${packId}_${rawItem.subtype}`,
            createdAt: Date.now(),
          };
          await saveCustomAsset(itemSpec);
          setCustomLibrary((prev) => [itemSpec, ...prev.filter((i) => i.id !== itemSpec.id)]);
        }
      }
      soundEngine.playMissionComplete();
      showToast(`Instalado offline: ${record.name}`);
    } catch {
      showToast('No se pudo descargar el paquete sin conexión.');
    }
  };

  const handleRemovePack = async (packId: string) => {
    await removeDownloadedPack(packId);
    setInstalledPacks((prev) => prev.filter((p) => p.id !== packId));
    showToast('Paquete eliminado de IndexedDB');
  };

  const launchRealPhotoSequence = useCallback(() => {
    setCapturedPhotoUrl(null);
    setPhotoFocused(false);
    setPhotoModeActive(true);
    worldRef.current?.setPhotoSequencePose(true);
    window.setTimeout(() => setPhotoFocused(true), 650);
  }, []);

  const executeContextAction = useCallback(
    (action: ContextActionType | null) => {
      unlockAudio();
      if (!action) return;
      switch (action.type) {
        case 'talk':
          setActiveModal({ type: 'chat', npc: action.npc });
          break;
        case 'photo_event':
          launchRealPhotoSequence();
          break;
        case 'star_plaque':
          setActiveModal({ type: 'star_plaque', plaque: action.plaque });
          break;
        case 'drive': {
          if (action.isBusOrMinibus) {
            const seats = worldRef.current?.getVehicleSeats(action.vehicleId) || [];
            if (seats.length > 0) {
              setActiveModal({
                type: 'bus_seat',
                vehicleId: action.vehicleId,
                vehicleName: action.vehicleName,
                seats,
              });
              break;
            }
          }
          worldRef.current?.toggleDriveVehicle(action.vehicleId);
          showToast(`Subiste a: ${action.vehicleName}`);
          break;
        }
        case 'exit_vehicle':
          worldRef.current?.toggleDriveVehicle();
          break;
        case 'noria_board': {
          const riding = worldRef.current?.toggleRideNoria();
          if (riding) {
            soundEngine.playMissionComplete();
            showToast(`🎟️ Pase Gold VIP: ¡Subiste directo sin esperar a las ${action.queueCount} personas de la fila!`);
          }
          break;
        }
        case 'noria_exit':
          worldRef.current?.toggleRideNoria();
          showToast('Bajaste de la Hong Kong Observation Wheel');
          break;
        case 'operate_crane':
          worldRef.current?.toggleOperateCrane(action.craneId);
          showToast('Controlando Grúa Torre de Hong Kong');
          break;
        case 'exit_crane':
          worldRef.current?.toggleOperateCrane();
          break;
        case 'shop_7eleven':
          setActiveModal({ type: '7eleven' });
          break;
        case 'ticket_machine':
          setActiveModal({ type: 'ticket_machine' });
          break;
        case 'turnstile':
          handleOctopusPay(5.5, 'Torniquete MTR');
          break;
        case 'mtr_board':
          setActiveModal({ type: 'mtr_transit', station: action.station });
          break;
        case 'star_ferry_board':
          setActiveModal({ type: 'star_ferry' });
          break;
        case 'elevator':
          soundEngine.playElevatorDing();
          setActiveModal({ type: 'elevator', elevator: action.elevator });
          break;
        case 'tourist_info':
          setActiveModal({ type: 'tourist_info' });
          break;
        case 'inspect_object':
          setActiveModal({ type: 'object_info', obj: action.obj });
          break;
        case 'board_games':
          setGamesModalOpen(true);
          break;
        case 'dimsum_table': {
          const fallbackSpec = DIM_SUM_MENU[0];
          const targetDish: DimSumDishSpec = action.dish || {
            id: `dish_${fallbackSpec.key}`,
            restaurantId: action.restaurantId,
            restaurantName: action.restaurantName,
            nameZh: fallbackSpec.nameZh,
            jyutping: fallbackSpec.jyutping,
            nameEs: fallbackSpec.nameEs,
            nameEn: fallbackSpec.nameEn,
            priceHkd: fallbackSpec.priceHkd,
            orderPhraseZh: fallbackSpec.orderPhraseZh,
            orderPhraseJyutping: fallbackSpec.orderPhraseJyutping,
            x: 0,
            y: 0,
            z: 0,
          };
          handleDimSumDishOrdered(targetDish);
          break;
        }
        case 'coop_peer':
          setCoopModalOpen(true);
          break;
        case 'hidden_box': {
          const box = HIDDEN_BOXES_LIST.find((b) => b.id === action.box.id) || action.box;
          setSaveState((prev) => {
            const existing = prev.foundHiddenBoxes || [];
            if (existing.includes(box.id)) {
              showToast(`Ya abriste este cofre (${box.nameEs})`);
              return prev;
            }
            soundEngine.playMissionComplete();
            saveFoundHiddenBox(box.id).catch(() => undefined);
            const nextBoxes = [...existing, box.id];
            const updatedVocab =
              box.vocabWord && !prev.vocabNotebook.some((v) => v.word === box.vocabWord)
                ? [
                    {
                      id: `voc_box_${Date.now()}`,
                      word: box.vocabWord,
                      jyutping: box.vocabJyutping || '',
                      meaningEs: box.vocabMeaningEs || box.nameEs,
                      meaningEn: box.vocabMeaningEn || box.nameEn,
                      savedAt: Date.now(),
                    },
                    ...prev.vocabNotebook,
                  ]
                : prev.vocabNotebook;
            const next: SaveStateRecord = {
              ...prev,
              foundHiddenBoxes: nextBoxes,
              xp: prev.xp + box.xpReward,
              octopusBalance: prev.octopusBalance + box.hkdReward,
              vocabNotebook: updatedVocab,
            };
            persistSaveState(next).catch(() => undefined);
            showToast(
              `¡Caja ${nextBoxes.length}/${HIDDEN_BOXES_LIST.length} abierta! +${box.xpReward} XP · +HK$${box.hkdReward}`
            );
            if (nextBoxes.length >= 3) {
              window.setTimeout(() => handleCompleteMission('m_hidden_boxes'), 250);
            }
            return next;
          });
          break;
        }
      }
    },
    [saveState.octopusBalance, launchRealPhotoSequence, handleCompleteMission, showToast]
  );

  const actionButtonLabel = (action: ContextActionType | null): string | null => {
    if (!action) return null;
    switch (action.type) {
      case 'talk':
        return `${copy.talk} (${action.npc.name.split('·')[0].trim()})`;
      case 'photo_event':
        return copy.takePhoto;
      case 'star_plaque':
        return `ZOOM · ${action.plaque.celebrityZh.split('·')[0].trim()}`;
      case 'drive':
        return `${copy.drive} · ${action.vehicleName}`;
      case 'exit_vehicle':
        return copy.exitVehicle;
      case 'noria_board':
        return `Subir Noria (Gold VIP · Fila: ${action.queueCount})`;
      case 'noria_exit':
        return 'Bajar de la Noria';
      case 'operate_crane':
        return 'Operar Grúa Torre';
      case 'exit_crane':
        return 'Salir de la Grúa';
      case 'shop_7eleven':
        return copy.shop711;
      case 'ticket_machine':
        return copy.ticketMachine;
      case 'turnstile':
        return copy.turnstile;
      case 'mtr_board':
        return copy.boardMtr;
      case 'star_ferry_board':
        return copy.boardFerry;
      case 'elevator':
        return `${copy.elevator} · ${action.elevator.buildingName}`;
      case 'tourist_info':
        return copy.touristInfo;
      case 'inspect_object':
        return `Ver ${action.obj.nameZh}`;
      case 'board_games':
        return copy.playGamesPavilion;
      case 'dimsum_table':
        return action.dish
          ? `Pedir ${action.dish.nameZh} (HK$${action.dish.priceHkd})`
          : `Pedir Dim Sum en ${action.restaurantName}`;
      case 'hidden_box':
        return `${copy.openMysteryBox} (${action.box.nameEs})`;
      case 'coop_peer':
        return `${copy.talkCoopFriend} (${action.peer.name})`;
    }
  };

  const toggleDayNight = () => {
    unlockAudio();
    setSaveState((prev) => {
      const isCurrentlyNight = prev.gameTimeHours >= 18.5 || prev.gameTimeHours < 6;
      return { ...prev, gameTimeHours: isCurrentlyNight ? 14.5 : 21.0 };
    });
  };

  const toggleRain = () => {
    unlockAudio();
    setSaveState((prev) => ({ ...prev, isRaining: !prev.isRaining }));
  };

  const toggleCamera = () => {
    unlockAudio();
    setSaveState((prev) => ({
      ...prev,
      cameraMode: prev.cameraMode === 'third' ? 'first' : prev.cameraMode === 'first' ? 'drone' : 'third',
    }));
  };

  const hh = Math.floor(saveState.gameTimeHours) % 24;
  const mm = Math.floor((saveState.gameTimeHours % 1) * 60);
  const clockStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const isNightNow = saveState.gameTimeHours >= 18.5 || saveState.gameTimeHours < 6;
  const ctxLabel = actionButtonLabel(hud.nearbyAction);

  if (!ready) {
    return (
      <div className="w-full h-full bg-[#070b14] flex items-center justify-center p-6 text-slate-100">
        <div className="w-full max-w-md rounded-2xl bg-[#0b101b] border border-slate-700/70 p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-bold tracking-tight text-amber-400">VICO PLAYGROUND HK</p>
              <p className="text-xs text-slate-400 mt-0.5">Kowloon · Victoria Harbour · Central · The Peak</p>
            </div>
            <span className="font-mono-num text-sm font-bold text-cyan-300">{preloadProgress}%</span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700/60">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-cyan-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${Math.max(4, preloadProgress)}%` }}
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400 shrink-0" />
            <span className="truncate">{preloadDetail}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0f17]" onPointerDown={unlockAudio}>
      {/* 1. FULL-VIEWPORT 3D WORLD */}
      <WorldViewport
        ref={worldRef}
        initialPos={saveState.playerPos}
        initialYaw={saveState.playerYaw}
        cameraMode={saveState.cameraMode}
        gameTimeHours={saveState.gameTimeHours}
        isRaining={saveState.isRaining}
        fireworksManualActive={fireworksManual}
        menuPaused={Boolean(activeModal) || coopModalOpen || gamesModalOpen || legoModalOpen}
        profile={profile}
        customLibrary={customLibrary}
        installedPacks={installedPacks}
        legoRooms={legoRooms}
        activeMusicTrackName={
          AMBIENT_TRACKS[saveState.activeTrackIndex % AMBIENT_TRACKS.length]?.title || 'Victoria Harbour Breeze'
        }
        onCycleMusicTrack={() => {
          unlockAudio();
          setSaveState((prev) => {
            const nextIdx = (prev.activeTrackIndex + 1) % AMBIENT_TRACKS.length;
            const track = AMBIENT_TRACKS[nextIdx];
            showToast(`🎵 ${track.title} · ${track.subtitle}`);
            const next = { ...prev, activeTrackIndex: nextIdx };
            persistSaveState(next).catch(() => undefined);
            return next;
          });
        }}
        coopPeers={coopPeers}
        foundHiddenBoxes={saveState.foundHiddenBoxes || []}
        virtualInputRef={virtualInputRef}
        onHudUpdate={setHud}
        onTriggerContextAction={() => executeContextAction(hud.nearbyAction)}
        onToggleCamera={toggleCamera}
        onOpenTaxiMenu={(vehicleId) => setActiveModal({ type: 'taxi_dest', vehicleId })}
        onDimSumDishOrdered={handleDimSumDishOrdered}
        onInteriorLoadingChange={setInteriorLoading}
      />

      <ZoneLoadingOverlay visible={interiorLoading} zoneLabel={hud.landmark || 'Escenario Interior PBR'} />

      {/* 1B. LUMINOUS '?' OBJECT MARKERS OVER HONG KONG WORLD OBJECTS */}
      {!activeModal && !coopModalOpen && !gamesModalOpen && !legoModalOpen && !photoModeActive && !isVehicleCleanMode && hud.objectMarkers.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {hud.objectMarkers.map((m) => (
            <button
              key={m.obj.id}
              type="button"
              onClick={() => setActiveModal({ type: 'object_info', obj: m.obj })}
              style={{ transform: `translate3d(${m.screenX}px, ${m.screenY}px, 0) translate(-50%, -100%)` }}
              title={`${m.obj.nameZh} · ${m.obj.nameEs}`}
              className="pointer-events-auto absolute top-0 left-0 w-7 h-7 rounded-full bg-amber-500/90 border-2 border-white shadow-[0_0_16px_rgba(245,158,11,0.95)] flex items-center justify-center text-xs font-extrabold text-slate-950 animate-pulse cursor-pointer"
            >
              ❔
            </button>
          ))}
        </div>
      )}

      {/* 2. PLAYSTATION HOME FLOATING SPEECH BUBBLES & LOCAL VOICE BUBBLES */}
      {!activeModal && !coopModalOpen && !gamesModalOpen && !legoModalOpen && !photoModeActive && !isVehicleCleanMode && (
        <SpeechBubbleOverlay
          bubbles={hud.speechBubbles}
          miniVoiceBubbles={hud.miniVoiceBubbles}
          playerBubble={hud.playerBubble}
          interfaceLang={profile.interfaceLang}
          subtitles={profile.subtitles}
          localVoicesEnabled={profile.localVoicesEnabled}
          isRaining={saveState.isRaining}
          gameTimeHours={saveState.gameTimeHours}
          networkMode={profile.networkMode}
          isOnline={isOnline}
          apiFusionEnabled={profile.apiFusionEnabled}
          preferredProvider={profile.preferredAiProvider}
          installedPacks={installedPacks}
          onSaveVocab={handleSaveVocab}
          onSelectNpcToTalk={(npcId) => {
            const match =
              hud.speechBubbles.find((b) => b.npcId === npcId) ||
              hud.miniVoiceBubbles.find((b) => b.npcId === npcId);
            if (match) {
              setActiveModal({
                type: 'chat',
                npc: {
                  id: match.npcId,
                  name: match.npcName,
                  occupation: match.occupation,
                  personality: 'Local de Hong Kong',
                  archetype: 'elder',
                  landmark: hud.landmark,
                  worldX: 0,
                  worldY: 0,
                  worldZ: 0,
                },
              });
            }
          }}
          onNpcPhraseUpdated={(npcId, phrase) => {
            worldRef.current?.refreshNpcBubblePhrase(npcId, phrase);
          }}
          onRecordNpcExchange={recordNpcExchange}
          onSendCoopChat={(text) => {
            coopClientRef.current?.sendChat('Jugador HK', text, profile.interfaceLang);
            worldRef.current?.showPlayerBubble(text);
          }}
          onStartPhotoSequence={launchRealPhotoSequence}
          onStartEscort={(npcId, venueId, venueName) => {
            worldRef.current?.startCompanionEscort(npcId, venueId);
            showToast(`Caminando juntos hacia ${venueName}. ¡Escribe en su globo para charlar!`);
          }}
          onPlayerSpeak={(text) => {
            worldRef.current?.showPlayerBubble(text);
          }}
          friendNpcIds={new Set((saveState.friendsBook || []).map((f) => f.npcId))}
          onAddFriend={(npc) => handleAddFriend({ ...npc, landmark: hud.landmark })}
        />
      )}

      {/* 3. TOP MINIMALIST HUD BAR */}
      {!isVehicleCleanMode && (
      <header className="pointer-events-none fixed top-0 inset-x-0 z-20 p-2.5 sm:p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#0b101b]/90 border border-slate-700/60 shadow-lg">
          <span className="font-display font-bold text-sm tracking-tight text-amber-400 whitespace-nowrap">
            VICO PLAYGROUND HK
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold text-amber-300">
            {getCefrProgress(saveState.xp).current.level}
          </span>
          <span className="hidden md:inline text-xs text-slate-400">·</span>
          <span className="hidden md:inline text-xs text-slate-200 truncate max-w-[210px]">
            {hud.landmark}
          </span>
          {(hud.rushHourCount || 0) >= 12 && (
            <span className="hidden lg:inline px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[10px] font-semibold text-sky-200 whitespace-nowrap">
              Hora Punta · {hud.rushHourCount}
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleDayNight}
            title={copy.dayNight}
            className="px-2.5 py-1.5 rounded-xl bg-[#0b101b]/90 hover:bg-slate-800 border border-slate-700/60 text-xs font-medium text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {isNightNow ? <Moon className="w-3.5 h-3.5 text-sky-300" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
            <span className="font-mono-num">{clockStr}</span>
          </button>

          {/* 1,000,000,000 HKD Octopus Wallet */}
          <div className="px-2.5 py-1.5 rounded-xl bg-[#0b101b]/90 border border-slate-700/60 text-xs font-mono-num text-amber-300 flex items-center gap-1.5 whitespace-nowrap">
            <CreditCard className="w-3.5 h-3.5" />
            <span>HK${saveState.octopusBalance.toLocaleString('en-US', { maximumFractionDigits: 1 })}</span>
          </div>

          <button
            type="button"
            onClick={() =>
              handleUpdateProfile({
                ...profile,
                networkMode: profile.networkMode === 'auto' ? 'offline' : 'auto',
              })
            }
            className="px-2.5 py-1.5 rounded-xl bg-[#0b101b]/90 hover:bg-slate-800 border border-slate-700/60 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Cambiar Modo Offline / Online Automático"
          >
            {isOnline && profile.networkMode === 'auto' ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline text-emerald-300">{copy.onlineAuto}</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden md:inline text-amber-300">{copy.offlineMode}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveGameNow}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copy.save}</span>
          </button>

          <button
            type="button"
            onClick={handleSafeReload}
            title="Guardar y recargar si se traba"
            className="p-1.5 rounded-xl bg-[#0b101b]/90 hover:bg-slate-800 border border-[#d0ae66]/45 text-[#f6e2ad] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playFfxvCursor();
              setBydPanelOpen(true);
            }}
            title="Concesionario BYD & Misiones 4 Respuestas"
            className="px-2.5 py-1.5 rounded-xl bg-[#0b101b]/90 hover:bg-slate-800 border border-[#d0ae66]/55 text-[10px] font-bold text-[#f6e2ad] cursor-pointer whitespace-nowrap"
          >
            BYD · 4R
          </button>

          <PWAInstallButton />
        </div>
      </header>
      )}

      <BydAndMissionPanel
        open={bydPanelOpen}
        onClose={() => setBydPanelOpen(false)}
        onSelectBydVehicle={(variant: BydModelVariant) => {
          const mapIds: Record<BydModelVariant, string> = {
            yangwang_u9: 'byd_yangwang_u9_bay',
            yangwang_u8: 'byd_yangwang_u8_bay',
            seal: 'byd_seal_bay',
            han: 'byd_han_bay',
            tang: 'byd_tang_bay',
            atto3: 'byd_atto3_bay',
            dolphin: 'byd_dolphin_bay',
          };
          const vid = mapIds[variant];
          worldRef.current?.toggleDriveVehicle(vid);
          showToast(`Conduciendo BYD ${variant.toUpperCase()} (Vuelo + Pasajeros)`);
        }}
        onTeleportToLandmark={(x, y, z, yaw, label) => {
          setInteriorLoading(true);
          window.setTimeout(() => {
            worldRef.current?.teleportToLandmark(x, y, z, yaw);
            showToast(`Zona cargada: ${label}`);
            setInteriorLoading(false);
          }, 520);
        }}
        onCompleteChoice={(opt, missionTitle) => {
          soundEngine.playMissionComplete();
          setSaveState((prev) => ({
            ...prev,
            xp: prev.xp + opt.xpBonus,
            octopusBalance: prev.octopusBalance + opt.hkdBonus,
          }));
          showToast(`${missionTitle}: +${opt.xpBonus} XP · +HK$${opt.hkdBonus}`);
        }}
      />

      {/* 3B. CRANE OPERATION HUD */}
      {hud.operatingCrane && !activeModal && !isVehicleCleanMode && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2.5 rounded-2xl bg-slate-950/92 border border-amber-400/60 shadow-2xl flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-amber-300 mr-1">Grúa Torre:</span>
          <button
            type="button"
            onClick={() => worldRef.current?.nudgeCrane(0.25, 0, 0)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Girar Izq
          </button>
          <button
            type="button"
            onClick={() => worldRef.current?.nudgeCrane(-0.25, 0, 0)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" /> Girar Der
          </button>
          <button
            type="button"
            onClick={() => worldRef.current?.nudgeCrane(0, 1.4, 0)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
          >
            Carro +
          </button>
          <button
            type="button"
            onClick={() => worldRef.current?.nudgeCrane(0, -1.4, 0)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
          >
            Carro -
          </button>
          <button
            type="button"
            onClick={() => worldRef.current?.nudgeCrane(0, 0, -1.5)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" /> Subir Gancho
          </button>
          <button
            type="button"
            onClick={() => worldRef.current?.nudgeCrane(0, 0, 1.5)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" /> Bajar Gancho
          </button>
        </div>
      )}

      {/* 3C. COMPANION DATE / ESCORT WALK BANNER */}
      {hud.companionEscort && !activeModal && !isVehicleCleanMode && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-2xl bg-slate-950/92 border border-rose-400/60 shadow-2xl flex items-center gap-2.5 text-xs">
          <HeartHandshake className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="text-slate-100">
            {hud.companionEscort.arrived ? (
              <>
                Llegaste con <strong>{hud.companionEscort.npcName.split('·')[0]}</strong> a{' '}
                <strong className="text-amber-300">{hud.companionEscort.venueName}</strong>
              </>
            ) : (
              <>
                Yendo con <strong>{hud.companionEscort.npcName.split('·')[0]}</strong> a{' '}
                <strong className="text-amber-300">{hud.companionEscort.venueName}</strong> ({hud.companionEscort.distanceRemaining}m) · Escribe en su globo
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => worldRef.current?.stopCompanionEscort()}
            className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold cursor-pointer"
          >
            Finalizar
          </button>
        </div>
      )}

      {/* 3D. VEHICLE DASHBOARD SPEEDOMETER, HORN & TESLA 5-COLOR LED / BTTF CONTROLS (kept outside 1st-person windshield FOV; hideable & dockable L/R) */}
      {(() => {
        const isTeslaContext = hud.inVehicleKind === 'tesla' || (!hud.inVehicleName && teslaMenuAfterExit);
        if ((!hud.inVehicleName && !teslaMenuAfterExit) || activeModal || legoModalOpen || photoModeActive) {
          return null;
        }
        const topOffsetClass = isVehicleCleanMode ? 'top-2.5' : 'top-14 sm:top-16';
        if (isTeslaContext && teslaMenuHidden) {
          const restorePosClass =
            teslaMenuDock === 'left'
              ? `left-3 ${topOffsetClass}`
              : teslaMenuDock === 'right'
              ? `right-3 ${topOffsetClass}`
              : `${topOffsetClass} left-1/2 -translate-x-1/2`;
          return (
            <div className={`fixed ${restorePosClass} z-20 flex items-center gap-1.5`}>
              {hud.inVehicleName && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playFfxvCursor();
                    setQuickMenuOpen(false);
                    setLangMenuOpen(false);
                    setVehicleCleanHud((v) => !v);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isVehicleCleanMode
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-950/92 border-sky-400/55 text-sky-200 hover:text-white'
                  }`}
                  title={isVehicleCleanMode ? 'Mostrar todos los menús' : 'Ocultar todos los menús'}
                >
                  {isVehicleCleanMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{isVehicleCleanMode ? 'Mostrar menús' : 'Ocultar menús'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setTeslaMenuHidden(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-950/92 border border-sky-400/55 text-xs font-semibold text-cyan-200 hover:text-white shadow-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title="Mostrar menú Tesla"
              >
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                <span>Menú Tesla</span>
              </button>
            </div>
          );
        }

        const isVerticalDock = isTeslaContext && teslaMenuDock !== 'bottom';
        const containerClass = isVerticalDock
          ? teslaMenuDock === 'left'
            ? `left-3 ${topOffsetClass} px-2.5 py-2 rounded-2xl bg-slate-950/90 border border-sky-400/50 flex-col items-stretch w-44 max-h-[55vh] overflow-y-auto`
            : `right-3 ${topOffsetClass} px-2.5 py-2 rounded-2xl bg-slate-950/90 border border-sky-400/50 flex-col items-stretch w-44 max-h-[55vh] overflow-y-auto`
          : `${topOffsetClass} left-1/2 -translate-x-1/2 px-2.5 py-1.5 rounded-xl bg-slate-950/90 border border-sky-400/50 flex-row flex-wrap items-center justify-center max-w-[96vw]`;

        return (
          <div className={`fixed z-20 flex gap-2 text-xs shadow-xl ${containerClass}`}>
            {hud.inVehicleName && (
              <div className={`flex items-center gap-2 ${isVerticalDock ? 'flex-wrap justify-between' : 'flex-wrap'}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono-num text-sm sm:text-base font-bold text-amber-300 leading-none">{hud.vehicleSpeedKmh} km/h</p>
                    {hud.teslaFlying && (
                      <span className="font-mono-num text-[11px] font-semibold text-cyan-300">
                        ALT {hud.teslaAltitude ?? 0}m
                      </span>
                    )}
                  </div>
                  {saveState.cameraMode !== 'first' && (
                    <p className="text-[10px] text-slate-400 mt-0.5">{hud.inVehicleName}</p>
                  )}
                  {hud.inVehicleSeatLabel && (
                    <p className="text-[10px] text-emerald-300 mt-0.5">{hud.inVehicleSeatLabel}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextTier = worldRef.current?.cycleVehicleSpeedTier();
                      if (nextTier) {
                        showToast(`⚡ Velocidad ${nextTier}/3 activada`);
                      }
                    }}
                    className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      (hud.vehicleSpeedTier ?? 2) === 3
                        ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                        : (hud.vehicleSpeedTier ?? 2) === 1
                        ? 'bg-slate-800 border-slate-600 text-slate-300'
                        : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                    }`}
                    title="Cambiar entre 3 velocidades [G]"
                  >
                    <Gauge className="w-3.5 h-3.5" /> Vel {hud.vehicleSpeedTier ?? 2}/3
                  </button>
                  <button
                    type="button"
                    onClick={() => worldRef.current?.honkVehicleHorn()}
                    className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> [H]
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playFfxvCursor();
                      setQuickMenuOpen(false);
                      setLangMenuOpen(false);
                      setVehicleCleanHud((v) => !v);
                    }}
                    className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      isVehicleCleanMode
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-800 hover:bg-slate-700 border-sky-400/45 text-sky-200'
                    }`}
                    title={isVehicleCleanMode ? 'Mostrar todos los menús' : 'Ocultar todos los menús excepto HUD de vehículo y controles'}
                  >
                    {isVehicleCleanMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{isVehicleCleanMode ? 'Menús' : 'Solo Conducir'}</span>
                  </button>
                </div>
              </div>
            )}

            {hud.inVehicleKind === 'bus' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const vId = hud.inVehicleId;
                    if (!vId) return;
                    const seats = worldRef.current?.getVehicleSeats(vId) || [];
                    if (seats.length > 0) {
                      setActiveModal({
                        type: 'bus_seat',
                        vehicleId: vId,
                        vehicleName: hud.inVehicleName || 'Bus HK',
                        seats,
                      });
                    }
                  }}
                  className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-200 font-semibold cursor-pointer"
                >
                  Cambiar Asiento / Conducir
                </button>
              </div>
            )}

            {isTeslaContext && (
              <div
                className={`flex gap-1.5 ${
                  isVerticalDock
                    ? 'flex-col items-stretch w-full pt-1 border-t border-slate-800/90'
                    : 'flex-wrap items-center justify-center'
                }`}
              >
                {/* Tesla Dock & Hide Bar (always available inside and right after exiting Tesla) */}
                <div className="flex items-center justify-between gap-1">
                  {!hud.inVehicleName && (
                    <span className="text-[10px] font-bold text-cyan-300 truncate">⚡ Tesla BTTF</span>
                  )}
                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() =>
                        setTeslaMenuDock((prev) => (prev === 'bottom' ? 'left' : prev === 'left' ? 'right' : 'bottom'))
                      }
                      className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                      title="Anclar verticalmente a la izquierda / derecha / abajo"
                    >
                      {teslaMenuDock === 'right' ? <PanelRight className="w-3 h-3 text-cyan-300" /> : <PanelLeft className="w-3 h-3 text-cyan-300" />}
                      <span>{teslaMenuDock === 'bottom' ? 'Izq/Der' : teslaMenuDock === 'left' ? 'Izq' : 'Der'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeslaMenuHidden(true)}
                      className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                      title="Ocultar menú Tesla"
                    >
                      <EyeOff className="w-3 h-3" />
                      <span>Ocultar</span>
                    </button>
                    {!hud.inVehicleName && (
                      <button
                        type="button"
                        onClick={() => setTeslaMenuAfterExit(false)}
                        className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 cursor-pointer"
                        title="Cerrar panel post-salida"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {!hud.inVehicleName && (
                  <button
                    type="button"
                    onClick={() => worldRef.current?.boardTesla()}
                    className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Subir al Tesla</span>
                  </button>
                )}

                {hud.inVehicleName && saveState.cameraMode === 'first' && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextView = worldRef.current?.toggleTeslaCamView();
                      if (nextView) {
                        showToast(nextView === 'cabin' ? 'Vista Cabina Completa (GPS + Avatar)' : 'Vista Frontal Tablero');
                      }
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-400/45 text-sky-200 font-semibold cursor-pointer"
                  >
                    {hud.teslaCamView === 'dash' ? 'Cabina Amplia' : 'Zoom GPS'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const res = worldRef.current?.toggleTeslaLed();
                    if (res) {
                      showToast(res.on ? `💡 LED Tesla: ${res.colorName}` : 'LED interior apagado');
                    }
                  }}
                  style={
                    hud.teslaLedOn && hud.teslaLedColorHex
                      ? { backgroundColor: hud.teslaLedColorHex, borderColor: hud.teslaLedColorHex, color: '#020617' }
                      : undefined
                  }
                  className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                    hud.teslaLedOn
                      ? 'shadow-[0_0_12px_rgba(168,85,247,0.45)]'
                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-200 border-slate-600'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">LED · {hud.teslaLedOn ? hud.teslaLedColorName || 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => worldRef.current?.cycleTeslaMusic()}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-emerald-200 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5 shrink-0" />
                  <span className="max-w-[110px] truncate">
                    {AMBIENT_TRACKS[saveState.activeTrackIndex % AMBIENT_TRACKS.length]?.title || 'Música'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const flying = worldRef.current?.toggleTeslaFly();
                    showToast(flying ? '🚀 Modo Volador BTTF activado (Subir / Bajar hasta las nubes)' : 'Aterrizando Tesla');
                  }}
                  className={`px-2 py-1 rounded-lg border font-semibold flex items-center gap-1 cursor-pointer ${
                    hud.teslaFlying
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.55)]'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-slate-600'
                  }`}
                >
                  <Rocket className="w-3.5 h-3.5 shrink-0" />
                  <span>{hud.teslaFlying ? 'Volar ON' : 'Volar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const active = worldRef.current?.toggleTeslaNitro();
                    showToast(active ? '🔥 Óxido Nítrico NOS ∞ desplegado' : 'NOS desactivado');
                  }}
                  className={`px-2 py-1 rounded-lg border font-bold flex items-center gap-1 cursor-pointer ${
                    hud.teslaNitroActive
                      ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.85)]'
                      : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-cyan-500/50'
                  }`}
                  title="Propulsor de Óxido Nítrico Infinito en Salpicadero [N]"
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>{hud.teslaNitroActive ? 'NOS ∞ ON' : 'NOS ∞ [N]'}</span>
                </button>

                {hud.inVehicleName && hud.teslaFlying && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => {
                        virtualInputRef.current.jumpRequested = true;
                      }}
                      onPointerUp={() => {
                        virtualInputRef.current.jumpRequested = false;
                      }}
                      onPointerLeave={() => {
                        virtualInputRef.current.jumpRequested = false;
                      }}
                      className="flex-1 px-2 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-1 cursor-pointer select-none touch-none"
                    >
                      <ArrowUp className="w-3.5 h-3.5" /> Subir
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => {
                        virtualInputRef.current.descendRequested = true;
                      }}
                      onPointerUp={() => {
                        virtualInputRef.current.descendRequested = false;
                      }}
                      onPointerLeave={() => {
                        virtualInputRef.current.descendRequested = false;
                      }}
                      className="flex-1 px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center justify-center gap-1 cursor-pointer select-none touch-none"
                    >
                      <ArrowDown className="w-3.5 h-3.5" /> Bajar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3E. CANTONESE SITUATIONAL MINI QUIZ POP-UP — FINAL FANTASY XV STYLE */}
      {quizOverlayVisible && cantoneseQuiz && !isVehicleCleanMode && (
        <div
          className={`fixed bottom-20 ${
            menuDockMode === 'right' ? 'left-4' : 'right-4'
          } z-30 ffxv-panel ffxv-enter w-[356px] max-w-[calc(100vw-24px)] max-h-[64vh] overflow-y-auto p-3.5 text-xs text-slate-100 space-y-2.5`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="ffxv-diamond" aria-hidden="true" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-ffxv font-bold text-[#f6e2ad] truncate">
                    {cantoneseQuiz.round.speakerName}
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#8ec8ff] shrink-0">
                    {answeredQuizCount}/{CANTONESE_QUIZ_500.length}
                  </span>
                  {quizStreak >= 2 && (
                    <>
                      <span className="text-slate-500" aria-hidden="true">·</span>
                      <span className="font-mono-num font-bold text-emerald-300 shrink-0">
                        x{quizStreak}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 truncate">{cantoneseQuiz.round.venueName}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  speakText(cantoneseQuiz.round.questionZh, 'zh-HK');
                }}
                title="Escuchar pregunta en cantonés"
                className="p-1.5 border border-[#5eb8ff]/45 bg-[#122036]/90 hover:bg-[#1a2e4d] text-[#8ec8ff] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playFfxvCursor();
                  setCantoneseQuiz(null);
                }}
                title="Cerrar"
                className="p-1.5 border border-[#d0ae66]/35 bg-slate-900/90 hover:bg-slate-800 text-[#f6e2ad] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="ffxv-gold-rule" />

          {/* Subtle XP progress hairline */}
          <div className="h-[2px] w-full bg-slate-800/90 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#c8a258] via-[#f6e2ad] to-[#5eb8ff] transition-transform duration-300 origin-left"
              style={{
                transform: `scaleX(${Math.min(1, Math.max(0.03, (saveState.xp % 200) / 200))})`,
              }}
            />
          </div>

          <div className="border border-[#d0ae66]/30 bg-gradient-to-br from-[#0e1524]/90 to-[#090d16]/90 p-2.5 space-y-1">
            <p className="text-sm font-bold text-[#f6e2ad] leading-snug">{cantoneseQuiz.round.questionZh}</p>
            <p className="text-[11px] font-medium text-[#8ec8ff] leading-snug">{cantoneseQuiz.round.questionJyutping}</p>
            <p className="text-[11px] text-slate-200 leading-snug">{cantoneseQuiz.round.questionEn}</p>
            <p className="text-[11px] text-slate-400 leading-snug">{cantoneseQuiz.round.questionEs}</p>
          </div>

          <div className="space-y-1.5">
            {cantoneseQuiz.round.options.map((opt, idx) => {
              const answered = cantoneseQuiz.selectedIdx !== null;
              const isSelected = cantoneseQuiz.selectedIdx === idx;
              const isFocused = quizFocusIdx === idx;
              let stateClass = '';
              if (answered) {
                if (opt.isCorrect) {
                  stateClass = 'ffxv-choice-correct text-emerald-100';
                } else if (isSelected) {
                  stateClass = 'ffxv-choice-wrong text-rose-100';
                } else {
                  stateClass = 'opacity-55';
                }
              }
              return (
                <button
                  key={`${cantoneseQuiz.round.id}_${idx}`}
                  type="button"
                  onMouseEnter={() => setQuizFocusIdx(idx)}
                  onClick={() => handleSelectQuizOption(idx)}
                  className={`ffxv-choice w-full text-left px-2.5 py-2 cursor-pointer flex items-start justify-between gap-2 ${stateClass}`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <span
                      className={`ffxv-diamond mt-1.5 transition-opacity ${
                        isFocused || (answered && opt.isCorrect) ? 'opacity-100' : 'opacity-25'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold leading-snug">
                        <span className="font-mono-num text-[#e8cb82] mr-1.5">{idx + 1}.</span>
                        {opt.zh}
                      </p>
                      <p className="text-[10px] text-[#8ec8ff]/90 leading-snug">{opt.jyutping}</p>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {opt.en} · <span className="text-slate-400">{opt.es}</span>
                      </p>
                    </div>
                  </div>
                  <Volume2 className="w-3.5 h-3.5 text-[#5eb8ff] shrink-0 mt-0.5" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-0.5 gap-2">
            <span className="text-[10px] font-mono-num text-slate-400">
              {cantoneseQuiz.selectedIdx !== null ? 'Enter: Siguiente' : 'Teclas 1–4'}
            </span>
            {cantoneseQuiz.selectedIdx !== null && (
              <button
                type="button"
                onClick={handleNextQuizQuestion}
                className="ffxv-action-btn px-3 py-1.5 font-bold text-[11px] cursor-pointer whitespace-nowrap"
              >
                Siguiente pregunta
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3F. AGE OF EMPIRES TAP-TO-WALK & DRONE FREE-FLY HINTS */}
      {saveState.cameraMode === 'drone' && !activeModal && !photoModeActive && !isVehicleCleanMode && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-slate-950/88 border border-cyan-400/45 text-[11px] text-cyan-200 flex items-center gap-1.5 whitespace-nowrap max-w-[95vw] overflow-hidden">
          <Camera className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="truncate">
            Dron Libre 360°: WASD mover · Arrastrar mirar arriba/abajo/360° · [Espacio]/[C] subir/bajar · [Shift] rápido · [V] volver al avatar
          </span>
        </div>
      )}
      {profile.controlMode === 'tap_to_walk' && saveState.cameraMode !== 'drone' && !activeModal && !hud.inVehicleName && !hud.operatingCrane && !hud.companionEscort && !isVehicleCleanMode && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-slate-950/85 border border-amber-400/40 text-[11px] text-amber-200 flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5 text-amber-400" />
          <span>Modo Mapa AoE: Toca el suelo para caminar · Arrastra para girar cámara</span>
        </div>
      )}

      {/* 4. CUSTOMIZABLE VIRTUAL TOUCH JOYSTICKS (Kept visible in vehicle clean mode so movement/camera stay accessible) */}
      {!activeModal && !photoModeActive && profile.controlMode !== 'tap_to_walk' && (
        <TouchControls
          virtualInputRef={virtualInputRef}
          visible={showTouchControls && (isVehicleCleanMode || !(Boolean(hud.inVehicleKind) && saveState.cameraMode === 'first'))}
          layout={profile.touchLayout}
          editMode={touchEditMode}
          actionLabel={ctxLabel}
          onTriggerAction={() => executeContextAction(hud.nearbyAction)}
          onUpdateLayout={(nextLayout) => handleUpdateProfile({ ...profile, touchLayout: nextLayout })}
          onDoneEditing={() => setTouchEditMode(false)}
        />
      )}

      {/* 5. COLLAPSIBLE & SIDE-DOCKABLE MAIN CONTROL DOCK (BOTTOM / LEFT / RIGHT) */}
      {!isVehicleCleanMode && (
      <div
        className={
          menuDockMode === 'bottom'
            ? `fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ${
                dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
              }`
            : menuDockMode === 'left'
            ? `fixed top-1/2 -translate-y-1/2 left-2 z-20 flex items-center transition-transform duration-200 ${
                dockCollapsed ? '-translate-x-[calc(100%-32px)]' : 'translate-x-0'
              }`
            : `fixed top-1/2 -translate-y-1/2 right-2 z-20 flex flex-row-reverse items-center transition-transform duration-200 ${
                dockCollapsed ? 'translate-x-[calc(100%-32px)]' : 'translate-x-0'
              }`
        }
      >
        <div
          className={`flex items-center gap-1 ${
            menuDockMode === 'bottom'
              ? 'flex-row mb-0.5'
              : 'flex-col'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.playFfxvCursor();
              setDockCollapsed((v) => !v);
            }}
            title={dockCollapsed ? copy.showHud : copy.hideHud}
            className="px-2.5 py-1 bg-[#0b101b]/95 border border-[#d0ae66]/45 text-[10px] font-semibold text-[#f6e2ad] hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            {menuDockMode === 'bottom' && <span>{dockCollapsed ? copy.showHud : copy.hideHud}</span>}
          </button>
          <button
            type="button"
            onClick={cycleMenuDock}
            title="Mover menú: Abajo / Izquierda / Derecha"
            className="px-2 py-1 bg-[#0b101b]/95 border border-[#5eb8ff]/45 text-[10px] font-semibold text-[#8ec8ff] hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {menuDockMode === 'bottom' ? (
              <PanelBottom className="w-3 h-3" />
            ) : menuDockMode === 'left' ? (
              <PanelLeft className="w-3 h-3" />
            ) : (
              <PanelRight className="w-3 h-3" />
            )}
            {menuDockMode === 'bottom' && <span>Lateral</span>}
          </button>
        </div>

        <div
          className={`ffxv-panel relative flex gap-1.5 sm:gap-2 p-2 ${
            menuDockMode === 'bottom'
              ? 'flex-wrap items-center justify-center max-w-[95vw]'
              : 'flex-col items-stretch max-h-[78vh] overflow-y-auto w-[156px]'
          }`}
        >
          {ctxLabel && (
            <button
              type="button"
              onClick={() => executeContextAction(hud.nearbyAction)}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
            >
              <span>[E] {ctxLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleCamera}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-sky-400" />
            <span>
              {saveState.cameraMode === 'third'
                ? copy.cameraThird
                : saveState.cameraMode === 'first'
                ? copy.cameraFirst
                : copy.cameraDrone}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'missions' })}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {copy.missions} ({saveState.completedMissionIds.length}/{BASE_MISSIONS.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'profile', initialTab: 'sandbox' })}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <UserCog className="w-3.5 h-3.5 text-emerald-400" />
            <span>{copy.profile}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'friends' })}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-medium text-sky-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <BookUser className="w-3.5 h-3.5 text-sky-400" />
            <span>Amigos ({(saveState.friendsBook || []).length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'tourist_info' })}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            {copy.mapHk}
          </button>

          {lastStreetPos && (
            <button
              type="button"
              onClick={() => {
                worldRef.current?.teleportToLandmark(lastStreetPos.x, lastStreetPos.y, lastStreetPos.z, lastStreetPos.yaw);
                setLastStreetPos(null);
                showToast('De vuelta en la calle');
              }}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/70 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shadow-lg"
            >
              Volver a la calle
            </button>
          )}

          {/* COLLAPSIBLE QUICK MENU (CLIMATE, FIREWORKS, GAMES, LEGO, CO-OP, DOWNLOADS, GRAPHICS & CONTROLS) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setQuickMenuOpen((v) => !v);
                setLangMenuOpen(false);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                quickMenuOpen
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600/60 text-amber-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Menú Rápido</span>
            </button>

            {quickMenuOpen && (
              <div className="absolute bottom-12 right-0 w-72 rounded-2xl bg-[#0d1424] border border-slate-700 shadow-2xl p-2.5 space-y-2 z-40">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      toggleRain();
                      setQuickMenuOpen(false);
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      saveState.isRaining
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <CloudRain className="w-3.5 h-3.5" /> {copy.rain}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      const next = !fireworksManual;
                      setFireworksManual(next);
                      if (next) {
                        worldRef.current?.launchManualFireworks();
                        showToast('Fuegos artificiales activados sobre Victoria Harbour (20:00 HK)');
                      }
                      setQuickMenuOpen(false);
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      fireworksManual || hud.fireworksActive
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> {copy.fireworks}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGamesModalOpen(true);
                      setQuickMenuOpen(false);
                    }}
                    className="px-2.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-xs font-semibold text-amber-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Dices className="w-3.5 h-3.5" /> {copy.games}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLegoModalOpen(true);
                      setQuickMenuOpen(false);
                    }}
                    className="px-2.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/50 text-xs font-semibold text-indigo-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" /> Modo Lego
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCoopModalOpen(true);
                      setQuickMenuOpen(false);
                    }}
                    className="px-2.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" /> {coopRoomCode ? `${copy.coop} · ${coopRoomCode}` : copy.coop}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal({ type: 'downloads' });
                      setQuickMenuOpen(false);
                    }}
                    className="px-2.5 py-2 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 border border-sky-400/40 text-xs font-semibold text-sky-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> {copy.downloads}
                  </button>
                </div>

                {/* Quick Control Mode Switch (Joysticks vs Tap AoE) + Touch Toggle */}
                <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextMode = profile.controlMode === 'tap_to_walk' ? 'joystick' : 'tap_to_walk';
                      handleUpdateProfile({ ...profile, controlMode: nextMode });
                      showToast(
                        nextMode === 'tap_to_walk'
                          ? 'Modo Toques AoE activado'
                          : 'Joysticks / Teclado WASD activados'
                      );
                    }}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-amber-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <MousePointerClick className="w-3.5 h-3.5 text-amber-400" />
                    <span>{profile.controlMode === 'tap_to_walk' ? 'Control: Toques AoE' : 'Control: Joysticks'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playFfxvCursor();
                      setShowTouchControls(true);
                      setTouchEditMode(true);
                      setQuickMenuOpen(false);
                    }}
                    title="Editar posición, escala y opacidad del mando digital"
                    className="p-1.5 rounded-lg border bg-[#c8a258]/20 border-[#e8cb82]/60 text-[#f6e2ad] cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTouchControls((v) => !v)}
                    title="Mostrar/Ocultar Joysticks Táctiles"
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      showTouchControls
                        ? 'bg-sky-500/25 border-sky-400/50 text-sky-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <Gamepad2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Graphics Quality Switcher */}
                <div className="pt-1.5 border-t border-slate-800 space-y-1">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Calidad Gráfica</p>
                  <div className="grid grid-cols-3 gap-1">
                    {(['low', 'medium', 'ultra'] as GraphicsQuality[]).map((gq) => (
                      <button
                        key={gq}
                        type="button"
                        onClick={() => {
                          handleUpdateProfile({ ...profile, graphicsQuality: gq });
                          showToast(`Calidad gráfica: ${gq === 'low' ? 'Bajo' : gq === 'medium' ? 'Medio' : 'Ultra'}`);
                        }}
                        className={`py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          profile.graphicsQuality === gq
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        {gq === 'low' ? 'Bajo' : gq === 'medium' ? 'Medio' : 'Ultra'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* LANGUAGE GLOBE BUTTON (SPAIN / CHINA / USA FLAGS) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setLangMenuOpen((v) => !v);
                setQuickMenuOpen(false);
              }}
              title={copy.languageLabel}
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400/50 text-xs font-semibold text-sky-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-sky-400" />
              <span>
                {profile.interfaceLang === 'es' ? '🇪🇸 ES' : profile.interfaceLang === 'zh' ? '🇨🇳 中文' : '🇺🇸 EN'}
              </span>
            </button>

            {langMenuOpen && (
              <div className="absolute bottom-12 right-0 w-44 rounded-2xl bg-[#0d1424] border border-slate-700 shadow-2xl p-1.5 flex flex-col gap-1 z-40">
                {(
                  [
                    { lang: 'es' as InterfaceLang, flag: '🇪🇸', label: 'Español (España)' },
                    { lang: 'zh' as InterfaceLang, flag: '🇨🇳', label: '中文 (香港 / 中国)' },
                    { lang: 'en' as InterfaceLang, flag: '🇺🇸', label: 'English (USA)' },
                  ]
                ).map((item) => (
                  <button
                    key={item.lang}
                    type="button"
                    onClick={() => {
                      handleUpdateProfile({ ...profile, interfaceLang: item.lang });
                      setLangMenuOpen(false);
                      showToast(`${item.flag} ${item.label}`);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer text-left ${
                      profile.interfaceLang === item.lang
                        ? 'bg-amber-500 text-slate-950'
                        : 'hover:bg-slate-800 text-slate-100'
                    }`}
                  >
                    <span className="text-base leading-none">{item.flag}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* 6. REAL CAMERA ACTION SEQUENCE (Lens Focus, Eyes-on-Camera & Battery Indicator) */}
      {photoModeActive && (
        <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-5 sm:p-7">
          <div className="flex flex-wrap justify-between items-center gap-2 pointer-events-auto">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950/92 border border-amber-400/50 text-xs font-semibold text-amber-300">
              <Focus className={`w-4 h-4 ${photoFocused ? 'text-emerald-400' : 'text-amber-400 animate-spin'}`} />
              <span>
                {photoFocused
                  ? 'Enfoque Fijado · Ojos a Cámara (AF-LOCK)'
                  : 'Alzando cámara y enfocando lente...'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-xl bg-slate-950/92 border border-slate-700 text-xs font-mono text-emerald-300 flex items-center gap-1.5">
                <BatteryCharging className="w-4 h-4" />
                <span>BAT {saveState.cameraBattery}%</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhotoModeActive(false);
                  setCapturedPhotoUrl(null);
                  worldRef.current?.setPhotoSequencePose(false);
                }}
                className="p-2 rounded-xl bg-slate-950/92 border border-slate-700 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className={`mx-auto w-72 h-48 sm:w-[420px] sm:h-72 border-2 rounded-2xl relative transition-all duration-300 ${
              photoFocused ? 'border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.35)]' : 'border-dashed border-amber-400/80 scale-105'
            }`}
          >
            {!capturedPhotoUrl && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`w-16 h-16 rounded-full border-2 ${photoFocused ? 'border-emerald-400' : 'border-amber-400'}`} />
              </div>
            )}
            {capturedPhotoUrl && (
              <img
                src={capturedPhotoUrl}
                alt="Snapshot TST"
                className="w-full h-full object-cover rounded-2xl border-2 border-white"
              />
            )}
          </div>

          <div className="flex justify-center pointer-events-auto pb-4">
            {!capturedPhotoUrl ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCameraShutter();
                  const url = worldRef.current?.capturePhotoSnapshot() || null;
                  setCapturedPhotoUrl(url);
                  setSaveState((prev) => ({
                    ...prev,
                    cameraBattery: Math.max(12, prev.cameraBattery - 4),
                  }));
                  handleCompleteMission('m_photo_tourists');
                }}
                className="px-6 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-xl cursor-pointer"
              >
                <Aperture className="w-5 h-5" />
                <span>¡影相! Disparar Obturador</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPhotoModeActive(false);
                  setCapturedPhotoUrl(null);
                  worldRef.current?.setPhotoSequencePose(false);
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                ¡多謝晒! Guardar y Volver
              </button>
            )}
          </div>
        </div>
      )}

      {/* 7. MODALS */}
      <GameModals
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        saveState={saveState}
        profile={profile}
        customLibrary={customLibrary}
        installedPacks={installedPacks}
        legoRooms={legoRooms}
        ggufModels={ggufModels}
        ggufDownloads={ggufDownloads}
        aiProviders={aiProviders}
        isOnline={isOnline}
        onUpdateProfile={handleUpdateProfile}
        onUpdateSaveState={(updater) => setSaveState((prev) => updater(prev))}
        onCompleteMission={handleCompleteMission}
        onSaveVocab={handleSaveVocab}
        onReviewVocab={handleReviewVocab}
        onCompleteStoryStep={handleCompleteStoryStep}
        onRecordToneDrill={handleRecordToneDrill}
        onSelectTaxiDestination={handleSelectTaxiDestination}
        onSelectVehicleSeat={(vehicleId, seatId) => {
          if (hud.inVehicleName) {
            worldRef.current?.setVehicleSeat(seatId);
            showToast('Asiento actualizado');
          } else {
            worldRef.current?.toggleDriveVehicle(vehicleId, seatId);
            showToast(`Subiste al vehículo (${seatId === 'driver' ? 'Conduciendo' : 'Pasajero'})`);
          }
        }}
        onSaveGameNow={handleSaveGameNow}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onDownloadHtml5={handleDownloadHtml5}
        onAddSandboxToGame={handleAddSandboxToGame}
        onSaveSandboxToLibrary={handleSaveSandboxToLibrary}
        onDeleteLibraryItem={async (id) => {
          await removeCustomAsset(id);
          setCustomLibrary((prev) => prev.filter((i) => i.id !== id));
          showToast('Ítem eliminado de la biblioteca');
        }}
        onEquipToggle={(item) => {
          if (item.anchor === 'rightHand') {
            const nextProp = profile.equippedHandPropId === item.id ? null : item.id;
            handleUpdateProfile({ ...profile, equippedHandPropId: nextProp });
          } else {
            const exists = profile.equippedClothingIds.includes(item.id);
            const nextIds = exists
              ? profile.equippedClothingIds.filter((x) => x !== item.id)
              : [...profile.equippedClothingIds, item.id];
            handleUpdateProfile({ ...profile, equippedClothingIds: nextIds });
          }
          handleCompleteMission('m_sandbox_wear');
        }}
        onSpawnInStreet={(item) => {
          worldRef.current?.spawnSandboxAssetInStreet(item);
          setActiveModal(null);
          showToast(`"${item.name}" generado en la calle`);
        }}
        onDownloadPack={handleDownloadPack}
        onRemovePack={handleRemovePack}
        onStartOrResumeGguf={startOrResumeGgufDownload}
        onPauseGguf={pauseGgufDownload}
        onDeleteGguf={async (id) => {
          pauseGgufDownload(id);
          await removeGgufDownload(id);
          setGgufDownloads((prev) => {
            const copyMap = { ...prev };
            delete copyMap[id];
            return copyMap;
          });
          if (profile.activeLocalGgufId === id) {
            handleUpdateProfile({ ...profile, activeLocalGgufId: null });
          }
          showToast('Modelo GGUF eliminado');
        }}
        onSetElevatorFloor={(elevatorId, floor) => {
          soundEngine.playElevatorDing();
          worldRef.current?.setElevatorFloor(elevatorId, floor);
          showToast(`Ascensor en marcha hacia planta ${floor === 0 ? 'G' : `${floor}F / Azotea`}`);
        }}
        onTeleportLandmark={(x, y, z, yaw) => {
          const cur = worldRef.current?.getPlayerTransform();
          if (cur) {
            setLastStreetPos({ x: cur.x, y: cur.y, z: cur.z, yaw: cur.yaw });
          }
          worldRef.current?.teleportToLandmark(x, y, z, yaw);
        }}
        playerPos={worldRef.current?.getPlayerTransform() || saveState.playerPos}
        lastStreetPos={lastStreetPos}
        onReturnToStreet={() => {
          if (lastStreetPos) {
            worldRef.current?.teleportToLandmark(lastStreetPos.x, lastStreetPos.y, lastStreetPos.z, lastStreetPos.yaw);
            setLastStreetPos(null);
            showToast('De vuelta en la calle');
          }
        }}
        onNpcPhraseUpdated={(npcId, phrase) => {
          worldRef.current?.refreshNpcBubblePhrase(npcId, phrase);
        }}
        onOctopusPay={handleOctopusPay}
        onOctopusTopUp={handleOctopusTopUp}
        onEnterTouchEditMode={() => {
          setShowTouchControls(true);
          setTouchEditMode(true);
        }}
        onRecordNpcExchange={recordNpcExchange}
        onAddFriend={handleAddFriend}
        onRemoveFriend={handleRemoveFriend}
        onTeleportToNpc={handleTeleportToNpc}
      />

      {/* 7B. WI-FI & BLUETOOTH CO-OP MODAL */}
      <CoopModal
        open={coopModalOpen}
        lang={profile.interfaceLang}
        roomCode={coopRoomCode}
        connectionMode={coopMode}
        peers={coopPeers}
        messages={coopMessages}
        statusNote={coopStatusNote}
        onClose={() => setCoopModalOpen(false)}
        onCreateRoom={() => {
          const t = worldRef.current?.getPlayerTransform() || {
            x: saveState.playerPos.x,
            y: saveState.playerPos.y,
            z: saveState.playerPos.z,
            yaw: saveState.playerYaw,
            zone: saveState.currentZone,
          };
          coopClientRef.current?.createWifiRoom({
            name: profile.displayName || 'Viajero VICO',
            ...t,
            shirtColor: profile.shirtColor,
            hairColor: profile.hairColor,
            skinColor: profile.skinColor,
            pantsColor: profile.pantsColor,
            shoeColor: profile.shoeColor,
          });
        }}
        onJoinRoom={(code) => {
          const t = worldRef.current?.getPlayerTransform() || {
            x: saveState.playerPos.x,
            y: saveState.playerPos.y,
            z: saveState.playerPos.z,
            yaw: saveState.playerYaw,
            zone: saveState.currentZone,
          };
          coopClientRef.current?.joinWifiRoom(code, {
            name: profile.displayName || 'Viajero VICO',
            ...t,
            shirtColor: profile.shirtColor,
            hairColor: profile.hairColor,
            skinColor: profile.skinColor,
            pantsColor: profile.pantsColor,
            shoeColor: profile.shoeColor,
          });
        }}
        onPairBluetooth={async () => {
          const t = worldRef.current?.getPlayerTransform() || {
            x: saveState.playerPos.x,
            y: saveState.playerPos.y,
            z: saveState.playerPos.z,
            yaw: saveState.playerYaw,
            zone: saveState.currentZone,
          };
          const localName = profile.displayName || 'Viajero VICO';
          const res = await coopClientRef.current?.pairBluetoothPeer(localName, {
            name: localName,
            ...t,
            shirtColor: profile.shirtColor,
            hairColor: profile.hairColor,
            skinColor: profile.skinColor,
            pantsColor: profile.pantsColor,
            shoeColor: profile.shoeColor,
          });
          if (res && res.ok && res.roomCode) {
            showToast(`Bluetooth / Cercano listo: ${res.roomCode} (${res.deviceName})`);
          } else if (res && !res.ok && res.error) {
            setCoopStatusNote(res.error);
            showToast(res.error);
          }
        }}
        onDisconnect={() => {
          coopClientRef.current?.disconnect();
          setCoopRoomCode(null);
          setCoopMode(null);
          setCoopPeers([]);
        }}
        onSendChat={(text) => {
          coopClientRef.current?.sendChat(profile.displayName || 'Viajero VICO', text, profile.interfaceLang);
          setCoopMessages((prev) => [
            ...prev.slice(-59),
            {
              id: `local_${Date.now()}`,
              peerId: 'local',
              senderName: 'Tú',
              text,
              lang: profile.interfaceLang,
              timestamp: Date.now(),
            },
          ]);
          worldRef.current?.showPlayerBubble(text);
        }}
        onShareXp={() => {
          coopClientRef.current?.sendSharedXp(40, profile.displayName || 'Viajero VICO');
          showToast('¡+40 XP enviados a tu compañero!');
        }}
        onInviteGames={() => {
          coopClientRef.current?.sendGameMessage('game:invite', 'tictactoe_10', { invited: true }, profile.displayName || 'Viajero VICO');
          setCoopModalOpen(false);
          setGamesModalOpen(true);
        }}
      />

      {/* 7C. CULTURAL BOARD GAMES PAVILION + 5 HK MINIGAMES + 12 HIDDEN CHESTS TRACKER */}
      <BoardGamesModal
        open={gamesModalOpen}
        lang={profile.interfaceLang}
        foundHiddenBoxes={saveState.foundHiddenBoxes || []}
        boardGameWins={saveState.boardGameWins || 0}
        coopConnected={Boolean(coopRoomCode)}
        incomingGameEvent={incomingGameEvent}
        playerPos={worldRef.current?.getPlayerTransform() || saveState.playerPos}
        onSendCoopGameEvent={(type, gameId, payload) => {
          coopClientRef.current?.sendGameMessage(type, gameId, payload, profile.displayName || 'Viajero VICO');
        }}
        onWinReward={(gameId: BoardGameId, xp: number, hkd: number) => {
          soundEngine.playMissionComplete();
          setSaveState((prev) => {
            const wins = (prev.boardGameWins || 0) + 1;
            const next: SaveStateRecord = {
              ...prev,
              xp: prev.xp + xp,
              octopusBalance: prev.octopusBalance + hkd,
              boardGameWins: wins,
            };
            persistSaveState(next).catch(() => undefined);
            return next;
          });
          handleCompleteMission('m_board_games');
          showToast(`Victoria (${gameId}): +${xp} XP · +HK$${hkd}`);
        }}
        onTeleportToHint={(x, y, z) => {
          worldRef.current?.teleportToLandmark(x, y, z, 0);
          setGamesModalOpen(false);
          showToast('Teletransportado cerca de la zona del cofre secreto');
        }}
        onSaveGameNow={handleSaveGameNow}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onClose={() => setGamesModalOpen(false)}
      />

      {/* 7D. MODO LEGO SUITE & FLOOR BUILDER */}
      <LegoModeModal
        open={legoModalOpen}
        lang={profile.interfaceLang}
        savedRooms={legoRooms}
        npcsList={LEGO_INVITE_NPCS}
        onSaveRoom={async (room) => {
          await saveLegoRoom(room);
          setLegoRooms((prev) => {
            const next = [...prev.filter((r) => !(r.buildingId === room.buildingId && r.floor === room.floor)), room];
            worldRef.current?.syncLegoRooms(next);
            return next;
          });
          showToast(`🧱 Habitación guardada en ${room.buildingName} (${room.floorLabel})`);
        }}
        onVisitRoom={(room) => {
          const bSpec = LEGO_BUILDINGS.find((b) => b.id === room.buildingId);
          if (!bSpec) return;
          const floorStep = (bSpec.height - 2) / 5.5;
          const floorY =
            room.floor === 0 ? 0.05 : room.floor === 6 ? bSpec.height : Number((floorStep * room.floor).toFixed(1));
          worldRef.current?.setElevatorFloor(bSpec.elevatorId, room.floor);
          worldRef.current?.teleportToLandmark(bSpec.baseX, floorY, bSpec.baseZ, bSpec.bayViewYaw);
          setLegoModalOpen(false);
          showToast(`Ascendiendo a tu suite en ${bSpec.name} (${room.floorLabel})`);
        }}
        onInviteNpc={(npcId, room, activity) => {
          worldRef.current?.inviteNpcToLegoRoom(npcId, room, activity);
          setLegoModalOpen(false);
          showToast(`¡Invitación enviada! Ya están en ${room.buildingName} (${room.floorLabel})`);
        }}
        onClose={() => setLegoModalOpen(false)}
      />

      {/* 8. TOAST FEEDBACK */}
      {toastMsg && (
        <div
          className={`fixed ${
            hud.inVehicleName && !isVehicleCleanMode ? 'top-32' : isVehicleCleanMode ? 'top-20' : 'top-16'
          } left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900 border border-amber-400/60 text-xs font-semibold text-amber-200 shadow-2xl`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

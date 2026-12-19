import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Volume2,
  Bookmark,
  Send,
  CreditCard,
  Train,
  Ship,
  Download,
  CheckCircle2,
  Trash2,
  Save,
  FileDown,
  FileUp,
  Music,
  Sparkles,
  Shirt,
  Sliders,
  Database,
  MapPin,
  Cpu,
  Play,
  Pause,
  Star,
  HelpCircle,
  Move,
  Globe,
  Mic,
  Car,
  BookOpen,
  Award,
  AudioLines,
  RotateCcw,
  UserPlus,
  UserCheck,
  Users,
  Navigation,
} from 'lucide-react';
import {
  ActiveNpcProfile,
  AiProviderId,
  AiProviderStatus,
  BusSeatOption,
  ControlMode,
  DialoguePhrase,
  DownloadedPackRecord,
  ElevatorContextInfo,
  GgufDownloadRecord,
  GgufModelInfo,
  GraphicsQuality,
  InterfaceLang,
  LegoRoomSpec,
  NetworkMode,
  SandboxAssetSpec,
  SaveStateRecord,
  StarPlaqueInfo,
  TaxiDestinationOption,
  TouchControlsLayout,
  UserProfileRecord,
  VocabEntry,
  WorldObjectInfo,
} from '../game/types';
import { BASE_MISSIONS, getFluencyLevel } from '../game/missions';
import {
  CANTONESE_TONE_PAIRS,
  CEFR_CURRICULUM,
  STORY_CHAPTERS,
  TAXI_DESTINATIONS,
  evaluateToneSpeech,
  getCefrProgress,
  isVocabDue,
} from '../game/education/cantoneseCurriculum';
import { APP_I18N } from '../game/i18n';
import { AMBIENT_TRACKS, soundEngine } from '../game/audio/soundEngine';
import { speakText } from '../game/audio/ttsEngine';
import { useWalkieMic } from '../game/audio/useWalkieMic';
import { generateNpcReply } from '../game/dialogue/dialogueEngine';
import { CreativeSandbox } from './CreativeSandbox';
import { HolographicManual } from './HolographicManual';
import { DEFAULT_TOUCH_LAYOUT, loadNpcChatHistory, saveNpcChatHistory } from '../storage/indexedDb';
import {
  BUILDING_DIRECTORY,
  BUILDING_ZONES,
  BuildingCategory,
  BuildingZone,
  MAP_WORLD_BOUNDS,
} from '../game/zones/tsim-sha-tsui/buildingDirectory';

export type ActiveModalType =
  | null
  | { type: 'chat'; npc: ActiveNpcProfile }
  | { type: '7eleven' }
  | { type: 'ticket_machine' }
  | { type: 'mtr_transit'; station?: string }
  | { type: 'star_ferry' }
  | { type: 'taxi_dest'; vehicleId: string }
  | { type: 'bus_seat'; vehicleId: string; vehicleName: string; seats: BusSeatOption[] }
  | { type: 'elevator'; elevator: ElevatorContextInfo }
  | { type: 'tourist_info' }
  | { type: 'star_plaque'; plaque: StarPlaqueInfo }
  | { type: 'object_info'; obj: WorldObjectInfo }
  | { type: 'missions' }
  | { type: 'downloads' }
  | { type: 'friends' }
  | { type: 'profile'; initialTab?: 'sandbox' | 'wardrobe' | 'ai' | 'audio' | 'backup' };

interface GameModalsProps {
  modal: ActiveModalType;
  onClose: () => void;
  saveState: SaveStateRecord;
  profile: UserProfileRecord;
  customLibrary: SandboxAssetSpec[];
  installedPacks: DownloadedPackRecord[];
  legoRooms?: LegoRoomSpec[];
  ggufModels: GgufModelInfo[];
  ggufDownloads: Record<string, GgufDownloadRecord>;
  aiProviders: AiProviderStatus[];
  isOnline: boolean;
  onUpdateProfile: (next: UserProfileRecord) => void;
  onUpdateSaveState: (updater: (prev: SaveStateRecord) => SaveStateRecord) => void;
  onCompleteMission: (missionId: string) => void;
  onSaveVocab: (entry: Omit<VocabEntry, 'id' | 'savedAt'>) => void;
  onReviewVocab?: (vocabId: string, remembered: boolean) => void;
  onCompleteStoryStep?: (stepId: string, xpReward: number) => void;
  onRecordToneDrill?: (passed: boolean) => void;
  onSelectTaxiDestination?: (vehicleId: string, dest: TaxiDestinationOption) => void;
  onSelectVehicleSeat?: (vehicleId: string, seatId: string) => void;
  onSaveGameNow: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onDownloadHtml5: () => Promise<void>;
  onAddSandboxToGame: (spec: SandboxAssetSpec) => void;
  onSaveSandboxToLibrary: (spec: SandboxAssetSpec) => void;
  onDeleteLibraryItem: (id: string) => void;
  onEquipToggle: (item: SandboxAssetSpec) => void;
  onSpawnInStreet: (item: SandboxAssetSpec) => void;
  onDownloadPack: (packId: string) => Promise<void>;
  onRemovePack: (packId: string) => Promise<void>;
  onStartOrResumeGguf: (model: GgufModelInfo) => void;
  onPauseGguf: (modelId: string) => void;
  onDeleteGguf: (modelId: string) => void;
  onSetElevatorFloor: (elevatorId: string, floor: number) => void;
  onTeleportLandmark: (x: number, y: number, z: number, yaw?: number) => void;
  onNpcPhraseUpdated: (npcId: string, phrase: DialoguePhrase) => void;
  onOctopusPay: (amount: number, reason: string) => boolean;
  onOctopusTopUp: (amount: number, buyCard?: boolean) => void;
  onEnterTouchEditMode: () => void;
  onRecordNpcExchange?: (npcId: string, npcName: string, playerText: string, phrase: DialoguePhrase) => void;
  onAddFriend?: (npc: { npcId: string; npcName: string; occupation: string; landmark?: string }) => void;
  onRemoveFriend?: (npcId: string) => void;
  onTeleportToNpc?: (npcId: string) => void;
  playerPos?: { x: number; y: number; z: number; yaw?: number };
  lastStreetPos?: { x: number; y: number; z: number; yaw: number } | null;
  onReturnToStreet?: () => void;
}

const DLC_CATALOG = [
  {
    id: 'realism_hongkong_pack',
    title: 'Pack Realismo HK: Texturas Foto y Diálogos v2',
    desc: 'Texturas reales de TST, Bruce Lee, HKMoA, Star Ferry, Bus Verde EV, Taxi Joie, 7-Eleven y 20 diálogos bilingües.',
    size: '460 KB',
  },
  {
    id: 'cantonese_slang_pack',
    title: 'Pack de Diálogos Variados y Jerga Local',
    desc: 'Añade expresiones auténticas de Hong Kong (凍檸茶, 蝦餃, 唔該晒) para el motor offline.',
    size: '148 KB',
  },
  {
    id: 'hd_details_pack',
    title: 'Pack de Texturas HD y Detalles Ambientales',
    desc: 'Desbloquea neones adicionales bilingües y cartelería nocturna extra en Tsim Sha Tsui.',
    size: '220 KB',
  },
  {
    id: 'tst_npcs_props_pack',
    title: 'Pack de Nuevos NPCs y Objetos',
    desc: 'Incorpora al Chef Keung (Cha Chaan Teng), a Wing (Músico TST) y 2 ítems exclusivos al armario.',
    size: '185 KB',
  },
  {
    id: 'hk_transit_office_pack',
    title: 'Pack Tránsito KMB 8 Buses, Oficinas 1F–5F y Cargueros',
    desc: 'Añade frases cantonesas de la estación en U, pago Octopus en bus, hora punta de oficinas, sillas Dim Sum, portacontenedores y LED Tesla.',
    size: '310 KB',
  },
];

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export const GameModals: React.FC<GameModalsProps> = ({
  modal,
  onClose,
  saveState,
  profile,
  customLibrary,
  installedPacks,
  legoRooms = [],
  ggufModels,
  ggufDownloads,
  aiProviders,
  isOnline,
  onUpdateProfile,
  onUpdateSaveState,
  onCompleteMission,
  onSaveVocab,
  onReviewVocab,
  onCompleteStoryStep,
  onRecordToneDrill,
  onSelectTaxiDestination,
  onSelectVehicleSeat,
  onSaveGameNow,
  onExportBackup,
  onImportBackup,
  onDownloadHtml5,
  onAddSandboxToGame,
  onSaveSandboxToLibrary,
  onDeleteLibraryItem,
  onEquipToggle,
  onSpawnInStreet,
  onDownloadPack,
  onRemovePack,
  onStartOrResumeGguf,
  onPauseGguf,
  onDeleteGguf,
  onSetElevatorFloor,
  onTeleportLandmark,
  onNpcPhraseUpdated,
  onOctopusPay,
  onOctopusTopUp,
  onEnterTouchEditMode,
  onRecordNpcExchange,
  onAddFriend,
  onRemoveFriend,
  onTeleportToNpc,
  playerPos,
  lastStreetPos,
  onReturnToStreet,
}) => {
  const [profileTab, setProfileTab] = useState<'sandbox' | 'wardrobe' | 'ai' | 'audio' | 'backup'>('sandbox');
  const [missionsTab, setMissionsTab] = useState<'story' | 'cefr' | 'srs' | 'tones'>('story');
  const [srsRevealedId, setSrsRevealedId] = useState<string | null>(null);
  const [selectedToneId, setSelectedToneId] = useState<string>(CANTONESE_TONE_PAIRS[0].id);
  const [toneEvalResult, setToneEvalResult] = useState<{ matched: boolean; score: number; feedbackEs: string } | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'npc'; text: string; phrase?: DialoguePhrase }>>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [htmlExporting, setHtmlExporting] = useState(false);
  const [sevenTab, setSevenTab] = useState<'cashier' | 'coolers' | 'aisles'>('cashier');
  const [mtrStatus, setMtrStatus] = useState<string>('En estación: Tsim Sha Tsui (尖沙咀)');
  const [ferryStatus, setFerryStatus] = useState<string>('Muelle de Tsim Sha Tsui (天星碼頭)');
  const [mapZoneFilter, setMapZoneFilter] = useState<'Todos' | BuildingZone>('Todos');
  const [mapSearch, setMapSearch] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sendChatRef = useRef<(msg: string) => void>(() => undefined);
  const evaluateToneRef = useRef<(spoken: string) => void>(() => undefined);

  const t = APP_I18N[profile.interfaceLang] || APP_I18N.es;
  const walkie = useWalkieMic(profile.interfaceLang, (spoken) => {
    if (spoken.trim()) sendChatRef.current(spoken.trim());
  });
  const toneWalkie = useWalkieMic('zh', (spoken) => {
    if (spoken.trim()) evaluateToneRef.current(spoken.trim());
  });

  useEffect(() => {
    if (modal?.type === 'profile' && modal.initialTab) {
      setProfileTab(modal.initialTab);
    }
    if (modal?.type === 'chat') {
      setChatInput('');
      loadNpcChatHistory(modal.npc.id)
        .then((rec) => {
          if (rec && rec.messages.length > 0) {
            setChatHistory(
              rec.messages.map((m) => ({
                role: m.role,
                text: m.text,
                phrase: m.phrase,
              }))
            );
          } else {
            setChatHistory([]);
          }
        })
        .catch(() => setChatHistory([]));
    }
    if (modal?.type === 'mtr_transit') {
      setMtrStatus(
        modal.station === 'north-point'
          ? 'En estación: North Point (北角站 · Island Line)'
          : 'En estación: Tsim Sha Tsui (尖沙咀站 · Tsuen Wan Line)'
      );
    }
  }, [modal]);

  if (!modal) return null;

  const fluency = getFluencyLevel(saveState.xp);
  const cefrProgress = getCefrProgress(saveState.xp);
  const activeTonePair =
    CANTONESE_TONE_PAIRS.find((p) => p.id === selectedToneId) || CANTONESE_TONE_PAIRS[0];
  evaluateToneRef.current = (spoken: string) => {
    const res = evaluateToneSpeech(spoken, activeTonePair);
    setToneEvalResult(res);
    onRecordToneDrill?.(res.matched);
  };

  const sendChatMessage = async (msgText: string) => {
    if (modal.type !== 'chat' || !msgText.trim() || chatLoading) return;
    const userMsg = msgText.trim();
    setChatInput('');
    const nextHist = [...chatHistory, { role: 'user' as const, text: userMsg }];
    setChatHistory(nextHist);
    setChatLoading(true);

    if (/dim sum|點心|茶樓|cha chaan|comida|restaurante/i.test(userMsg)) {
      onCompleteMission('m_ask_dimsum');
    }

    const reply = await generateNpcReply({
      npc: modal.npc,
      playerMessage: userMsg,
      isRaining: saveState.isRaining,
      gameTimeHours: saveState.gameTimeHours,
      networkMode: profile.networkMode,
      isOnline,
      apiFusionEnabled: profile.apiFusionEnabled,
      preferredProvider: profile.preferredAiProvider,
      installedPacks,
      history: nextHist.map((h) => ({ role: h.role, text: h.text })),
    });

    onNpcPhraseUpdated(modal.npc.id, reply);
    onRecordNpcExchange?.(modal.npc.id, modal.npc.name, userMsg, reply);
    const updatedWithReply = [...nextHist, { role: 'npc' as const, text: reply.cantoneseTrad, phrase: reply }];
    setChatHistory(updatedWithReply);
    saveNpcChatHistory({
      npcId: modal.npc.id,
      npcName: modal.npc.name,
      savedAt: Date.now(),
      messages: updatedWithReply.slice(-60).map((m) => ({
        role: m.role,
        text: m.text,
        phrase: m.phrase,
        timestamp: Date.now(),
      })),
    }).catch(() => undefined);
    setChatLoading(false);
  };
  sendChatRef.current = sendChatMessage;

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0d1320] border border-slate-700/80 shadow-2xl overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-900/70">
          <h2 className="text-base sm:text-lg font-display font-semibold text-white truncate">
            {modal.type === 'chat' && `${t.talk} · ${modal.npc.name}`}
            {modal.type === '7eleven' && '7-Eleven HK · Pasillos, Neveras y Caja Octopus'}
            {modal.type === 'ticket_machine' && 'Máquina de Billetes MTR (售票機)'}
            {modal.type === 'mtr_transit' && 'Red de Metro MTR · TST ⇄ North Point'}
            {modal.type === 'star_ferry' && 'Star Ferry · Victoria Harbour (天星小輪)'}
            {modal.type === 'taxi_dest' && 'Taxi Rojo HK (紅的) · Selecciona Destino en Calle'}
            {modal.type === 'bus_seat' && `Elegir Asiento o Conducir · ${modal.vehicleName}`}
            {modal.type === 'elevator' && `${t.elevator} · ${modal.elevator.buildingName}`}
            {modal.type === 'tourist_info' && `${t.mapHk} · Viaje Rápido`}
            {modal.type === 'star_plaque' && `Paseo de las Estrellas · ${modal.plaque.celebrityZh}`}
            {modal.type === 'object_info' && `Objeto Urbano HK · ${modal.obj.nameZh}`}
            {modal.type === 'missions' && `${t.missions} · Academia Cantonés (${cefrProgress.current.level})`}
            {modal.type === 'downloads' && t.downloads}
            {modal.type === 'friends' && 'Agenda de Amigos · Hong Kong (朋友通訊錄)'}
            {modal.type === 'profile' && `${t.profile} · IA / Sandbox / ${t.manualTitle}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer flex items-center gap-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* CELEBRITY STAR PLAQUE ZOOM MODAL */}
          {modal.type === 'star_plaque' && (
            <div className="space-y-4">
              <div className="relative rounded-2xl bg-gradient-to-br from-stone-900 via-stone-950 to-black border-2 border-amber-500/70 p-6 sm:p-8 text-center shadow-2xl">
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  X
                </button>
                <div className="mx-auto w-24 h-24 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center mb-4">
                  <Star className="w-12 h-12 text-amber-400 fill-amber-400" />
                </div>
                <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">AVENUE OF STARS · TSIM SHA TSUI</p>
                <h3 className="text-2xl sm:text-3xl font-display font-bold text-white mt-2">{modal.plaque.celebrityZh}</h3>
                <p className="text-sm text-amber-200 mt-1">{modal.plaque.titleEs}</p>
                <p className="text-xs font-mono text-slate-400 mt-1">{modal.plaque.year}</p>
                <p className="text-sm text-slate-300 max-w-xl mx-auto mt-4 leading-relaxed">{modal.plaque.bioEs}</p>
              </div>
            </div>
          )}

          {/* HK WORLD OBJECT POPUP */}
          {modal.type === 'object_info' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-sky-500/40 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300">
                    <HelpCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-white">{modal.obj.nameZh}</p>
                    <p className="text-xs font-mono text-amber-300">{modal.obj.jyutping}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-sky-200">{modal.obj.nameEs} · {modal.obj.nameEn}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{modal.obj.descriptionEs}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => speakText(modal.obj.nameZh, 'zh-HK')}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 粵 Cantonés
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(modal.obj.nameZh, 'zh-CN')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 普 Mandarín
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(modal.obj.nameEs, 'es-ES')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-sky-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> ES
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(modal.obj.nameEn, 'en-US')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-emerald-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> EN
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveVocab({
                        word: modal.obj.nameZh,
                        jyutping: modal.obj.jyutping,
                        meaningEs: modal.obj.nameEs,
                        meaningEn: modal.obj.nameEn,
                      })
                    }
                    className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Guardar palabra
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 1. BIDIRECTIONAL NPC CHAT */}
          {modal.type === 'chat' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl px-3.5 py-2.5">
                <span>
                  {modal.npc.occupation} · {modal.npc.landmark}
                </span>
                <div className="flex items-center gap-2">
                  {onAddFriend && (
                    <button
                      type="button"
                      onClick={() =>
                        onAddFriend({
                          npcId: modal.npc.id,
                          npcName: modal.npc.name,
                          occupation: modal.npc.occupation,
                          landmark: modal.npc.landmark,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${
                        (saveState.friendsBook || []).some((f) => f.npcId === modal.npc.id)
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/40'
                      }`}
                    >
                      {(saveState.friendsBook || []).some((f) => f.npcId === modal.npc.id) ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>En Agenda</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>+ Añadir a Amigos</span>
                        </>
                      )}
                    </button>
                  )}
                  <span className="text-amber-300">
                    {isOnline && profile.networkMode === 'auto'
                      ? profile.apiFusionEnabled
                        ? `Modo Fusión APIs (${profile.preferredAiProvider})`
                        : `IA Online (${profile.preferredAiProvider})`
                      : 'Base Offline (150 Diálogos)'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Hola / Empezar charla',
                  'Presentarme',
                  '¿Nos conocemos?',
                  '¿Cuáles son tus aficiones?',
                  '¿Podemos ser amigos o algo más?',
                  '¿Intercambiamos idiomas?',
                  '請問邊度有好食嘅點心？ (¿Dónde hay Dim Sum?)',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendChatMessage(q)}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-200 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
                {[
                  { label: '😊 Feliz', prompt: '¡Hola! Hoy me siento muy feliz paseando por Hong Kong.' },
                  { label: '🤔 Curioso', prompt: 'Tengo mucha curiosidad, ¿qué me recomiendas ver aquí?' },
                  { label: '😋 Hambre', prompt: 'Tengo hambre, ¿vamos a comer Dim Sum o algo típico?' },
                  { label: '🥳 Emocionado', prompt: '¡Estoy súper emocionado! ¿Tomamos algo juntos?' },
                  {
                    label: '📘 Enséñame Cantonés',
                    prompt:
                      profile.interfaceLang === 'en'
                        ? 'Teach me a useful Cantonese phrase with Jyutping'
                        : profile.interfaceLang === 'zh'
                          ? '教我一句實用的廣東話和粵拼'
                          : 'Enséñame una frase útil en cantonés con pronunciación Jyutping',
                    isTutor: true,
                  },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => sendChatMessage(chip.prompt)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                      chip.isTutor
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/50 text-emerald-200'
                        : 'bg-amber-500/15 hover:bg-amber-500/30 border-amber-400/40 text-amber-200'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="min-h-[190px] max-h-[300px] overflow-y-auto space-y-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                {chatHistory.length === 0 && (
                  <p className="text-xs text-slate-400">
                    Pregunta en español, inglés o cantonés sobre direcciones, Dim Sum, Cha Chaan Teng, transporte o hobbies.
                  </p>
                )}
                {chatHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3 text-xs ${
                      item.role === 'user'
                        ? 'bg-sky-600/20 border border-sky-500/30 text-sky-100 ml-8'
                        : 'bg-slate-900 border border-slate-700 text-slate-100 mr-4'
                    }`}
                  >
                    {item.role === 'user' ? (
                      <p>{item.text}</p>
                    ) : (
                      item.phrase && (
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-white">{item.phrase.cantoneseTrad}</p>
                          <p className="text-amber-300 font-mono">{item.phrase.jyutping}</p>
                          {profile.subtitles.simp && <p className="text-slate-300">简: {item.phrase.cantoneseSimp}</p>}
                          {profile.subtitles.pinyin && <p className="text-slate-400">PY: {item.phrase.pinyin}</p>}
                          {profile.subtitles.es && <p className="text-sky-200">ES: {item.phrase.spanish}</p>}
                          {profile.subtitles.en && <p className="text-emerald-200">EN: {item.phrase.english}</p>}

                          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => speakText(item.phrase!.cantoneseTrad, 'zh-HK')}
                                className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Volume2 className="w-3 h-3" /> 粵
                              </button>
                              <button
                                type="button"
                                onClick={() => speakText(item.phrase!.cantoneseSimp, 'zh-CN')}
                                className="px-2 py-1 rounded bg-slate-800 text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Volume2 className="w-3 h-3" /> 普
                              </button>
                              <button
                                type="button"
                                onClick={() => speakText(item.phrase!.spanish, 'es-ES')}
                                className="px-2 py-1 rounded bg-slate-800 text-sky-300 font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Volume2 className="w-3 h-3" /> ES
                              </button>
                              <button
                                type="button"
                                onClick={() => speakText(item.phrase!.english, 'en-US')}
                                className="px-2 py-1 rounded bg-slate-800 text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Volume2 className="w-3 h-3" /> EN
                              </button>
                            </div>
                            {item.phrase.vocabWord && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSaveVocab({
                                    word: item.phrase!.vocabWord!,
                                    jyutping: item.phrase!.vocabJyutping || item.phrase!.jyutping,
                                    meaningEs: item.phrase!.vocabMeaningEs || item.phrase!.spanish,
                                    meaningEn: item.phrase!.vocabMeaningEn || item.phrase!.english,
                                  })
                                }
                                className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-300 flex items-center gap-1 cursor-pointer"
                              >
                                <Bookmark className="w-3 h-3" /> Guardar "{item.phrase.vocabWord}"
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                ))}
                {chatLoading && <p className="text-xs text-amber-300">{t.sendingReply}</p>}
              </div>

              {(walkie.isRecording || walkie.liveTranscript || walkie.micError) && (
                <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                  <span className={walkie.micError ? 'text-red-400' : 'text-emerald-300'}>
                    {walkie.micError
                      ? walkie.micError
                      : walkie.liveTranscript || t.listeningMic}
                  </span>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChatMessage(chatInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder={t.sendPlaceholder}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onPointerDown={walkie.startHold}
                  onPointerUp={walkie.stopHold}
                  onPointerLeave={walkie.stopHold}
                  onPointerCancel={walkie.stopHold}
                  title={t.holdToTalk}
                  className={`p-2.5 rounded-xl border text-sm flex items-center justify-center cursor-pointer transition ${
                    walkie.isRecording
                      ? 'walkie-mic-active bg-emerald-500 border-emerald-300 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-emerald-300'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar</span>
                </button>
              </form>
              <p className="text-[10px] text-slate-400">{t.autoSavedChats}</p>
            </div>
          )}

          {/* 2. REALISTIC 7-ELEVEN WITH CASHIER, COOLERS & GROCERY AISLES */}
          {modal.type === '7eleven' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div>
                  <p className="text-xs text-slate-400">Tarjeta Octopus (八達通) · Caja Registradora</p>
                  <p className="text-xl font-display font-bold text-amber-400 font-mono-num">
                    HK$ {saveState.octopusBalance.toLocaleString('en-US', { maximumFractionDigits: 1 })}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {[
                    { id: 'cashier', label: 'Caja y Octopus' },
                    { id: 'coolers', label: 'Neveras Bebidas' },
                    { id: 'aisles', label: 'Pasillos Comida' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSevenTab(tab.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        sevenTab === tab.id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {sevenTab === 'cashier' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playWhatsAppChime();
                      onOctopusTopUp(50, true);
                      onCompleteMission('m_octopus_711');
                    }}
                    className="p-4 rounded-2xl rounded-tl-sm bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-500/45 shadow-md text-left cursor-pointer relative"
                  >
                    <div className="flex items-center gap-2 font-semibold text-emerald-200 text-sm">
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                      <span>Recargar Octopus +HK$50 en Caja</span>
                    </div>
                    <p className="text-xs text-emerald-100/80 mt-1">買八達通 / 增值 · Completa la misión de 7-Eleven</p>
                    <span className="block text-right text-[10px] text-emerald-300/80 mt-1.5 font-mono">09:41 ✓✓</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playWhatsAppChime();
                      onOctopusTopUp(500, true);
                      onCompleteMission('m_octopus_711');
                    }}
                    className="p-4 rounded-2xl rounded-tl-sm bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-500/45 shadow-md text-left cursor-pointer relative"
                  >
                    <div className="flex items-center gap-2 font-semibold text-emerald-200 text-sm">
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                      <span>Recargar +HK$500</span>
                    </div>
                    <p className="text-xs text-emerald-100/80 mt-1">Atendido por cajero de 7-Eleven</p>
                    <span className="block text-right text-[10px] text-emerald-300/80 mt-1.5 font-mono">09:41 ✓✓</span>
                  </button>
                </div>
              )}

              {sevenTab === 'coolers' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: '維他檸檬茶 · Vitasoy Té Limón', price: 11, desc: 'Bebida icónica de nevera refrigerada HK' },
                    { name: '凍奶茶 · Iced HK Milk Tea', price: 18, desc: 'Té negro con leche evaporada frío' },
                    { name: '烏龍茶 · Oolong Frío Sin Azúcar', price: 12, desc: 'Té japonés/cantonés embotellado' },
                    { name: '寶礦力 · Pocari Sweat', price: 14, desc: 'Bebida isotónica ideal para caminar por TST' },
                  ].map((d) => (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => {
                        soundEngine.playWhatsAppChime();
                        onOctopusPay(d.price, d.name);
                      }}
                      className="p-4 rounded-2xl rounded-tl-sm bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-500/45 shadow-md text-left cursor-pointer relative"
                    >
                      <p className="font-semibold text-emerald-200 text-sm">{d.name} · HK${d.price}</p>
                      <p className="text-xs text-emerald-100/75 mt-1">{d.desc}</p>
                      <span className="block text-right text-[10px] text-emerald-300/80 mt-1.5 font-mono">7-11 Pedido ✓✓</span>
                    </button>
                  ))}
                </div>
              )}

              {sevenTab === 'aisles' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: '咖喱魚蛋 · Curry Fishballs', price: 15, desc: 'Puesto caliente junto al pasillo 1' },
                    { name: '燒賣 · Siu Mai Callejero (6 uds)', price: 16, desc: 'Clásico dim sum rápido de 7-Eleven' },
                    { name: '雞蛋仔 · Bento Egg Waffle', price: 24, desc: 'Snack crujiente recién hecho' },
                    { name: '飯糰 · Onigiri Salmón HK', price: 19, desc: 'Estantería refrigerada central' },
                  ].map((d) => (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => {
                        soundEngine.playWhatsAppChime();
                        onOctopusPay(d.price, d.name);
                      }}
                      className="p-4 rounded-2xl rounded-tl-sm bg-emerald-950/75 hover:bg-emerald-900/80 border border-emerald-500/45 shadow-md text-left cursor-pointer relative"
                    >
                      <p className="font-semibold text-emerald-200 text-sm">{d.name} · HK${d.price}</p>
                      <p className="text-xs text-emerald-100/75 mt-1">{d.desc}</p>
                      <span className="block text-right text-[10px] text-emerald-300/80 mt-1.5 font-mono">7-11 Pedido ✓✓</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. SINGLE JOURNEY TICKET MACHINE */}
          {modal.type === 'ticket_machine' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-300">
                Compra un billete sencillo (單程票) para viajar desde Tsim Sha Tsui hacia North Point o Central.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onOctopusPay(11.5, 'Billete MTR a North Point (北角)')}
                  className="p-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left cursor-pointer"
                >
                  <p className="font-semibold text-white">北角 North Point · HK$ 11.5</p>
                  <p className="text-xs text-slate-400 mt-1">Cruza el puerto hacia North Point</p>
                </button>
                <button
                  type="button"
                  onClick={() => onOctopusPay(10.5, 'Billete MTR a Central (中環)')}
                  className="p-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left cursor-pointer"
                >
                  <p className="font-semibold text-white">中環 Central · HK$ 10.5</p>
                  <p className="text-xs text-slate-400 mt-1">Distrito Financiero Hong Kong Island</p>
                </button>
              </div>
            </div>
          )}

          {/* 4. OPERATIONAL MTR TRAIN TRANSIT TO NORTH POINT & RETURN */}
          {modal.type === 'mtr_transit' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center gap-3">
                <Train className="w-6 h-6 text-red-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">{mtrStatus}</p>
                  <p className="text-xs text-slate-300">Conexión MTR TST ⇄ Admiralty ⇄ North Point (北角站)</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (onOctopusPay(11.5, 'Viaje MTR a North Point (北角站 · Isla HK Este)')) {
                      onTeleportLandmark(84, -5.5, 212, Math.PI);
                      onClose();
                    }
                  }}
                  className="p-3.5 rounded-xl bg-orange-600/25 hover:bg-orange-600/35 border border-orange-500/40 text-left cursor-pointer"
                >
                  <p className="font-semibold text-sm text-orange-300">Ir a North Point (北角站 · Isla HK)</p>
                  <p className="text-xs text-slate-300 mt-1">Estación en Hong Kong Island Este · HK$ 11.5</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onOctopusPay(10.5, 'Viaje MTR a Hong Kong Island Central')) {
                      onTeleportLandmark(0, 0.2, 166, 0);
                      onClose();
                    }
                  }}
                  className="p-3.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-left cursor-pointer"
                >
                  <p className="font-semibold text-sm text-sky-300">Salir a Central Pier (中環)</p>
                  <p className="text-xs text-slate-300 mt-1">Hong Kong Island y Noria · HK$ 10.5</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTeleportLandmark(-28, -5.5, -40, 0);
                    onClose();
                  }}
                  className="p-3.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-left cursor-pointer"
                >
                  <p className="font-semibold text-sm text-emerald-300">Volver a MTR TST (尖沙咀)</p>
                  <p className="text-xs text-slate-300 mt-1">Regresar al andén de Kowloon</p>
                </button>
              </div>
            </div>
          )}

          {/* 5. STAR FERRY BOARDING */}
          {modal.type === 'star_ferry' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-center gap-3">
                <Ship className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">{ferryStatus}</p>
                  <p className="text-xs text-slate-300">Travesía histórica desde 1888 · Tarifa Octopus HK$ 5.0</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (onOctopusPay(5.0, 'Travesía Star Ferry a Central HK Island')) {
                      setFerryStatus('¡Llegaste a Central Pier en Hong Kong Island!');
                      onCompleteMission('m_star_ferry');
                      onTeleportLandmark(0, 0.2, 165, 0);
                      onClose();
                    }
                  }}
                  className="p-4 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-500/50 text-left cursor-pointer"
                >
                  <p className="font-semibold text-emerald-200 text-sm">Cruzar hacia Hong Kong Island (中環碼頭)</p>
                  <p className="text-xs text-slate-300 mt-1">Desembarca junto a la Noria y rascacielos (+150 XP)</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTeleportLandmark(-118, 0, 36, Math.PI);
                    onClose();
                  }}
                  className="p-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left cursor-pointer"
                >
                  <p className="font-semibold text-white text-sm">Regresar al Paseo TST (Oeste)</p>
                  <p className="text-xs text-slate-400 mt-1">Bajar en Tsim Sha Tsui Star Ferry Promenade</p>
                </button>
              </div>
            </div>
          )}

          {/* 5B. TAXI DESTINATION SELECTOR (CHAUFFEUR AUTO-DRIVE ON REAL STREETS) */}
          {modal.type === 'taxi_dest' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/45 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Car className="w-6 h-6 text-red-400 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      的士 (dik1 si2) · ¿A qué calle de Hong Kong vamos?
                    </p>
                    <p className="text-xs text-slate-300">
                      El taxista te llevará respetando los semáforos o puedes conducir tú manualmente en cualquier momento.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-amber-300 font-semibold">
                  Octopus HK$ {saveState.octopusBalance.toLocaleString('en-US', { maximumFractionDigits: 1 })}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TAXI_DESTINATIONS.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => {
                      onSelectTaxiDestination?.(modal.vehicleId, dest);
                    }}
                    className="p-3.5 rounded-xl bg-slate-900 hover:bg-red-950/40 border border-slate-700 hover:border-red-400/60 text-left cursor-pointer flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">{dest.nameZh}</p>
                        <p className="text-xs text-amber-300 font-medium">{dest.nameEs}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-xs font-mono font-bold text-emerald-300 shrink-0">
                        HK$ {dest.fareHkd}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-400">{dest.streetLabel}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5C. KMB BUS & HK MINIBUS SEAT OR DRIVE SELECTOR */}
          {modal.type === 'bus_seat' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/45 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">
                    {modal.vehicleName} · Elige sentarte a disfrutar las vistas o conducir
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Si eliges asiento de pasajero, el conductor AI seguirá la ruta circular y podrás cambiar de asiento cuando quieras.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {modal.seats.map((seat) => {
                  const isDriver = seat.deck === 'driver';
                  const deckBadge =
                    seat.deck === 'driver'
                      ? 'Volante · Manual'
                      : seat.deck === 'upper'
                      ? 'Piso 2 · Panorámico'
                      : 'Piso 1 · Pasajero';
                  return (
                    <button
                      key={seat.id}
                      type="button"
                      onClick={() => {
                        onSelectVehicleSeat?.(modal.vehicleId, seat.id);
                        onClose();
                      }}
                      className={`p-3.5 rounded-xl border text-left cursor-pointer flex items-center justify-between gap-2 transition ${
                        isDriver
                          ? 'bg-amber-500/15 hover:bg-amber-500/30 border-amber-400/60 text-amber-100'
                          : 'bg-slate-900 hover:bg-emerald-950/40 border-slate-700 hover:border-emerald-400/60 text-slate-100'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold">{seat.labelEs}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{deckBadge}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
                          isDriver ? 'bg-amber-400 text-slate-950' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        }`}
                      >
                        {isDriver ? 'Conducir' : 'Sentarse'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. BUILDING & SKYSCRAPER ELEVATOR SELECTOR */}
          {modal.type === 'elevator' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-300">
                Selecciona la planta del ascensor panorámico en <strong>{modal.elevator.buildingName}</strong>:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {modal.elevator.floors.map((item) => {
                  const buildingId = modal.elevator.id.replace('elev_', '');
                  const customRoom = legoRooms.find((r) => r.buildingId === buildingId && r.floor === item.floor);
                  const themeSwatches = ['#0ea5e9', '#10b981', '#f59e0b', '#a855f7', '#f43f5e'];
                  const floorColor =
                    customRoom?.wallColor ||
                    (item.floor >= 1 && item.floor <= 5 ? themeSwatches[item.floor - 1] : null);
                  return (
                    <button
                      key={item.floor}
                      type="button"
                      onClick={() => {
                        onSetElevatorFloor(modal.elevator.id, item.floor);
                        onClose();
                      }}
                      className="p-3.5 rounded-xl bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-center cursor-pointer flex flex-col items-center gap-1"
                    >
                      <div className="flex items-center gap-1.5">
                        {floorColor && (
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/40 inline-block"
                            style={{ backgroundColor: floorColor }}
                          />
                        )}
                        <p className="text-base font-bold text-amber-400">{item.label}</p>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
                      {customRoom && (
                        <span className="mt-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-semibold text-amber-200">
                          🧱 Modo Lego
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7. EXPANDED HK MAP / FAST TRAVEL */}
          {modal.type === 'tourist_info' && (
            <div className="space-y-3">
              {(() => {
                const mapWidth = MAP_WORLD_BOUNDS.maxX - MAP_WORLD_BOUNDS.minX;
                const mapDepth = MAP_WORLD_BOUNDS.maxZ - MAP_WORLD_BOUNDS.minZ;
                const toLeftPct = (x: number) =>
                  Math.max(2, Math.min(98, ((x - MAP_WORLD_BOUNDS.minX) / mapWidth) * 100));
                const toTopPct = (z: number) =>
                  Math.max(3, Math.min(97, ((z - MAP_WORLD_BOUNDS.minZ) / mapDepth) * 100));
                const q = mapSearch.trim().toLowerCase();
                const filteredBuildings = BUILDING_DIRECTORY.filter((b) => {
                  const zoneOk = mapZoneFilter === 'Todos' || b.zone === mapZoneFilter;
                  const searchOk =
                    !q ||
                    b.code.toLowerCase().includes(q) ||
                    b.name.toLowerCase().includes(q) ||
                    b.nameZh.toLowerCase().includes(q) ||
                    b.zone.toLowerCase().includes(q);
                  return zoneOk && searchOk;
                });
                const catColor = (cat: BuildingCategory): string => {
                  switch (cat) {
                    case 'office':
                      return 'bg-sky-500 border-sky-200 text-slate-950';
                    case 'mall':
                      return 'bg-fuchsia-500 border-fuchsia-200 text-white';
                    case 'restaurant':
                      return 'bg-amber-400 border-amber-100 text-slate-950';
                    case 'transit':
                      return 'bg-emerald-400 border-emerald-100 text-slate-950';
                    case 'shop':
                      return 'bg-cyan-400 border-cyan-100 text-slate-950';
                    case 'landmark':
                    default:
                      return 'bg-rose-500 border-rose-200 text-white';
                  }
                };
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm text-slate-300">
                        Biblioteca A1–Z1 ({filteredBuildings.length}/{BUILDING_DIRECTORY.length} edificios). Haz clic en un código en el mini mapa o en la lista para ir directo:
                      </p>
                      {lastStreetPos && onReturnToStreet && (
                        <button
                          type="button"
                          onClick={() => {
                            onReturnToStreet();
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Volver a la calle
                        </button>
                      )}
                    </div>

                    {/* Zone Filters & Quick Search */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMapZoneFilter('Todos')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          mapZoneFilter === 'Todos'
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        Todos
                      </button>
                      {BUILDING_ZONES.map((zName) => (
                        <button
                          key={zName}
                          type="button"
                          onClick={() => setMapZoneFilter(zName)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            mapZoneFilter === zName
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                        >
                          {zName}
                        </button>
                      ))}
                      <input
                        type="text"
                        value={mapSearch}
                        onChange={(e) => setMapSearch(e.target.value)}
                        placeholder="Buscar A1, B2, IFC, Noria..."
                        className="ml-auto px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 w-44"
                      />
                    </div>

                    {/* Interactive Proportional Mini-Map (Kowloon / Victoria Harbour / Bridge / HK Island) */}
                    <div className="relative w-full h-64 sm:h-72 rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-inner">
                      {/* Kowloon land mass */}
                      <div
                        className="absolute inset-x-0 bg-emerald-950/60 border-b border-emerald-500/30"
                        style={{ top: 0, height: `${toTopPct(50)}%` }}
                      >
                        <span className="absolute top-1.5 left-2.5 text-[10px] font-bold tracking-wider uppercase text-emerald-300/80">
                          Kowloon · Tsim Sha Tsui
                        </span>
                      </div>
                      {/* Victoria Harbour channel */}
                      <div
                        className="absolute inset-x-0 bg-sky-900/70"
                        style={{ top: `${toTopPct(50)}%`, height: `${toTopPct(148) - toTopPct(50)}%` }}
                      >
                        <span className="absolute top-1/2 -translate-y-1/2 left-4 text-[10px] font-bold tracking-widest uppercase text-sky-200/70">
                          Victoria Harbour · 維多利亞港
                        </span>
                      </div>
                      {/* HK Island land mass */}
                      <div
                        className="absolute inset-x-0 bottom-0 bg-slate-800/85 border-t border-amber-400/30"
                        style={{ top: `${toTopPct(148)}%` }}
                      >
                        <span className="absolute bottom-1.5 left-2.5 text-[10px] font-bold tracking-wider uppercase text-amber-300/80">
                          Hong Kong Island · Central · Wan Chai · CWB · North Point
                        </span>
                      </div>
                      {/* Cross-Harbour Bridge */}
                      <div
                        className="absolute w-1.5 bg-amber-300/85 rounded-full"
                        style={{
                          left: `${toLeftPct(136)}%`,
                          top: `${toTopPct(12)}%`,
                          height: `${toTopPct(194) - toTopPct(12)}%`,
                        }}
                      />
                      {/* Player position marker */}
                      {playerPos && (
                        <div
                          className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 rounded-full bg-white border-2 border-blue-600 shadow-md z-20 animate-pulse"
                          style={{ left: `${toLeftPct(playerPos.x)}%`, top: `${toTopPct(playerPos.z)}%` }}
                          title="Tu posición actual"
                        />
                      )}
                      {/* Building Code Pins (A1..Z1) */}
                      {filteredBuildings.map((b) => (
                        <button
                          key={b.code}
                          type="button"
                          onClick={() => {
                            onTeleportLandmark(b.x, b.y, b.z, b.yaw);
                            onClose();
                          }}
                          style={{ left: `${toLeftPct(b.x)}%`, top: `${toTopPct(b.z)}%` }}
                          title={`${b.code}: ${b.name} (${b.nameZh})`}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 px-1 py-0.5 rounded text-[9px] font-black leading-none border shadow cursor-pointer hover:scale-125 hover:z-30 transition-transform ${catColor(
                            b.category
                          )}`}
                        >
                          {b.code}
                        </button>
                      ))}
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-sky-500 inline-block" /> Oficinas</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-fuchsia-500 inline-block" /> Malls</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-amber-400 inline-block" /> Restaurantes</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-emerald-400 inline-block" /> MTR/Ferry/Puente</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-cyan-400 inline-block" /> Comercios</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-rose-500 inline-block" /> Monumentos</span>
                      <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-full bg-white border border-blue-600 inline-block" /> Tú</span>
                    </div>

                    {/* Building Directory Library List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                      {filteredBuildings.map((b) => (
                        <button
                          key={b.code}
                          type="button"
                          onClick={() => {
                            onTeleportLandmark(b.x, b.y, b.z, b.yaw);
                            onClose();
                          }}
                          className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 flex items-center gap-2.5 text-left cursor-pointer"
                        >
                          <span
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${catColor(
                              b.category
                            )}`}
                          >
                            {b.code}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{b.name}</p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {b.nameZh} · {b.zone}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 7B. AGENDA DE AMIGOS (GUARDAR PERSONAJES & BOTÓN "IR") */}
          {modal.type === 'friends' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-sky-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-sky-400 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-white">Tus Contactos en Hong Kong</p>
                    <p className="text-xs text-slate-400">
                      Añade personajes desde su globo o chat y pulsa <strong className="text-amber-300">Ir</strong> para desplazarte justo donde están.
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-200 text-xs font-mono font-bold shrink-0">
                  {(saveState.friendsBook || []).length}
                </span>
              </div>

              {(saveState.friendsBook || []).length === 0 ? (
                <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-3">
                  <p className="text-sm text-slate-300">Aún no tienes amigos guardados en tu agenda.</p>
                  <p className="text-xs text-slate-400">
                    Acércate a cualquier personaje y pulsa <strong>+Amigo</strong>, o agrega alguno de tus contactos iniciales:
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {[
                      { npcId: 'npc_exec_may', npcName: 'May · Ejecutiva Central', occupation: 'Analista Financiera', landmark: 'Salisbury Road' },
                      { npcId: 'npc_exec_vivian', npcName: 'Vivian · Directora IFC', occupation: 'Ejecutiva Corporativa HK', landmark: 'Avenue of Stars Promenade' },
                      { npcId: 'npc_elder_chan', npcName: '陳伯 · Abuelo Chan', occupation: 'Vecino veterano de Kowloon', landmark: 'Clock Tower' },
                      { npcId: 'npc_tourist_photo', npcName: 'Alex & Mei · Turistas', occupation: 'Visitantes en Avenue of Stars', landmark: 'Monumento a Bruce Lee' },
                    ].map((starter) => (
                      <button
                        key={starter.npcId}
                        type="button"
                        onClick={() => onAddFriend?.(starter)}
                        className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-xs font-semibold text-sky-200 flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> {starter.npcName.split('·')[0].trim()}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(saveState.friendsBook || []).map((friend) => (
                    <div
                      key={friend.npcId}
                      className="p-3.5 rounded-xl bg-slate-900 border border-slate-700/80 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-amber-300 truncate">{friend.name}</p>
                        <p className="text-xs text-slate-300 truncate">{friend.occupation}</p>
                        {friend.landmark && <p className="text-[11px] text-slate-400 truncate">📍 {friend.landmark}</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onTeleportToNpc?.(friend.npcId);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Ir</span>
                        </button>
                        {onRemoveFriend && (
                          <button
                            type="button"
                            onClick={() => onRemoveFriend(friend.npcId)}
                            title="Eliminar de Agenda"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 8. STRUCTURED CANTONESE ACADEMY: STORY, CEFR A1-B2, SM-2 SRS & 6-TONE TRAINER */}
          {modal.type === 'missions' && (
            <div className="space-y-4">
              {/* Top Fluency + CEFR Bar */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-slate-950 font-bold text-xs">
                      {cefrProgress.current.level}
                    </span>
                    <span className="font-semibold text-amber-300">
                      {cefrProgress.current.titleEs} · {fluency.labelZh}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs text-slate-300">
                    {saveState.xp} XP {cefrProgress.next ? `(${cefrProgress.progressPct}% hacia ${cefrProgress.next.level})` : '(Nivel Máximo)'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                    style={{ width: `${cefrProgress.progressPct}%` }}
                  />
                </div>
              </div>

              {/* 4 Sub-tabs */}
              <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                {[
                  { id: 'story', label: 'Historia y Misiones', icon: BookOpen },
                  { id: 'cefr', label: 'Ruta A1–B2', icon: Award },
                  {
                    id: 'srs',
                    label: `Repaso SRS (${saveState.vocabNotebook.filter((v) => isVocabDue(v)).length})`,
                    icon: RotateCcw,
                  },
                  {
                    id: 'tones',
                    label: `Tonos 1–6 (${saveState.toneDrillsCompleted || 0})`,
                    icon: AudioLines,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMissionsTab(tab.id as any)}
                      className={`flex-1 min-w-[120px] py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        missionsTab === tab.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: GUIDED STORY CHAPTERS + ACTIVE HK MISSIONS */}
              {missionsTab === 'story' && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    {STORY_CHAPTERS.map((ch) => {
                      const completedIds = saveState.completedStoryStepIds || [];
                      const doneCount = ch.steps.filter((s) => completedIds.includes(s.id)).length;
                      return (
                        <div key={ch.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-white">
                                {ch.titleEs} <span className="text-amber-300 font-normal ml-1">{ch.titleZh}</span>
                              </h3>
                              <p className="text-xs text-slate-400 mt-0.5">{ch.subtitleEs}</p>
                            </div>
                            <span className="text-xs font-mono text-emerald-300 font-semibold">
                              {doneCount}/{ch.steps.length} pasos
                            </span>
                          </div>

                          <div className="space-y-2">
                            {ch.steps.map((step) => {
                              const done = completedIds.includes(step.id);
                              return (
                                <div
                                  key={step.id}
                                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                                    done ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-slate-950/70 border-slate-800'
                                  }`}
                                >
                                  <div className="space-y-1">
                                    <p className="text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5">
                                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                                      <span>{step.titleEs}</span>
                                    </p>
                                    <p className="text-xs text-amber-300 font-medium">
                                      {step.cantoneseTarget}{' '}
                                      <span className="font-mono text-slate-400 ml-1">({step.jyutpingTarget})</span>
                                    </p>
                                    <p className="text-[11px] text-slate-400">{step.hintEs}</p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => speakText(step.cantoneseTarget, 'zh-HK')}
                                      className="p-2 rounded-lg bg-amber-500/20 text-amber-300 cursor-pointer"
                                      title="Escuchar frase en cantonés"
                                    >
                                      <Volume2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onTeleportLandmark(
                                          step.teleportTarget.x,
                                          step.teleportTarget.y,
                                          step.teleportTarget.z,
                                          step.teleportTarget.yaw
                                        );
                                        onClose();
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 text-xs font-semibold cursor-pointer"
                                    >
                                      Ir allí
                                    </button>
                                    {!done && (
                                      <button
                                        type="button"
                                        onClick={() => onCompleteStoryStep?.(step.id, step.xpReward)}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 text-xs font-semibold cursor-pointer"
                                      >
                                        +{step.xpReward} XP
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-200">Misiones Libres en Hong Kong</h3>
                    {BASE_MISSIONS.map((m) => {
                      const done = saveState.completedMissionIds.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                            done ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-slate-900 border-slate-800'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-medium text-white flex items-center gap-2">
                              {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                              <span>{m.titleEs}</span>
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">{m.descEs}</p>
                          </div>
                          <span className="text-xs font-mono-num text-amber-300 shrink-0">
                            +{m.xpReward} XP · +HK${m.hkdReward}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: CEFR A1-B2 PROGRESSION */}
              {missionsTab === 'cefr' && (
                <div className="space-y-3">
                  {CEFR_CURRICULUM.map((stage) => {
                    const unlocked = saveState.xp >= stage.minXp;
                    const isCurrent = cefrProgress.current.level === stage.level;
                    return (
                      <div
                        key={stage.level}
                        className={`p-4 rounded-xl border space-y-3 ${
                          isCurrent
                            ? 'bg-amber-950/25 border-amber-400/60'
                            : unlocked
                              ? 'bg-emerald-950/20 border-emerald-500/35'
                              : 'bg-slate-900 border-slate-800 opacity-80'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">
                              {stage.titleEs} · <span className="text-amber-300">{stage.titleZh}</span>
                            </p>
                            <p className="text-xs text-slate-300 mt-0.5">{stage.focusEs}</p>
                          </div>
                          <span className="text-xs font-mono text-slate-300">
                            {stage.minXp}–{stage.maxXp} XP
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {stage.coreVocab.map((cv) => {
                            const saved = saveState.vocabNotebook.some((v) => v.word === cv.word);
                            return (
                              <div
                                key={cv.word}
                                className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white">
                                    {cv.word} <span className="font-mono text-amber-300 ml-1">{cv.jyutping}</span>
                                  </p>
                                  <p className="text-[11px] text-slate-400 truncate">{cv.meaningEs}</p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => speakText(cv.word, 'zh-HK')}
                                    className="p-1.5 rounded bg-amber-500/20 text-amber-300 cursor-pointer"
                                    title="Escuchar"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                  </button>
                                  {!saved && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSaveVocab({
                                          word: cv.word,
                                          jyutping: cv.jyutping,
                                          meaningEs: cv.meaningEs,
                                          meaningEn: cv.meaningEn,
                                          cefrLevel: stage.level,
                                          toneTag: cv.toneTag,
                                        })
                                      }
                                      className="p-1.5 rounded bg-emerald-500/20 text-emerald-300 cursor-pointer"
                                      title="Guardar para repaso SRS"
                                    >
                                      <Bookmark className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: SM-2 SPACED REPETITION FLASHCARDS + NOTEBOOK */}
              {missionsTab === 'srs' && (
                <div className="space-y-4">
                  {(() => {
                    const dueCards = saveState.vocabNotebook.filter((v) => isVocabDue(v));
                    const activeCard = dueCards[0] || null;
                    if (!activeCard) {
                      return (
                        <div className="p-5 rounded-xl bg-emerald-950/25 border border-emerald-500/40 text-center space-y-2">
                          <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
                          <p className="text-sm font-semibold text-white">¡Todas las tarjetas SRS repasadas por ahora!</p>
                          <p className="text-xs text-slate-300">
                            Guarda nuevas palabras hablando con locales, inspeccionando objetos o en la Ruta A1–B2.
                          </p>
                        </div>
                      );
                    }
                    const revealed = srsRevealedId === activeCard.id;
                    return (
                      <div className="p-5 rounded-2xl bg-slate-900 border border-amber-400/50 space-y-4 text-center">
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>Tarjetas pendientes: {dueCards.length}</span>
                          <span>Caja SRS #{activeCard.srsBox ?? 0}</span>
                        </div>
                        <div className="space-y-1.5 py-2">
                          <p className="text-3xl font-bold text-white">{activeCard.word}</p>
                          <p className="text-sm font-mono text-amber-300">{activeCard.jyutping}</p>
                          <button
                            type="button"
                            onClick={() => speakText(activeCard.word, 'zh-HK')}
                            className="mx-auto mt-2 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" /> Escuchar en Cantonés
                          </button>
                        </div>

                        {revealed ? (
                          <div className="space-y-3 pt-2 border-t border-slate-800">
                            <p className="text-base font-semibold text-sky-200">{activeCard.meaningEs}</p>
                            <p className="text-xs text-emerald-300">{activeCard.meaningEn}</p>
                            <div className="flex items-center justify-center gap-3 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onReviewVocab?.(activeCard.id, false);
                                  setSrsRevealedId(null);
                                }}
                                className="px-4 py-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer"
                              >
                                Difícil (Repasar pronto)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onReviewVocab?.(activeCard.id, true);
                                  setSrsRevealedId(null);
                                }}
                                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                              >
                                ¡Lo sé! (+10 XP)
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSrsRevealedId(activeCard.id)}
                            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            Mostrar significado
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-200">
                      Libreta de Vocabulario ({saveState.vocabNotebook.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {saveState.vocabNotebook.map((v) => (
                        <div
                          key={v.id}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white">
                              {v.word} <span className="text-xs font-mono text-amber-300 ml-1">{v.jyutping}</span>
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                              {v.meaningEs} · Caja {v.srsBox ?? 0}
                            </p>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => speakText(v.word, 'zh-HK')}
                              className="p-1.5 rounded bg-amber-500/20 text-amber-300 cursor-pointer"
                              title="Cantonés"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => speakText(v.meaningEs, 'es-ES')}
                              className="p-1.5 rounded bg-slate-800 text-sky-300 cursor-pointer text-[10px] font-bold"
                              title="Español"
                            >
                              ES
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: CANTONESE 6-TONE MINIMAL-PAIR TRAINER */}
              {missionsTab === 'tones' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-900 border border-amber-400/45 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-white">
                          Entrenador de los 6 Tonos del Cantonés · {activeTonePair.char} ({activeTonePair.jyutping})
                        </p>
                        <p className="text-xs text-amber-300">
                          {activeTonePair.toneNameEs} · Contorno {activeTonePair.contour} · Significado:{' '}
                          <strong>{activeTonePair.meaningEs}</strong>
                        </p>
                      </div>
                      <span className="text-xs font-mono text-emerald-300 font-semibold">
                        Completados: {saveState.toneDrillsCompleted || 0}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-400">Frase ejemplo:</p>
                        <p className="text-sm font-semibold text-white">
                          {activeTonePair.examplePhraseZh}{' '}
                          <span className="text-xs font-mono text-amber-300 ml-1">{activeTonePair.exampleJyutping}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakText(`${activeTonePair.char}。${activeTonePair.examplePhraseZh}`, 'zh-HK')}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" /> Escuchar Tono {activeTonePair.toneNumber}
                        </button>
                        <button
                          type="button"
                          onPointerDown={toneWalkie.startHold}
                          onPointerUp={toneWalkie.stopHold}
                          onPointerLeave={toneWalkie.stopHold}
                          onPointerCancel={toneWalkie.stopHold}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                            toneWalkie.isRecording
                              ? 'walkie-mic-active bg-emerald-500 border-emerald-300 text-slate-950'
                              : 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/50 text-emerald-200'
                          }`}
                        >
                          <Mic className="w-4 h-4" /> Mantén para Pronunciar
                        </button>
                      </div>
                    </div>

                    {(toneWalkie.isRecording || toneWalkie.micError || toneEvalResult) && (
                      <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                        {toneWalkie.isRecording && (
                          <p className="text-emerald-300">Escuchando cantonés... di "{activeTonePair.char}" o "{activeTonePair.examplePhraseZh}"</p>
                        )}
                        {toneWalkie.micError && <p className="text-rose-400">{toneWalkie.micError}</p>}
                        {toneEvalResult && !toneWalkie.isRecording && (
                          <p className={toneEvalResult.matched ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                            Puntuación {toneEvalResult.score}% · {toneEvalResult.feedbackEs}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-400">
                        ¿Sin micrófono? Escucha y marca tras repetir en voz alta:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setToneEvalResult({
                            matched: true,
                            score: 90,
                            feedbackEs: `Práctica registrada para "${activeTonePair.char}" (${activeTonePair.jyutping}).`,
                          });
                          onRecordToneDrill?.(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-xs font-semibold cursor-pointer"
                      >
                        Registrar Práctica Auditiva (+20 XP)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CANTONESE_TONE_PAIRS.map((pair) => (
                      <button
                        key={pair.id}
                        type="button"
                        onClick={() => {
                          setSelectedToneId(pair.id);
                          setToneEvalResult(null);
                          speakText(pair.char, 'zh-HK');
                        }}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          selectedToneId === pair.id
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-white">{pair.char}</span>
                          <span className="text-[11px] font-mono text-amber-300">
                            {pair.jyutping} · {pair.contour}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5 truncate">{pair.meaningEs}</p>
                        <p className="text-[10px] text-slate-400 truncate">Tono {pair.toneNumber}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 9. DLC DOWNLOAD CENTER */}
          {modal.type === 'downloads' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-300">
                  Los paquetes descargados se almacenan en <strong>IndexedDB</strong> para funcionar 100% sin conexión.
                </span>
                <span className={isOnline ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                  {isOnline ? 'Conexión Disponible' : 'Sin Internet (Solo Offline)'}
                </span>
              </div>

              <div className="space-y-3">
                {DLC_CATALOG.map((pack) => {
                  const installed = installedPacks.find((p) => p.id === pack.id);
                  return (
                    <div
                      key={pack.id}
                      className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{pack.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {pack.desc} · {pack.size}
                        </p>
                      </div>
                      {installed ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Instalado v{installed.version}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemovePack(pack.id)}
                            className="p-2 rounded-lg bg-slate-800 hover:bg-red-900/50 text-slate-300 hover:text-red-300 cursor-pointer"
                            title="Eliminar paquete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!isOnline || downloadingId === pack.id}
                          onClick={async () => {
                            setDownloadingId(pack.id);
                            await onDownloadPack(pack.id);
                            setDownloadingId(null);
                          }}
                          className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
                        >
                          <Download className="w-4 h-4" />
                          <span>{downloadingId === pack.id ? 'Descargando...' : 'Descargar Offline'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 10. PROFILE, SANDBOX, WARDROBE, MULTI-API/GGUF, AUDIO/CONTROLS & BACKUP/HTML5 */}
          {modal.type === 'profile' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                {[
                  { id: 'sandbox', label: 'Taller Sandbox', icon: Sparkles },
                  { id: 'wardrobe', label: 'Avatar y Armario', icon: Shirt },
                  { id: 'ai', label: 'IA Multi-API y GGUF', icon: Cpu },
                  { id: 'audio', label: t.settingsTab, icon: Sliders },
                  { id: 'backup', label: 'Backups y HTML5', icon: Database },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setProfileTab(t.id as any)}
                      className={`flex-1 min-w-[125px] py-2 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                        profileTab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {profileTab === 'sandbox' && (
                <CreativeSandbox
                  profile={profile}
                  isOnline={isOnline}
                  networkMode={profile.networkMode}
                  onAddToGameNow={onAddSandboxToGame}
                  onSaveToLibrary={onSaveSandboxToLibrary}
                />
              )}

              {profileTab === 'wardrobe' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                    {[
                      { key: 'skinColor', label: 'Piel' },
                      { key: 'hairColor', label: 'Pelo' },
                      { key: 'shirtColor', label: 'Camiseta' },
                      { key: 'pantsColor', label: 'Pantalón' },
                      { key: 'shoeColor', label: 'Calzado' },
                    ].map((c) => (
                      <label key={c.key} className="flex items-center justify-between bg-slate-950 px-2.5 py-2 rounded-lg border border-slate-800">
                        <span>{c.label}</span>
                        <input
                          type="color"
                          value={(profile as any)[c.key]}
                          onChange={(e) => onUpdateProfile({ ...profile, [c.key]: e.target.value })}
                          className="w-6 h-5 bg-transparent cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-white mb-2">
                      Biblioteca Personal ({customLibrary.length} creaciones guardadas)
                    </h3>
                    {customLibrary.length === 0 ? (
                      <p className="text-xs text-slate-400 p-4 rounded-xl bg-slate-900 border border-slate-800">
                        Aún no has guardado ítems en tu biblioteca. Crea ropa, objetos o NPCs en el Taller Creativo & Sandbox.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {customLibrary.map((item) => {
                          const isEquipped =
                            profile.equippedClothingIds.includes(item.id) || profile.equippedHandPropId === item.id;
                          return (
                            <div
                              key={item.id}
                              className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col"
                            >
                              {item.thumbnailDataUrl ? (
                                <img
                                  src={item.thumbnailDataUrl}
                                  alt={item.name}
                                  className="w-full h-28 object-cover bg-slate-950"
                                />
                              ) : (
                                <div className="w-full h-28 bg-slate-950 flex items-center justify-center text-xs text-slate-500">
                                  {item.subtype}
                                </div>
                              )}
                              <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                                <div>
                                  <p className="text-xs font-semibold text-white truncate">{item.name}</p>
                                  <p className="text-[11px] text-slate-400">
                                    {item.category} · {item.anchor}
                                  </p>
                                </div>
                                <div className="flex gap-1.5">
                                  {item.anchor !== 'ground' && item.category !== 'npc' ? (
                                    <button
                                      type="button"
                                      onClick={() => onEquipToggle(item)}
                                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                        isEquipped
                                          ? 'bg-emerald-500 text-slate-950'
                                          : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/35'
                                      }`}
                                    >
                                      {isEquipped ? 'Equipado' : 'Equipar'}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onSpawnInStreet(item)}
                                      className="flex-1 py-1.5 rounded-lg text-[11px] font-semibold bg-sky-500/20 text-sky-300 hover:bg-sky-500/35 cursor-pointer"
                                    >
                                      Generar en Calle
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onDeleteLibraryItem(item.id)}
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-900/50 text-slate-300 cursor-pointer"
                                    title="Eliminar"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MULTI-API FUSION + GGUF >= 2GB LOCAL MODELS */}
              {profileTab === 'ai' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">Orquestación Multi-API (Modo Fusión / Salto Automático)</p>
                        <p className="text-xs text-slate-400">
                          Si un proveedor falla, supera cuota o da timeout, salta automáticamente al siguiente sin interrumpir el juego.
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-amber-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={profile.apiFusionEnabled}
                          onChange={(e) => onUpdateProfile({ ...profile, apiFusionEnabled: e.target.checked })}
                          className="accent-amber-400 w-4 h-4"
                        />
                        <span>Modo Fusión Activo</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {aiProviders.map((prov) => {
                        const selected = profile.preferredAiProvider === prov.id;
                        return (
                          <button
                            key={prov.id}
                            type="button"
                            onClick={() => onUpdateProfile({ ...profile, preferredAiProvider: prov.id as AiProviderId })}
                            className={`p-3 rounded-xl border text-left cursor-pointer ${
                              selected
                                ? 'bg-amber-500/20 border-amber-400 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold">{prov.label}</span>
                              <span
                                className={`text-[10px] font-semibold ${
                                  prov.available ? 'text-emerald-400' : 'text-slate-500'
                                }`}
                              >
                                {prov.available ? 'Listo' : 'Sin clave .env'}
                              </span>
                            </div>
                            <p className="text-[10px] font-mono text-slate-400 mt-1 truncate">{prov.model}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* GGUF LOCAL MODELS >= 2GB */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">Modelos Locales GGUF (Desde 2 GB en adelante)</p>
                        <p className="text-xs text-slate-400">
                          Descarga pausable y reanudable automáticamente ante cortes de red para alimentar el Chatbot del Sandbox y Perfil.
                        </p>
                      </div>
                      <span className={`text-xs font-semibold ${isOnline ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {isOnline ? 'Red Conectada' : 'Sin Red · Descargas en Pausa Segura'}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {ggufModels.map((model) => {
                        const rec = ggufDownloads[model.id];
                        const downloaded = rec?.downloadedBytes || 0;
                        const pct = Math.min(100, (downloaded / model.sizeBytes) * 100);
                        const status = rec?.status || 'idle';
                        const isActiveLocal = profile.activeLocalGgufId === model.id;

                        return (
                          <div key={model.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-xs sm:text-sm font-semibold text-white">
                                  {model.name}{' '}
                                  <span className="text-amber-400 font-mono text-xs ml-1">{model.sizeLabel}</span>
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">{model.description}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {status === 'downloading' ? (
                                  <button
                                    type="button"
                                    onClick={() => onPauseGguf(model.id)}
                                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                                  >
                                    <Pause className="w-3.5 h-3.5" /> Pausar
                                  </button>
                                ) : status === 'completed' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateProfile({
                                          ...profile,
                                          activeLocalGgufId: isActiveLocal ? null : model.id,
                                        })
                                      }
                                      className={`px-3 py-1.5 rounded-lg font-semibold text-xs cursor-pointer ${
                                        isActiveLocal
                                          ? 'bg-emerald-500 text-slate-950'
                                          : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                                      }`}
                                    >
                                      {isActiveLocal ? 'Activo en Sandbox' : 'Activar Modelo'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteGguf(model.id)}
                                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-900/50 text-slate-300 cursor-pointer"
                                      title="Eliminar GGUF"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onStartOrResumeGguf(model)}
                                      className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                                    >
                                      <Play className="w-3.5 h-3.5" /> {downloaded > 0 ? 'Reanudar' : 'Descargar'}
                                    </button>
                                    {downloaded > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => onDeleteGguf(model.id)}
                                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-900/50 text-slate-300 cursor-pointer"
                                        title="Cancelar y limpiar"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Progress & Telemetry Bar */}
                            <div className="space-y-1">
                              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    status === 'error'
                                      ? 'bg-red-500'
                                      : status === 'completed'
                                      ? 'bg-emerald-400'
                                      : status === 'paused'
                                      ? 'bg-amber-400'
                                      : 'bg-sky-400'
                                  }`}
                                  style={{ width: `${pct.toFixed(1)}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-300">
                                <span>
                                  {formatBytes(downloaded)} / {model.sizeLabel} ({pct.toFixed(2)}%)
                                </span>
                                <span>
                                  {status === 'downloading' &&
                                    `${(rec?.speedMBps || 0).toFixed(1)} MB/s · ETA ${formatEta(rec?.etaSeconds || 0)}`}
                                  {status === 'paused' && 'Pausado (bytes guardados)'}
                                  {status === 'completed' && 'Listo Offline'}
                                  {status === 'idle' && 'No descargado'}
                                  {status === 'error' && 'Error de descarga'}
                                </span>
                              </div>
                              {rec?.errorMessage && (
                                <p className="text-[11px] text-red-400 font-medium">{rec.errorMessage}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* AUDIO, LOCAL VOICES & TOUCH CONTROLS CUSTOMIZER */}
              {profileTab === 'audio' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                      <p className="text-xs font-semibold text-white">Idioma de Interfaz</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['es', 'en', 'zh'] as InterfaceLang[]).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => onUpdateProfile({ ...profile, interfaceLang: l })}
                            className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                              profile.interfaceLang === l
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-950 text-slate-300 border border-slate-800'
                            }`}
                          >
                            {l === 'es' ? 'Español' : l === 'en' ? 'English' : '繁體中文'}
                          </button>
                        ))}
                      </div>

                      <label className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs cursor-pointer">
                        <span className="font-semibold text-amber-300">Voces de los Locales (TTS Proximidad)</span>
                        <input
                          type="checkbox"
                          checked={profile.localVoicesEnabled}
                          onChange={(e) => onUpdateProfile({ ...profile, localVoicesEnabled: e.target.checked })}
                          className="accent-amber-400 w-4 h-4"
                        />
                      </label>
                      <p className="text-[11px] text-slate-400">
                        Al pasar cerca (1.5m) de grupos o gente hablando por móvil, oirás su cantonés natural y verás el globo 🗨️.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-white">Subtítulos en Globos de Texto</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {[
                          { key: 'simp', label: 'Chino Simplificado' },
                          { key: 'pinyin', label: 'Pinyin' },
                          { key: 'en', label: 'Inglés' },
                          { key: 'es', label: 'Español' },
                        ].map((s) => (
                          <label key={s.key} className="flex items-center gap-2 cursor-pointer text-slate-200">
                            <input
                              type="checkbox"
                              checked={(profile.subtitles as any)[s.key]}
                              onChange={(e) =>
                                onUpdateProfile({
                                  ...profile,
                                  subtitles: { ...profile.subtitles, [s.key]: e.target.checked },
                                })
                              }
                              className="accent-amber-400 w-4 h-4"
                            />
                            <span>{s.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Control Mode: Joysticks vs Age of Empires Tap-to-Walk */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <p className="text-sm font-semibold text-white">Sistema de Movimiento / Navegación</p>
                    <p className="text-xs text-slate-400">
                      Elige cómo caminar por Hong Kong: controles clásicos o toques en el suelo al estilo Age of Empires.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            id: 'joystick',
                            title: 'Joysticks Virtuales + Teclado (WASD)',
                            desc: 'Control directo clásico en pantalla o teclado.',
                          },
                          {
                            id: 'tap_to_walk',
                            title: 'Toques en el Mapa (Estilo Age of Empires)',
                            desc: 'Toca o haz clic en cualquier punto del mapa para caminar allí automáticamente.',
                          },
                        ] as Array<{ id: ControlMode; title: string; desc: string }>
                      ).map((cm) => (
                        <button
                          key={cm.id}
                          type="button"
                          onClick={() => onUpdateProfile({ ...profile, controlMode: cm.id })}
                          className={`p-3 rounded-xl border text-left cursor-pointer ${
                            profile.controlMode === cm.id
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <p className="text-xs font-bold text-amber-300">{cm.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{cm.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Graphics Quality Tier (Low / Medium / Ultra) */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <p className="text-sm font-semibold text-white">Calidad Gráfica 3D y Texturas PBR</p>
                    <p className="text-xs text-slate-400">
                      Ajusta la resolución de materiales procedurales, el efecto Bloom nocturno y los reflejos del puerto Victoria.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'low', label: 'Bajo (Móvil Fluido)', desc: 'Sin post-proceso Bloom · Texturas 256px' },
                          { id: 'medium', label: 'Medio (Recomendado)', desc: 'Bloom ACES · PBR 512px' },
                          { id: 'ultra', label: 'Ultra (Fotorrealista)', desc: 'Bloom + CubeCamera reflejos · PBR 1024px' },
                        ] as Array<{ id: GraphicsQuality; label: string; desc: string }>
                      ).map((gq) => (
                        <button
                          key={gq.id}
                          type="button"
                          onClick={() => onUpdateProfile({ ...profile, graphicsQuality: gq.id })}
                          className={`p-3 rounded-xl border text-left cursor-pointer ${
                            profile.graphicsQuality === gq.id
                              ? 'bg-emerald-500/20 border-emerald-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <p className="text-xs font-bold text-emerald-300">{gq.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{gq.desc}</p>
                        </button>
                      ))}
                    </div>

                    {/* Building & Street Light Glow / Bloom Slider */}
                    <div className="pt-2 border-t border-slate-800/80">
                      <label className="flex flex-col gap-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-amber-200">
                            Brillo y Destello en Edificios y Luces (Bloom)
                          </span>
                          <span className="font-mono text-amber-300 font-bold">
                            {(profile.lightGlowIntensity ?? 1.0).toFixed(1)}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.2}
                          max={2.2}
                          step={0.1}
                          value={profile.lightGlowIntensity ?? 1.0}
                          onChange={(e) =>
                            onUpdateProfile({ ...profile, lightGlowIntensity: Number(e.target.value) })
                          }
                          className="accent-amber-400"
                        />
                        <span className="text-[11px] text-slate-400">
                          Regula el resplandor nocturno de rascacielos, neones, farolas y reflejos en cristales.
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Individual Touch Control Sizing & Positioning */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white">Personalizar Tamaño y Posición de Controles Táctiles</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEnterTouchEditMode();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Move className="w-3.5 h-3.5" /> Mover en Pantalla
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateProfile({ ...profile, touchLayout: DEFAULT_TOUCH_LAYOUT })}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer"
                        >
                          Restaurar
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {(
                        [
                          { key: 'moveStick', label: 'Joystick Movimiento' },
                          { key: 'lookStick', label: 'Joystick Cámara' },
                          { key: 'jumpBtn', label: 'Botón Saltar' },
                          { key: 'sprintBtn', label: 'Botón Correr' },
                          { key: 'actionBtn', label: 'Botón Acción [E]' },
                        ] as Array<{ key: keyof TouchControlsLayout; label: string }>
                      ).map((ctrl) => (
                        <label key={ctrl.key} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-col gap-1">
                          <span>
                            {ctrl.label}: Escala {profile.touchLayout[ctrl.key].scale.toFixed(2)}x
                          </span>
                          <input
                            type="range"
                            min={0.65}
                            max={1.55}
                            step={0.05}
                            value={profile.touchLayout[ctrl.key].scale}
                            onChange={(e) =>
                              onUpdateProfile({
                                ...profile,
                                touchLayout: {
                                  ...profile.touchLayout,
                                  [ctrl.key]: {
                                    ...profile.touchLayout[ctrl.key],
                                    scale: Number(e.target.value),
                                  },
                                },
                              })
                            }
                            className="accent-amber-400"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 4 Ambient Melodies + Volumes */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Music className="w-4 h-4 text-amber-400" />
                        <span>4 Melodías Ambientales Lo-Fi (Web Audio)</span>
                      </div>
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={profile.musicEnabled}
                          onChange={(e) => onUpdateProfile({ ...profile, musicEnabled: e.target.checked })}
                          className="accent-amber-400 w-4 h-4"
                        />
                        <span>Música Activa</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {AMBIENT_TRACKS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onUpdateSaveState((prev) => ({ ...prev, activeTrackIndex: t.id }))}
                          className={`p-3 rounded-xl border text-left cursor-pointer ${
                            saveState.activeTrackIndex === t.id
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          <p className="text-xs font-semibold">{t.title}</p>
                          <p className="text-[11px] text-slate-400">{t.subtitle}</p>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
                      <label className="flex flex-col gap-1">
                        <span>Volumen Música ({Math.round(profile.musicVolume * 100)}%)</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={profile.musicVolume}
                          onChange={(e) => onUpdateProfile({ ...profile, musicVolume: Number(e.target.value) })}
                          className="accent-amber-400"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span>Volumen Efectos SFX ({Math.round(profile.sfxVolume * 100)}%)</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={profile.sfxVolume}
                          onChange={(e) => onUpdateProfile({ ...profile, sfxVolume: Number(e.target.value) })}
                          className="accent-amber-400"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Interactive 3D Holographic Manual */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-amber-500/30">
                    <HolographicManual lang={profile.interfaceLang} />
                  </div>
                </div>
              )}

              {/* BACKUPS & STANDALONE HTML5 EXPORT */}
              {profileTab === 'backup' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <p className="text-sm font-semibold text-white">Modo de Conexión Híbrido (Offline / Online)</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['auto', 'offline'] as NetworkMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onUpdateProfile({ ...profile, networkMode: mode })}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                            profile.networkMode === mode
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-950 text-slate-300 border-slate-800'
                          }`}
                        >
                          {mode === 'auto' ? 'Modo Online Automático' : 'Forzar Modo Offline'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={onSaveGameNow}
                      className="p-4 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-500/40 flex flex-col items-center gap-2 text-xs font-semibold text-emerald-200 cursor-pointer"
                    >
                      <Save className="w-5 h-5" />
                      <span>Guardar Partida (IndexedDB)</span>
                    </button>

                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="p-4 rounded-xl bg-sky-600/25 hover:bg-sky-600/35 border border-sky-500/40 flex flex-col items-center gap-2 text-xs font-semibold text-sky-200 cursor-pointer"
                    >
                      <FileDown className="w-5 h-5" />
                      <span>Exportar Backup (.json)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-4 rounded-xl bg-amber-600/25 hover:bg-amber-600/35 border border-amber-500/40 flex flex-col items-center gap-2 text-xs font-semibold text-amber-200 cursor-pointer"
                    >
                      <FileUp className="w-5 h-5" />
                      <span>Importar Backup (.json)</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportBackup(file);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {/* HTML5 Downloadable Standalone Web & PWA ZIP Build */}
                  <div className="p-4 rounded-xl bg-slate-900 border border-indigo-500/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <Globe className="w-4 h-4 text-indigo-400" />
                          <span>Descargar Juego HTML5 + PWA (.zip con SW, Manifest e Icono)</span>
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Empaqueta el juego completo en un archivo .zip listo para alojar o instalar como PWA con index.html, sw.js (Service Worker), manifest.json e icon.png.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={htmlExporting}
                        onClick={async () => {
                          setHtmlExporting(true);
                          await onDownloadHtml5();
                          setHtmlExporting(false);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>{htmlExporting ? 'Empaquetando ZIP PWA...' : 'Descargar HTML5 + PWA'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

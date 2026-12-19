import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Bookmark, MessageCircle, Send, Mic, Maximize2, X, Move, UserPlus, UserCheck } from 'lucide-react';
import {
  ActiveNpcProfile,
  AiProviderId,
  DialoguePhrase,
  DownloadedPackRecord,
  InterfaceLang,
  NetworkMode,
  NpcChatMessageItem,
  PlayerSpeechBubbleState,
  SpeechBubbleState,
  SubtitleToggles,
  VocabEntry,
} from '../game/types';
import { speakText } from '../game/audio/ttsEngine';
import { soundEngine } from '../game/audio/soundEngine';
import { useWalkieMic } from '../game/audio/useWalkieMic';
import { generateNpcReply, isInvitationAccepted, pickVenueForText } from '../game/dialogue/dialogueEngine';
import { loadNpcChatHistory } from '../storage/indexedDb';

interface SpeechBubbleOverlayProps {
  bubbles: SpeechBubbleState[];
  miniVoiceBubbles: SpeechBubbleState[];
  playerBubble: PlayerSpeechBubbleState | null;
  interfaceLang: InterfaceLang;
  subtitles: SubtitleToggles;
  localVoicesEnabled: boolean;
  isRaining: boolean;
  gameTimeHours: number;
  networkMode: NetworkMode;
  isOnline: boolean;
  apiFusionEnabled: boolean;
  preferredProvider: AiProviderId;
  installedPacks: DownloadedPackRecord[];
  onSaveVocab: (entry: Omit<VocabEntry, 'id' | 'savedAt'>) => void;
  onSelectNpcToTalk: (npcId: string) => void;
  onNpcPhraseUpdated: (npcId: string, phrase: DialoguePhrase) => void;
  onStartPhotoSequence: () => void;
  onStartEscort: (npcId: string, venueId: string, venueName: string) => void;
  onPlayerSpeak: (text: string) => void;
  onRecordNpcExchange?: (npcId: string, npcName: string, playerText: string, phrase: DialoguePhrase) => void;
  onSendCoopChat?: (text: string) => void;
  friendNpcIds?: Set<string>;
  onAddFriend?: (npc: { npcId: string; npcName: string; occupation: string }) => void;
}

const ENCAPSULATED_PROMPTS: Record<InterfaceLang, string[]> = {
  es: ['¡Sí, vamos juntos!', 'Sí', 'Vale', '¿Nos conocemos?', '¿Aficiones?', '¿Idiomas?'],
  en: ['Yes, let’s go!', 'Yes', 'Okay', 'Have we met?', 'Hobbies?', 'Language swap?'],
  zh: ['好呀，一齊去！', '係', '好', '我哋識唔識？', '你有咩興趣？', '交換語言？'],
};

const EMOTION_TUTOR_CHIPS: Record<InterfaceLang, Array<{ label: string; prompt: string; isTutor?: boolean }>> = {
  es: [
    { label: '😊 Feliz', prompt: '¡Hola! Hoy me siento muy feliz paseando por Hong Kong.' },
    { label: '🤔 Curioso', prompt: 'Tengo mucha curiosidad, ¿qué me recomiendas ver aquí?' },
    { label: '😋 Hambre', prompt: 'Tengo hambre, ¿vamos a comer Dim Sum o algo típico?' },
    { label: '🥳 Emocionado', prompt: '¡Estoy súper emocionado! ¿Tomamos algo juntos?' },
    { label: '📘 Enséñame Cantonés', prompt: 'Enséñame una frase útil en cantonés con pronunciación Jyutping', isTutor: true },
  ],
  en: [
    { label: '😊 Happy', prompt: 'Hi! I feel so happy walking around Hong Kong today.' },
    { label: '🤔 Curious', prompt: 'I am curious, what do you recommend seeing here?' },
    { label: '😋 Hungry', prompt: 'I am hungry, shall we grab Dim Sum or local food?' },
    { label: '🥳 Excited', prompt: 'I am so excited! Want to hang out and grab a drink?' },
    { label: '📘 Teach Cantonese', prompt: 'Teach me a useful Cantonese phrase with Jyutping', isTutor: true },
  ],
  zh: [
    { label: '😊 開心', prompt: '你好！我今日喺香港行街好開心呀。' },
    { label: '🤔 好奇', prompt: '我好好奇，呢度有咩好介紹？' },
    { label: '😋 肚餓', prompt: '我好肚餓呀，一齊去食點心好唔好？' },
    { label: '🥳 興奮', prompt: '好興奮呀！一齊去飲杯嘢傾下計好冇？' },
    { label: '📘 教我廣東話', prompt: '教我一句實用的廣東話和粵拼', isTutor: true },
  ],
};

function getPhraseInInterfaceLang(phrase: DialoguePhrase, lang: InterfaceLang): string {
  if (lang === 'zh') return phrase.cantoneseTrad;
  if (lang === 'en') return phrase.english;
  return phrase.spanish;
}

export const SpeechBubbleOverlay: React.FC<SpeechBubbleOverlayProps> = ({
  bubbles,
  miniVoiceBubbles,
  playerBubble,
  interfaceLang,
  subtitles,
  localVoicesEnabled,
  isRaining,
  gameTimeHours,
  networkMode,
  isOnline,
  apiFusionEnabled,
  preferredProvider,
  installedPacks,
  onSaveVocab,
  onSelectNpcToTalk,
  onNpcPhraseUpdated,
  onStartPhotoSequence,
  onStartEscort,
  onPlayerSpeak,
  onRecordNpcExchange,
  onSendCoopChat,
  friendNpcIds,
  onAddFriend,
}) => {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [sendingNpc, setSendingNpc] = useState<string | null>(null);
  const [expandedMiniId, setExpandedMiniId] = useState<string | null>(null);

  // Expanded Centered Floating Window state (draggable + bottom-left corner resizable)
  const [expandedBubble, setExpandedBubble] = useState<SpeechBubbleState | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<NpcChatMessageItem[]>([]);
  const [winPos, setWinPos] = useState<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth / 2 - 210) : 120,
    y: typeof window !== 'undefined' ? Math.max(60, window.innerHeight / 2 - 190) : 90,
  });
  const [winSize, setWinSize] = useState<{ w: number; h: number }>({ w: 420, h: 390 });
  const dragOpRef = useRef<{
    kind: 'move' | 'resize-bl';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const activeVoiceTargetRef = useRef<SpeechBubbleState | null>(null);
  const lastSpokenRef = useRef<Record<string, number>>({});

  // Auto-play Cantonese TTS when passing within ~1.35m frontally of conversing NPC groups
  useEffect(() => {
    if (!localVoicesEnabled) return;
    const now = Date.now();
    for (const mb of miniVoiceBubbles) {
      if (mb.distance <= 1.35) {
        const last = lastSpokenRef.current[mb.npcId] || 0;
        if (now - last > 9000) {
          lastSpokenRef.current[mb.npcId] = now;
          speakText(mb.phrase.cantoneseTrad, 'zh-HK');
          break;
        }
      }
    }
  }, [miniVoiceBubbles, localVoicesEnabled]);

  // Keep expandedBubble synchronized with live NPC phrase if still visible
  useEffect(() => {
    if (!expandedBubble) return;
    const match = bubbles.find((b) => b.npcId === expandedBubble.npcId) || miniVoiceBubbles.find((m) => m.npcId === expandedBubble.npcId);
    if (match && match.phrase.cantoneseTrad !== expandedBubble.phrase.cantoneseTrad) {
      setExpandedBubble(match);
    }
  }, [bubbles, miniVoiceBubbles, expandedBubble]);

  // Global pointer drag/resize handlers for centered expanded chat modal
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const op = dragOpRef.current;
      if (!op) return;
      const dx = e.clientX - op.startX;
      const dy = e.clientY - op.startY;
      if (op.kind === 'move') {
        setWinPos({
          x: Math.max(8, Math.min(window.innerWidth - op.origW - 8, op.origX + dx)),
          y: Math.max(8, Math.min(window.innerHeight - 120, op.origY + dy)),
        });
      } else if (op.kind === 'resize-bl') {
        // Bottom-left handle: pulling left widens window and shifts left edge; pulling down increases height
        const rightEdge = op.origX + op.origW;
        const maxW = Math.min(680, rightEdge - 8);
        const newW = Math.max(305, Math.min(maxW, op.origW - dx));
        const newX = rightEdge - newW;
        const newH = Math.max(290, Math.min(window.innerHeight - op.origY - 12, op.origH + dy));
        setWinPos((prev) => ({ ...prev, x: newX }));
        setWinSize({ w: newW, h: newH });
      }
    };
    const onUp = () => {
      dragOpRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const openExpandedWindow = async (bubble: SpeechBubbleState) => {
    setWinPos({
      x: Math.max(12, Math.round(window.innerWidth / 2 - winSize.w / 2)),
      y: Math.max(48, Math.round(window.innerHeight / 2 - winSize.h / 2)),
    });
    setExpandedBubble(bubble);
    const saved = await loadNpcChatHistory(bubble.npcId);
    if (saved && saved.messages.length > 0) {
      setExpandedHistory(saved.messages);
    } else {
      setExpandedHistory([
        {
          role: 'npc',
          text: bubble.phrase.cantoneseTrad,
          phrase: bubble.phrase,
          timestamp: Date.now(),
        },
      ]);
    }
  };

  const handleQuickOrTypedSend = async (bubble: SpeechBubbleState, rawText: string) => {
    const text = rawText.trim();
    if (!text || sendingNpc === bubble.npcId) return;

    onPlayerSpeak(text);
    setInputs((prev) => ({ ...prev, [bubble.npcId]: '' }));

    if (bubble.isCoopPeer) {
      onSendCoopChat?.(text);
      if (expandedBubble?.npcId === bubble.npcId) {
        setExpandedHistory((prev) => [...prev, { role: 'user', text, timestamp: Date.now() }]);
      }
      return;
    }

    if (bubble.isPhotoEvent && /^(sí|si|vale|yes|好)$/i.test(text)) {
      onStartPhotoSequence();
      return;
    }

    if (isInvitationAccepted(text, bubble.phrase.spanish) || text === '¡Sí, vamos juntos!' || text === 'Yes, let’s go!' || text === '好呀，一齊去！') {
      const venue = pickVenueForText(`${bubble.phrase.spanish} ${text}`, bubble.npcId);
      onStartEscort(bubble.npcId, venue.id, venue.name);
      const escortPhrase: DialoguePhrase = {
        cantoneseTrad: `好呀！我哋而家一齊行去「${venue.name}」，邊行邊傾吖！`,
        cantoneseSimp: `好呀！我哋而家一齐行去「${venue.name}」，边行边倾吖！`,
        jyutping: 'hou2 aa3! ngo5 dei6 ji4 gaa1 jat1 cai4 haang4 heoi3, bin1 haang4 bin1 king1 aa1!',
        pinyin: 'hǎo ya! wǒmen xiànzài yīqǐ zǒuqù, biān zǒu biān liáo ba!',
        english: `Great! Let's walk together to ${venue.name} and chat along the way!`,
        spanish: `¡Genial! Vamos caminando juntos hacia ${venue.name} y charlamos por el camino.`,
        source: 'offline',
      };
      onNpcPhraseUpdated(bubble.npcId, escortPhrase);
      onRecordNpcExchange?.(bubble.npcId, bubble.npcName, text, escortPhrase);
      if (expandedBubble?.npcId === bubble.npcId) {
        setExpandedHistory((prev) => [
          ...prev,
          { role: 'user', text, timestamp: Date.now() },
          { role: 'npc', text: escortPhrase.cantoneseTrad, phrase: escortPhrase, timestamp: Date.now() },
        ]);
      }
      return;
    }

    setSendingNpc(bubble.npcId);
    const npcProfile: ActiveNpcProfile = {
      id: bubble.npcId,
      name: bubble.npcName,
      occupation: bubble.occupation,
      personality: 'Local de Hong Kong amable y conversador',
      archetype: 'elder',
      landmark: 'Hong Kong',
      worldX: 0,
      worldY: 0,
      worldZ: 0,
    };

    const reply = await generateNpcReply({
      npc: npcProfile,
      playerMessage: text,
      isRaining,
      gameTimeHours,
      networkMode,
      isOnline,
      apiFusionEnabled,
      preferredProvider,
      installedPacks,
      history: [{ role: 'npc', text: bubble.phrase.cantoneseTrad }],
    });

    onNpcPhraseUpdated(bubble.npcId, reply);
    onRecordNpcExchange?.(bubble.npcId, bubble.npcName, text, reply);
    if (expandedBubble?.npcId === bubble.npcId) {
      setExpandedHistory((prev) => [
        ...prev,
        { role: 'user', text, timestamp: Date.now() },
        { role: 'npc', text: reply.cantoneseTrad, phrase: reply, timestamp: Date.now() },
      ]);
      setExpandedBubble((prev) => (prev ? { ...prev, phrase: reply } : null));
    }
    setSendingNpc(null);
  };

  // Walkie-Talkie Hold-to-Speak Microphone hook (pulses green & auto-sends on release)
  const { isRecording, liveTranscript, micError, startHold, stopHold } = useWalkieMic(interfaceLang, (transcript) => {
    const target = activeVoiceTargetRef.current || expandedBubble || bubbles[0];
    if (target) {
      handleQuickOrTypedSend(target, transcript);
    }
  });

  if (bubbles.length === 0 && miniVoiceBubbles.length === 0 && !playerBubble && !expandedBubble) return null;

  const placeholderText =
    interfaceLang === 'en' ? 'Reply...' : interfaceLang === 'zh' ? '輸入回覆...' : 'Escribe tu respuesta...';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Player's own real-time PS Home overhead speech bubble */}
      {playerBubble && playerBubble.visible && (
        <div
          style={{
            transform: `translate3d(${playerBubble.screenX}px, ${playerBubble.screenY}px, 0) translate(-50%, -100%)`,
          }}
          className="pointer-events-none absolute top-0 left-0 max-w-[240px] rounded-2xl bg-amber-500 text-slate-950 px-3 py-1.5 shadow-2xl border border-amber-200 text-xs font-semibold"
        >
          <span className="block text-[9px] uppercase tracking-wider text-amber-950/80 font-bold">
            {interfaceLang === 'en' ? 'You' : interfaceLang === 'zh' ? '你' : 'Tú'}
          </span>
          <p className="leading-snug break-words">{playerBubble.text}</p>
          <div className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-amber-500 border-r border-b border-amber-200" />
        </div>
      )}

      {/* Mini Local Voice Bubbles (🗨️) strictly within 1m face-to-face */}
      {miniVoiceBubbles.map((mb) => {
        const clampedX = Math.max(95, Math.min(window.innerWidth - 95, mb.screenX));
        const clampedY = Math.max(85, Math.min(window.innerHeight - 150, mb.screenY));
        const isOpen = expandedMiniId === mb.npcId;
        const summaryLine = getPhraseInInterfaceLang(mb.phrase, interfaceLang);
        return (
          <div
            key={`mini_${mb.npcId}`}
            style={{
              transform: `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`,
            }}
            className="pointer-events-auto absolute top-0 left-0"
          >
            {!isOpen ? (
              <button
                type="button"
                onClick={() => {
                  setExpandedMiniId(mb.npcId);
                  speakText(mb.phrase.cantoneseTrad, 'zh-HK');
                }}
                className="px-2.5 py-1.5 rounded-full bg-slate-950/92 border border-amber-400/70 shadow-xl flex items-center gap-1.5 text-xs font-semibold text-amber-100 hover:scale-105 transition cursor-pointer"
              >
                <span aria-hidden="true">🗨️</span>
                <span className="max-w-[175px] truncate">{summaryLine}</span>
              </button>
            ) : (
              <div className="w-[270px] rounded-2xl bg-[#0b101b]/95 border border-amber-400/50 shadow-2xl p-2.5 text-slate-100">
                <div className="flex items-center justify-between gap-1 border-b border-slate-800 pb-1">
                  <span className="text-[11px] font-semibold text-amber-400 truncate">{mb.npcName}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openExpandedWindow(mb)}
                      title="Expandir al centro"
                      className="p-1 rounded bg-sky-500/20 text-sky-300 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedMiniId(null)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      X
                    </button>
                  </div>
                </div>
                <p className="text-xs font-semibold text-white mt-1.5 leading-snug">{summaryLine}</p>
                <div className="mt-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => speakText(mb.phrase.cantoneseTrad, 'zh-HK')}
                    className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold cursor-pointer"
                  >
                    粵
                  </button>
                  <button
                    type="button"
                    onClick={() => openExpandedWindow(mb)}
                    className="ml-auto px-2 py-0.5 rounded bg-sky-500/25 text-sky-200 text-[10px] font-semibold cursor-pointer"
                  >
                    {interfaceLang === 'en' ? 'Expand' : interfaceLang === 'zh' ? '展開' : 'Expandir'}
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Compact Overhead Summary Speech Bubbles (1-meter frontal facing rule, system language only + Walkie Mic + Expand tab) */}
      {bubbles.map((b) => {
        const clampedX = Math.max(155, Math.min(window.innerWidth - 155, b.screenX));
        const clampedY = Math.max(105, Math.min(window.innerHeight - 175, b.screenY));
        const isSending = sendingNpc === b.npcId;
        const val = inputs[b.npcId] || '';
        const summaryLine = getPhraseInInterfaceLang(b.phrase, interfaceLang);
        const isMicTarget = isRecording && activeVoiceTargetRef.current?.npcId === b.npcId;

        return (
          <div
            key={b.npcId}
            style={{
              transform: `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`,
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className={`pointer-events-auto ffxv-panel ffxv-enter absolute top-0 left-0 w-[290px] sm:w-[316px] px-3.5 py-2.5 text-slate-100 ${
              b.isCoopPeer ? '!border-[#5eb8ff]/80' : ''
            }`}
          >
            {/* Compact Header */}
            <div className="flex items-center justify-between gap-2 pb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="ffxv-diamond" aria-hidden="true" />
                <div className="min-w-0">
                  <p className={`font-ffxv text-xs font-bold truncate ${b.isCoopPeer ? 'text-[#8ec8ff]' : 'text-[#f6e2ad]'}`}>
                    {b.npcName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">{b.occupation}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playFfxvCursor();
                  openExpandedWindow(b);
                }}
                title={interfaceLang === 'en' ? 'Expand full card' : interfaceLang === 'zh' ? '展開完整對話' : 'Expandir ventana completa'}
                className="px-2 py-1 bg-slate-900/80 hover:bg-slate-800 border border-[#d0ae66]/40 text-[#f6e2ad] text-[10px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{interfaceLang === 'en' ? 'Expand' : interfaceLang === 'zh' ? '展開' : 'Expandir'}</span>
              </button>
            </div>

            <div className="ffxv-gold-rule" />

            {/* First-Glance Question / Dialogue ONLY in Selected System Language */}
            <p className="mt-2 text-xs sm:text-[13px] font-semibold text-white leading-snug">{summaryLine}</p>

            {/* Quick Reply Choices (FFXV numbered command rows) + Emotion & Tutor */}
            <div className="mt-2 flex flex-col gap-1">
              {ENCAPSULATED_PROMPTS[interfaceLang].slice(0, 3).map((q, qIdx) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    soundEngine.playFfxvCursor();
                    handleQuickOrTypedSend(b, q);
                  }}
                  className="ffxv-choice w-full text-left px-2.5 py-1 text-[10px] text-[#e6f3ff] flex items-center gap-2 cursor-pointer"
                >
                  <span className="font-mono-num font-bold text-[#e8cb82]">{qIdx + 1}.</span>
                  <span className="truncate">{q}</span>
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {!b.isCoopPeer &&
                EMOTION_TUTOR_CHIPS[interfaceLang].slice(0, 3).map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      soundEngine.playFfxvCursor();
                      handleQuickOrTypedSend(b, chip.prompt);
                    }}
                    className={`px-1.5 py-0.5 border text-[10px] font-medium cursor-pointer transition ${
                      chip.isTutor
                        ? 'bg-emerald-500/15 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200'
                        : 'bg-[#c8a258]/15 hover:bg-[#c8a258]/30 border-[#d0ae66]/40 text-[#f6e2ad]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
            </div>

            {/* Live transcript preview while holding walkie mic */}
            {isMicTarget && (
              <div className="mt-1.5 px-2 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400/50 text-[11px] text-emerald-200">
                🎙️ {liveTranscript || (interfaceLang === 'en' ? 'Listening... release to send' : interfaceLang === 'zh' ? '聆聽中⋯放手發送' : 'Escuchando... suelta para enviar')}
              </div>
            )}
            {micError && (
              <p className="mt-1 text-[10px] text-rose-300">{micError}</p>
            )}

            {/* Text Input + Walkie-Talkie Hold Mic + Send */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickOrTypedSend(b, val);
              }}
              className="mt-2 flex items-center gap-1"
            >
              <input
                type="text"
                value={val}
                onChange={(e) => setInputs((prev) => ({ ...prev, [b.npcId]: e.target.value }))}
                onKeyDown={(e) => e.stopPropagation()}
                onKeyUp={(e) => e.stopPropagation()}
                placeholder={isSending ? '...' : placeholderText}
                className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  activeVoiceTargetRef.current = b;
                  startHold();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  stopHold();
                }}
                onPointerLeave={() => {
                  if (isRecording) stopHold();
                }}
                onPointerCancel={() => {
                  if (isRecording) stopHold();
                }}
                title={interfaceLang === 'en' ? 'Hold to speak' : interfaceLang === 'zh' ? '按住說話' : 'Mantén pulsado para hablar'}
                className={`p-1.5 rounded-lg border cursor-pointer transition select-none touch-none ${
                  isMicTarget
                    ? 'walkie-mic-active border-emerald-300'
                    : 'bg-slate-800 hover:bg-emerald-900/60 border-slate-600 text-emerald-300'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
              <button
                type="submit"
                disabled={isSending}
                className="p-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Bottom Corner Expand Tab + Quick Audio + Add Friend */}
            <div className="mt-1.5 pt-1 border-t border-slate-800/80 flex items-center justify-between gap-1 text-[10px]">
              <div className="flex items-center gap-1">
                {!b.isCoopPeer && (
                  <button
                    type="button"
                    onClick={() => speakText(b.phrase.cantoneseTrad, 'zh-HK')}
                    className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold flex items-center gap-0.5 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>粵</span>
                  </button>
                )}
                {!b.isCoopPeer && onAddFriend && (
                  <button
                    type="button"
                    onClick={() => onAddFriend({ npcId: b.npcId, npcName: b.npcName, occupation: b.occupation })}
                    className={`px-1.5 py-0.5 rounded font-semibold flex items-center gap-0.5 cursor-pointer ${
                      friendNpcIds?.has(b.npcId)
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-200'
                    }`}
                  >
                    {friendNpcIds?.has(b.npcId) ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                    <span>
                      {friendNpcIds?.has(b.npcId)
                        ? interfaceLang === 'en'
                          ? 'Friend'
                          : interfaceLang === 'zh'
                            ? '好友'
                            : 'Amigo'
                        : interfaceLang === 'en'
                          ? '+Friend'
                          : interfaceLang === 'zh'
                            ? '+好友'
                            : '+Amigo'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectNpcToTalk(b.npcId)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-0.5 cursor-pointer"
                >
                  <MessageCircle className="w-3 h-3" />
                  <span>{interfaceLang === 'en' ? 'Chat' : interfaceLang === 'zh' ? '紀錄' : 'Chat'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => openExpandedWindow(b)}
                className="px-1.5 py-0.5 rounded-br-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 font-bold cursor-pointer shrink-0"
              >
                ⤢ {interfaceLang === 'en' ? 'Details' : interfaceLang === 'zh' ? '詳情' : 'Detalles'}
              </button>
            </div>

            <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-[#0b101b] border-r border-b border-slate-600/60" />
          </div>
        );
      })}

      {/* Centered, Draggable & Bottom-Left Corner Resizable Expanded Chat Window */}
      {expandedBubble && (
        <div
          style={{
            left: winPos.x,
            top: winPos.y,
            width: winSize.w,
            height: winSize.h,
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto fixed z-40 rounded-2xl bg-[#090d16]/97 border border-amber-400/50 shadow-2xl flex flex-col overflow-hidden text-slate-100"
        >
          {/* Draggable Window Header */}
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              dragOpRef.current = {
                kind: 'move',
                startX: e.clientX,
                startY: e.clientY,
                origX: winPos.x,
                origY: winPos.y,
                origW: winSize.w,
                origH: winSize.h,
              };
            }}
            className="px-3.5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 cursor-move select-none touch-none"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Move className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-300 truncate">{expandedBubble.npcName}</p>
                <p className="text-[10px] text-slate-400 truncate">{expandedBubble.occupation}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {!expandedBubble.isCoopPeer && onAddFriend && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() =>
                    onAddFriend({
                      npcId: expandedBubble.npcId,
                      npcName: expandedBubble.npcName,
                      occupation: expandedBubble.occupation,
                    })
                  }
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                    friendNpcIds?.has(expandedBubble.npcId)
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'bg-sky-500/25 hover:bg-sky-500/40 text-sky-200'
                  }`}
                >
                  {friendNpcIds?.has(expandedBubble.npcId) ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                  <span>
                    {friendNpcIds?.has(expandedBubble.npcId)
                      ? interfaceLang === 'en'
                        ? 'In Agenda'
                        : interfaceLang === 'zh'
                          ? '已加好友'
                          : 'En Agenda'
                      : interfaceLang === 'en'
                        ? '+ Friend'
                        : interfaceLang === 'zh'
                          ? '+ 好友'
                          : '+ Amigo'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpandedBubble(null)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Full Multilingual Learning Body + Persistent Chat History */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/70 space-y-1">
              <p className="text-sm font-bold text-white leading-snug">{expandedBubble.phrase.cantoneseTrad}</p>
              <p className="text-xs font-mono text-amber-300">{expandedBubble.phrase.jyutping}</p>
              {subtitles.simp && (
                <p className="text-xs text-slate-300">
                  <span className="text-slate-500 mr-1">简</span>
                  {expandedBubble.phrase.cantoneseSimp}
                </p>
              )}
              {subtitles.pinyin && (
                <p className="text-xs text-slate-400">
                  <span className="text-slate-500 mr-1">PY</span>
                  {expandedBubble.phrase.pinyin}
                </p>
              )}
              {subtitles.es && (
                <p className="text-xs text-sky-200">
                  <span className="text-slate-500 mr-1">ES</span>
                  {expandedBubble.phrase.spanish}
                </p>
              )}
              {subtitles.en && (
                <p className="text-xs text-emerald-200">
                  <span className="text-slate-500 mr-1">EN</span>
                  {expandedBubble.phrase.english}
                </p>
              )}
              {/* 4 Native TTS Audio Buttons + Vocab */}
              <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakText(expandedBubble.phrase.cantoneseTrad, 'zh-HK')}
                  className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" /> 粵
                </button>
                <button
                  type="button"
                  onClick={() => speakText(expandedBubble.phrase.cantoneseSimp, 'zh-CN')}
                  className="px-2 py-1 rounded bg-slate-800 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" /> 普
                </button>
                <button
                  type="button"
                  onClick={() => speakText(expandedBubble.phrase.spanish, 'es-ES')}
                  className="px-2 py-1 rounded bg-slate-800 text-sky-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" /> ES
                </button>
                <button
                  type="button"
                  onClick={() => speakText(expandedBubble.phrase.english, 'en-US')}
                  className="px-2 py-1 rounded bg-slate-800 text-emerald-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" /> EN
                </button>
                {expandedBubble.phrase.vocabWord && (
                  <button
                    type="button"
                    onClick={() =>
                      onSaveVocab({
                        word: expandedBubble.phrase.vocabWord!,
                        jyutping: expandedBubble.phrase.vocabJyutping || expandedBubble.phrase.jyutping,
                        meaningEs: expandedBubble.phrase.vocabMeaningEs || expandedBubble.phrase.spanish,
                        meaningEn: expandedBubble.phrase.vocabMeaningEn || expandedBubble.phrase.english,
                      })
                    }
                    className="ml-auto px-2 py-1 rounded bg-amber-500/20 text-amber-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Bookmark className="w-3 h-3" /> Guardar
                  </button>
                )}
              </div>
            </div>

            {/* Emotions & Cantonese Tutor Quick Widget inside Expanded Window */}
            {!expandedBubble.isCoopPeer && (
              <div className="flex flex-wrap gap-1.5">
                {EMOTION_TUTOR_CHIPS[interfaceLang].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleQuickOrTypedSend(expandedBubble, chip.prompt)}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      chip.isTutor
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/50 text-emerald-200'
                        : 'bg-amber-500/15 hover:bg-amber-500/30 border-amber-400/35 text-amber-200'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Saved Conversation Log */}
            {expandedHistory.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  {interfaceLang === 'en'
                    ? 'Conversation History (Auto-saved)'
                    : interfaceLang === 'zh'
                      ? '對話紀錄（每5分鐘自動儲存）'
                      : 'Historial guardado (Auto-guardado cada 5 min)'}
                </p>
                {expandedHistory.slice(-10).map((m, i) => (
                  <div
                    key={i}
                    className={`p-2 rounded-xl text-xs ${
                      m.role === 'user'
                        ? 'ml-6 bg-amber-500/20 border border-amber-400/40 text-amber-100'
                        : 'mr-4 bg-slate-900 border border-slate-800 text-slate-200'
                    }`}
                  >
                    <p className="font-semibold">{m.text}</p>
                    {m.phrase && (
                      <p className="text-[11px] text-sky-200 mt-0.5">
                        {getPhraseInInterfaceLang(m.phrase, interfaceLang)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Input + Walkie-Talkie Mic + Bottom-Left Corner Resize Handle */}
          <div className="p-2.5 bg-slate-950/90 border-t border-slate-800 flex items-center gap-2 relative">
            {/* Bottom-Left Resize Grip Handle */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                dragOpRef.current = {
                  kind: 'resize-bl',
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: winPos.x,
                  origY: winPos.y,
                  origW: winSize.w,
                  origH: winSize.h,
                };
              }}
              title={interfaceLang === 'en' ? 'Drag from bottom-left to resize' : 'Arrastra desde abajo-izquierda para estirar'}
              className="w-6 h-7 rounded-md bg-slate-800 hover:bg-amber-500/30 border border-slate-600 text-amber-300 text-xs font-bold flex items-center justify-center cursor-nesw-resize shrink-0 touch-none"
            >
              ↙
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickOrTypedSend(expandedBubble, inputs[expandedBubble.npcId] || '');
              }}
              className="flex-1 flex items-center gap-1.5 min-w-0"
            >
              <input
                type="text"
                value={inputs[expandedBubble.npcId] || ''}
                onChange={(e) => setInputs((prev) => ({ ...prev, [expandedBubble.npcId]: e.target.value }))}
                onKeyDown={(e) => e.stopPropagation()}
                onKeyUp={(e) => e.stopPropagation()}
                placeholder={placeholderText}
                className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  activeVoiceTargetRef.current = expandedBubble;
                  startHold();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  stopHold();
                }}
                onPointerLeave={() => {
                  if (isRecording) stopHold();
                }}
                className={`p-2 rounded-lg border cursor-pointer transition select-none touch-none ${
                  isRecording && activeVoiceTargetRef.current?.npcId === expandedBubble.npcId
                    ? 'walkie-mic-active border-emerald-300'
                    : 'bg-slate-800 hover:bg-emerald-900/60 border-slate-600 text-emerald-300'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={sendingNpc === expandedBubble.npcId}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

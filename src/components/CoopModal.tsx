import React, { useEffect, useState } from 'react';
import { X, Wifi, Bluetooth, Users, Send, Copy, Check, Sparkles, Gamepad2, Mic, Share2, RefreshCw, Link2 } from 'lucide-react';
import { CoopChatMessage, CoopPeerState, InterfaceLang } from '../game/types';
import { useWalkieMic } from '../game/audio/useWalkieMic';
import { PublicCoopRoomInfo } from '../game/net/coopClient';

interface CoopModalProps {
  open: boolean;
  lang: InterfaceLang;
  roomCode: string | null;
  connectionMode: 'wifi' | 'bluetooth' | null;
  peers: CoopPeerState[];
  messages: CoopChatMessage[];
  statusNote: string | null;
  onClose: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onPairBluetooth: () => void;
  onDisconnect: () => void;
  onSendChat: (text: string) => void;
  onShareXp: () => void;
  onInviteGames: () => void;
}

export const CoopModal: React.FC<CoopModalProps> = ({
  open,
  lang,
  roomCode,
  connectionMode,
  peers,
  messages,
  statusNote,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onPairBluetooth,
  onDisconnect,
  onSendChat,
  onShareXp,
  onInviteGames,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicCoopRoomInfo[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const { isRecording, liveTranscript, micError, startHold, stopHold } = useWalkieMic(lang, (spoken) => {
    if (spoken.trim()) onSendChat(spoken.trim());
  });

  const refreshRooms = () => {
    if (typeof window === 'undefined' || window.location.protocol === 'file:') return;
    setLoadingRooms(true);
    fetch('/api/coop/rooms')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.rooms)) setPublicRooms(d.rooms);
      })
      .catch(() => undefined)
      .finally(() => setLoadingRooms(false));
  };

  useEffect(() => {
    if (!open || roomCode) return;
    refreshRooms();
    const id = window.setInterval(refreshRooms, 4500);
    return () => window.clearInterval(id);
  }, [open, roomCode]);

  if (!open) return null;

  const t = (es: string, en: string, zh: string) => (lang === 'en' ? en : lang === 'zh' ? zh : es);

  const inviteUrl =
    typeof window !== 'undefined' && roomCode
      ? `${window.location.origin}${window.location.pathname}?coop=${encodeURIComponent(roomCode)}`
      : '';

  const copyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const copyInviteLink = () => {
    if (!inviteUrl) return;
    navigator.clipboard?.writeText(inviteUrl).catch(() => undefined);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const shareInvite = () => {
    if (!inviteUrl || !roomCode) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator
        .share({
          title: 'VICO PLAYGROUND HK · Invitación Co-op',
          text: t(
            `¡Únete a mi partida en VICO PLAYGROUND HK! Código: ${roomCode}`,
            `Join my VICO PLAYGROUND HK session! Code: ${roomCode}`,
            `快啲加入我嘅 VICO PLAYGROUND HK 房間！房碼：${roomCode}`
          ),
          url: inviteUrl,
        })
        .catch(() => copyInviteLink());
    } else {
      copyInviteLink();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-[#090d16] border border-cyan-500/40 shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {t('Modo Cooperativo Multijugador', 'Co-op Multiplayer Mode', '雙人連線合作模式')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {t(
                  'Invita a un amigo por enlace Wi-Fi o Bluetooth para explorar HK y jugar juntos',
                  'Invite a friend via Wi-Fi link or Bluetooth to explore HK and play together',
                  '透過 Wi-Fi 連結或藍牙邀請好友一齊漫步香港及玩桌遊'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {statusNote && (
            <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200">
              {statusNote}
            </div>
          )}

          {!roomCode ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Wi-Fi Card */}
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700 space-y-3">
                  <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
                    <Wifi className="w-4 h-4" />
                    <span>{t('Sala Wi-Fi en Tiempo Real', 'Real-Time Wi-Fi Room', 'Wi-Fi 實時房間')}</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {t(
                      'Crea un código de sala o comparte el enlace directo para jugar juntos desde cualquier dispositivo.',
                      'Create a room code or share a direct invite link to play together across devices.',
                      '建立房間代碼或分享直接連結，讓好友跨裝置即時加入。'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={onCreateRoom}
                    className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    {t('Crear Sala Wi-Fi', 'Create Wi-Fi Room', '建立 Wi-Fi 房間')}
                  </button>

                  <div className="pt-2 border-t border-slate-800 flex gap-2">
                    <input
                      type="text"
                      maxLength={12}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder={t('Código (ABC123 / BT-..)', 'Code (ABC123 / BT-..)', '輸入房碼')}
                      className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase focus:outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => joinCode.trim() && onJoinRoom(joinCode.trim())}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 text-xs font-bold cursor-pointer"
                    >
                      {t('Unirse', 'Join', '加入')}
                    </button>
                  </div>
                </div>

                {/* Bluetooth Card */}
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                      <Bluetooth className="w-4 h-4" />
                      <span>{t('Conexión Bluetooth / Cercana', 'Bluetooth / Nearby Link', '藍牙／近距離連線')}</span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {t(
                        'Escanea por Web Bluetooth o abre una sala cercana BT-XXXX con enlace compartible para unir a tu compañero al instante.',
                        'Scan via Web Bluetooth or launch a nearby BT-XXXX bridged room with an instant shareable invite.',
                        '掃描附近藍牙裝置或建立 BT-XXXX 近距離同步房，立即邀請朋友加入。'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onPairBluetooth}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Bluetooth className="w-4 h-4" />
                    <span>{t('Conectar por Bluetooth / Cercano', 'Connect Bluetooth / Nearby', '藍牙搜尋與連線')}</span>
                  </button>
                </div>
              </div>

              {/* Active Rooms Discovery on Local Wi-Fi / Server */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{t('Salas Activas en esta Red Wi-Fi / Bluetooth', 'Active Rooms on Network', '目前可加入的連線房間')}</span>
                  </p>
                  <button
                    type="button"
                    onClick={refreshRooms}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                    <span>{t('Actualizar', 'Refresh', '重新整理')}</span>
                  </button>
                </div>
                {publicRooms.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    {t(
                      'No hay otras salas abiertas ahora mismo. Crea una sala Wi-Fi o Bluetooth arriba y comparte el enlace con tu amigo.',
                      'No open rooms right now. Create a Wi-Fi or Bluetooth room above and send the invite link.',
                      '暫時未有公開房間，請於上方建立 Wi-Fi 或藍牙房間並邀請好友。'
                    )}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {publicRooms.map((r) => (
                      <div
                        key={r.roomCode}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                            {r.mode === 'bluetooth' ? (
                              <Bluetooth className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                            <span>{r.roomCode}</span>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {r.hostName} · {r.peerCount} {t('en sala', 'online', '人在房內')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJoinRoom(r.roomCode)}
                          className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          {t('Unirse', 'Join', '加入')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Active Room Banner + Direct Invite Link */}
              <div className="p-3.5 rounded-2xl bg-cyan-950/50 border border-cyan-400/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300">
                      {connectionMode === 'bluetooth' ? <Bluetooth className="w-5 h-5" /> : <Wifi className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                        {connectionMode === 'bluetooth'
                          ? t('Sala Bluetooth / Cercana Activa', 'Active Bluetooth / Nearby Room', '藍牙／近距離房間已連線')
                          : t('Sala Wi-Fi Activa', 'Active Wi-Fi Room', 'Wi-Fi 房間已連線')}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-mono font-extrabold text-white tracking-widest">{roomCode}</span>
                        <button
                          type="button"
                          onClick={copyCode}
                          title={t('Copiar código', 'Copy code', '複製房碼')}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-200 cursor-pointer"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={shareInvite}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{t('Invitar Amigo', 'Invite Friend', '邀請好友')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onShareXp}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>+40 XP</span>
                    </button>
                    <button
                      type="button"
                      onClick={onInviteGames}
                      className="px-3 py-1.5 rounded-xl bg-violet-500/25 hover:bg-violet-500/40 border border-violet-400/50 text-violet-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>{t('Jugar Tableros', 'Play Games', '邀請玩桌遊')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDisconnect}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-xs font-semibold cursor-pointer"
                    >
                      {t('Salir', 'Leave', '離開')}
                    </button>
                  </div>
                </div>

                {/* Direct Invite URL Copy Row */}
                {inviteUrl && (
                  <div className="flex items-center gap-2 pt-2 border-t border-cyan-500/25">
                    <Link2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <input
                      type="text"
                      readOnly
                      value={inviteUrl}
                      onFocus={(e) => e.target.select()}
                      className="flex-1 min-w-0 bg-slate-950/90 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] font-mono text-cyan-100"
                    />
                    <button
                      type="button"
                      onClick={copyInviteLink}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedLink ? t('Copiado', 'Copied', '已複製') : t('Copiar Enlace', 'Copy Link', '複製連結')}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Connected Peers List */}
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <p className="text-xs font-bold text-slate-300">
                  {t('Amigos en la sesión', 'Friends in Session', '在線好友')} ({peers.length})
                </p>
                {peers.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    {t(
                      `Comparte el código "${roomCode}" con tu amigo para verlo caminar a tu lado en 3D.`,
                      `Share code "${roomCode}" with your friend to see them walk beside you in 3D.`,
                      `分享代碼 "${roomCode}" 俾朋友，佢就會出現喺你身邊一齊探索 3D 香港。`
                    )}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {peers.map((p) => (
                      <div
                        key={p.peerId}
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-cyan-500/30 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: p.shirtColor || '#22d3ee' }}
                          />
                          <span className="font-semibold text-white">{p.name}</span>
                        </div>
                        <span className="text-[10px] font-mono text-cyan-300">{p.zone}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Real-Time Co-op Chat */}
              <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col gap-2">
                <p className="text-xs font-bold text-slate-300">
                  {t('Chat en Vivo (Aparece en globos 3D)', 'Live Chat (Appears on 3D bubbles)', '實時對話（同步顯示於頭頂氣泡）')}
                </p>
                <div className="h-36 overflow-y-auto space-y-1.5 pr-1">
                  {messages.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {t('Escribe o mantén pulsado el micrófono para hablar con tu grupo.', 'Type or hold the mic to talk with your squad.', '輸入訊息或按住咪高峰同好友通話。')}
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                        <span className="font-bold text-cyan-300 mr-1.5">{m.senderName}:</span>
                        <span className="text-slate-100">{m.text}</span>
                      </div>
                    ))
                  )}
                </div>

                {isRecording && (
                  <p className="text-[11px] text-emerald-300">
                    🎙️ {liveTranscript || t('Escuchando... suelta para enviar', 'Listening... release to send', '聆聽中⋯放手發送')}
                  </p>
                )}
                {micError && <p className="text-[11px] text-rose-300">{micError}</p>}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatText.trim()) return;
                    onSendChat(chatText.trim());
                    setChatText('');
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder={t('Enviar mensaje a tu amigo...', 'Message your friend...', '傳送訊息俾好友...')}
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onPointerDown={startHold}
                    onPointerUp={stopHold}
                    onPointerLeave={() => isRecording && stopHold()}
                    className={`p-2 rounded-xl border cursor-pointer select-none touch-none ${
                      isRecording
                        ? 'walkie-mic-active border-emerald-300'
                        : 'bg-slate-800 hover:bg-emerald-900/60 border-slate-600 text-emerald-300'
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

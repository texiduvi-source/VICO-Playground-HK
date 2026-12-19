import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Compass, MessageSquare, Gamepad2, Users } from 'lucide-react';
import { InterfaceLang } from '../game/types';

interface ManualCardSpec {
  id: string;
  badge: string;
  title: Record<InterfaceLang, string>;
  subtitle: Record<InterfaceLang, string>;
  bullets: Record<InterfaceLang, string[]>;
  accent: string;
  icon: React.ReactNode;
}

const MANUAL_CARDS: ManualCardSpec[] = [
  {
    id: 'explore',
    badge: 'CARD 01 · TST',
    title: {
      es: 'Exploración, Cámaras y Metro MTR',
      en: 'Exploration, Cameras & MTR',
      zh: '探索尖沙咀、視角切換與港鐵',
    },
    subtitle: {
      es: 'Camina por Tsim Sha Tsui, North Point y Hong Kong Island',
      en: 'Explore Tsim Sha Tsui, North Point & Hong Kong Island',
      zh: '暢遊尖沙咀、北角及香港島實景地圖',
    },
    bullets: {
      es: [
        'Pulsa V para alternar Primera / Tercera Persona estilo GTA.',
        'Activa "Toque en Mapa" en Ajustes para caminar al estilo Age of Empires.',
        'Baja por las salidas MTR A1 (TST) y B1 (North Point) para tomar el metro.',
      ],
      en: [
        'Press V to switch seamlessly between 1st and 3rd person cameras.',
        'Enable Tap-to-Walk in Settings for Age of Empires style point-and-move.',
        'Enter TST Exit A1 glass cube or North Point Exit B1 orange tiles.',
      ],
      zh: [
        '按 V 鍵隨時切換第一人稱與第三人稱視角。',
        '喺設定開關「地圖點擊移動」體驗即時戰略式行路。',
        '可自由進出尖沙咀站 A1 玻璃出口及北角站 B1 橙磚出口。',
      ],
    },
    accent: 'from-amber-500/30 via-rose-500/20 to-sky-500/30',
    icon: <Compass className="w-5 h-5 text-amber-300" />,
  },
  {
    id: 'bubbles',
    badge: 'CARD 02 · VOICE',
    title: {
      es: 'Diálogos 1m, Globo de Idiomas y Walkie-Talkie',
      en: '1m Dialogues, Language Globe & Walkie-Talkie',
      zh: '1米面對面氣泡、語言地球儀及對講機',
    },
    subtitle: {
      es: 'Acércate de frente a 1 metro y habla manteniendo el micrófono',
      en: 'Approach within 1m from the front and hold the mic button',
      zh: '正面走近 1 米顯示對話，按住咪高峰直接講粵語/英語/西班牙語',
    },
    bullets: {
      es: [
        'Los globos muestran solo tu idioma base a 1 metro de frente al NPC.',
        'Pulsa la pestaña de la esquina para abrir el chat flotante movible y estirable desde abajo-izquierda.',
        'Mantén el botón de micrófono verde (tipo WeChat) para hablar y soltar para enviar.',
      ],
      en: [
        'Bubbles appear cleanly in your system language when standing 1m face-to-face.',
        'Click the bottom-corner tab to open the draggable & bottom-left resizable chat.',
        'Hold the glowing green mic like a walkie-talkie and release to auto-send.',
      ],
      zh: [
        '正面行近 NPC 約 1 米即會顯示所選系統語言嘅精簡氣泡。',
        '點擊右下角展開鍵打開可拖動、左下角可拉伸嘅完整學習視窗。',
        '長按綠色發光咪高峰對講，放手即自動發送並保存對話知識庫。',
      ],
    },
    accent: 'from-emerald-500/30 via-teal-500/20 to-cyan-500/30',
    icon: <MessageSquare className="w-5 h-5 text-emerald-300" />,
  },
  {
    id: 'games',
    badge: 'CARD 03 · ARCADE',
    title: {
      es: 'Pabellón de Juegos y 12 Cajas Misteriosas',
      en: 'Cultural Games Pavilion & 12 Mystery Chests',
      zh: '文化遊戲亭及 12 個神秘寶箱',
    },
    subtitle: {
      es: 'Billar, Futbolín, Parchís, Damas, Ajedrez, Ping-Pong y Quiz HK',
      en: 'Billiards, Foosball, Ludo, Checkers, Chess, Ping-Pong & HK Quiz',
      zh: '桌球、桌上足球、飛行棋、跳棋、國際象棋、乒乓波及尋寶',
    },
    bullets: {
      es: [
        'Visita el Pabellón Cultural de Juegos en el paseo de Salisbury (-70, 30) o pulsa Juegos HK.',
        'Completa los 10 niveles de 3 en Raya, Pares Jyutping y Lugares reales de TST.',
        'Encuentra los 12 cofres dorados repartidos por muelles, azoteas, Harbour Mall y North Point.',
      ],
      en: [
        'Visit Salisbury Cultural Games Pavilion (-70, 30) or click HK Games in the HUD.',
        'Beat all 10 Tic-Tac-Toe levels, Jyutping Pairs & TST Photo Landmarks.',
        'Collect 12 rotating golden chests hidden across piers, rooftops & North Point.',
      ],
      zh: [
        '前往梳士巴利海濱文化遊戲亭或點擊介面「香港遊戲」即時開局。',
        '挑戰 10 關井字過三關、粵拼配對及尖沙咀實景地標問答。',
        '收集分佈於碼頭、天台、海港城及北角嘅 12 個發光神秘寶箱。',
      ],
    },
    accent: 'from-violet-500/30 via-fuchsia-500/20 to-amber-500/30',
    icon: <Gamepad2 className="w-5 h-5 text-violet-300" />,
  },
  {
    id: 'coop',
    badge: 'CARD 04 · CO-OP',
    title: {
      es: 'Modo Cooperativo Wi-Fi y Bluetooth',
      en: 'Wi-Fi & Bluetooth Co-op Multiplayer',
      zh: 'Wi-Fi 連線與藍牙雙人合作模式',
    },
    subtitle: {
      es: 'Invita a un amigo, comparte XP y juega tableros en vivo',
      en: 'Invite a friend, share XP, and play synchronized board games',
      zh: '邀請好友同步漫步香港、即時對話、分享經驗並連線對戰',
    },
    bullets: {
      es: [
        'Crea una sala Wi-Fi de 6 dígitos o empareja un dispositivo por Bluetooth.',
        'Ve el avatar 3D de tu amigo caminando contigo por Tsim Sha Tsui en tiempo real.',
        'Chatea en su globo flotante, compartid XP y retadlo en Billar, Ajedrez o Ping-Pong.',
      ],
      en: [
        'Create a 6-character Wi-Fi room code or pair a nearby Bluetooth device.',
        'See your friend’s 3D avatar exploring Victoria Harbour alongside you in real time.',
        'Chat over overhead bubbles, share Co-op XP & challenge them to board games.',
      ],
      zh: [
        '建立 6 位數 Wi-Fi 房間碼，或以藍牙配對附近裝置。',
        '喺 3D 香港街頭實時見到好友一齊散步同參觀地標。',
        '支援頭頂氣泡即時通訊、共享任務經驗及雙人同步桌遊對戰。',
      ],
    },
    accent: 'from-cyan-500/30 via-blue-500/20 to-emerald-500/30',
    icon: <Users className="w-5 h-5 text-cyan-300" />,
  },
];

export const HolographicManual: React.FC<{ lang: InterfaceLang }> = ({ lang }) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const card = MANUAL_CARDS[pageIdx];

  const prevLabel = lang === 'en' ? 'Previous' : lang === 'zh' ? '上一頁' : 'Anterior';
  const nextLabel = lang === 'en' ? 'Next' : lang === 'zh' ? '下一頁' : 'Siguiente';

  return (
    <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-700/80 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
            {lang === 'en'
              ? 'Holographic Interactive Manual'
              : lang === 'zh'
                ? '全息互動遊戲手冊'
                : 'Manual Holográfico Interactivo'}
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          {pageIdx + 1} / {MANUAL_CARDS.length}
        </span>
      </div>

      {/* 3D Tilt Holographic Foil Card */}
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          setTilt({ rx: -ny * 7, ry: nx * 9 });
        }}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: `perspective(850px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 140ms ease-out',
        }}
        className={`relative overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br ${card.accent} p-4 shadow-2xl`}
      >
        <div className="holo-foil-sheen pointer-events-none absolute inset-0 opacity-85" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-950/70 border border-white/15 text-[10px] font-mono font-bold text-amber-200">
              {card.badge}
            </span>
            <div className="p-1.5 rounded-lg bg-slate-950/70 border border-white/15">{card.icon}</div>
          </div>

          <h4 className="text-sm font-bold text-white leading-snug">{card.title[lang]}</h4>
          <p className="text-xs text-slate-200 font-medium">{card.subtitle[lang]}</p>

          <ul className="space-y-1.5 pt-1">
            {card.bullets[lang].map((line, i) => (
              <li key={i} className="text-[11px] text-slate-100/95 flex items-start gap-2 leading-snug">
                <span className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Pagination Controls */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setPageIdx((p) => (p - 1 + MANUAL_CARDS.length) % MANUAL_CARDS.length)}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>{prevLabel}</span>
        </button>

        <div className="flex items-center gap-1.5">
          {MANUAL_CARDS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPageIdx(idx)}
              className={`h-2 rounded-full transition cursor-pointer ${
                idx === pageIdx ? 'w-5 bg-amber-400' : 'w-2 bg-slate-600 hover:bg-slate-500'
              }`}
              aria-label={c.badge}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPageIdx((p) => (p + 1) % MANUAL_CARDS.length)}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <span>{nextLabel}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

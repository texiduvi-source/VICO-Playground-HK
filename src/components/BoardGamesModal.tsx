import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Trophy,
  RotateCcw,
  Volume2,
  Sparkles,
  Lock,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Save,
  Download,
  Upload,
  Compass,
  Flame,
} from 'lucide-react';
import { BoardGameId, InterfaceLang } from '../game/types';
import { HIDDEN_BOXES_LIST } from '../game/zones/tsim-sha-tsui/hiddenBoxes';
import { speakText } from '../game/audio/ttsEngine';
import { soundEngine } from '../game/audio/soundEngine';
import { SanitizedPhoto } from '../game/photoPrivacy';
import {
  JYUTPING_PAIRS_BANK,
  QUIZ_QUESTIONS_BANK,
  QuizCategory,
} from '../game/games/boardGamesBank';
import { CoopGameEvent } from '../game/net/coopClient';

interface BoardGamesModalProps {
  open: boolean;
  lang: InterfaceLang;
  foundHiddenBoxes: string[];
  boardGameWins: number;
  coopConnected: boolean;
  incomingGameEvent: CoopGameEvent | null;
  playerPos?: { x: number; y: number; z: number };
  onSendCoopGameEvent?: (type: 'game:invite' | 'game:move' | 'game:reset', gameId: string, payload: any) => void;
  onWinReward: (gameId: BoardGameId, xp: number, hkd: number) => void;
  onTeleportToHint?: (x: number, y: number, z: number) => void;
  onSaveGameNow?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (file: File) => void;
  onClose: () => void;
}

const GAME_CATALOG: Array<{
  id: BoardGameId;
  group: 'classic' | 'edu';
  icon: string;
  es: string;
  en: string;
  zh: string;
}> = [
  { id: 'billiards', group: 'classic', icon: '🎱', es: 'Billar', en: 'Billiards', zh: '桌球' },
  { id: 'foosball', group: 'classic', icon: '⚽', es: 'Futbolín', en: 'Foosball', zh: '桌上足球' },
  { id: 'ludo', group: 'classic', icon: '🎲', es: 'Parchís', en: 'Ludo', zh: '飛行棋' },
  { id: 'checkers', group: 'classic', icon: '🔴', es: 'Damas', en: 'Checkers', zh: '國際跳棋' },
  { id: 'chess', group: 'classic', icon: '♟️', es: 'Ajedrez', en: 'Chess', zh: '國際象棋' },
  { id: 'pingpong', group: 'classic', icon: '🏓', es: 'Ping Pong', en: 'Ping Pong', zh: '乒乓波' },
  { id: 'quiz', group: 'edu', icon: '🎓', es: 'Quiz Cantonés', en: 'Cantonese Quiz', zh: '粵語問答' },
  { id: 'cantonese_tones', group: 'edu', icon: '🎵', es: '6 Tonos y Desafío', en: '6-Tone Challenge', zh: '六聲調挑戰' },
  { id: 'jyutping_pairs', group: 'edu', icon: '🧩', es: 'Pares Jyutping', en: 'Jyutping Pairs', zh: '粵拼配對' },
  { id: 'tictactoe_10', group: 'edu', icon: '❌', es: '3 en Raya (10 Niv.)', en: 'Tic-Tac-Toe (10 Lvl)', zh: '十關過三關' },
  { id: 'tst_places', group: 'edu', icon: '📸', es: 'Lugares de TST', en: 'TST Landmarks', zh: '尖沙咀地標' },
  { id: 'hidden_boxes', group: 'edu', icon: '🧰', es: 'Cajas Escondidas', en: 'Hidden Chests', zh: '十二個寶箱' },
];

// =====================================================================
// 1. BILLIARDS (vs PC & vs Persona + Realistic Collision SFX)
// =====================================================================
const BilliardsGame: React.FC<{ onWin: () => void }> = ({ onWin }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [turn, setTurn] = useState<1 | 2>(1);
  const [movingUi, setMovingUi] = useState(false);
  const wonRef = useRef(false);
  const modeRef = useRef<'pc' | 'pvp'>('pc');
  modeRef.current = mode;
  const turnRef = useRef<1 | 2>(1);
  turnRef.current = turn;

  const stateRef = useRef({
    balls: [] as Array<{ id: number; x: number; y: number; vx: number; vy: number; color: string; alive: boolean }>,
    aimAngle: 0,
    wasMoving: false,
    shotScored: false,
    lastAudioAt: 0,
  });

  const resetTable = () => {
    wonRef.current = false;
    setScores({ p1: 0, p2: 0 });
    setTurn(1);
    const colors = ['#facc15', '#2563eb', '#dc2626', '#9333ea', '#ea580c', '#16a34a', '#111827'];
    const balls = [{ id: 0, x: 110, y: 120, vx: 0, vy: 0, color: '#ffffff', alive: true }];
    let idx = 0;
    for (let col = 0; col < 3; col++) {
      for (let row = 0; row <= col; row++) {
        balls.push({
          id: idx + 1,
          x: 310 + col * 20,
          y: 120 + (row - col * 0.5) * 21,
          vx: 0,
          vy: 0,
          color: colors[idx % colors.length],
          alive: true,
        });
        idx++;
      }
    }
    stateRef.current.balls = balls;
    stateRef.current.wasMoving = false;
    stateRef.current.shotScored = false;
  };

  useEffect(() => {
    resetTable();
    let raf = 0;
    const pockets = [
      [14, 14],
      [230, 12],
      [446, 14],
      [14, 226],
      [230, 228],
      [446, 226],
    ];
    const loop = () => {
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (cv && ctx) {
        const balls = stateRef.current.balls;
        let moving = false;

        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          if (!b.alive) continue;
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.978;
          b.vy *= 0.978;
          if (Math.hypot(b.vx, b.vy) < 0.08) {
            b.vx = 0;
            b.vy = 0;
          } else {
            moving = true;
          }
          let bounced = false;
          if (b.x < 18) {
            b.x = 18;
            b.vx = Math.abs(b.vx) * 0.88;
            bounced = true;
          }
          if (b.x > 442) {
            b.x = 442;
            b.vx = -Math.abs(b.vx) * 0.88;
            bounced = true;
          }
          if (b.y < 18) {
            b.y = 18;
            b.vy = Math.abs(b.vy) * 0.88;
            bounced = true;
          }
          if (b.y > 222) {
            b.y = 222;
            b.vy = -Math.abs(b.vy) * 0.88;
            bounced = true;
          }
          if (bounced && performance.now() - stateRef.current.lastAudioAt > 45) {
            stateRef.current.lastAudioAt = performance.now();
            soundEngine.playBilliardHit(0.35);
          }

          for (const [px, py] of pockets) {
            if (Math.hypot(b.x - px, b.y - py) < 16) {
              if (b.id === 0) {
                b.x = 110;
                b.y = 120;
                b.vx = 0;
                b.vy = 0;
              } else {
                b.alive = false;
                soundEngine.playBilliardHit(0.95);
                stateRef.current.shotScored = true;
                const shooter = turnRef.current;
                setScores((prev) => {
                  const next = shooter === 1 ? { ...prev, p1: prev.p1 + 1 } : { ...prev, p2: prev.p2 + 1 };
                  if (next.p1 >= 4 && !wonRef.current) {
                    wonRef.current = true;
                    onWin();
                  }
                  return next;
                });
              }
            }
          }
        }

        // Pairwise elastic collisions with audio
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i];
            const b = balls[j];
            if (!a.alive || !b.alive) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            if (d > 0 && d < 18) {
              const nx = dx / d;
              const ny = dy / d;
              const overlap = (18 - d) / 2;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
              const dvx = a.vx - b.vx;
              const dvy = a.vy - b.vy;
              const dot = dvx * nx + dvy * ny;
              if (dot > 0) {
                a.vx -= dot * nx;
                a.vy -= dot * ny;
                b.vx += dot * nx;
                b.vy += dot * ny;
                if (performance.now() - stateRef.current.lastAudioAt > 35) {
                  stateRef.current.lastAudioAt = performance.now();
                  soundEngine.playBilliardHit(Math.min(1, dot / 9));
                }
              }
            }
          }
        }

        // Turn progression when balls settle
        if (stateRef.current.wasMoving && !moving) {
          setMovingUi(false);
          if (!stateRef.current.shotScored) {
            const nextTurn: 1 | 2 = turnRef.current === 1 ? 2 : 1;
            setTurn(nextTurn);
            turnRef.current = nextTurn;
            if (modeRef.current === 'pc' && nextTurn === 2) {
              setTimeout(() => {
                const cue = stateRef.current.balls[0];
                const target = stateRef.current.balls.find((x) => x.id !== 0 && x.alive);
                if (cue && target) {
                  const ang = Math.atan2(target.y - cue.y, target.x - cue.x) + (Math.random() - 0.5) * 0.14;
                  stateRef.current.aimAngle = ang;
                  stateRef.current.shotScored = false;
                  stateRef.current.wasMoving = true;
                  setMovingUi(true);
                  cue.vx = Math.cos(ang) * 9.8;
                  cue.vy = Math.sin(ang) * 9.8;
                  soundEngine.playBilliardHit(0.8);
                }
              }, 550);
            }
          } else {
            stateRef.current.shotScored = false;
            if (modeRef.current === 'pc' && turnRef.current === 2) {
              setTimeout(() => {
                const cue = stateRef.current.balls[0];
                const target = stateRef.current.balls.find((x) => x.id !== 0 && x.alive);
                if (cue && target) {
                  const ang = Math.atan2(target.y - cue.y, target.x - cue.x);
                  stateRef.current.shotScored = false;
                  stateRef.current.wasMoving = true;
                  cue.vx = Math.cos(ang) * 9.5;
                  cue.vy = Math.sin(ang) * 9.5;
                  soundEngine.playBilliardHit(0.8);
                }
              }, 550);
            }
          }
        } else if (moving && !stateRef.current.wasMoving) {
          setMovingUi(true);
        }
        stateRef.current.wasMoving = moving;

        // Draw Table
        ctx.fillStyle = '#065f46';
        ctx.fillRect(0, 0, 460, 240);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 14;
        ctx.strokeRect(0, 0, 460, 240);

        for (const [px, py] of pockets) {
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.arc(px, py, 13, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const b of balls) {
          if (!b.alive) continue;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        const cue = balls[0];
        if (cue && !moving) {
          ctx.strokeStyle = turnRef.current === 1 ? 'rgba(253, 224, 71, 0.8)' : 'rgba(56, 189, 248, 0.8)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(cue.x, cue.y);
          ctx.lineTo(cue.x + Math.cos(stateRef.current.aimAngle) * 75, cue.y + Math.sin(stateRef.current.aimAngle) * 75);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const shootAtPointer = (clientX: number, clientY: number) => {
    if (movingUi) return;
    if (mode === 'pc' && turn === 2) return;
    const cv = canvasRef.current;
    const cue = stateRef.current.balls[0];
    if (!cv || !cue) return;
    const rect = cv.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 460;
    const y = ((clientY - rect.top) / rect.height) * 240;
    const ang = Math.atan2(y - cue.y, x - cue.x);
    stateRef.current.aimAngle = ang;
    stateRef.current.shotScored = false;
    stateRef.current.wasMoving = true;
    cue.vx = Math.cos(ang) * 10.8;
    cue.vy = Math.sin(ang) * 10.8;
    soundEngine.playBilliardHit(0.85);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              resetTable();
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              resetTable();
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Persona (2J)
          </button>
        </div>
        <span className="text-emerald-300 font-bold">
          J1: {scores.p1}/4 · {mode === 'pc' ? 'PC' : 'J2'}: {scores.p2}/4 · Turno:{' '}
          <span className="text-amber-300">{turn === 1 ? 'Jugador 1' : mode === 'pc' ? 'PC' : 'Jugador 2'}</span>
        </span>
        <button type="button" onClick={resetTable} className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 flex items-center gap-1 cursor-pointer">
          <RotateCcw className="w-3 h-3" /> Reiniciar
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={460}
        height={240}
        onMouseMove={(e) => {
          const cv = canvasRef.current;
          const cue = stateRef.current.balls[0];
          if (!cv || !cue) return;
          const rect = cv.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 460;
          const y = ((e.clientY - rect.top) / rect.height) * 240;
          stateRef.current.aimAngle = Math.atan2(y - cue.y, x - cue.x);
        }}
        onClick={(e) => shootAtPointer(e.clientX, e.clientY)}
        className="w-full max-w-[560px] mx-auto block rounded-2xl border-2 border-amber-700/60 cursor-crosshair shadow-xl"
      />
    </div>
  );
};

// =====================================================================
// 2. FOOSBALL (vs PC & vs Jugador + Solid Backs on Footballers)
// =====================================================================
const FoosballGame: React.FC<{ onWin: () => void }> = ({ onWin }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [score, setScore] = useState({ p1: 0, p2: 0 });
  const p1OffsetRef = useRef(0);
  const p2OffsetRef = useRef(0);
  const modeRef = useRef<'pc' | 'pvp'>('pc');
  modeRef.current = mode;
  const wonRef = useRef(false);

  useEffect(() => {
    const keys: Record<string, boolean> = {};
    const onKd = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKu = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKd);
    window.addEventListener('keyup', onKu);

    const ball = { x: 230, y: 120, vx: 3.4, vy: 2.3 };
    let raf = 0;

    const resetBall = (dir: number) => {
      ball.x = 230;
      ball.y = 120;
      ball.vx = dir * 3.6;
      ball.vy = (Math.random() - 0.5) * 4.4;
    };

    const step = () => {
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (cv && ctx) {
        if (keys['KeyW']) p1OffsetRef.current = Math.max(-55, p1OffsetRef.current - 3.6);
        if (keys['KeyS']) p1OffsetRef.current = Math.min(55, p1OffsetRef.current + 3.6);

        if (modeRef.current === 'pvp') {
          if (keys['ArrowUp']) p2OffsetRef.current = Math.max(-55, p2OffsetRef.current - 3.6);
          if (keys['ArrowDown']) p2OffsetRef.current = Math.min(55, p2OffsetRef.current + 3.6);
        } else {
          p2OffsetRef.current += (ball.y - 120 - p2OffsetRef.current) * 0.085;
          p2OffsetRef.current = Math.max(-55, Math.min(55, p2OffsetRef.current));
        }

        const prevX = ball.x;
        ball.x += ball.vx;
        ball.y += ball.vy;
        if (ball.y < 12 || ball.y > 228) {
          ball.vy = -ball.vy;
          ball.y = Math.max(12, Math.min(228, ball.y));
        }

        // Goals
        if (ball.x < 8 && ball.y > 75 && ball.y < 165) {
          soundEngine.playBilliardHit(1.0);
          setScore((s) => ({ ...s, p2: s.p2 + 1 }));
          resetBall(1);
        } else if (ball.x > 452 && ball.y > 75 && ball.y < 165) {
          soundEngine.playBilliardHit(1.0);
          setScore((s) => {
            const next = { ...s, p1: s.p1 + 1 };
            if (next.p1 >= 5 && !wonRef.current) {
              wonRef.current = true;
              onWin();
            }
            return next;
          });
          resetBall(-1);
        } else if (ball.x < 12 || ball.x > 448) {
          ball.vx = -ball.vx;
          ball.x = Math.max(12, Math.min(448, ball.x));
        }

        const p1Rods = [70, 175, 290];
        const p2Rods = [125, 240, 390];
        const menY = [65, 120, 175];

        // Solid front AND solid back collisions on every footballer!
        const handleRodCollision = (rx: number, offset: number, isP1: boolean) => {
          for (const my of menY) {
            const py = my + offset;
            if (Math.abs(ball.y - py) < 13 && Math.abs(ball.x - rx) < 12) {
              const hitFromLeft = prevX < rx || ball.vx > 0;
              if (isP1) {
                // If ball came from BEHIND P1 (moving left from rx+ toward rx), bounce back RIGHT!
                // If ball came from P1's back side (left side moving right), bounce LEFT or push solid!
                ball.vx = hitFromLeft ? -Math.max(3.2, Math.abs(ball.vx) * 1.04) : Math.max(3.6, Math.abs(ball.vx) * 1.06);
                ball.x = hitFromLeft ? rx - 12.5 : rx + 12.5;
              } else {
                ball.vx = hitFromLeft ? -Math.max(3.6, Math.abs(ball.vx) * 1.06) : Math.max(3.2, Math.abs(ball.vx) * 1.04);
                ball.x = hitFromLeft ? rx - 12.5 : rx + 12.5;
              }
              ball.vy += (ball.y - py) * 0.14;
              soundEngine.playBilliardHit(0.5);
            }
          }
        };

        for (const rx of p1Rods) handleRodCollision(rx, p1OffsetRef.current, true);
        for (const rx of p2Rods) handleRodCollision(rx, p2OffsetRef.current, false);

        ball.vx = Math.max(-7.5, Math.min(7.5, ball.vx));
        ball.vy = Math.max(-6.5, Math.min(6.5, ball.vy));

        // Pitch render
        ctx.fillStyle = '#15803d';
        ctx.fillRect(0, 0, 460, 240);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(8, 8, 444, 224);
        ctx.beginPath();
        ctx.moveTo(230, 8);
        ctx.lineTo(230, 232);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(230, 120, 32, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 75, 10, 90);
        ctx.fillRect(450, 75, 10, 90);

        // P1 Red Team (with solid dark-red back armor indicator)
        for (const rx of p1Rods) {
          ctx.strokeStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(rx, 8);
          ctx.lineTo(rx, 232);
          ctx.stroke();
          for (const my of menY) {
            const py = my + p1OffsetRef.current;
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(rx - 6, py - 10, 4, 20);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(rx - 2, py - 10, 8, 20);
          }
        }
        // P2 Blue Team (with solid dark-blue back armor indicator)
        for (const rx of p2Rods) {
          ctx.strokeStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(rx, 8);
          ctx.lineTo(rx, 232);
          ctx.stroke();
          for (const my of menY) {
            const py = my + p2OffsetRef.current;
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(rx - 6, py - 10, 8, 20);
            ctx.fillStyle = '#0369a1';
            ctx.fillRect(rx + 2, py - 10, 4, 20);
          }
        }

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKd);
      window.removeEventListener('keyup', onKu);
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              setScore({ p1: 0, p2: 0 });
            }}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              setScore({ p1: 0, p2: 0 });
            }}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Jugador (W/S vs ↑/↓)
          </button>
        </div>
        <span className="text-rose-400">Rojo J1: {score.p1} / 5</span>
        <span className="text-sky-400">{mode === 'pc' ? 'PC Azul' : 'Azul J2'}: {score.p2}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={460}
        height={240}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width;
          const ny = ((e.clientY - rect.top) / rect.height) * 240;
          const off = Math.max(-55, Math.min(55, ny - 120));
          if (mode === 'pvp' && nx > 0.5) p2OffsetRef.current = off;
          else p1OffsetRef.current = off;
        }}
        onTouchMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            const nx = (t.clientX - rect.left) / rect.width;
            const ny = ((t.clientY - rect.top) / rect.height) * 240;
            const off = Math.max(-55, Math.min(55, ny - 120));
            if (mode === 'pvp' && nx > 0.5) p2OffsetRef.current = off;
            else p1OffsetRef.current = off;
          }
        }}
        className="w-full max-w-[560px] mx-auto block rounded-2xl border-2 border-slate-600 cursor-ns-resize touch-none"
      />
      <p className="text-[11px] text-center text-slate-400">
        Espaldas sólidas activadas: los rebotes por detrás devuelven la pelota hacia atrás.
      </p>
    </div>
  );
};

// =====================================================================
// 3. PING PONG (10 Niveles + Velocidad + Obstáculos + Cajas Explosivas Multi-Bola + vs PC / vs Usuario)
// =====================================================================
const PingPongGame: React.FC<{ onWin: () => void }> = ({ onWin }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [level, setLevel] = useState(1);
  const [speedMult, setSpeedMult] = useState(1.0);
  const [score, setScore] = useState({ p1: 0, p2: 0 });
  const playerYRef = useRef(120);
  const p2YRef = useRef(120);
  const levelRef = useRef(1);
  levelRef.current = level;
  const speedRef = useRef(1.0);
  speedRef.current = speedMult;
  const modeRef = useRef<'pc' | 'pvp'>('pc');
  modeRef.current = mode;
  const wonRef = useRef(false);

  useEffect(() => {
    const keys: Record<string, boolean> = {};
    const onKd = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKu = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKd);
    window.addEventListener('keyup', onKu);

    const balls: Array<{ x: number; y: number; vx: number; vy: number; bonus?: boolean }> = [
      { x: 230, y: 120, vx: -4.0, vy: 2.6 },
    ];
    let obstacles: Array<{ x: number; y: number; r: number; dy: number }> = [];
    let bombs: Array<{ x: number; y: number; r: number; active: boolean; timer: number }> = [];
    let activeForLevel = -1;

    const rebuildLevelFeatures = (lvl: number) => {
      activeForLevel = lvl;
      obstacles = [];
      bombs = [];
      const obsCount = Math.min(3, Math.ceil(lvl / 2));
      for (let i = 0; i < obsCount; i++) {
        obstacles.push({
          x: 155 + i * 70,
          y: 65 + (i % 2) * 100,
          r: 12 + (lvl >= 5 ? 3 : 0),
          dy: (i % 2 === 0 ? 1 : -1) * (0.9 + lvl * 0.14),
        });
      }
      if (lvl >= 6) {
        const bombCount = lvl - 4; // 2..6 explosive multi-ball crates
        for (let i = 0; i < Math.min(4, bombCount); i++) {
          bombs.push({
            x: 150 + ((i * 52) % 160),
            y: 48 + ((i * 46) % 144),
            r: 13,
            active: true,
            timer: 0,
          });
        }
      }
    };

    let raf = 0;
    const step = () => {
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (cv && ctx) {
        if (activeForLevel !== levelRef.current) {
          rebuildLevelFeatures(levelRef.current);
          balls.length = 0;
          balls.push({ x: 230, y: 120, vx: -4.0, vy: 2.6 });
        }

        if (keys['KeyW']) playerYRef.current = Math.max(30, playerYRef.current - 5);
        if (keys['KeyS']) playerYRef.current = Math.min(210, playerYRef.current + 5);

        if (modeRef.current === 'pvp') {
          if (keys['ArrowUp']) p2YRef.current = Math.max(30, p2YRef.current - 5);
          if (keys['ArrowDown']) p2YRef.current = Math.min(210, p2YRef.current + 5);
        } else {
          const lead = balls[0] || { y: 120 };
          p2YRef.current += (lead.y - p2YRef.current) * (0.09 + levelRef.current * 0.01);
        }

        // Move obstacles
        for (const ob of obstacles) {
          ob.y += ob.dy;
          if (ob.y < 24 || ob.y > 216) ob.dy = -ob.dy;
        }
        // Respawn exploded bombs after cooldown
        for (const bm of bombs) {
          if (!bm.active) {
            bm.timer -= 1;
            if (bm.timer <= 0) bm.active = true;
          }
        }

        const spd = speedRef.current;
        for (let bi = balls.length - 1; bi >= 0; bi--) {
          const b = balls[bi];
          b.x += b.vx * spd;
          b.y += b.vy * spd;
          if (b.y < 10 || b.y > 230) {
            b.vy = -b.vy;
            b.y = Math.max(10, Math.min(230, b.y));
          }

          // P1 Paddle
          if (b.x < 34 && b.x > 16 && Math.abs(b.y - playerYRef.current) < 32) {
            b.vx = Math.abs(b.vx) * 1.03;
            b.vy += (b.y - playerYRef.current) * 0.13;
            soundEngine.playBilliardHit(0.5);
          }
          // P2 / AI Paddle
          if (b.x > 426 && b.x < 444 && Math.abs(b.y - p2YRef.current) < 32) {
            b.vx = -Math.abs(b.vx) * 1.03;
            b.vy += (b.y - p2YRef.current) * 0.12;
            soundEngine.playBilliardHit(0.5);
          }

          // Bouncing obstacles
          for (const ob of obstacles) {
            const dx = b.x - ob.x;
            const dy = b.y - ob.y;
            const d = Math.hypot(dx, dy);
            if (d < ob.r + 7 && d > 0.01) {
              const nx = dx / d;
              const ny = dy / d;
              const dot = b.vx * nx + b.vy * ny;
              b.vx -= 2 * dot * nx;
              b.vy -= 2 * dot * ny;
              b.x = ob.x + nx * (ob.r + 8);
              b.y = ob.y + ny * (ob.r + 8);
              soundEngine.playBilliardHit(0.6);
            }
          }

          // Explosive Multi-Ball Bonus Targets (Levels 6-10)
          for (const bm of bombs) {
            if (bm.active && Math.hypot(b.x - bm.x, b.y - bm.y) < bm.r + 8) {
              bm.active = false;
              bm.timer = 260;
              soundEngine.playExplosionSfx();
              if (balls.length < 4) {
                balls.push({ x: bm.x, y: bm.y, vx: b.vx >= 0 ? 3.8 : -3.8, vy: -b.vy || 2.5, bonus: true });
                balls.push({ x: bm.x, y: bm.y, vx: b.vx >= 0 ? -3.8 : 3.8, vy: b.vy * -0.9 || -2.5, bonus: true });
              }
            }
          }

          if (b.x < 0) {
            setScore((s) => ({ ...s, p2: s.p2 + 1 }));
            if (b.bonus && balls.length > 1) {
              balls.splice(bi, 1);
            } else {
              b.x = 230;
              b.y = 120;
              b.vx = 4;
              b.vy = (Math.random() - 0.5) * 4;
            }
          } else if (b.x > 460) {
            setScore((s) => {
              const n = { ...s, p1: s.p1 + 1 };
              if (n.p1 >= 7 && !wonRef.current) {
                wonRef.current = true;
                onWin();
              }
              return n;
            });
            if (b.bonus && balls.length > 1) {
              balls.splice(bi, 1);
            } else {
              b.x = 230;
              b.y = 120;
              b.vx = -4;
              b.vy = (Math.random() - 0.5) * 4;
            }
          }
        }

        // Draw Table
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(0, 0, 460, 240);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(4, 4, 452, 232);
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(230, 0);
        ctx.lineTo(230, 240);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw Obstacles
        for (const ob of obstacles) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Draw Explosive Multi-Ball Bombs
        for (const bm of bombs) {
          if (!bm.active) continue;
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💥', bm.x, bm.y + 4);
        }

        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(18, playerYRef.current - 28, 10, 56);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(432, p2YRef.current - 28, 10, 56);

        for (const b of balls) {
          ctx.fillStyle = b.bonus ? '#f43f5e' : '#fef08a';
          ctx.beginPath();
          ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKd);
      window.removeEventListener('keyup', onKu);
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              setScore({ p1: 0, p2: 0 });
              wonRef.current = false;
            }}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              setScore({ p1: 0, p2: 0 });
              wonRef.current = false;
            }}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Usuario (W/S vs ↑/↓)
          </button>
        </div>
        <span className="text-amber-300">J1: {score.p1}/7</span>
        <span className="text-sky-300">{mode === 'pc' ? 'PC' : 'J2'}: {score.p2}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-bold text-slate-300">Nivel:</span>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => {
                setLevel(lv);
                setScore({ p1: 0, p2: 0 });
                wonRef.current = false;
              }}
              className={`w-6 h-6 rounded-md font-bold cursor-pointer ${
                level === lv ? 'bg-amber-500 text-slate-950' : lv >= 6 ? 'bg-rose-950/60 text-rose-300 border border-rose-500/40' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {lv}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-slate-300 font-semibold">
          <span>Velocidad {speedMult.toFixed(1)}x</span>
          <input
            type="range"
            min={0.6}
            max={2.0}
            step={0.1}
            value={speedMult}
            onChange={(e) => setSpeedMult(Number(e.target.value))}
            className="w-24 accent-amber-400"
          />
        </label>
      </div>

      <canvas
        ref={canvasRef}
        width={460}
        height={240}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width;
          const py = Math.max(30, Math.min(210, ((e.clientY - rect.top) / rect.height) * 240));
          if (mode === 'pvp' && nx > 0.5) p2YRef.current = py;
          else playerYRef.current = py;
        }}
        onTouchMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            const nx = (t.clientX - rect.left) / rect.width;
            const py = Math.max(30, Math.min(210, ((t.clientY - rect.top) / rect.height) * 240));
            if (mode === 'pvp' && nx > 0.5) p2YRef.current = py;
            else playerYRef.current = py;
          }
        }}
        className="w-full max-w-[560px] mx-auto block rounded-2xl border-2 border-white/40 cursor-ns-resize touch-none"
      />
      <p className="text-[11px] text-center text-slate-400">
        {level <= 5
          ? `Nivel ${level} (1-5): Obstáculos móviles en pista.`
          : `Nivel ${level} (6-10): Obstáculos + Cajas explosivas 💥 que multiplican las pelotas.`}
      </p>
    </div>
  );
};

// =====================================================================
// 4. LUDO / PARCHÍS (Genuine 4-Color Cross Board + Rolling Die + vs PC / vs Persona)
// =====================================================================
type LudoColor = 'red' | 'blue' | 'yellow' | 'green';

// 52-cell outer loop perimeter (clockwise starting from Red exit at [6,1])
const LUDO_OUTER_PATH: Array<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const HOME_STREAKS: Record<LudoColor, Array<[number, number]>> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  blue: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  green: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

const START_OFFSET: Record<LudoColor, number> = {
  red: 0,
  blue: 13,
  yellow: 26,
  green: 39,
};

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const LudoGame: React.FC<{ onWin: () => void }> = ({ onWin }) => {
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [tokens, setTokens] = useState<Record<LudoColor, [number, number]>>({
    red: [-1, -1],
    blue: [-1, -1],
    yellow: [-1, -1],
    green: [-1, -1],
  });
  const [turn, setTurn] = useState<LudoColor>('red');
  const [dice, setDice] = useState<number>(6);
  const [rolling, setRolling] = useState(false);
  const [msg, setMsg] = useState('Rojo (Tú): Tira el dado. Saca 6 o avanza tus 2 fichas hasta la meta.');

  const resetLudo = () => {
    setTokens({ red: [-1, -1], blue: [-1, -1], yellow: [-1, -1], green: [-1, -1] });
    setTurn('red');
    setDice(6);
    setRolling(false);
    setMsg('Tablero de 4 colores listo. ¡Tira el dado!');
  };

  const getCoordForProgress = (color: LudoColor, prog: number, slot: number): [number, number] => {
    if (prog < 0) {
      if (color === 'red') return [slot === 0 ? 2 : 3, 2];
      if (color === 'blue') return [2, slot === 0 ? 11 : 12];
      if (color === 'yellow') return [slot === 0 ? 11 : 12, 12];
      return [12, slot === 0 ? 2 : 3];
    }
    if (prog >= 56) return [7, 7];
    if (prog >= 51) return HOME_STREAKS[color][prog - 51];
    return LUDO_OUTER_PATH[(START_OFFSET[color] + prog) % 52];
  };

  const advanceColor = (color: LudoColor, roll: number, curTokens: Record<LudoColor, [number, number]>) => {
    const arr = [...curTokens[color]] as [number, number];
    let moved = false;
    // Prefer freeing a base token on 6 (or any token on 5/6 if both in base)
    const baseIdx = arr.findIndex((p) => p < 0);
    if (baseIdx >= 0 && (roll === 6 || arr.every((p) => p < 0))) {
      arr[baseIdx] = 0;
      moved = true;
    } else {
      const movable = arr.findIndex((p) => p >= 0 && p < 56);
      if (movable >= 0) {
        arr[movable] = Math.min(56, arr[movable] + roll);
        moved = true;
      }
    }
    const nextTokens = { ...curTokens, [color]: arr };
    setTokens(nextTokens);
    if (arr.every((p) => p >= 56)) {
      setMsg(`🏆 ¡Equipo ${color.toUpperCase()} ganó el Parchís!`);
      if (color === 'red') onWin();
      return { nextTokens, won: true };
    }
    return { nextTokens, won: false, moved };
  };

  const triggerRoll = () => {
    if (rolling) return;
    if (mode === 'pc' && turn !== 'red') return;
    setRolling(true);
    soundEngine.playDiceRoll();

    let ticks = 0;
    const spin = setInterval(() => {
      setDice(1 + Math.floor(Math.random() * 6));
      ticks++;
      if (ticks >= 7) {
        clearInterval(spin);
        const finalDie = 1 + Math.floor(Math.random() * 6);
        setDice(finalDie);
        setRolling(false);
        const res = advanceColor(turn, finalDie, tokens);
        if (res.won) return;

        const order: LudoColor[] = ['red', 'blue', 'yellow', 'green'];
        const nextTurn = order[(order.indexOf(turn) + 1) % 4];
        setTurn(nextTurn);

        if (mode === 'pc') {
          setMsg(`Sacaste ${finalDie}. Turno de ${nextTurn.toUpperCase()}...`);
          // Run AI turns for blue, yellow, green sequentially
          const runAiStep = (c: LudoColor, curMap: Record<LudoColor, [number, number]>) => {
            setTimeout(() => {
              const ad = 1 + Math.floor(Math.random() * 6);
              setDice(ad);
              soundEngine.playDiceRoll();
              const aiRes = advanceColor(c, ad, curMap);
              if (aiRes.won) return;
              const upcoming = order[(order.indexOf(c) + 1) % 4];
              setTurn(upcoming);
              if (upcoming !== 'red') {
                runAiStep(upcoming, aiRes.nextTokens);
              } else {
                setMsg(`¡Tu turno (Rojo)! El último dado fue ${ad}.`);
              }
            }, 420);
          };
          runAiStep(nextTurn, res.nextTokens);
        } else {
          setMsg(`Equipo ${turn.toUpperCase()} sacó ${finalDie}. Turno de ${nextTurn.toUpperCase()}.`);
        }
      }
    }, 65);
  };

  const colorHex: Record<LudoColor, string> = {
    red: '#ef4444',
    blue: '#3b82f6',
    yellow: '#eab308',
    green: '#22c55e',
  };

  // Precompute token positions by cell "r_c"
  const tokenMap = new Map<string, Array<{ color: LudoColor; idx: number }>>();
  (['red', 'blue', 'yellow', 'green'] as LudoColor[]).forEach((c) => {
    tokens[c].forEach((prog, idx) => {
      const [rr, cc] = getCoordForProgress(c, prog, idx);
      const key = `${rr}_${cc}`;
      const list = tokenMap.get(key) || [];
      list.push({ color: c, idx });
      tokenMap.set(key, list);
    });
  });

  const outerCellSet = new Map<string, number>();
  LUDO_OUTER_PATH.forEach(([r, c], idx) => outerCellSet.set(`${r}_${c}`, idx));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              resetLudo();
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC (4 Colores)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              resetLudo();
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Persona (Local)
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerRoll}
            disabled={rolling || (mode === 'pc' && turn !== 'red')}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            <span className={rolling ? 'animate-spin inline-block' : 'inline-block'}>🎲</span>
            <span>Tirar Dado ({dice})</span>
          </button>
          <button type="button" onClick={resetLudo} className="p-1.5 rounded-lg bg-slate-800 text-slate-200 cursor-pointer">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <p className="text-[11px] text-center font-semibold text-amber-200">{msg}</p>

      {/* Genuine 15x15 Four-Color Ludo Cross Board with Animated Rolling Center Die */}
      <div className="relative w-full max-w-[390px] aspect-square mx-auto grid grid-cols-15 grid-rows-15 rounded-xl overflow-hidden border-2 border-amber-500/60 shadow-2xl bg-white">
        {Array.from({ length: 15 }, (_, r) =>
          Array.from({ length: 15 }, (_, c) => {
            const key = `${r}_${c}`;
            const outerIdx = outerCellSet.get(key);
            const inRedHome = r < 6 && c < 6;
            const inBlueHome = r < 6 && c > 8;
            const inGreenHome = r > 8 && c < 6;
            const inYellowHome = r > 8 && c > 8;
            const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;

            let bg = '#f8fafc';
            let star = false;
            if (inRedHome) bg = '#ef4444';
            else if (inBlueHome) bg = '#3b82f6';
            else if (inYellowHome) bg = '#eab308';
            else if (inGreenHome) bg = '#22c55e';
            else if (inCenter) bg = '#0f172a';
            else if (r === 7 && c >= 1 && c <= 5) bg = '#fca5a5';
            else if (c === 7 && r >= 1 && r <= 5) bg = '#93c5fd';
            else if (r === 7 && c >= 9 && c <= 13) bg = '#fde047';
            else if (c === 7 && r >= 9 && r <= 13) bg = '#86efac';
            else if (outerIdx !== undefined) {
              if (outerIdx === 0) bg = '#ef4444';
              else if (outerIdx === 13) bg = '#3b82f6';
              else if (outerIdx === 26) bg = '#eab308';
              else if (outerIdx === 39) bg = '#22c55e';
              else if (SAFE_INDICES.has(outerIdx)) star = true;
            }

            const cellTokens = tokenMap.get(key) || [];
            return (
              <div
                key={key}
                style={{ backgroundColor: bg }}
                className="border-[0.5px] border-slate-400/50 flex items-center justify-center relative text-[9px]"
              >
                {star && cellTokens.length === 0 && <span className="text-slate-600">★</span>}
                {cellTokens.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-0.5">
                    {cellTokens.map((tk) => (
                      <span
                        key={`${tk.color}_${tk.idx}`}
                        style={{ backgroundColor: colorHex[tk.color] }}
                        className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-md"
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Animated Center Rolling Die */}
        <button
          type="button"
          onClick={triggerRoll}
          title="Tirar dado"
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-xl bg-white text-slate-950 font-black text-xl shadow-[0_0_20px_rgba(251,191,36,0.75)] border-2 border-amber-500 flex flex-col items-center justify-center cursor-pointer transition-transform ${
            rolling ? 'scale-125 rotate-[360deg]' : 'hover:scale-105'
          }`}
        >
          <span>{dice}</span>
          <span className="text-[7px] uppercase tracking-wider font-bold text-slate-600">{turn}</span>
        </button>
      </div>
    </div>
  );
};

// =====================================================================
// 5. CHECKERS (vs PC & vs Persona + Metallic SFX)
// =====================================================================
type CheckerCell = null | { team: 'r' | 'b'; king: boolean };

function initCheckersBoard(): CheckerCell[][] {
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => {
      if ((r + c) % 2 === 1) {
        if (r < 3) return { team: 'b', king: false };
        if (r > 4) return { team: 'r', king: false };
      }
      return null;
    })
  );
}

const CheckersGame: React.FC<{
  coopConnected: boolean;
  incomingMove: CoopGameEvent | null;
  onSyncMove?: (payload: any) => void;
  onWin: () => void;
}> = ({ coopConnected, incomingMove, onSyncMove, onWin }) => {
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [board, setBoard] = useState<CheckerCell[][]>(() => initCheckersBoard());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [turn, setTurn] = useState<'r' | 'b'>('r');

  useEffect(() => {
    const payload = incomingMove?.payload as { board?: CheckerCell[][]; nextTurn?: 'r' | 'b' } | null | undefined;
    if (incomingMove?.gameId === 'checkers' && incomingMove.type === 'game:move' && Array.isArray(payload?.board)) {
      setBoard(payload.board);
      setTurn(payload.nextTurn || 'r');
    }
  }, [incomingMove]);

  const getMoves = (b: CheckerCell[][], r: number, c: number) => {
    const piece = b[r][c];
    if (!piece) return [];
    const dirs = piece.king ? [-1, 1] : piece.team === 'r' ? [-1] : [1];
    const moves: Array<{ nr: number; nc: number; cap?: [number, number] }> = [];
    for (const dr of dirs) {
      for (const dc of [-1, 1]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          if (!b[nr][nc]) moves.push({ nr, nc });
          else if (b[nr][nc]!.team !== piece.team) {
            const jr = nr + dr;
            const jc = nc + dc;
            if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !b[jr][jc]) {
              moves.push({ nr: jr, nc: jc, cap: [nr, nc] });
            }
          }
        }
      }
    }
    return moves;
  };

  const applyAiTurn = (b: CheckerCell[][]) => {
    const allAi: Array<{ r: number; c: number; nr: number; nc: number; cap?: [number, number] }> = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c]?.team === 'b') {
          for (const m of getMoves(b, r, c)) allAi.push({ r, c, ...m });
        }
      }
    }
    if (allAi.length === 0) {
      onWin();
      return;
    }
    const caps = allAi.filter((m) => m.cap);
    const chosen = caps.length > 0 ? caps[0] : allAi[Math.floor(Math.random() * allAi.length)];
    const nb = b.map((row) => row.slice());
    const p = { ...nb[chosen.r][chosen.c]! };
    if (chosen.nr === 7) p.king = true;
    nb[chosen.r][chosen.c] = null;
    if (chosen.cap) nb[chosen.cap[0]][chosen.cap[1]] = null;
    nb[chosen.nr][chosen.nc] = p;
    soundEngine.playMetalCheckerStep();
    setBoard(nb);
    setTurn('r');
  };

  const clickCell = (r: number, c: number) => {
    if (mode === 'pc' && turn !== 'r' && !coopConnected) return;
    const cell = board[r][c];
    if (selected) {
      const [sr, sc] = selected;
      const legal = getMoves(board, sr, sc).find((m) => m.nr === r && m.nc === c);
      if (legal) {
        const nb = board.map((row) => row.slice());
        const p = { ...nb[sr][sc]! };
        if ((p.team === 'r' && r === 0) || (p.team === 'b' && r === 7)) p.king = true;
        nb[sr][sc] = null;
        if (legal.cap) nb[legal.cap[0]][legal.cap[1]] = null;
        nb[r][c] = p;
        soundEngine.playMetalCheckerStep();
        setBoard(nb);
        setSelected(null);

        const enemiesLeft = nb.flat().filter((x) => x && x.team !== p.team).length;
        if (enemiesLeft === 0) {
          onWin();
        } else if (coopConnected || mode === 'pvp') {
          const next = turn === 'r' ? 'b' : 'r';
          setTurn(next);
          if (coopConnected) onSyncMove?.({ board: nb, nextTurn: next });
        } else {
          setTurn('b');
          setTimeout(() => applyAiTurn(nb), 380);
        }
        return;
      }
    }
    if (cell && cell.team === turn) setSelected([r, c]);
    else setSelected(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              setBoard(initCheckersBoard());
              setTurn('r');
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              setBoard(initCheckersBoard());
              setTurn('r');
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Persona (2J)
          </button>
        </div>
        <span className="font-bold text-rose-300">
          Turno: {turn === 'r' ? '🔴 Rojas (J1)' : `⚫ Negras (${mode === 'pc' ? 'PC' : 'J2'})`}
        </span>
        <button
          type="button"
          onClick={() => {
            setBoard(initCheckersBoard());
            setTurn('r');
            setSelected(null);
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Reiniciar
        </button>
      </div>
      <div className="w-[304px] h-[304px] mx-auto grid grid-cols-8 border-2 border-amber-500/40 rounded-lg overflow-hidden">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            return (
              <button
                key={`${r}_${c}`}
                type="button"
                onClick={() => clickCell(r, c)}
                className={`w-[38px] h-[38px] flex items-center justify-center cursor-pointer ${
                  isSel ? 'bg-amber-500/50' : dark ? 'bg-slate-800' : 'bg-slate-200/90'
                }`}
              >
                {cell && (
                  <span
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold shadow ${
                      cell.team === 'r' ? 'bg-rose-500 border-rose-200 text-white' : 'bg-slate-950 border-slate-400 text-amber-300'
                    }`}
                  >
                    {cell.king ? '♛' : ''}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// =====================================================================
// 6. CHESS (vs PC Fácil / Medio / Avanzado + vs Persona + Co-op Sync)
// =====================================================================
type ChessPiece = { t: 'w' | 'b'; k: 'P' | 'R' | 'N' | 'B' | 'Q' | 'K' };
const UNICODE_CHESS: Record<string, string> = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};
const CHESS_VALS: Record<string, number> = { P: 10, N: 32, B: 33, R: 50, Q: 90, K: 900 };

function initChessBoard(): (ChessPiece | null)[][] {
  const back: ChessPiece['k'][] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => {
      if (r === 0) return { t: 'b', k: back[c] };
      if (r === 1) return { t: 'b', k: 'P' };
      if (r === 6) return { t: 'w', k: 'P' };
      if (r === 7) return { t: 'w', k: back[c] };
      return null;
    })
  );
}

function getLegalChessMoves(b: (ChessPiece | null)[][], r: number, c: number): Array<[number, number]> {
  const p = b[r][c];
  if (!p) return [];
  const res: Array<[number, number]> = [];
  const inside = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8;
  const slide = (dirs: Array<[number, number]>, single = false) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inside(nr, nc)) {
        const target = b[nr][nc];
        if (!target) res.push([nr, nc]);
        else {
          if (target.t !== p.t) res.push([nr, nc]);
          break;
        }
        if (single) break;
        nr += dr;
        nc += dc;
      }
    }
  };
  if (p.k === 'P') {
    const dir = p.t === 'w' ? -1 : 1;
    if (inside(r + dir, c) && !b[r + dir][c]) {
      res.push([r + dir, c]);
      if ((p.t === 'w' && r === 6) || (p.t === 'b' && r === 1)) {
        if (!b[r + dir * 2][c]) res.push([r + dir * 2, c]);
      }
    }
    for (const dc of [-1, 1]) {
      if (inside(r + dir, c + dc) && b[r + dir][c + dc] && b[r + dir][c + dc]!.t !== p.t) {
        res.push([r + dir, c + dc]);
      }
    }
  } else if (p.k === 'N') {
    slide([[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], true);
  } else if (p.k === 'B') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
  } else if (p.k === 'R') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (p.k === 'Q') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (p.k === 'K') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]], true);
  }
  return res;
}

function evalChessBoard(b: (ChessPiece | null)[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 0.4 + (3.5 - Math.abs(3.5 - c)) * 0.4;
      const val = CHESS_VALS[p.k] + centerBonus;
      score += p.t === 'b' ? val : -val;
    }
  }
  return score;
}

const ChessGame: React.FC<{
  coopConnected: boolean;
  incomingMove: CoopGameEvent | null;
  onSyncMove?: (payload: any) => void;
  onWin: () => void;
}> = ({ coopConnected, incomingMove, onSyncMove, onWin }) => {
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [board, setBoard] = useState<(ChessPiece | null)[][]>(() => initChessBoard());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [turn, setTurn] = useState<'w' | 'b'>('w');

  useEffect(() => {
    const payload = incomingMove?.payload as { board?: (ChessPiece | null)[][]; nextTurn?: 'w' | 'b' } | null | undefined;
    if (incomingMove?.gameId === 'chess' && incomingMove.type === 'game:move' && Array.isArray(payload?.board)) {
      setBoard(payload.board);
      setTurn(payload.nextTurn || 'w');
    }
  }, [incomingMove]);

  const legalTargets = selected ? getLegalChessMoves(board, selected[0], selected[1]) : [];

  const aiBlackMove = (b: (ChessPiece | null)[][]) => {
    const candidates: Array<{ r: number; c: number; nr: number; nc: number; score: number }> = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c]?.t === 'b') {
          for (const [nr, nc] of getLegalChessMoves(b, r, c)) {
            const nb = b.map((row) => row.slice());
            nb[nr][nc] = nb[r][c];
            nb[r][c] = null;
            if (nb[nr][nc]?.k === 'P' && nr === 7) nb[nr][nc] = { t: 'b', k: 'Q' };

            let score = 0;
            if (difficulty === 'easy') {
              score = (b[nr][nc] ? CHESS_VALS[b[nr][nc]!.k] * 0.4 : 0) + Math.random() * 8;
            } else if (difficulty === 'medium') {
              score = evalChessBoard(nb) + Math.random() * 1.5;
            } else {
              // Advanced: 2-ply minimax worst-case reply by White
              let worstReply = Infinity;
              for (let wr = 0; wr < 8; wr++) {
                for (let wc = 0; wc < 8; wc++) {
                  if (nb[wr][wc]?.t === 'w') {
                    for (const [wnr, wnc] of getLegalChessMoves(nb, wr, wc)) {
                      const replyCap = nb[wnr][wnc] ? CHESS_VALS[nb[wnr][wnc]!.k] : 0;
                      const afterScore = evalChessBoard(nb) - replyCap * 0.95;
                      if (afterScore < worstReply) worstReply = afterScore;
                    }
                  }
                }
              }
              score = worstReply === Infinity ? evalChessBoard(nb) : worstReply;
            }
            candidates.push({ r, c, nr, nc, score });
          }
        }
      }
    }
    if (candidates.length === 0) return;
    candidates.sort((a, b2) => b2.score - a.score);
    const chosen = candidates[0];
    const nb = b.map((row) => row.slice());
    nb[chosen.nr][chosen.nc] = nb[chosen.r][chosen.c];
    nb[chosen.r][chosen.c] = null;
    if (nb[chosen.nr][chosen.nc]?.k === 'P' && chosen.nr === 7) nb[chosen.nr][chosen.nc] = { t: 'b', k: 'Q' };
    soundEngine.playMetalCheckerStep();
    setBoard(nb);
    setTurn('w');
  };

  const clickSquare = (r: number, c: number) => {
    if (mode === 'pc' && turn !== 'w' && !coopConnected) return;
    if (selected && legalTargets.some(([lr, lc]) => lr === r && lc === c)) {
      const [sr, sc] = selected;
      const captured = board[r][c];
      const nb = board.map((row) => row.slice());
      nb[r][c] = nb[sr][sc];
      nb[sr][sc] = null;
      if (nb[r][c]?.k === 'P' && (r === 0 || r === 7)) nb[r][c] = { t: nb[r][c]!.t, k: 'Q' };
      soundEngine.playMetalCheckerStep();
      setBoard(nb);
      setSelected(null);

      if (captured?.k === 'K') {
        onWin();
        return;
      }
      if (coopConnected || mode === 'pvp') {
        const next = turn === 'w' ? 'b' : 'w';
        setTurn(next);
        if (coopConnected) onSyncMove?.({ board: nb, nextTurn: next });
      } else {
        setTurn('b');
        setTimeout(() => aiBlackMove(nb), 300);
      }
      return;
    }
    if (board[r][c]?.t === turn) setSelected([r, c]);
    else setSelected(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              setBoard(initChessBoard());
              setTurn('w');
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              setBoard(initChessBoard());
              setTurn('w');
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Persona (2J)
          </button>
          {mode === 'pc' && (
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-bold"
            >
              <option value="easy">Fácil</option>
              <option value="medium">Medio</option>
              <option value="hard">Avanzado</option>
            </select>
          )}
        </div>
        <span className="font-bold text-amber-300">
          {turn === 'w' ? '♔ Blancas (J1)' : `♚ Negras (${mode === 'pc' ? 'PC' : 'J2'})`}
        </span>
        <button
          type="button"
          onClick={() => {
            setBoard(initChessBoard());
            setTurn('w');
            setSelected(null);
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Reiniciar
        </button>
      </div>
      <div className="w-[304px] h-[304px] mx-auto grid grid-cols-8 border-2 border-amber-500/40 rounded-lg overflow-hidden">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isLegal = legalTargets.some(([lr, lc]) => lr === r && lc === c);
            return (
              <button
                key={`${r}_${c}`}
                type="button"
                onClick={() => clickSquare(r, c)}
                className={`w-[38px] h-[38px] flex items-center justify-center text-2xl cursor-pointer relative ${
                  isSel ? 'bg-amber-400/70' : dark ? 'bg-amber-950/85' : 'bg-amber-100/90'
                } ${cell?.t === 'w' ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]' : 'text-slate-950'}`}
              >
                {cell ? UNICODE_CHESS[`${cell.t}${cell.k}`] : ''}
                {isLegal && <span className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400/80" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// =====================================================================
// 7-10. EDUCATIONAL MINIGAMES (210 Jyutping Pairs + 10-Level Dynamic Grid + Radar)
// =====================================================================
const JyutpingPairsGame: React.FC<{ onWin: () => void }> = ({ onWin }) => {
  const [mode, setMode] = useState<'solo' | 'pc' | 'pvp'>('solo');
  const [roundIdx, setRoundIdx] = useState(0);
  const [pickLeft, setPickLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [turn, setTurn] = useState<1 | 2>(1);

  const PAIRS = useMemo(() => {
    const start = (roundIdx * 6) % (JYUTPING_PAIRS_BANK.length - 6);
    return JYUTPING_PAIRS_BANK.slice(start, start + 6);
  }, [roundIdx]);

  const shuffledRight = useMemo(() => [...PAIRS].sort((a, b) => a.jyutping.localeCompare(b.jyutping)), [PAIRS]);

  const startNewRound = (nextRound: number) => {
    setRoundIdx(nextRound);
    setPickLeft(null);
    setMatched([]);
    setScores({ p1: 0, p2: 0 });
    setTurn(1);
  };

  const handleRight = (id: string) => {
    if (!pickLeft) return;
    if (pickLeft === id && !matched.includes(id)) {
      const next = [...matched, id];
      setMatched(next);
      setPickLeft(null);
      soundEngine.playWhatsAppChime();
      setScores((s) => (turn === 1 ? { ...s, p1: s.p1 + 1 } : { ...s, p2: s.p2 + 1 }));
      if (next.length === PAIRS.length) {
        onWin();
        return;
      }
      if (mode === 'pvp') {
        setTurn((t) => (t === 1 ? 2 : 1));
      } else if (mode === 'pc') {
        setTurn(2);
        setTimeout(() => {
          const remaining = PAIRS.filter((p) => !next.includes(p.id));
          if (remaining.length > 0 && Math.random() < 0.72) {
            const pcPick = remaining[0];
            const afterPc = [...next, pcPick.id];
            setMatched(afterPc);
            setScores((s) => ({ ...s, p2: s.p2 + 1 }));
            speakText(pcPick.trad, 'zh-HK');
            if (afterPc.length === PAIRS.length) onWin();
          }
          setTurn(1);
        }, 650);
      }
    } else {
      setPickLeft(null);
      if (mode === 'pvp') setTurn((t) => (t === 1 ? 2 : 1));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {(['solo', 'pc', 'pvp'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                startNewRound(roundIdx);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === m ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
            >
              {m === 'solo' ? 'Práctica' : m === 'pc' ? 'vs PC' : 'vs Jugador'}
            </button>
          ))}
        </div>
        <span className="text-slate-300 font-semibold">
          Banco: {JYUTPING_PAIRS_BANK.length} pares · Ronda {roundIdx + 1} · J1: {scores.p1} {mode !== 'solo' ? `· ${mode === 'pc' ? 'PC' : 'J2'}: ${scores.p2}` : ''}
        </span>
        <button
          type="button"
          onClick={() => startNewRound((roundIdx + 1) % 34)}
          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
        >
          Nuevos 6 pares →
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {PAIRS.map((p) => (
            <div key={p.id} className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={matched.includes(p.id) || (mode === 'pc' && turn === 2)}
                onClick={() => {
                  setPickLeft(p.id);
                  speakText(p.trad, 'zh-HK');
                }}
                className={`flex-1 py-2 px-3 rounded-xl border text-left text-sm font-bold cursor-pointer flex items-center justify-between ${
                  matched.includes(p.id)
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 opacity-60'
                    : pickLeft === p.id
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-900 border-slate-700 text-white'
                }`}
              >
                <span>{p.trad}</span>
              </button>
              <button
                type="button"
                onClick={() => speakText(p.trad, 'zh-HK')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                title="Escuchar en cantonés"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {shuffledRight.map((p) => (
            <div key={p.id} className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={matched.includes(p.id) || (mode === 'pc' && turn === 2)}
                onClick={() => handleRight(p.id)}
                className={`flex-1 py-2 px-2.5 rounded-xl border text-left text-[11px] cursor-pointer ${
                  matched.includes(p.id)
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 opacity-60'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-200'
                }`}
              >
                <p className="font-mono font-bold">{p.jyutping}</p>
                <p className="text-[10px] text-slate-400">{p.es} / {p.en}</p>
              </button>
              <button
                type="button"
                onClick={() => speakText(p.trad, 'zh-HK')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                title="Escuchar pronunciación zh-HK"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Dynamic N×N Win Check for Tic-Tac-Toe 10 Levels
function getTttConfig(lvl: number): { size: number; need: number } {
  if (lvl <= 2) return { size: 3, need: 3 };
  if (lvl <= 5) return { size: 4, need: 3 };
  if (lvl <= 8) return { size: 5, need: 4 };
  return { size: 6, need: 4 };
}

function checkTttWin(cells: (null | 'X' | 'O')[], size: number, need: number): 'X' | 'O' | null {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const sym = cells[r * size + c];
      if (!sym) continue;
      for (const [dr, dc] of dirs) {
        let ok = true;
        for (let k = 1; k < need; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size || cells[nr * size + nc] !== sym) {
            ok = false;
            break;
          }
        }
        if (ok) return sym;
      }
    }
  }
  return null;
}

const TicTacToe10Levels: React.FC<{ onWin: () => void }> = ({ onWin }) => {
  const [level, setLevel] = useState(1);
  const [mode, setMode] = useState<'pc' | 'pvp'>('pc');
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const cfg = getTttConfig(level);
  const [cells, setCells] = useState<(null | 'X' | 'O')[]>(() => Array(cfg.size * cfg.size).fill(null));
  const [status, setStatus] = useState(`Nivel 1/10 (${cfg.size}×${cfg.size}, conecta ${cfg.need})`);

  const selectLevel = (nextLvl: number) => {
    const nc = getTttConfig(nextLvl);
    setLevel(nextLvl);
    setCells(Array(nc.size * nc.size).fill(null));
    setTurn('X');
    setStatus(`Nivel ${nextLvl}/10 (${nc.size}×${nc.size}, conecta ${nc.need})`);
  };

  const playCell = (i: number) => {
    if (cells[i] || checkTttWin(cells, cfg.size, cfg.need)) return;
    const next = [...cells];
    next[i] = mode === 'pvp' ? turn : 'X';
    const winner = checkTttWin(next, cfg.size, cfg.need);
    if (winner) {
      setCells(next);
      onWin();
      setStatus(`🏆 ¡${winner} ganó el Nivel ${level} (${cfg.size}×${cfg.size})!`);
      return;
    }
    const empty = next.map((v, idx) => (v === null ? idx : -1)).filter((v) => v >= 0);
    if (empty.length === 0) {
      setCells(next);
      setStatus('Empate — pulsa Reiniciar.');
      return;
    }

    if (mode === 'pvp') {
      setCells(next);
      setTurn(turn === 'X' ? 'O' : 'X');
      return;
    }

    let aiPick = empty[Math.floor(Math.random() * empty.length)];
    // Check winning AI move then blocking move
    const winMove = empty.find((idx) => {
      const test = [...next];
      test[idx] = 'O';
      return checkTttWin(test, cfg.size, cfg.need) === 'O';
    });
    const blockMove = empty.find((idx) => {
      const test = [...next];
      test[idx] = 'X';
      return checkTttWin(test, cfg.size, cfg.need) === 'X';
    });
    if (winMove !== undefined && level >= 2) aiPick = winMove;
    else if (blockMove !== undefined && level >= 2) aiPick = blockMove;

    next[aiPick] = 'O';
    setCells(next);
    if (checkTttWin(next, cfg.size, cfg.need) === 'O') {
      setStatus(`La IA ganó el Nivel ${level}. Inténtalo de nuevo.`);
    }
  };

  return (
    <div className="space-y-3 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('pc');
              selectLevel(level);
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pc' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs PC
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('pvp');
              selectLevel(level);
            }}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            vs Persona
          </button>
        </div>
        <span className="text-slate-300 font-semibold">{status}</span>
        <button type="button" onClick={() => selectLevel(level)} className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 cursor-pointer">
          Reiniciar
        </button>
      </div>

      {/* 10 Level Selector Pills */}
      <div className="flex items-center justify-center gap-1 flex-wrap">
        {Array.from({ length: 10 }, (_, idx) => idx + 1).map((lv) => {
          const c = getTttConfig(lv);
          return (
            <button
              key={lv}
              type="button"
              onClick={() => selectLevel(lv)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                level === lv ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 border border-slate-700 text-slate-300'
              }`}
            >
              N{lv} ({c.size}×{c.size})
            </button>
          );
        })}
      </div>

      <div
        style={{
          gridTemplateColumns: `repeat(${cfg.size}, minmax(0, 1fr))`,
          width: `${Math.min(340, cfg.size * 52)}px`,
        }}
        className="mx-auto grid gap-1.5"
      >
        {cells.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => playCell(i)}
            className="aspect-square rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xl sm:text-2xl font-extrabold flex items-center justify-center cursor-pointer"
          >
            <span className={v === 'X' ? 'text-amber-400' : 'text-sky-400'}>{v || ''}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

const TST_PHOTO_PLACES = [
  {
    photo: '/assets/aistudio/brucehk_802a0bee.webp',
    name: 'Estatua de Bruce Lee · Avenida de las Estrellas',
    zh: '李小龍銅像',
    options: ['Estatua de Bruce Lee', 'Templo Wong Tai Sin', 'Aeropuerto Chek Lap Kok'],
    ans: 0,
  },
  {
    photo: '/assets/aistudio/relojhk_147ed6e6.jpg',
    name: 'Torre del Reloj de Tsim Sha Tsui',
    zh: '尖沙咀鐘樓',
    options: ['Banco HSBC', 'Torre del Reloj TST', 'Muelle Central 9'],
    ans: 1,
  },
  {
    photo: '/assets/aistudio/hkmuseo_bf13f181.webp',
    name: 'Museo de Arte de Hong Kong (HKMoA)',
    zh: '香港藝術館',
    options: ['Museo de Arte HKMoA', 'Mercado Nocturno Temple St', 'Ocean Park'],
    ans: 0,
  },
  {
    photo: '/assets/aistudio/ferry_028c44cd.jfif',
    name: 'Muelle del Star Ferry Victoria Harbour',
    zh: '天星碼頭',
    options: ['Tramvia Peak', 'Muelle del Star Ferry', 'Puente Tsing Ma'],
    ans: 1,
  },
  {
    photo: '/assets/aistudio/North_Point_Station_Exit_B1_b0ef06be.jpg',
    name: 'Estación MTR North Point Salida B1 (HK Island)',
    zh: '港鐵北角站B1出口',
    options: ['MTR Tsim Sha Tsui A1', 'Estación MTR North Point B1', 'Times Square'],
    ans: 1,
  },
  {
    photo: '/assets/aistudio/hong-kong-observation-wheel_0e8f18a4.webp',
    name: 'Noria de Hong Kong (HK Observation Wheel)',
    zh: '香港摩天輪',
    options: ['Noria de Hong Kong', 'Estadio Kai Tak', 'Victoria Park'],
    ans: 0,
  },
  {
    photo: '/assets/aistudio/hkisla1_6faa3cdd.jpg',
    name: 'Skyline Victoria Harbour y Bank of China',
    zh: '維多利亞港與中銀大廈',
    options: ['Lantau Island', 'Skyline Victoria Harbour', 'Aberdeen Pier'],
    ans: 1,
  },
];

interface ToneChallengeItem {
  zh: string;
  jyut: string;
  tone: 1 | 2 | 3 | 4 | 5 | 6;
  contour: string;
  es: string;
  en: string;
  distractors: Array<{ tone: 1 | 2 | 3 | 4 | 5 | 6; jyut: string; es: string; en: string }>;
}

const CANTONESE_TONE_ROUNDS: ToneChallengeItem[] = [
  {
    zh: '詩',
    jyut: 'si1',
    tone: 1,
    contour: '55 · Alto plano',
    es: 'Poema (si1)',
    en: 'Poem (si1)',
    distractors: [
      { tone: 2, jyut: 'si2', es: 'Historia (si2)', en: 'History (si2)' },
      { tone: 4, jyut: 'si4', es: 'Tiempo / Hora (si4)', en: 'Time (si4)' },
      { tone: 6, jyut: 'si6', es: 'Asunto / Trabajo (si6)', en: 'Matter (si6)' },
    ],
  },
  {
    zh: '史',
    jyut: 'si2',
    tone: 2,
    contour: '35 · Medio a alto',
    es: 'Historia (si2)',
    en: 'History (si2)',
    distractors: [
      { tone: 1, jyut: 'si1', es: 'Poema (si1)', en: 'Poem (si1)' },
      { tone: 3, jyut: 'si3', es: 'Probar (si3)', en: 'Try (si3)' },
      { tone: 5, jyut: 'si5', es: 'Mercado / Ciudad (si5)', en: 'Market (si5)' },
    ],
  },
  {
    zh: '試',
    jyut: 'si3',
    tone: 3,
    contour: '33 · Medio plano',
    es: 'Probar / Intentar (si3)',
    en: 'To try (si3)',
    distractors: [
      { tone: 1, jyut: 'si1', es: 'Poema (si1)', en: 'Poem (si1)' },
      { tone: 4, jyut: 'si4', es: 'Tiempo (si4)', en: 'Time (si4)' },
      { tone: 6, jyut: 'si6', es: 'Asunto (si6)', en: 'Matter (si6)' },
    ],
  },
  {
    zh: '時',
    jyut: 'si4',
    tone: 4,
    contour: '21 · Bajo descendente',
    es: 'Tiempo / Hora (si4)',
    en: 'Time / Hour (si4)',
    distractors: [
      { tone: 1, jyut: 'si1', es: 'Poema (si1)', en: 'Poem (si1)' },
      { tone: 2, jyut: 'si2', es: 'Historia (si2)', en: 'History (si2)' },
      { tone: 3, jyut: 'si3', es: 'Probar (si3)', en: 'Try (si3)' },
    ],
  },
  {
    zh: '買',
    jyut: 'maai5',
    tone: 5,
    contour: '23 · Bajo ascendente',
    es: 'Comprar (maai5)',
    en: 'To buy (maai5)',
    distractors: [
      { tone: 6, jyut: 'maai6', es: 'Vender (maai6)', en: 'To sell (maai6)' },
      { tone: 1, jyut: 'maai1', es: 'Esconder (maai1)', en: 'Hide (maai1)' },
      { tone: 3, jyut: 'maai3', es: 'Acercarse (maai3)', en: 'Approach (maai3)' },
    ],
  },
  {
    zh: '賣',
    jyut: 'maai6',
    tone: 6,
    contour: '22 · Bajo plano',
    es: 'Vender (maai6)',
    en: 'To sell (maai6)',
    distractors: [
      { tone: 5, jyut: 'maai5', es: 'Comprar (maai5)', en: 'To buy (maai5)' },
      { tone: 2, jyut: 'maai2', es: 'Tono 2 (maai2)', en: 'Tone 2 (maai2)' },
      { tone: 4, jyut: 'maai4', es: 'Enterrar (maai4)', en: 'Bury (maai4)' },
    ],
  },
  {
    zh: '海',
    jyut: 'hoi2',
    tone: 2,
    contour: '35 · Medio a alto',
    es: 'Mar / Bahía (hoi2)',
    en: 'Sea / Harbour (hoi2)',
    distractors: [
      { tone: 1, jyut: 'hoi1', es: 'Abrir (hoi1)', en: 'Open (hoi1)' },
      { tone: 4, jyut: 'hoi4', es: 'Tono 4 (hoi4)', en: 'Tone 4 (hoi4)' },
      { tone: 6, jyut: 'hoi6', es: 'Dañar (hoi6)', en: 'Harm (hoi6)' },
    ],
  },
  {
    zh: '開',
    jyut: 'hoi1',
    tone: 1,
    contour: '55 · Alto plano',
    es: 'Abrir / Encender (hoi1)',
    en: 'Open / Start (hoi1)',
    distractors: [
      { tone: 2, jyut: 'hoi2', es: 'Mar (hoi2)', en: 'Sea (hoi2)' },
      { tone: 5, jyut: 'hoi5', es: 'Tono 5 (hoi5)', en: 'Tone 5 (hoi5)' },
      { tone: 6, jyut: 'hoi6', es: 'Dañar (hoi6)', en: 'Harm (hoi6)' },
    ],
  },
  {
    zh: '九',
    jyut: 'gau2',
    tone: 2,
    contour: '35 · Medio a alto',
    es: 'Nueve / Kowloon (gau2)',
    en: 'Nine / Kowloon (gau2)',
    distractors: [
      { tone: 3, jyut: 'gau3', es: 'Suficiente (gau3)', en: 'Enough (gau3)' },
      { tone: 1, jyut: 'gau1', es: 'Gancho (gau1)', en: 'Hook (gau1)' },
      { tone: 6, jyut: 'gau6', es: 'Antiguo / Viejo (gau6)', en: 'Old (gau6)' },
    ],
  },
  {
    zh: '夠',
    jyut: 'gau3',
    tone: 3,
    contour: '33 · Medio plano',
    es: 'Suficiente (gau3)',
    en: 'Enough (gau3)',
    distractors: [
      { tone: 2, jyut: 'gau2', es: 'Nueve (gau2)', en: 'Nine (gau2)' },
      { tone: 4, jyut: 'gau4', es: 'Tono 4 (gau4)', en: 'Tone 4 (gau4)' },
      { tone: 6, jyut: 'gau6', es: 'Antiguo (gau6)', en: 'Old (gau6)' },
    ],
  },
];

const TONE_CURVE_LABELS: Record<number, { label: string; color: string; heights: [number, number] }> = {
  1: { label: 'T1 (55) Alto', color: 'text-rose-300 border-rose-500/40 bg-rose-500/15', heights: [90, 90] },
  2: { label: 'T2 (35) Sube Alto', color: 'text-amber-300 border-amber-500/40 bg-amber-500/15', heights: [50, 92] },
  3: { label: 'T3 (33) Medio', color: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15', heights: [55, 55] },
  4: { label: 'T4 (21) Baja', color: 'text-sky-300 border-sky-500/40 bg-sky-500/15', heights: [32, 16] },
  5: { label: 'T5 (23) Sube Bajo', color: 'text-violet-300 border-violet-500/40 bg-violet-500/15', heights: [28, 52] },
  6: { label: 'T6 (22) Bajo', color: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/15', heights: [30, 30] },
};

const CantoneseTonesGame: React.FC<{
  lang: InterfaceLang;
  onWin: () => void;
}> = ({ lang, onWin }) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const item = CANTONESE_TONE_ROUNDS[roundIdx % CANTONESE_TONE_ROUNDS.length];

  const options = useMemo(() => {
    const all = [
      { tone: item.tone, jyut: item.jyut, es: item.es, en: item.en, isCorrect: true },
      ...item.distractors.map((d) => ({ ...d, isCorrect: false })),
    ];
    // Deterministic shuffle per roundIdx so options don't jump on re-render
    return all
      .map((opt, idx) => ({ opt, rank: ((roundIdx * 7 + idx * 13) % 17) }))
      .sort((a, b) => a.rank - b.rank)
      .map((x) => x.opt);
  }, [item, roundIdx]);

  const pickOption = (isCorrect: boolean, chosenJyut: string) => {
    if (isCorrect) {
      soundEngine.playSoftTone(880);
      const nextCorrect = correctCount + 1;
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setFeedback({
        ok: true,
        text:
          lang === 'en'
            ? `Correct! ${item.zh} is ${item.jyut} (${item.contour})`
            : `¡Exacto! ${item.zh} es ${item.jyut} (${item.contour})`,
      });
      if (nextCorrect >= 6) {
        onWin();
        setCorrectCount(0);
      } else {
        setCorrectCount(nextCorrect);
      }
      setTimeout(() => {
        setFeedback(null);
        setRoundIdx((r) => (r + 1) % CANTONESE_TONE_ROUNDS.length);
      }, 900);
    } else {
      soundEngine.playSoftTone(260);
      setStreak(0);
      setFeedback({
        ok: false,
        text:
          lang === 'en'
            ? `Not ${chosenJyut} — listen to ${item.zh} again and watch the pitch contour.`
            : `No es ${chosenJyut} — escucha de nuevo ${item.zh} y fíjate en la curva tonal.`,
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-3">
      {/* 6 Tone Reference Strip */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {[1, 2, 3, 4, 5, 6].map((tNum) => {
          const info = TONE_CURVE_LABELS[tNum];
          const [h1, h2] = info.heights;
          return (
            <div key={tNum} className={`p-2 rounded-xl border text-center ${info.color}`}>
              <svg viewBox="0 0 60 28" className="w-full h-6">
                <line
                  x1="8"
                  y1={28 - (h1 / 100) * 22}
                  x2="52"
                  y2={28 - (h2 / 100) * 22}
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-[10px] font-bold leading-tight">{info.label}</p>
            </div>
          );
        })}
      </div>

      {/* Challenge Card */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-amber-300">
            {lang === 'en' ? 'Streak' : 'Racha'}: 🔥 {streak} · {correctCount}/6 {lang === 'en' ? 'for reward' : 'para premio'}
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-cyan-300 font-mono font-bold">
            {item.contour}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
          <div className="flex items-center gap-3">
            <span className="text-4xl font-black text-white">{item.zh}</span>
            <div>
              <p className="text-xs text-slate-400">
                {lang === 'en' ? 'Listen and pick the exact Cantonese tone & meaning:' : 'Escucha y elige el tono exacto y su significado:'}
              </p>
              <p className="text-sm font-bold text-amber-200 mt-0.5">
                {lang === 'en' ? 'Pitch hint' : 'Pista de tono'}: {item.contour}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => speakText(item.zh, 'zh-HK')}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span>{lang === 'en' ? 'Hear zh-HK' : 'Escuchar Cantonés'}</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`px-3 py-2 rounded-xl text-xs font-bold border ${
              feedback.ok
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {options.map((opt) => (
            <button
              key={opt.jyut}
              type="button"
              onClick={() => pickOption(opt.isCorrect, opt.jyut)}
              className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/60 text-left flex items-center justify-between gap-2 cursor-pointer transition"
            >
              <div>
                <p className="text-xs font-bold text-white">{lang === 'en' ? opt.en : opt.es}</p>
                <p className="text-[11px] font-mono text-amber-300 mt-0.5">
                  Tono {opt.tone} · {opt.jyut}
                </p>
              </div>
              <span className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono text-cyan-300">
                T{opt.tone}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const BoardGamesModal: React.FC<BoardGamesModalProps> = ({
  open,
  lang,
  foundHiddenBoxes,
  boardGameWins,
  coopConnected,
  incomingGameEvent,
  playerPos = { x: 0, y: 0, z: 32 },
  onSendCoopGameEvent,
  onWinReward,
  onTeleportToHint,
  onSaveGameNow,
  onExportBackup,
  onImportBackup,
  onClose,
}) => {
  const [activeGame, setActiveGame] = useState<BoardGameId>('billiards');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quizCategory, setQuizCategory] = useState<QuizCategory>('Todas');
  const [quizIdx, setQuizIdx] = useState(0);
  const [placeIdx, setPlaceIdx] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (incomingGameEvent?.type === 'game:invite' && incomingGameEvent.gameId) {
      setActiveGame(incomingGameEvent.gameId as BoardGameId);
      setToast(`${incomingGameEvent.senderName} te invitó a jugar ${incomingGameEvent.gameId}`);
    }
  }, [incomingGameEvent]);

  const filteredQuiz = useMemo(
    () => (quizCategory === 'Todas' ? QUIZ_QUESTIONS_BANK : QUIZ_QUESTIONS_BANK.filter((q) => q.category === quizCategory)),
    [quizCategory]
  );

  const safeQuiz = filteredQuiz[quizIdx % Math.max(1, filteredQuiz.length)] || QUIZ_QUESTIONS_BANK[0];

  // Nearest Unfound Chest Radar Calculation
  const nearestChestRadar = useMemo(() => {
    const remaining = HIDDEN_BOXES_LIST.filter((b) => !foundHiddenBoxes.includes(b.id));
    if (remaining.length === 0) return null;
    let best = remaining[0];
    let bestDist = Infinity;
    for (const box of remaining) {
      const d = Math.hypot(box.x - playerPos.x, box.z - playerPos.z, box.y - playerPos.y);
      if (d < bestDist) {
        bestDist = d;
        best = box;
      }
    }
    const dx = best.x - playerPos.x;
    const dz = best.z - playerPos.z;
    const compass =
      (dz > 6 ? 'Sur (Bahía) ' : dz < -6 ? 'Norte (Ciudad) ' : '') +
      (dx > 6 ? 'Este' : dx < -6 ? 'Oeste' : '');
    const temp = bestDist < 12 ? '🔥 ¡ARDIENDO!' : bestDist < 38 ? '🌡️ Tibio' : '❄️ Frío';
    return { box: best, dist: Math.round(bestDist), compass: compass.trim() || 'Cerca', temp };
  }, [foundHiddenBoxes, playerPos.x, playerPos.y, playerPos.z]);

  if (!open) return null;

  const triggerWin = (id: BoardGameId, label: string) => {
    onWinReward(id, 45, 3500);
    setToast(`🏆 ¡Victoria en ${label}! +45 XP · +3,500 HKD`);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-3">
      <div
        className={`bg-[#090d16] border border-amber-500/40 shadow-2xl flex flex-col overflow-hidden text-slate-100 transition-all ${
          isFullscreen ? 'w-screen h-screen rounded-none border-0' : 'w-full max-w-5xl max-h-[94vh] rounded-3xl'
        }`}
      >
        {/* Header with Fullscreen + Save/Export/Import Backup Controls */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {lang === 'en'
                  ? 'HK Cultural Games Pavilion & Minigames'
                  : lang === 'zh'
                    ? '香港文化遊戲亭及學習小遊戲'
                    : 'Pabellón Cultural de Juegos y Minijuegos HK'}
              </h3>
              <p className="text-[11px] text-slate-400">
                Victorias: {boardGameWins} · Cofres: {foundHiddenBoxes.length}/{HIDDEN_BOXES_LIST.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {onSaveGameNow && (
              <button
                type="button"
                onClick={() => {
                  onSaveGameNow();
                  setToast('💾 Partida guardada correctamente.');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Guardar partida"
              >
                <Save className="w-3.5 h-3.5" /> Guardar
              </button>
            )}
            {onExportBackup && (
              <button
                type="button"
                onClick={onExportBackup}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Exportar Backup .json"
              >
                <Download className="w-3.5 h-3.5" /> Exportar
              </button>
            )}
            {onImportBackup && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportBackup(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="Importar Backup .json"
                >
                  <Upload className="w-3.5 h-3.5" /> Importar
                </button>
              </>
            )}
            {coopConnected && (
              <button
                type="button"
                onClick={() => onSendCoopGameEvent?.('game:invite', activeGame, {})}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold cursor-pointer"
              >
                Invitar Co-op
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Game Selector Pills Grid */}
        <div className="px-4 py-2.5 border-b border-slate-800/80 bg-slate-950/80 flex gap-1.5 overflow-x-auto">
          {GAME_CATALOG.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGame(g.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1.5 border cursor-pointer transition ${
                activeGame === g.id
                  ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
              }`}
            >
              <span>{g.icon}</span>
              <span>{g[lang]}</span>
            </button>
          ))}
        </div>

        {/* Active Game Stage */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {toast && (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{toast}</span>
            </div>
          )}

          {activeGame === 'billiards' && <BilliardsGame onWin={() => triggerWin('billiards', 'Billar')} />}
          {activeGame === 'foosball' && <FoosballGame onWin={() => triggerWin('foosball', 'Futbolín')} />}
          {activeGame === 'pingpong' && <PingPongGame onWin={() => triggerWin('pingpong', 'Ping Pong')} />}
          {activeGame === 'ludo' && <LudoGame onWin={() => triggerWin('ludo', 'Parchís')} />}
          {activeGame === 'checkers' && (
            <CheckersGame
              coopConnected={coopConnected}
              incomingMove={incomingGameEvent}
              onSyncMove={(payload) => onSendCoopGameEvent?.('game:move', 'checkers', payload)}
              onWin={() => triggerWin('checkers', 'Damas')}
            />
          )}
          {activeGame === 'chess' && (
            <ChessGame
              coopConnected={coopConnected}
              incomingMove={incomingGameEvent}
              onSyncMove={(payload) => onSendCoopGameEvent?.('game:move', 'chess', payload)}
              onWin={() => triggerWin('chess', 'Ajedrez')}
            />
          )}
          {activeGame === 'jyutping_pairs' && <JyutpingPairsGame onWin={() => triggerWin('jyutping_pairs', 'Pares Jyutping')} />}
          {activeGame === 'cantonese_tones' && (
            <CantoneseTonesGame
              lang={lang}
              onWin={() => {
                onWinReward('cantonese_tones', 95, 160);
                setToast('🎵 ¡Maestro de los 6 Tonos! +95 XP · +160 HKD');
                setTimeout(() => setToast(null), 3500);
              }}
            />
          )}
          {activeGame === 'tictactoe_10' && <TicTacToe10Levels onWin={() => triggerWin('tictactoe_10', '3 en Raya')} />}

          {activeGame === 'quiz' && (
            <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(['Todas', 'Saludos', 'Comida HK', 'Transporte MTR/Bus', 'Compras/Octopus', 'Lugares TST', 'Cultura HK'] as QuizCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setQuizCategory(cat);
                      setQuizIdx(0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      quizCategory === cat ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300">
                  Pregunta {(quizIdx % filteredQuiz.length) + 1} / {filteredQuiz.length} ({safeQuiz.category})
                </span>
                <button
                  type="button"
                  onClick={() => speakText(safeQuiz.questionZh, 'zh-HK')}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> {safeQuiz.questionZh}
                </button>
              </div>
              <p className="text-sm font-bold text-white">
                {lang === 'en' ? safeQuiz.questionEn : safeQuiz.questionEs}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {safeQuiz.options.map((opt, idx) => (
                  <div key={`${safeQuiz.id}_${idx}`} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (idx === safeQuiz.correctIdx) {
                          triggerWin('quiz', 'Quiz Cantonés');
                          setQuizIdx((q) => (q + 1) % filteredQuiz.length);
                        } else {
                          setToast('Intenta otra opción — ¡pulsa el altavoz en cada opción para oírla!');
                        }
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-left text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      {opt.text}
                    </button>
                    <button
                      type="button"
                      onClick={() => speakText(opt.zhHk, 'zh-HK')}
                      className="p-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-300 cursor-pointer"
                      title={`Escuchar ${opt.zhHk} (zh-HK)`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeGame === 'tst_places' && (
            <div className="max-w-lg mx-auto p-4 rounded-2xl bg-slate-900 border border-slate-700 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-300">
                  Lugar {placeIdx + 1} / {TST_PHOTO_PLACES.length}
                </span>
                <button
                  type="button"
                  onClick={() => speakText(TST_PHOTO_PLACES[placeIdx].zh, 'zh-HK')}
                  className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 font-bold cursor-pointer"
                >
                  🔊 {TST_PHOTO_PLACES[placeIdx].zh}
                </button>
              </div>
              <div className="w-full h-44 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                <SanitizedPhoto
                  src={TST_PHOTO_PLACES[placeIdx].photo}
                  alt={TST_PHOTO_PLACES[placeIdx].name}
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs font-bold text-white">¿Qué lugar icónico de Hong Kong ves en esta foto real?</p>
              <div className="grid grid-cols-1 gap-2">
                {TST_PHOTO_PLACES[placeIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (idx === TST_PHOTO_PLACES[placeIdx].ans) {
                        triggerWin('tst_places', 'Lugares de TST');
                        setPlaceIdx((p) => (p + 1) % TST_PHOTO_PLACES.length);
                      } else {
                        setToast('Observa bien la fotografía real de Hong Kong y prueba de nuevo.');
                      }
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-left text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeGame === 'hidden_boxes' && (
            <div className="space-y-3">
              {/* Hot/Cold Proximity Radar + Cantonese Riddle */}
              {nearestChestRadar && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/70 via-slate-900 to-rose-950/60 border border-amber-400/50 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-rose-400" />
                      Radar Frío/Caliente · {nearestChestRadar.temp} ({nearestChestRadar.dist}m)
                    </p>
                    <p className="text-xs text-slate-200 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-cyan-300" />
                      Rumbo: <span className="font-bold text-cyan-200">{nearestChestRadar.compass}</span> · Adivinanza:{' '}
                      {lang === 'en' ? nearestChestRadar.box.hintEn : nearestChestRadar.box.hintEs}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(nearestChestRadar.box.vocabWord, 'zh-HK')}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> {nearestChestRadar.box.vocabWord}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {HIDDEN_BOXES_LIST.map((box) => {
                  const found = foundHiddenBoxes.includes(box.id);
                  return (
                    <div
                      key={box.id}
                      className={`p-3 rounded-2xl border flex items-start justify-between gap-2 ${
                        found ? 'bg-emerald-950/35 border-emerald-500/40' : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          {found ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span>{lang === 'en' ? box.nameEn : lang === 'zh' ? box.nameZh : box.nameEs}</span>
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {lang === 'en' ? box.hintEn : lang === 'zh' ? box.hintZh : box.hintEs}
                        </p>
                        <p className="text-[10px] font-mono text-amber-300">
                          {box.vocabWord} ({box.vocabJyutping}) · +{box.xpReward} XP
                        </p>
                      </div>
                      {!found && onTeleportToHint && (
                        <button
                          type="button"
                          onClick={() => {
                            onTeleportToHint(box.x, box.y + 0.3, box.z - 2.2);
                            onClose();
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 text-[10px] font-bold shrink-0 cursor-pointer"
                        >
                          Ir cerca
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

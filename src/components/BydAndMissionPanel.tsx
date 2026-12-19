import React, { useCallback, useEffect, useState } from 'react';
import { Car, Compass, MessageSquare, Ship, Sparkles, X } from 'lucide-react';
import { BYD_CATALOG, BydModelVariant } from '../game/models/bydAndFleet';
import { FOUR_CHOICE_MISSIONS, FourChoiceOption } from '../game/dialogue/missionChoices4';
import { soundEngine } from '../game/audio/soundEngine';

interface BydAndMissionPanelProps {
  open: boolean;
  onClose: () => void;
  onSelectBydVehicle: (variant: BydModelVariant) => void;
  onTeleportToLandmark: (x: number, y: number, z: number, yaw: number, label: string) => void;
  onCompleteChoice: (opt: FourChoiceOption, missionTitle: string) => void;
  roroStatusLabel?: string;
}

export const BydAndMissionPanel: React.FC<BydAndMissionPanelProps> = ({
  open,
  onClose,
  onSelectBydVehicle,
  onTeleportToLandmark,
  onCompleteChoice,
  roroStatusLabel = 'Muelle Oeste · Zarpa 17:00 ↺ Vuelve 18:00',
}) => {
  const [tab, setTab] = useState<'byd' | 'missions'>('byd');
  const [activeMissionIdx, setActiveMissionIdx] = useState(0);
  const [lastReply, setLastReply] = useState<FourChoiceOption | null>(null);
  const [hoveredChoiceIdx, setHoveredChoiceIdx] = useState<number>(0);

  const activeMission = FOUR_CHOICE_MISSIONS[activeMissionIdx];

  const handleSelectChoice = useCallback(
    (opt: FourChoiceOption, idx: number): void => {
      soundEngine.playFfxvConfirm();
      setHoveredChoiceIdx(idx);
      setLastReply(opt);
      onCompleteChoice(opt, activeMission.titleEs);
    },
    [activeMission.titleEs, onCompleteChoice]
  );

  useEffect(() => {
    if (!open || tab !== 'missions') return;
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number(e.key) - 1;
        const opt = activeMission.options[idx];
        if (opt) {
          e.preventDefault();
          handleSelectChoice(opt, idx);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        soundEngine.playFfxvCursor();
        setHoveredChoiceIdx((prev) => (prev + 1) % activeMission.options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        soundEngine.playFfxvCursor();
        setHoveredChoiceIdx((prev) => (prev - 1 + activeMission.options.length) % activeMission.options.length);
      } else if (e.key === 'Enter') {
        const opt = activeMission.options[hoveredChoiceIdx];
        if (opt) {
          e.preventDefault();
          handleSelectChoice(opt, hoveredChoiceIdx);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, tab, activeMission.options, hoveredChoiceIdx, handleSelectChoice, onClose]);

  if (!open) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="ffxv-panel ffxv-enter w-full max-w-2xl max-h-[88vh] flex flex-col text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="ffxv-diamond" aria-hidden="true" />
            <div>
              <h2 className="font-ffxv text-sm font-bold text-[#f6e2ad]">
                BYD Flagship · Misiones de Diálogo
              </h2>
              <p className="text-[11px] text-[#9ec7e8]/90">{roroStatusLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playFfxvCursor();
              onClose();
            }}
            aria-label="Cerrar panel"
            className="p-1.5 border border-[#d0ae66]/35 bg-slate-900/80 hover:bg-slate-800 text-[#f6e2ad] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="ffxv-gold-rule" />

        <div className="flex gap-2 px-5 pt-3 pb-2.5 bg-black/25">
          <button
            type="button"
            onClick={() => {
              soundEngine.playFfxvCursor();
              setTab('byd');
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              tab === 'byd'
                ? 'bg-[#c8a258]/25 border-[#e8cb82] text-[#f6e2ad]'
                : 'bg-slate-900/75 border-slate-700/70 text-slate-300 hover:border-[#d0ae66]/50'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Flota BYD</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playFfxvCursor();
              setTab('missions');
              setLastReply(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
              tab === 'missions'
                ? 'bg-[#c8a258]/25 border-[#e8cb82] text-[#f6e2ad]'
                : 'bg-slate-900/75 border-slate-700/70 text-slate-300 hover:border-[#d0ae66]/50'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Diálogos & Misiones</span>
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {tab === 'byd' ? (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playFfxvCursor();
                    onTeleportToLandmark(166, 0.2, 16, Math.PI, 'Concesionario Gigante BYD');
                    onClose();
                  }}
                  className="ffxv-choice px-3 py-1.5 text-xs text-[#b7ddff] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5 text-[#5eb8ff]" />
                  <span>Ir a la Entrada BYD</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playFfxvCursor();
                    onTeleportToLandmark(-192, 0.2, 48, 0, 'Muelle BYD Explorer No.1');
                    onClose();
                  }}
                  className="ffxv-choice px-3 py-1.5 text-xs text-emerald-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Ship className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Ir al Barco Ro-Ro</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playFfxvCursor();
                    onTeleportToLandmark(-340, 0.5, 240, 0, 'Lamma Island (南丫島)');
                    onClose();
                  }}
                  className="ffxv-choice px-3 py-1.5 text-xs text-[#f6e2ad] cursor-pointer whitespace-nowrap"
                >
                  Lamma Island
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BYD_CATALOG.map((car) => (
                  <div
                    key={car.id}
                    className="border border-[#d0ae66]/30 bg-slate-950/75 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-ffxv text-xs font-bold text-[#f6e2ad]">{car.name}</span>
                        <span className="text-[10px] font-medium text-[#5eb8ff]">
                          {car.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#e8cb82]/90 font-medium mt-0.5">{car.zhName}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{car.descEs}</p>
                      <p className="text-[10px] text-emerald-300/90 mt-1 font-mono-num">
                        {car.seats} plazas · Volador{car.isAmphibious ? ' · Anfibio' : ''} · {car.maxSpeed * 4} km/h
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playFfxvConfirm();
                        onSelectBydVehicle(car.id);
                        onClose();
                      }}
                      className="ffxv-action-btn w-full py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Sacar y Conducir
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {FOUR_CHOICE_MISSIONS.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playFfxvCursor();
                      setActiveMissionIdx(idx);
                      setHoveredChoiceIdx(0);
                      setLastReply(null);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-semibold border cursor-pointer transition ${
                      idx === activeMissionIdx
                        ? 'bg-[#c8a258]/25 border-[#e8cb82] text-[#f6e2ad]'
                        : 'bg-slate-900/75 border-slate-700/70 text-slate-300 hover:border-[#d0ae66]/45'
                    }`}
                  >
                    {m.titleEs}
                  </button>
                ))}
              </div>

              <div className="border border-[#d0ae66]/40 bg-gradient-to-br from-[#0e1524]/95 to-[#090d16]/95 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-ffxv text-sm font-bold text-[#f6e2ad]">
                    {activeMission.titleEs}
                  </h3>
                  <span className="text-[10px] font-mono-num text-[#9ec7e8]">
                    Teclas 1–4 · Enter
                  </span>
                </div>
                <div className="ffxv-gold-rule" />
                <p className="text-xs text-slate-200 leading-relaxed">{activeMission.promptEs}</p>
                <p className="text-xs italic text-[#8ec8ff]">&ldquo;{activeMission.promptEn}&rdquo;</p>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {activeMission.options.map((opt, idx) => {
                  const isFocused = hoveredChoiceIdx === idx;
                  const isSelected = lastReply?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onMouseEnter={() => setHoveredChoiceIdx(idx)}
                      onClick={() => handleSelectChoice(opt, idx)}
                      className={`ffxv-choice w-full text-left px-3.5 py-2.5 cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected ? 'ffxv-choice-correct' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-xs text-white font-medium min-w-0">
                        <span
                          className={`ffxv-diamond transition-opacity ${
                            isFocused || isSelected ? 'opacity-100' : 'opacity-25'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-mono-num text-[#e8cb82] font-bold shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="truncate sm:whitespace-normal">{opt.labelEs}</span>
                      </span>
                      <span className="text-[10px] font-mono-num text-emerald-300 shrink-0">
                        +{opt.xpBonus} XP · +HK${opt.hkdBonus}
                      </span>
                    </button>
                  );
                })}
              </div>

              {lastReply && (
                <div className="ffxv-enter border border-emerald-400/55 bg-gradient-to-r from-emerald-950/60 to-slate-950/80 p-3.5 space-y-1 text-xs">
                  <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{lastReply.replyEs}</span>
                  </div>
                  <p className="text-[#9ec7e8] italic">&ldquo;{lastReply.replyEn}&rdquo;</p>
                  {lastReply.cantonese && (
                    <p className="text-[#f6e2ad] font-medium">
                      {lastReply.cantonese}{' '}
                      <span className="text-slate-400 font-mono-num text-[11px]">({lastReply.jyutping})</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

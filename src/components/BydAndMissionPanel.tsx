import React, { useState } from 'react';
import { Car, Compass, MessageSquare, Ship, Sparkles, X } from 'lucide-react';
import { BYD_CATALOG, BydModelVariant } from '../game/models/bydAndFleet';
import { FOUR_CHOICE_MISSIONS, FourChoiceOption } from '../game/dialogue/missionChoices4';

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

  if (!open) return null;

  const activeMission = FOUR_CHOICE_MISSIONS[activeMissionIdx];

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-sky-400/40 bg-[#0b101b] text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Car className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold text-white">BYD Flagship · Flota & Misiones (4 Respuestas)</h2>
              <p className="text-[11px] text-slate-400">{roroStatusLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 px-5 pt-3 pb-2 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => setTab('byd')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'byd' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Concesionario BYD (Sacar Vehículo)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('missions');
              setLastReply(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
              tab === 'missions' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Diálogos & Misiones (4 Respuestas)
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {tab === 'byd' ? (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onTeleportToLandmark(166, 0.2, 16, Math.PI, 'Concesionario Gigante BYD');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-xs text-sky-200 hover:bg-sky-500/30 flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" /> Ir a la Entrada BYD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTeleportToLandmark(-192, 0.2, 48, 0, 'Muelle BYD Explorer No.1');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs text-emerald-200 hover:bg-emerald-500/30 flex items-center gap-1.5 cursor-pointer"
                >
                  <Ship className="w-3.5 h-3.5" /> Ir al Barco Ro-Ro (17:00↺18:00)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTeleportToLandmark(-340, 0.5, 240, 0, 'Lamma Island (南丫島)');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  Lamma Island
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BYD_CATALOG.map((car) => (
                  <div
                    key={car.id}
                    className="rounded-xl border border-slate-700/70 bg-slate-900/90 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{car.name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-semibold text-sky-300">
                          {car.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-300 font-medium mt-0.5">{car.zhName}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{car.descEs}</p>
                      <p className="text-[10px] text-emerald-300 mt-1">
                        {car.seats} plazas · Volador{car.isAmphibious ? ' · Anfibio' : ''} · {car.maxSpeed * 4} km/h
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBydVehicle(car.id);
                        onClose();
                      }}
                      className="w-full py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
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
                      setActiveMissionIdx(idx);
                      setLastReply(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      idx === activeMissionIdx
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {m.titleEs}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-amber-400/35 bg-slate-900/95 p-4 space-y-2">
                <h3 className="text-sm font-bold text-amber-300">{activeMission.titleEs}</h3>
                <p className="text-xs text-slate-300">{activeMission.promptEs}</p>
                <p className="text-xs italic text-sky-200">&ldquo;{activeMission.promptEn}&rdquo;</p>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {activeMission.options.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setLastReply(opt);
                      onCompleteChoice(opt, activeMission.titleEs);
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700/90 hover:border-sky-400/50 transition cursor-pointer flex items-center justify-between gap-2"
                  >
                    <span className="text-xs text-white font-medium">
                      <span className="text-amber-300 font-bold mr-2">{idx + 1}.</span>
                      {opt.labelEs}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                      +{opt.xpBonus} XP · +HK${opt.hkdBonus}
                    </span>
                  </button>
                ))}
              </div>

              {lastReply && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 p-3.5 space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{lastReply.replyEs}</span>
                  </div>
                  <p className="text-sky-200 italic">&ldquo;{lastReply.replyEn}&rdquo;</p>
                  {lastReply.cantonese && (
                    <p className="text-amber-200 font-medium">
                      {lastReply.cantonese}{' '}
                      <span className="text-slate-400 font-mono text-[11px]">({lastReply.jyutping})</span>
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

import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

interface ZoneLoadingOverlayProps {
  visible: boolean;
  zoneLabel?: string;
}

const HK_PS_HOME_TIPS: string[] = [
  'Consejo: En el concesionario BYD de TST East puedes sacar el Yangwang U9 o el U8 anfibio.',
  'Dato HK: El buque BYD Explorer No.1 zarpa cada día a las 17:00 y regresa a las 18:00.',
  'Consejo: Cualquier barco en Victoria Harbour tiene timón y cockpit realista navegable.',
  'Cantonés: Di "唔該" (m4 goi1) para dar las gracias por un servicio o al bajar del minibús.',
  'Consejo: Pulsa volar en los coches Tesla o BYD para sobrevolar los rascacielos de Hong Kong.',
  'Consejo: Las chicas filipinas del paseo sonríen y bromean en inglés cuando charlas con ellas.',
  'Dato HK: El renderizado por zonas mantiene 60 FPS fluidos desactivando sectores lejanos.',
];

export const ZoneLoadingOverlay: React.FC<ZoneLoadingOverlayProps> = ({
  visible,
  zoneLabel = 'Escenario Interior PBR',
}) => {
  const [progress, setProgress] = useState(12);
  const [tipIdx, setTipIdx] = useState(0);

  useEffect(() => {
    if (!visible) {
      setProgress(12);
      return;
    }
    setTipIdx(Math.floor(Math.random() * HK_PS_HOME_TIPS.length));
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 94 ? 94 : prev + Math.max(4, Math.round((95 - prev) * 0.24))));
    }, 110);
    const tipTimer = window.setInterval(() => {
      setTipIdx((prev) => (prev + 1) % HK_PS_HOME_TIPS.length);
    }, 2400);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(tipTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060911]/95 px-6 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-sky-400/35 bg-slate-950/95 p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-sky-300 animate-spin" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-widest text-sky-400 font-semibold">
              Cargando Zona · Render por Sectores
            </p>
            <h2 className="text-base font-bold text-white">{zoneLabel}</h2>
          </div>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800 border border-slate-700/70">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Escenario estilo PS3 Home · Texturas PBR</span>
          <span className="text-sky-300 font-semibold">{progress}%</span>
        </div>

        <div className="mt-4 rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-200 flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>{HK_PS_HOME_TIPS[tipIdx]}</span>
        </div>
      </div>
    </div>
  );
};

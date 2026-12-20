import React, { useRef, useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { VirtualInputRef } from './WorldViewport';
import { TouchControlsLayout, TouchControlSlot } from '../game/types';
import { soundEngine } from '../game/audio/soundEngine';

interface TouchControlsProps {
  virtualInputRef: React.MutableRefObject<VirtualInputRef>;
  visible: boolean;
  layout: TouchControlsLayout;
  editMode?: boolean;
  actionLabel?: string | null;
  onTriggerAction?: () => void;
  onUpdateLayout?: (next: TouchControlsLayout) => void;
  onDoneEditing?: () => void;
}

type ControlKey = keyof TouchControlsLayout;

const CONTROL_LABELS: ReadonlyArray<{ key: ControlKey; label: string }> = [
  { key: 'moveStick', label: 'Mover' },
  { key: 'lookStick', label: 'Cámara' },
  { key: 'jumpBtn', label: 'Saltar' },
  { key: 'sprintBtn', label: 'Correr' },
  { key: 'actionBtn', label: 'Acción' },
];

const PRESET_CLASSIC: TouchControlsLayout = {
  moveStick: { xPct: 3, yPct: 14, scale: 0.9, opacity: 0.92 },
  lookStick: { xPct: 80, yPct: 14, scale: 0.9, opacity: 0.92 },
  jumpBtn: { xPct: 62, yPct: 30, scale: 0.85, opacity: 0.94 },
  sprintBtn: { xPct: 30, yPct: 30, scale: 0.85, opacity: 0.94 },
  actionBtn: { xPct: 43, yPct: 16, scale: 0.92, opacity: 0.95 },
};

const PRESET_LEFTY: TouchControlsLayout = {
  moveStick: { xPct: 80, yPct: 14, scale: 0.9, opacity: 0.92 },
  lookStick: { xPct: 3, yPct: 14, scale: 0.9, opacity: 0.92 },
  jumpBtn: { xPct: 30, yPct: 30, scale: 0.85, opacity: 0.94 },
  sprintBtn: { xPct: 62, yPct: 30, scale: 0.85, opacity: 0.94 },
  actionBtn: { xPct: 43, yPct: 16, scale: 0.92, opacity: 0.95 },
};

const PRESET_COMPACT: TouchControlsLayout = {
  moveStick: { xPct: 3, yPct: 13, scale: 0.82, opacity: 0.78 },
  lookStick: { xPct: 82, yPct: 13, scale: 0.82, opacity: 0.78 },
  jumpBtn: { xPct: 63, yPct: 29, scale: 0.78, opacity: 0.82 },
  sprintBtn: { xPct: 29, yPct: 29, scale: 0.78, opacity: 0.82 },
  actionBtn: { xPct: 44, yPct: 15, scale: 0.85, opacity: 0.88 },
};

interface StickProps {
  label: string;
  onChange: (x: number, y: number) => void;
  disabled?: boolean;
}

const VirtualJoystick: React.FC<StickProps> = ({ label, onChange, disabled }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);
  const maxRadius = 36;

  const updateFromClient = (clientX: number, clientY: number): void => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxRadius, dy / maxRadius);
  };

  const reset = (): void => {
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          if (disabled) return;
          e.stopPropagation();
          activePointer.current = e.pointerId;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (disabled || activePointer.current !== e.pointerId) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        className="w-24 h-24 rounded-full bg-[#090d16]/75 border border-[#d0ae66]/45 shadow-[0_6px_22px_rgba(0,0,0,0.55),inset_0_0_16px_rgba(94,184,255,0.12)] relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
      >
        <div className="w-16 h-16 rounded-full border border-slate-500/25 pointer-events-none" />
        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className="absolute w-10 h-10 rounded-full bg-gradient-to-br from-[#f6e2ad] via-[#c8a258] to-[#5eb8ff] border-2 border-white/80 shadow-[0_0_14px_rgba(232,203,130,0.55)] pointer-events-none"
        />
      </div>
      <span className="text-[10px] font-semibold tracking-wide text-[#f6e2ad]/90 bg-[#090d16]/80 border border-[#d0ae66]/25 px-2 py-0.5 rounded">
        {label}
      </span>
    </div>
  );
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  virtualInputRef,
  visible,
  layout,
  editMode = false,
  actionLabel = null,
  onTriggerAction,
  onUpdateLayout,
  onDoneEditing,
}) => {
  const [sprintOn, setSprintOn] = useState(false);
  const [selectedKey, setSelectedKey] = useState<ControlKey>('moveStick');
  const dragInfo = useRef<{
    key: ControlKey;
    startX: number;
    startY: number;
    orig: TouchControlSlot;
  } | null>(null);

  if (!visible && !editMode) return null;

  const activeSlot: TouchControlSlot = layout[selectedKey] || PRESET_CLASSIC[selectedKey];

  const startDrag = (key: ControlKey, e: React.PointerEvent<HTMLDivElement>): void => {
    if (!editMode) return;
    e.stopPropagation();
    setSelectedKey(key);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragInfo.current = {
      key,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...layout[key] },
    };
  };

  const moveDrag = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!editMode || !dragInfo.current || !onUpdateLayout) return;
    const dxPct = ((e.clientX - dragInfo.current.startX) / Math.max(1, window.innerWidth)) * 100;
    const dyPct = ((dragInfo.current.startY - e.clientY) / Math.max(1, window.innerHeight)) * 100;
    const nextSlot: TouchControlSlot = {
      ...dragInfo.current.orig,
      xPct: Number(Math.max(1, Math.min(88, dragInfo.current.orig.xPct + dxPct)).toFixed(1)),
      yPct: Number(Math.max(4, Math.min(82, dragInfo.current.orig.yPct + dyPct)).toFixed(1)),
    };
    onUpdateLayout({
      ...layout,
      [dragInfo.current.key]: nextSlot,
    });
  };

  const endDrag = (): void => {
    dragInfo.current = null;
  };

  const updateSelectedSlot = (patch: Partial<TouchControlSlot>): void => {
    if (!onUpdateLayout) return;
    onUpdateLayout({
      ...layout,
      [selectedKey]: {
        ...activeSlot,
        ...patch,
      },
    });
  };

  const applyPreset = (preset: TouchControlsLayout): void => {
    if (!onUpdateLayout) return;
    soundEngine.playFfxvCursor();
    onUpdateLayout({
      moveStick: { ...preset.moveStick },
      lookStick: { ...preset.lookStick },
      jumpBtn: { ...preset.jumpBtn },
      sprintBtn: { ...preset.sprintBtn },
      actionBtn: { ...preset.actionBtn },
    });
  };

  const wrapStyle = (slot: TouchControlSlot, isStick = false): React.CSSProperties => ({
    left: isStick
      ? `clamp(8px, ${slot.xPct}%, calc(100vw - ${Math.round(104 * slot.scale)}px))`
      : `clamp(8px, ${slot.xPct}%, calc(100vw - ${Math.round(52 * slot.scale)}px))`,
    bottom: `clamp(52px, ${slot.yPct}%, calc(100vh - ${Math.round((isStick ? 124 : 58) * slot.scale)}px))`,
    transform: `scale(${slot.scale})`,
    transformOrigin: 'bottom left',
    opacity: editMode ? Math.max(0.55, slot.opacity ?? 0.94) : (slot.opacity ?? 0.94),
  });

  const ringClass = (key: ControlKey, round: string): string => {
    if (!editMode) return '';
    return selectedKey === key
      ? `ring-2 ring-[#e8cb82] ${round} p-1 cursor-move shadow-[0_0_20px_rgba(232,203,130,0.45)]`
      : `ring-1 ring-[#5eb8ff]/60 ${round} p-1 cursor-move`;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {editMode && (
        <div className="pointer-events-auto ffxv-panel ffxv-enter fixed top-16 left-1/2 -translate-x-1/2 w-[340px] max-w-[calc(100vw-24px)] p-3 space-y-2.5 text-xs text-slate-100 z-30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#e8cb82] shrink-0" />
              <span className="font-ffxv text-[11px] font-bold text-[#f6e2ad] truncate">
                Editor de Mando Digital
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playFfxvConfirm();
                onDoneEditing?.();
              }}
              className="ffxv-action-btn px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Check className="w-3 h-3" />
              <span>Listo</span>
            </button>
          </div>

          <div className="ffxv-gold-rule" />

          <div className="flex flex-wrap gap-1">
            {CONTROL_LABELS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  soundEngine.playFfxvCursor();
                  setSelectedKey(item.key);
                }}
                className={`px-2 py-1 text-[10px] font-semibold border cursor-pointer transition whitespace-nowrap ${
                  selectedKey === item.key
                    ? 'bg-[#c8a258]/25 border-[#e8cb82] text-[#f6e2ad]'
                    : 'bg-slate-900/80 border-slate-700/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-[10px]">
            <label className="space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Escala</span>
                <span className="font-mono-num text-[#f6e2ad]">{activeSlot.scale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.55}
                step={0.05}
                value={activeSlot.scale}
                onChange={(e) => updateSelectedSlot({ scale: Number(e.target.value) })}
                className="w-full accent-[#c8a258]"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Opacidad</span>
                <span className="font-mono-num text-[#5eb8ff]">
                  {Math.round((activeSlot.opacity ?? 0.94) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.35}
                max={1.0}
                step={0.05}
                value={activeSlot.opacity ?? 0.94}
                onChange={(e) => updateSelectedSlot({ opacity: Number(e.target.value) })}
                className="w-full accent-[#5eb8ff]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-0.5">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => applyPreset(PRESET_CLASSIC)}
                className="px-2 py-1 text-[10px] font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              >
                Clásico
              </button>
              <button
                type="button"
                onClick={() => applyPreset(PRESET_LEFTY)}
                className="px-2 py-1 text-[10px] font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              >
                Zurdo
              </button>
              <button
                type="button"
                onClick={() => applyPreset(PRESET_COMPACT)}
                className="px-2 py-1 text-[10px] font-medium bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              >
                Compacto
              </button>
            </div>
            <button
              type="button"
              onClick={() => applyPreset(PRESET_CLASSIC)}
              title="Restaurar diseño por defecto"
              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
          <p className="text-[10px] text-slate-400">
            Arrastra cualquier control en pantalla para reubicarlo.
          </p>
        </div>
      )}

      {/* Move Joystick */}
      <div
        style={wrapStyle(layout.moveStick, true)}
        onPointerDown={(e) => startDrag('moveStick', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        className={`pointer-events-auto fixed ${ringClass('moveStick', 'rounded-2xl')}`}
      >
        <VirtualJoystick
          label="Mover"
          disabled={editMode}
          onChange={(x, y) => {
            virtualInputRef.current.moveX = x;
            virtualInputRef.current.moveY = y;
          }}
        />
      </div>

      {/* Look Joystick */}
      <div
        style={wrapStyle(layout.lookStick, true)}
        onPointerDown={(e) => startDrag('lookStick', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        className={`pointer-events-auto fixed ${ringClass('lookStick', 'rounded-2xl')}`}
      >
        <VirtualJoystick
          label="Cámara"
          disabled={editMode}
          onChange={(x, y) => {
            virtualInputRef.current.lookX = x;
            virtualInputRef.current.lookY = y;
          }}
        />
      </div>

      {/* Jump Button */}
      <div
        style={wrapStyle(layout.jumpBtn)}
        onPointerDown={(e) => startDrag('jumpBtn', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        className={`pointer-events-auto fixed ${ringClass('jumpBtn', 'rounded-full')}`}
      >
        <button
          type="button"
          onPointerDown={(e) => {
            if (editMode) return;
            e.stopPropagation();
            virtualInputRef.current.jumpRequested = true;
          }}
          onPointerUp={() => {
            virtualInputRef.current.jumpRequested = false;
          }}
          onPointerCancel={() => {
            virtualInputRef.current.jumpRequested = false;
          }}
          onPointerLeave={() => {
            virtualInputRef.current.jumpRequested = false;
          }}
          className="w-11 h-11 rounded-full bg-[#090d16]/85 border border-[#d0ae66]/55 text-[10px] font-semibold text-[#f6e2ad] active:scale-95 cursor-pointer shadow-lg select-none touch-none"
        >
          Saltar
        </button>
      </div>

      {/* Sprint Button */}
      <div
        style={wrapStyle(layout.sprintBtn)}
        onPointerDown={(e) => startDrag('sprintBtn', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        className={`pointer-events-auto fixed ${ringClass('sprintBtn', 'rounded-full')}`}
      >
        <button
          type="button"
          onClick={() => {
            if (editMode) return;
            const next = !sprintOn;
            setSprintOn(next);
            virtualInputRef.current.sprint = next;
          }}
          className={`w-11 h-11 rounded-full border text-[10px] font-semibold active:scale-95 cursor-pointer shadow-lg transition ${
            sprintOn
              ? 'bg-gradient-to-br from-[#e8cb82] to-[#c8a258] border-[#f6e2ad] text-[#090d16]'
              : 'bg-[#090d16]/85 border-[#d0ae66]/50 text-slate-200'
          }`}
        >
          Correr
        </button>
      </div>

      {/* Context Action [E] Button */}
      {(editMode || Boolean(actionLabel)) && (
        <div
          style={wrapStyle(layout.actionBtn)}
          onPointerDown={(e) => startDrag('actionBtn', e)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          className={`pointer-events-auto fixed ${ringClass('actionBtn', 'rounded-full')}`}
        >
          <button
            type="button"
            onClick={() => {
              if (editMode) return;
              soundEngine.playFfxvCursor();
              onTriggerAction?.();
            }}
            className="min-w-14 h-14 px-3 rounded-full bg-gradient-to-br from-[#1b2c46] to-[#0b1220] border border-[#5eb8ff]/80 text-[11px] font-bold text-[#e6f3ff] shadow-[0_0_16px_rgba(94,184,255,0.35)] active:scale-95 cursor-pointer whitespace-nowrap"
          >
            {editMode ? 'Acción [E]' : actionLabel}
          </button>
        </div>
      )}
    </div>
  );
};

import React, { useRef, useState } from 'react';
import { VirtualInputRef } from './WorldViewport';
import { TouchControlsLayout, TouchControlSlot } from '../game/types';

interface TouchControlsProps {
  virtualInputRef: React.MutableRefObject<VirtualInputRef>;
  visible: boolean;
  layout: TouchControlsLayout;
  editMode?: boolean;
  onUpdateLayout?: (next: TouchControlsLayout) => void;
  onDoneEditing?: () => void;
}

interface StickProps {
  label: string;
  onChange: (x: number, y: number) => void;
  disabled?: boolean;
}

const VirtualJoystick: React.FC<StickProps> = ({ label, onChange, disabled }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);
  const maxRadius = 36;

  const updateFromClient = (clientX: number, clientY: number) => {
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

  const reset = () => {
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
        className="w-24 h-24 rounded-full bg-slate-950/75 border border-slate-500/45 relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
      >
        <div
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
          className="w-10 h-10 rounded-full bg-amber-400/90 border-2 border-white/70 shadow-lg pointer-events-none"
        />
      </div>
      <span className="text-[10px] font-medium text-slate-300 bg-slate-950/75 px-2 py-0.5 rounded">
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
  onUpdateLayout,
  onDoneEditing,
}) => {
  const [sprintOn, setSprintOn] = useState(false);
  const dragInfo = useRef<{ key: keyof TouchControlsLayout; startX: number; startY: number; orig: TouchControlSlot } | null>(null);

  if (!visible && !editMode) return null;

  const startDrag = (key: keyof TouchControlsLayout, e: React.PointerEvent) => {
    if (!editMode) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragInfo.current = {
      key,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...layout[key] },
    };
  };

  const moveDrag = (e: React.PointerEvent) => {
    if (!editMode || !dragInfo.current || !onUpdateLayout) return;
    const dxPct = ((e.clientX - dragInfo.current.startX) / Math.max(1, window.innerWidth)) * 100;
    const dyPct = ((dragInfo.current.startY - e.clientY) / Math.max(1, window.innerHeight)) * 100;
    const nextSlot: TouchControlSlot = {
      ...dragInfo.current.orig,
      xPct: Math.max(1, Math.min(88, dragInfo.current.orig.xPct + dxPct)),
      yPct: Math.max(4, Math.min(82, dragInfo.current.orig.yPct + dyPct)),
    };
    onUpdateLayout({
      ...layout,
      [dragInfo.current.key]: nextSlot,
    });
  };

  const endDrag = () => {
    dragInfo.current = null;
  };

  const wrapStyle = (slot: TouchControlSlot): React.CSSProperties => ({
    left: `${slot.xPct}%`,
    bottom: `${slot.yPct}%`,
    transform: `scale(${slot.scale})`,
    transformOrigin: 'bottom left',
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {editMode && (
        <div className="pointer-events-auto fixed top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-3 shadow-2xl">
          <span>Arrastra cada control para moverlo en pantalla</span>
          <button
            type="button"
            onClick={onDoneEditing}
            className="px-2.5 py-1 rounded-lg bg-slate-950 text-white cursor-pointer"
          >
            Listo
          </button>
        </div>
      )}

      {/* Move Joystick */}
      <div
        style={wrapStyle(layout.moveStick)}
        onPointerDown={(e) => startDrag('moveStick', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        className={`pointer-events-auto fixed ${editMode ? 'ring-2 ring-amber-400 rounded-2xl p-1 cursor-move' : ''}`}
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
        style={wrapStyle(layout.lookStick)}
        onPointerDown={(e) => startDrag('lookStick', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        className={`pointer-events-auto fixed ${editMode ? 'ring-2 ring-amber-400 rounded-2xl p-1 cursor-move' : ''}`}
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
        className={`pointer-events-auto fixed ${editMode ? 'ring-2 ring-amber-400 rounded-full p-0.5 cursor-move' : ''}`}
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
          className="w-14 h-14 rounded-full bg-slate-900/85 border border-slate-500/50 text-xs font-semibold text-white active:scale-95 cursor-pointer shadow-lg select-none touch-none"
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
        className={`pointer-events-auto fixed ${editMode ? 'ring-2 ring-amber-400 rounded-full p-0.5 cursor-move' : ''}`}
      >
        <button
          type="button"
          onClick={() => {
            if (editMode) return;
            const next = !sprintOn;
            setSprintOn(next);
            virtualInputRef.current.sprint = next;
          }}
          className={`w-14 h-14 rounded-full border text-xs font-semibold active:scale-95 cursor-pointer shadow-lg ${
            sprintOn
              ? 'bg-amber-500 border-amber-300 text-slate-950'
              : 'bg-slate-900/85 border-slate-500/50 text-slate-200'
          }`}
        >
          Correr
        </button>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { X, Save, RotateCw, RotateCcw, Trash2, MapPin, Coffee, Utensils, MessageCircle, Layers } from 'lucide-react';
import { LEGO_BUILDINGS, LEGO_CATALOG, LegoCategory } from '../game/lego/legoCatalog';
import { InterfaceLang, LegoPlacedItem, LegoRoomSpec } from '../game/types';
import { speakText } from '../game/audio/ttsEngine';
import { soundEngine } from '../game/audio/soundEngine';

interface LegoModeModalProps {
  open: boolean;
  lang: InterfaceLang;
  savedRooms: LegoRoomSpec[];
  npcsList: Array<{ id: string; name: string; occupation: string }>;
  onSaveRoom: (room: LegoRoomSpec) => void;
  onVisitRoom: (room: LegoRoomSpec) => void;
  onInviteNpc: (npcId: string, room: LegoRoomSpec, activity: 'coffee' | 'eat' | 'chat') => void;
  onClose: () => void;
}

const CAT_LABELS: Record<LegoCategory, { es: string; en: string; zh: string }> = {
  living: { es: 'Salón', en: 'Living', zh: '客廳' },
  bedroom: { es: 'Dormitorio', en: 'Bedroom', zh: '睡房' },
  office: { es: 'Oficina', en: 'Office', zh: '辦公室' },
  kitchen: { es: 'Cocina/Café', en: 'Dining', zh: '餐廳' },
  tech: { es: 'Tech/Ocio', en: 'Tech/Fun', zh: '娛樂科技' },
  decor: { es: 'Decoración', en: 'Decor', zh: '裝飾' },
};

export const LegoModeModal: React.FC<LegoModeModalProps> = ({
  open,
  lang,
  savedRooms,
  npcsList,
  onSaveRoom,
  onVisitRoom,
  onInviteNpc,
  onClose,
}) => {
  const [buildingId, setBuildingId] = useState(LEGO_BUILDINGS[0].id);
  const [floor, setFloor] = useState(3);
  const [wallColor, setWallColor] = useState('#0284c7');
  const [floorColor, setFloorColor] = useState('#334155');
  const [items, setItems] = useState<LegoPlacedItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<LegoCategory>('living');
  const [inviteNpcId, setInviteNpcId] = useState<string>(npcsList[0]?.id || 'npc_mei');
  const [toast, setToast] = useState<string | null>(null);

  const selectedBuilding = useMemo(
    () => LEGO_BUILDINGS.find((b) => b.id === buildingId) || LEGO_BUILDINGS[0],
    [buildingId]
  );

  useEffect(() => {
    if (!open) return;
    const existing = savedRooms.find((r) => r.buildingId === buildingId && r.floor === floor);
    if (existing) {
      setWallColor(existing.wallColor);
      setFloorColor(existing.floorColor);
      setItems(existing.items);
      setSelectedId(existing.items[0]?.instanceId || null);
    } else {
      setWallColor('#0284c7');
      setFloorColor('#334155');
      setItems([
        { instanceId: 'init_sofa', catalogId: 'sofa', x: -2.2, z: 0.4, rotY: 0, color: '#2563eb' },
        { instanceId: 'init_table', catalogId: 'coffee_table', x: -2.2, z: 2.0, rotY: 0, color: '#94a3b8' },
        { instanceId: 'init_desk', catalogId: 'desk', x: 2.8, z: 1.5, rotY: 0, color: '#1e293b' },
        { instanceId: 'init_plant', catalogId: 'plant', x: 5.0, z: 3.4, rotY: 0, color: '#16a34a' },
      ]);
      setSelectedId('init_sofa');
    }
  }, [open, buildingId, floor, savedRooms]);

  useEffect(() => {
    if (npcsList.length > 0 && !npcsList.some((n) => n.id === inviteNpcId)) {
      setInviteNpcId(npcsList[0].id);
    }
  }, [npcsList, inviteNpcId]);

  if (!open) return null;

  const buildSpec = (): LegoRoomSpec => ({
    id: `${buildingId}_f${floor}`,
    buildingId,
    buildingName: selectedBuilding.name,
    floor,
    floorLabel: `${floor}F`,
    wallColor,
    floorColor,
    items,
    updatedAt: Date.now(),
  });

  const addItem = (catalogId: string, defaultColor: string, zhName: string) => {
    const newItem: LegoPlacedItem = {
      instanceId: `lego_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      catalogId,
      x: Number(((Math.random() - 0.5) * 6).toFixed(1)),
      z: Number(((Math.random() - 0.5) * 5).toFixed(1)),
      rotY: 0,
      color: defaultColor,
    };
    setItems((prev) => [...prev, newItem]);
    setSelectedId(newItem.instanceId);
    soundEngine.playWhatsAppChime();
    speakText(zhName, 'zh-HK');
  };

  const selectedItem = items.find((it) => it.instanceId === selectedId) || null;
  const updateSelected = (patch: Partial<LegoPlacedItem>) => {
    if (!selectedId) return;
    setItems((prev) => prev.map((it) => (it.instanceId === selectedId ? { ...it, ...patch } : it)));
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setItems((prev) => prev.filter((it) => it.instanceId !== selectedId));
    setSelectedId(null);
  };

  const handleSave = () => {
    const spec = buildSpec();
    onSaveRoom(spec);
    soundEngine.playMissionComplete();
    setToast(`🧱 Habitación guardada en ${selectedBuilding.name.split('(')[0].trim()} · Piso ${floor}F`);
    setTimeout(() => setToast(null), 3000);
  };

  const filteredCatalog = LEGO_CATALOG.filter((c) => c.category === activeCat);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-5xl max-h-[94vh] rounded-3xl bg-[#090d16] border border-amber-500/45 shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🧱</span>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {lang === 'en'
                  ? 'Modo Lego · Custom Bay-View Suite & Office Builder'
                  : lang === 'zh'
                    ? '樂高積木模式 · 自訂維港海景房間'
                    : 'Modo Lego · Constructor de Habitaciones y Oficinas Vista Bahía'}
              </h3>
              <p className="text-[11px] text-slate-400">
                Diseña cualquier piso de los 8 edificios de HK, entra en 3D por el ascensor e invita a tus amigos o NPCs a casa.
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
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column: Floor Selector + Interactive 2D Plan + Selected Item Controls */}
          <div className="lg:col-span-7 space-y-3">
            {toast && (
              <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold">
                {toast}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs">
              <label className="space-y-1">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-amber-400" /> Edificio HK:
                </span>
                <select
                  value={buildingId}
                  onChange={(e) => setBuildingId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold"
                >
                  {LEGO_BUILDINGS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1">
                <span className="text-slate-400 font-semibold">Piso / Planta:</span>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((f) => {
                    const hasSaved = savedRooms.some((r) => r.buildingId === buildingId && r.floor === f);
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFloor(f)}
                        className={`flex-1 py-1.5 rounded-xl font-bold cursor-pointer relative ${
                          floor === f ? 'bg-amber-500 text-slate-950' : 'bg-slate-950 border border-slate-700 text-slate-200'
                        }`}
                      >
                        {f}F
                        {hasSaved && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                <span className="text-slate-300">Color Pared / Acento</span>
                <input type="color" value={wallColor} onChange={(e) => setWallColor(e.target.value)} className="w-7 h-5 bg-transparent cursor-pointer" />
              </label>

              <label className="flex items-center justify-between bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                <span className="text-slate-300">Color Suelo</span>
                <input type="color" value={floorColor} onChange={(e) => setFloorColor(e.target.value)} className="w-7 h-5 bg-transparent cursor-pointer" />
              </label>
            </div>

            {/* Interactive Top-Down Suite Canvas (Click to place selected item!) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>🚪 Puertas Pasillo (-Z) arriba</span>
                <span className="text-sky-300 font-semibold">Haz clic en el plano para mover el bloque seleccionado</span>
                <span>🌊 Cristalera Vista Victoria Harbour (+Z) abajo</span>
              </div>
              <div
                onClick={(e) => {
                  if (!selectedId) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
                  const nz = ((e.clientY - rect.top) / rect.height - 0.5) * 9;
                  updateSelected({
                    x: Number(Math.max(-5.6, Math.min(5.6, nx)).toFixed(2)),
                    z: Number(Math.max(-4.1, Math.min(4.1, nz)).toFixed(2)),
                  });
                }}
                style={{ backgroundColor: floorColor, borderColor: wallColor }}
                className="relative w-full h-60 rounded-2xl border-4 overflow-hidden cursor-crosshair shadow-inner"
              >
                {/* Bay Glass Bottom Edge */}
                <div className="absolute inset-x-0 bottom-0 h-2.5 bg-sky-400/70 flex items-center justify-center text-[8px] font-bold text-slate-950 tracking-widest">
                  VICTORIA HARBOUR PANORAMIC GLASS
                </div>
                {/* Corridor Doors Top Edge */}
                <div className="absolute inset-x-6 top-0 h-2 flex justify-around">
                  <span className="w-10 h-2 bg-amber-400 rounded-b" />
                  <span className="w-10 h-2 bg-amber-400 rounded-b" />
                  <span className="w-10 h-2 bg-amber-400 rounded-b" />
                </div>

                {items.map((it) => {
                  const def = LEGO_CATALOG.find((c) => c.id === it.catalogId);
                  const leftPct = ((it.x + 6.5) / 13) * 100;
                  const topPct = ((it.z + 4.8) / 9.6) * 100;
                  const isSel = it.instanceId === selectedId;
                  return (
                    <button
                      key={it.instanceId}
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedId(it.instanceId);
                      }}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        transform: `translate(-50%, -50%) rotate(${Math.round((it.rotY * 180) / Math.PI)}deg)`,
                        backgroundColor: it.color,
                      }}
                      className={`absolute px-2 py-1 rounded-lg border-2 text-xs shadow-lg cursor-pointer flex items-center gap-1 ${
                        isSel ? 'border-amber-300 ring-2 ring-amber-400 scale-110 z-10' : 'border-white/70'
                      }`}
                      title={def?.name || it.catalogId}
                    >
                      <span>{def?.icon || '🧱'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Item Precision Controls */}
            {selectedItem && (
              <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-300">
                  {LEGO_CATALOG.find((c) => c.id === selectedItem.catalogId)?.icon}{' '}
                  {LEGO_CATALOG.find((c) => c.id === selectedItem.catalogId)?.name}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => updateSelected({ x: Number(Math.max(-5.6, selectedItem.x - 0.5).toFixed(2)) })}
                    className="px-2 py-1 rounded bg-slate-800 cursor-pointer"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ x: Number(Math.min(5.6, selectedItem.x + 0.5).toFixed(2)) })}
                    className="px-2 py-1 rounded bg-slate-800 cursor-pointer"
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ z: Number(Math.max(-4.1, selectedItem.z - 0.5).toFixed(2)) })}
                    className="px-2 py-1 rounded bg-slate-800 cursor-pointer"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ z: Number(Math.min(4.1, selectedItem.z + 0.5).toFixed(2)) })}
                    className="px-2 py-1 rounded bg-slate-800 cursor-pointer"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ rotY: selectedItem.rotY - Math.PI / 4 })}
                    className="px-2 py-1 rounded bg-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> -45°
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelected({ rotY: selectedItem.rotY + Math.PI / 4 })}
                    className="px-2 py-1 rounded bg-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" /> +45°
                  </button>
                  <input
                    type="color"
                    value={selectedItem.color}
                    onChange={(e) => updateSelected({ color: e.target.value })}
                    className="w-7 h-6 bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={removeSelected}
                    className="p-1.5 rounded bg-rose-950/70 hover:bg-rose-800 text-rose-200 cursor-pointer"
                    title="Eliminar bloque"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Save, Teleport Inside Suite & Invite NPCs */}
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Guardar Habitación
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const spec = buildSpec();
                    onSaveRoom(spec);
                    onVisitRoom(spec);
                    onClose();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" /> Ir a Mi Habitación ({floor}F)
                </button>
              </div>

              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-300 font-semibold">Invitar a casa:</span>
                <select
                  value={inviteNpcId}
                  onChange={(e) => setInviteNpcId(e.target.value)}
                  className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                >
                  {npcsList.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({n.occupation})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const spec = buildSpec();
                    onSaveRoom(spec);
                    onInviteNpc(inviteNpcId, spec, 'coffee');
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Coffee className="w-3.5 h-3.5" /> Café
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const spec = buildSpec();
                    onSaveRoom(spec);
                    onInviteNpc(inviteNpcId, spec, 'eat');
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5" /> Comer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const spec = buildSpec();
                    onSaveRoom(spec);
                    onInviteNpc(inviteNpcId, spec, 'chat');
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Charlar
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: 36-Item Lego Catalog */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CAT_LABELS) as LegoCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    activeCat === cat ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 border border-slate-800 text-slate-300'
                  }`}
                >
                  {CAT_LABELS[cat][lang]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 overflow-y-auto max-h-[380px] pr-1">
              {filteredCatalog.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => addItem(c.id, c.defaultColor, c.zhName)}
                  className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/60 text-left cursor-pointer transition flex flex-col justify-between gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{c.icon}</span>
                    <span className="w-3.5 h-3.5 rounded-full border border-white/40" style={{ backgroundColor: c.defaultColor }} />
                  </div>
                  <p className="text-xs font-bold text-white leading-tight">{c.name}</p>
                  <p className="text-[10px] text-amber-300 font-mono">{c.zhName}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

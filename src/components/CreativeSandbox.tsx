import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Send, Sparkles, PlusCircle, BookmarkPlus, RotateCcw } from 'lucide-react';
import { createSafeWebGLRenderer, detectSoftwareWebGL } from '../game/materials';
import { createArticulatedAvatar } from '../game/models/avatarBuilder';
import { buildSandboxAssetMesh } from '../game/models/sandboxGenerator';
import {
  NetworkMode,
  SandboxAnchor,
  SandboxAssetSpec,
  SandboxCategory,
  SandboxSubtype,
  UserProfileRecord,
} from '../game/types';

interface CreativeSandboxProps {
  profile: UserProfileRecord;
  isOnline: boolean;
  networkMode: NetworkMode;
  onAddToGameNow: (spec: SandboxAssetSpec) => void;
  onSaveToLibrary: (spec: SandboxAssetSpec) => void;
}

const SUBTYPE_OPTIONS: Record<SandboxCategory, Array<{ value: SandboxSubtype; label: string; anchor: SandboxAnchor }>> = {
  clothing: [
    { value: 'jacket', label: 'Chaqueta', anchor: 'torso' },
    { value: 'sneakers', label: 'Zapatillas', anchor: 'feet' },
    { value: 'glasses', label: 'Gafas', anchor: 'eyes' },
    { value: 'backpack', label: 'Mochila', anchor: 'back' },
    { value: 'hat', label: 'Sombrero / Gorra', anchor: 'head' },
    { value: 'watch', label: 'Reloj', anchor: 'wrist' },
  ],
  prop: [
    { value: 'smartphone', label: 'Smartphone', anchor: 'rightHand' },
    { value: 'camera', label: 'Cámara Retro', anchor: 'rightHand' },
    { value: 'drink', label: 'Té con Leche HK', anchor: 'rightHand' },
    { value: 'umbrella', label: 'Paraguas', anchor: 'rightHand' },
    { value: 'scooter', label: 'Patinete Urbano', anchor: 'ground' },
    { value: 'bench', label: 'Banco Urbano', anchor: 'ground' },
    { value: 'neon_sign', label: 'Cartel Neón', anchor: 'ground' },
  ],
  npc: [{ value: 'local_npc', label: 'NPC Hong Kong', anchor: 'ground' }],
};

function parseOfflinePrompt(prompt: string, fallbackCat: SandboxCategory): Partial<SandboxAssetSpec> {
  const p = prompt.toLowerCase();
  let category: SandboxCategory = fallbackCat;
  let subtype: SandboxSubtype = 'jacket';
  let anchor: SandboxAnchor = 'torso';

  if (/npc|personaje|señor|abuelo|chica|chef|vendedor|amiga/.test(p)) {
    category = 'npc';
    subtype = 'local_npc';
    anchor = 'ground';
  } else if (/patinete|scooter/.test(p)) {
    category = 'prop';
    subtype = 'scooter';
    anchor = 'ground';
  } else if (/banco|bench/.test(p)) {
    category = 'prop';
    subtype = 'bench';
    anchor = 'ground';
  } else if (/neón|neon|cartel|letrero/.test(p)) {
    category = 'prop';
    subtype = 'neon_sign';
    anchor = 'ground';
  } else if (/cámara|camara|camera|leica/.test(p)) {
    category = 'prop';
    subtype = 'camera';
    anchor = 'rightHand';
  } else if (/móvil|movil|celular|teléfono|telefono|iphone|smartphone/.test(p)) {
    category = 'prop';
    subtype = 'smartphone';
    anchor = 'rightHand';
  } else if (/bebida|té|te|café|cafe|boba|leche/.test(p)) {
    category = 'prop';
    subtype = 'drink';
    anchor = 'rightHand';
  } else if (/paraguas|umbrella|sombrilla/.test(p)) {
    category = 'prop';
    subtype = 'umbrella';
    anchor = 'rightHand';
  } else if (/gafas|lentes|glasses/.test(p)) {
    category = 'clothing';
    subtype = 'glasses';
    anchor = 'eyes';
  } else if (/mochila|backpack|bolso/.test(p)) {
    category = 'clothing';
    subtype = 'backpack';
    anchor = 'back';
  } else if (/zapatilla|zapato|tenis|sneaker/.test(p)) {
    category = 'clothing';
    subtype = 'sneakers';
    anchor = 'feet';
  } else if (/gorra|sombrero|hat|cap/.test(p)) {
    category = 'clothing';
    subtype = 'hat';
    anchor = 'head';
  } else if (/reloj|watch/.test(p)) {
    category = 'clothing';
    subtype = 'watch';
    anchor = 'wrist';
  } else if (/chaqueta|chamarra|abrigo|jacket/.test(p)) {
    category = 'clothing';
    subtype = 'jacket';
    anchor = 'torso';
  }

  let primaryColor = '#e11d48';
  let secondaryColor = '#0f172a';
  let accentColor = '#f59e0b';
  if (/azul|cyan|celeste|blue/.test(p)) primaryColor = '#0284c7';
  if (/verde|emerald|green/.test(p)) primaryColor = '#059669';
  if (/amarillo|dorado|oro|gold|yellow/.test(p)) primaryColor = '#f59e0b';
  if (/blanco|white/.test(p)) primaryColor = '#f8fafc';
  if (/negro|oscuro|black/.test(p)) primaryColor = '#1e293b';
  if (/morado|violeta|purple/.test(p)) primaryColor = '#7c3aed';

  return {
    name: prompt.trim().slice(0, 28) || 'Creación HK',
    category,
    subtype,
    anchor,
    primaryColor,
    secondaryColor,
    accentColor,
    emissiveGlow: /neón|neon|brill|luz|cyber/.test(p),
    detailText: /neón|neon|cartel/.test(p) ? '尖沙咀 VICO' : undefined,
    npcOccupation: category === 'npc' ? 'Artista Urbano de Kowloon' : undefined,
    npcPersonality: category === 'npc' ? 'Simpático y amante de la cultura cantonesa' : undefined,
    npcPhraseTrad: category === 'npc' ? '你好！呢條街好熱鬧呀！' : undefined,
    npcPhraseJyutping: category === 'npc' ? 'nei5 hou2! nei1 tiu4 gaai1 hou2 jit6 naau6 aa3!' : undefined,
    npcPhraseEs: category === 'npc' ? '¡Hola! ¡Esta calle tiene mucho ambiente!' : undefined,
    npcPhraseEn: category === 'npc' ? 'Hello! This street is super lively!' : undefined,
  };
}

export const CreativeSandbox: React.FC<CreativeSandboxProps> = ({
  profile,
  isOnline,
  networkMode,
  onAddToGameNow,
  onSaveToLibrary,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [spec, setSpec] = useState<SandboxAssetSpec>({
    id: `sb_${Date.now()}`,
    name: 'Chaqueta Harbour TST',
    category: 'clothing',
    subtype: 'jacket',
    anchor: 'torso',
    primaryColor: '#0f172a',
    secondaryColor: '#334155',
    accentColor: '#f59e0b',
    roughness: 0.45,
    metalness: 0.2,
    scale: 1.0,
    emissiveGlow: true,
    detailText: 'VICO HK',
    npcPersonality: 'Amigable y experto en gastronomía cantonesa',
    npcOccupation: 'Barista de Tsim Sha Tsui',
    npcPhraseTrad: '歡迎嚟到尖沙咀，飲杯港式奶茶啦！',
    npcPhraseJyutping: 'fun1 jing4 lai4 dou3 zim1 saa1 zeoi2, jam2 bui1 gong2 sik1 naai5 caa4 laa1!',
    npcPhraseEs: '¡Bienvenido a Tsim Sha Tsui, tómate un té con leche estilo HK!',
    npcPhraseEn: 'Welcome to Tsim Sha Tsui, grab a Hong Kong milk tea!',
    createdAt: Date.now(),
  });

  const [chatInput, setChatInput] = useState('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [showMannequin, setShowMannequin] = useState(true);
  const [messages, setMessages] = useState<Array<{ role: 'bot' | 'user'; text: string }>>([
    {
      role: 'bot',
      text: 'Describe ropa, accesorios, objetos (cámara, té HK, patinete, cartel neón) o un NPC completo. Lo construiré en 3D al instante.',
    },
  ]);

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    previewRoot: THREE.Group;
    requestRender: () => void;
  } | null>(null);

  // Initialize Isolated Sandbox 3D Viewport
  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createSafeWebGLRenderer({ antialias: !isSoftwareGl });
    if (!renderer) return;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight));
    container.appendChild(renderer.domElement);

    let contextLost = false;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const handleContextRestored = () => {
      contextLost = false;
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#111827');

    let envTexture: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmrem.dispose();
    } catch {
      envTexture = null;
    }

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(1.8, 1.85, 2.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.95, 0);
    controls.minDistance = 0.9;
    controls.maxDistance = 6.5;

    // 3-point Studio Lighting
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#1e293b', 0.8);
    const key = new THREE.DirectionalLight('#fff7ed', 1.4);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight('#38bdf8', 0.8);
    rim.position.set(-3, 3, -3);
    scene.add(hemi, key, rim);

    // Turntable Pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.6 })
    );
    pedestal.position.y = -0.06;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.12, 1.16, 36),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.005;
    scene.add(pedestal, ring);

    const previewRoot = new THREE.Group();
    scene.add(previewRoot);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed || contextLost) {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const rawGl = renderer.getContext();
      const maybeWebGL2 = rawGl as Partial<WebGL2RenderingContext> | null;
      if (!maybeWebGL2 || typeof maybeWebGL2.fenceSync !== 'function' || typeof maybeWebGL2.getSyncParameter !== 'function' || typeof maybeWebGL2.deleteSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const gl = rawGl as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed || contextLost) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed || contextLost) {
          renderBusy = false;
          return;
        }
        renderDirty = false;
        controls.update();
        try {
          renderer.render(scene, camera);
        } catch {
          renderBusy = false;
          return;
        }
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    sceneRefs.current = { scene, camera, renderer, controls, previewRoot, requestRender };
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      envTexture?.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Context already released
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, []);

  // Rebuild Preview Mesh whenever spec or mannequin mode changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    while (refs.previewRoot.children.length > 0) {
      refs.previewRoot.remove(refs.previewRoot.children[0]);
    }

    if (spec.category === 'npc') {
      const npcAvatar = createArticulatedAvatar({
        skinColor: '#eab696',
        hairColor: spec.accentColor,
        shirtColor: spec.primaryColor,
        pantsColor: spec.secondaryColor,
        shoeColor: '#f8fafc',
        handItem: 'phone',
      });
      refs.previewRoot.add(npcAvatar.root);
      refs.controls.target.set(0, 0.95, 0);
    } else if (showMannequin && spec.anchor !== 'ground') {
      const mannequin = createArticulatedAvatar({
        skinColor: profile.skinColor,
        hairColor: profile.hairColor,
        shirtColor: profile.shirtColor,
        pantsColor: profile.pantsColor,
        shoeColor: profile.shoeColor,
      });
      mannequin.applySandboxEquipment([spec]);
      refs.previewRoot.add(mannequin.root);
      refs.controls.target.set(0, 0.95, 0);
    } else {
      const mesh = buildSandboxAssetMesh(spec);
      const box = new THREE.Box3().setFromObject(mesh);
      const center = box.getCenter(new THREE.Vector3());
      const minY = box.min.y;
      mesh.position.set(-center.x, -minY, -center.z);
      refs.previewRoot.add(mesh);
      const size = box.getSize(new THREE.Vector3());
      refs.controls.target.set(0, Math.max(0.3, size.y * 0.5), 0);
    }

    refs.requestRender();
  }, [spec, showMannequin, profile]);

  const handleChatbotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || isBuilding) return;
    setChatInput('');
    setMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setIsBuilding(true);

    let generated: Partial<SandboxAssetSpec> | null = null;
    let replyMsg = '';

    const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
    if (isOnline && networkMode === 'auto' && !isFileProtocol) {
      try {
        const resp = await fetch('/api/sandbox-create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            preferredCategory: spec.category,
            fusionEnabled: profile.apiFusionEnabled,
            preferredProvider: profile.preferredAiProvider,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data?.spec?.subtype) {
            generated = data.spec;
            replyMsg = `${data.spec.assistantReply || `He diseñado "${data.spec.name}" en el visor 3D.`} [${data.providerUsed || 'AI'}]`;
          }
        }
      } catch {
        // fallback below
      }
    }

    if (!generated) {
      generated = parseOfflinePrompt(prompt, spec.category);
      const localLabel = profile.activeLocalGgufId ? `GGUF Local (${profile.activeLocalGgufId})` : 'Parser Local Offline';
      replyMsg = `${localLabel}: he modelado "${generated.name}" (${generated.subtype}) listo para acoplar o guardar.`;
    }

    setSpec((prev) => ({
      ...prev,
      ...generated,
      id: `sb_${Date.now()}`,
      createdAt: Date.now(),
    }));
    setMessages((prev) => [...prev, { role: 'bot', text: replyMsg }]);
    setIsBuilding(false);
  };

  const captureThumbnail = (): string | undefined => {
    const refs = sceneRefs.current;
    if (!refs) return undefined;
    refs.renderer.render(refs.scene, refs.camera);
    return refs.renderer.domElement.toDataURL('image/jpeg', 0.72);
  };

  const handleCategoryChange = (cat: SandboxCategory) => {
    const first = SUBTYPE_OPTIONS[cat][0];
    setSpec((prev) => ({
      ...prev,
      category: cat,
      subtype: first.value,
      anchor: first.anchor,
    }));
  };

  const handleSubtypeChange = (sub: SandboxSubtype) => {
    const found = SUBTYPE_OPTIONS[spec.category].find((o) => o.value === sub);
    setSpec((prev) => ({
      ...prev,
      subtype: sub,
      anchor: found ? found.anchor : prev.anchor,
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full min-h-[460px]">
      {/* Left: Chatbot Creator & Parametric Controls */}
      <div className="lg:col-span-6 flex flex-col gap-3 bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 overflow-y-auto max-h-[540px]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span>Asistente Constructor 3D</span>
          </div>
          <span className="text-xs text-slate-400">
            {isOnline && networkMode === 'auto' ? 'IA Online' : 'Parser Local Offline'}
          </span>
        </div>

        {/* Chat Log */}
        <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`text-xs px-3 py-2 rounded-lg leading-relaxed ${
                m.role === 'user'
                  ? 'bg-sky-600/25 border border-sky-500/30 text-sky-100 self-end max-w-[90%]'
                  : 'bg-slate-800/90 border border-slate-700/60 text-slate-200 self-start max-w-[95%]'
              }`}
            >
              {m.text}
            </div>
          ))}
        </div>

        {/* Prompt Input */}
        <form onSubmit={handleChatbotSubmit} className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ej: Chaqueta neón azul, patinete dorado o NPC barista..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={isBuilding}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {isBuilding ? 'Creando...' : 'Crear'}
          </button>
        </form>

        {/* Parametric Fine-Tuning */}
        <div className="border-t border-slate-800 pt-2.5 flex flex-col gap-2.5 text-xs">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-lg">
            {(['clothing', 'prop', 'npc'] as SandboxCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`py-1.5 rounded-md font-medium transition cursor-pointer ${
                  spec.category === cat ? 'bg-slate-800 text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'clothing' ? 'Ropa / Acc.' : cat === 'prop' ? 'Objeto / Artilugio' : 'NPC Custom'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-slate-300">
              <span>Nombre</span>
              <input
                type="text"
                value={spec.name}
                onChange={(e) => setSpec((p) => ({ ...p, name: e.target.value }))}
                className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-slate-100"
              />
            </label>
            <label className="flex flex-col gap-1 text-slate-300">
              <span>Tipo de Modelo</span>
              <select
                value={spec.subtype}
                onChange={(e) => handleSubtypeChange(e.target.value as SandboxSubtype)}
                className="bg-slate-950 border border-slate-700 rounded-md px-2 py-1.5 text-slate-100"
              >
                {SUBTYPE_OPTIONS[spec.category].map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-md px-2 py-1.5">
              <span className="text-slate-300">Primario</span>
              <input
                type="color"
                value={spec.primaryColor}
                onChange={(e) => setSpec((p) => ({ ...p, primaryColor: e.target.value }))}
                className="w-6 h-5 bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-md px-2 py-1.5">
              <span className="text-slate-300">Secundario</span>
              <input
                type="color"
                value={spec.secondaryColor}
                onChange={(e) => setSpec((p) => ({ ...p, secondaryColor: e.target.value }))}
                className="w-6 h-5 bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-md px-2 py-1.5">
              <span className="text-slate-300">Acento</span>
              <input
                type="color"
                value={spec.accentColor}
                onChange={(e) => setSpec((p) => ({ ...p, accentColor: e.target.value }))}
                className="w-6 h-5 bg-transparent cursor-pointer"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <label className="flex flex-col gap-1 text-slate-300">
              <span>Escala ({spec.scale.toFixed(2)}x)</span>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={spec.scale}
                onChange={(e) => setSpec((p) => ({ ...p, scale: Number(e.target.value) }))}
                className="accent-amber-400"
              />
            </label>
            <label className="flex items-center gap-2 text-slate-200 cursor-pointer pt-3">
              <input
                type="checkbox"
                checked={spec.emissiveGlow}
                onChange={(e) => setSpec((p) => ({ ...p, emissiveGlow: e.target.checked }))}
                className="accent-amber-400 w-4 h-4"
              />
              <span>Brillo Neón / LED</span>
            </label>
          </div>

          {spec.category === 'npc' && (
            <div className="grid grid-cols-1 gap-2 border-t border-slate-800 pt-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={spec.npcOccupation || ''}
                  onChange={(e) => setSpec((p) => ({ ...p, npcOccupation: e.target.value }))}
                  placeholder="Profesión del NPC"
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-slate-100"
                />
                <input
                  type="text"
                  value={spec.npcPersonality || ''}
                  onChange={(e) => setSpec((p) => ({ ...p, npcPersonality: e.target.value }))}
                  placeholder="Personalidad"
                  className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-slate-100"
                />
              </div>
              <input
                type="text"
                value={spec.npcPhraseTrad || ''}
                onChange={(e) => setSpec((p) => ({ ...p, npcPhraseTrad: e.target.value }))}
                placeholder="Frase en cantonés (ej. 你好呀！)"
                className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-slate-100"
              />
              <input
                type="text"
                value={spec.npcPhraseEs || ''}
                onChange={(e) => setSpec((p) => ({ ...p, npcPhraseEs: e.target.value }))}
                placeholder="Traducción al español"
                className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-slate-100"
              />
            </div>
          )}
        </div>
      </div>

      {/* Right: Isolated 3D Orbital Sandbox Viewport & Action Buttons */}
      <div className="lg:col-span-6 flex flex-col gap-3">
        <div className="relative flex-1 min-h-[300px] rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
          <div ref={viewportRef} className="w-full h-full min-h-[300px]" />
          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-950/85 text-slate-200 border border-slate-700/70">
              Anclaje: {spec.anchor} · Arrastra para rotar / Zoom
            </span>
            {spec.category !== 'npc' && spec.anchor !== 'ground' && (
              <button
                type="button"
                onClick={() => setShowMannequin((v) => !v)}
                className="pointer-events-auto text-[11px] px-2.5 py-1 rounded-md bg-slate-900/90 hover:bg-slate-800 text-amber-300 border border-slate-700 cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                {showMannequin ? 'Ver Aislado' : 'Probar en Avatar'}
              </button>
            )}
          </div>
        </div>

        {/* Mandatory Sandbox Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              const ready: SandboxAssetSpec = {
                ...spec,
                id: spec.id || `sb_${Date.now()}`,
                thumbnailDataUrl: captureThumbnail(),
                createdAt: Date.now(),
              };
              onAddToGameNow(ready);
            }}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Añadir al Juego Ahora</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const ready: SandboxAssetSpec = {
                ...spec,
                id: `sb_${Date.now()}`,
                thumbnailDataUrl: captureThumbnail(),
                createdAt: Date.now(),
              };
              onSaveToLibrary(ready);
            }}
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>Guardar Cambios y Agregar a Biblioteca Personal</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import * as THREE from 'three';
import { drawPrivacySanitizedImage } from './photoPrivacy';
import { GraphicsQuality } from './types';

let activeGraphicsQuality: GraphicsQuality = 'medium';
const pbrMapsCache = new Map<string, { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture }>();
const photoTextureCache = new Map<string, { tex: THREE.CanvasTexture; canvas: HTMLCanvasElement }>();
const photoNormalCache = new Map<string, THREE.CanvasTexture>();
const bilingualSignCache = new Map<string, THREE.CanvasTexture>();
const buildingFacadeCache = new Map<string, THREE.CanvasTexture>();
const idleBakeQueue: Array<() => void> = [];
let idleBakeScheduled = false;
let interiorHdAssetsCached = false;

function enqueueNormalBake(task: () => void) {
  idleBakeQueue.push(task);
  if (idleBakeScheduled) return;
  idleBakeScheduled = true;
  const runNext = () => {
    const job = idleBakeQueue.shift();
    if (job) job();
    if (idleBakeQueue.length > 0) {
      requestAnimationFrame(runNext);
    } else {
      idleBakeScheduled = false;
    }
  };
  requestAnimationFrame(runNext);
}

export function setMaterialQualityTier(q: GraphicsQuality) {
  activeGraphicsQuality = q;
}

export function getMaterialTextureResolution(): number {
  if (activeGraphicsQuality === 'low') return 256;
  if (activeGraphicsQuality === 'ultra') return 1024;
  return 512;
}

export function areInteriorHdAssetsCached(): boolean {
  return interiorHdAssetsCached;
}

let cachedSoftwareWebGL: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareWebGL !== null) return cachedSoftwareWebGL;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    if (!gl) {
      cachedSoftwareWebGL = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareWebGL;
  } catch {
    cachedSoftwareWebGL = true;
    return true;
  }
}

export function createSafeWebGLRenderer(options: {
  antialias: boolean;
  preserveDrawingBuffer?: boolean;
}): THREE.WebGLRenderer | null {
  const attempts: THREE.WebGLRendererParameters[] = [
    {
      antialias: options.antialias,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
      failIfMajorPerformanceCaveat: false,
    },
    {
      antialias: false,
      powerPreference: 'default',
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
      failIfMajorPerformanceCaveat: false,
    },
    {
      antialias: false,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
      failIfMajorPerformanceCaveat: false,
    },
  ];

  for (const params of attempts) {
    try {
      const renderer = new THREE.WebGLRenderer(params);
      const gl = renderer.getContext();
      if (gl && !gl.isContextLost()) {
        return renderer;
      }
      renderer.dispose();
    } catch {
      // Try next fallback configuration
    }
  }
  return null;
}

export function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options?: { repeatX?: number; repeatY?: number; maxAnisotropy?: number }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (options?.repeatX || options?.repeatY) {
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  if (options?.maxAnisotropy) {
    tex.anisotropy = options.maxAnisotropy;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates real tangent-space Normal & Roughness maps from any source Canvas using a Sobel filter
 * so brick walls, granite promenade slabs, wet asphalt, and facades react physically to lighting.
 */
export function generateNormalAndRoughnessMaps(
  sourceCanvas: HTMLCanvasElement,
  strength = 2.4,
  baseRoughness = 0.72,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const maxGrid = activeGraphicsQuality === 'ultra' ? 192 : 128;
  const w = Math.min(maxGrid, sourceCanvas.width);
  const h = Math.min(maxGrid, sourceCanvas.height);

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d')!;
  tctx.drawImage(sourceCanvas, 0, 0, w, h);
  const srcData = tctx.getImageData(0, 0, w, h).data;

  const luma = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = srcData[i * 4];
    const g = srcData[i * 4 + 1];
    const b = srcData[i * 4 + 2];
    luma[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  const normCanvas = document.createElement('canvas');
  normCanvas.width = w;
  normCanvas.height = h;
  const nctx = normCanvas.getContext('2d')!;
  const normImg = nctx.createImageData(w, h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d')!;
  const roughImg = rctx.createImageData(w, h);

  const sample = (x: number, y: number) => {
    const wx = (x + w) % w;
    const wy = (y + h) % h;
    return luma[wy * w + wx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const c = sample(x, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);
      const nx = -dX * strength;
      const ny = -dY * strength;
      const nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;

      const idx = (y * w + x) * 4;
      normImg.data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      normImg.data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      normImg.data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      normImg.data[idx + 3] = 255;

      const roughVal = Math.max(0.15, Math.min(0.98, baseRoughness + (0.5 - c) * 0.35));
      const rv = Math.round(roughVal * 255);
      roughImg.data[idx] = rv;
      roughImg.data[idx + 1] = rv;
      roughImg.data[idx + 2] = rv;
      roughImg.data[idx + 3] = 255;
    }
  }

  nctx.putImageData(normImg, 0, 0);
  rctx.putImageData(roughImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

function loadSanitizedImageTexture(
  url: string,
  onReady: (tex: THREE.CanvasTexture, canvas: HTMLCanvasElement) => void,
  options?: { repeatX?: number; repeatY?: number; maxAnisotropy?: number }
) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const res = getMaterialTextureResolution();
    const canvas = document.createElement('canvas');
    canvas.width = res;
    canvas.height = res;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawPrivacySanitizedImage(ctx, img, res, res, url);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (options?.repeatX || options?.repeatY) {
      tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
    }
    if (options?.maxAnisotropy) {
      tex.anisotropy = options.maxAnisotropy;
    }
    tex.needsUpdate = true;
    onReady(tex, canvas);
  };
  img.src = url.startsWith('/') ? `.${url}` : url;
}

export function loadPhotoTexture(
  url: string,
  fallbackTex: THREE.Texture,
  options?: { repeatX?: number; repeatY?: number; maxAnisotropy?: number }
): THREE.Texture {
  const cached = photoTextureCache.get(url);
  if (cached) return cached.tex;

  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  if (isFileProtocol) return fallbackTex;

  loadSanitizedImageTexture(
    url,
    (sanitizedTex, canvas) => {
      photoTextureCache.set(url, { tex: sanitizedTex, canvas });
    },
    options
  );
  return fallbackTex;
}

export function createPhotoPanelMaterial(
  url: string,
  fallbackCanvasTex: THREE.Texture,
  emissiveIntensity = 0.25,
  maxAnisotropy?: number,
  glossyCrystal = false
): THREE.MeshPhysicalMaterial {
  const cachedPhoto = photoTextureCache.get(url);
  const mat = new THREE.MeshPhysicalMaterial({
    map: cachedPhoto?.tex || fallbackCanvasTex,
    roughness: glossyCrystal ? 0.14 : 0.35,
    metalness: glossyCrystal ? 0.42 : 0.12,
    clearcoat: glossyCrystal ? 1.0 : 0.2,
    clearcoatRoughness: glossyCrystal ? 0.08 : 0.35,
    envMapIntensity: glossyCrystal ? 1.85 : 0.9,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: cachedPhoto?.tex || fallbackCanvasTex,
    emissiveIntensity,
  });

  const applyNormalAsync = (canvas: HTMLCanvasElement) => {
    if (activeGraphicsQuality === 'low') return;
    const cachedNorm = photoNormalCache.get(url);
    if (cachedNorm) {
      mat.normalMap = cachedNorm;
      mat.normalScale = new THREE.Vector2(0.42, 0.42);
      mat.needsUpdate = true;
      return;
    }
    enqueueNormalBake(() => {
      let norm = photoNormalCache.get(url);
      if (!norm) {
        norm = generateNormalAndRoughnessMaps(canvas, 1.35, glossyCrystal ? 0.22 : 0.52, 1, 1, maxAnisotropy || 4).normalMap;
        photoNormalCache.set(url, norm);
      }
      mat.normalMap = norm;
      mat.normalScale = new THREE.Vector2(0.42, 0.42);
      mat.needsUpdate = true;
    });
  };

  if (cachedPhoto) {
    applyNormalAsync(cachedPhoto.canvas);
    return mat;
  }

  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  if (!isFileProtocol) {
    loadSanitizedImageTexture(
      url,
      (sanitizedTex, canvas) => {
        photoTextureCache.set(url, { tex: sanitizedTex, canvas });
        mat.map = sanitizedTex;
        mat.emissiveMap = sanitizedTex;
        mat.needsUpdate = true;
        applyNormalAsync(canvas);
      },
      { maxAnisotropy }
    );
  }
  return mat;
}

/**
 * Conditional async PBR baking for luxury interiors & street-level flagship restaurants.
 * Resolves immediately when already cached so players never see fake loading screens!
 */
export async function preloadInteriorHdPack(maxAnisotropy = 4): Promise<boolean> {
  if (interiorHdAssetsCached) return false; // already cached, no loader needed
  const urls = [
    '/assets/aistudio/offices_9c788f6d.webp',
    '/assets/aistudio/sturbucks_cae98414.jpg',
    '/assets/aistudio/711_cb33e45f.webp',
  ];
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          if (photoTextureCache.has(url) || (typeof window !== 'undefined' && window.location.protocol === 'file:')) {
            resolve();
            return;
          }
          const timer = window.setTimeout(resolve, 1200);
          loadSanitizedImageTexture(
            url,
            (tex, canvas) => {
              window.clearTimeout(timer);
              photoTextureCache.set(url, { tex, canvas });
              resolve();
            },
            { maxAnisotropy }
          );
        })
    )
  );
  interiorHdAssetsCached = true;
  return true;
}

const ALL_WORLD_PHOTO_URLS = [
  '/assets/aistudio/hkisla1_6faa3cdd.jpg',
  '/assets/aistudio/hkisla2_ff1c4900.jpg',
  '/assets/aistudio/hkisla4_6f66c64b.webp',
  '/assets/aistudio/hknortpoint_172ae046.jpg',
  '/assets/aistudio/npoint_b9a54cc9.jpg',
  '/assets/aistudio/hong-kong-observation-wheel_0e8f18a4.webp',
  '/assets/aistudio/noriahk_9fc2d47e.jpg',
  '/assets/aistudio/Entrance_and_exit_A1_tts_c019210b.jpg',
  '/assets/aistudio/North_Point_Station_Exit_B1_b0ef06be.jpg',
  '/assets/aistudio/Tsim-Sha-Tsui-Promenade-and-Salisbury-Garden-_83d3b3f4.jpg',
  '/assets/aistudio/Tsim-Sha-Tsui-Promenade-and-Salisbury-Garden_616600e3.jpg',
  '/assets/aistudio/avenidadelaasestrellas_1a541704.jpg',
  '/assets/aistudio/brucehk_802a0bee.webp',
  '/assets/aistudio/brucenoche_b7aebb64.jpg',
  '/assets/aistudio/hkmuseo_bf13f181.webp',
  '/assets/aistudio/hktssuei_7ff55e2f.webp',
  '/assets/aistudio/offices_9c788f6d.webp',
  '/assets/aistudio/sturbucks_cae98414.jpg',
  '/assets/aistudio/711_cb33e45f.webp',
  '/assets/aistudio/promedae_89c6a21d.webp',
  '/assets/aistudio/promedae_tssuei_d20dd4dc.jpg',
  '/assets/aistudio/relojhk_147ed6e6.jpg',
  '/assets/aistudio/relojhk2_90d3f3cf.webp',
  '/assets/aistudio/mtr_3c790b52.jpg',
  '/assets/aistudio/mtr2_fc857809.JPG',
  '/assets/aistudio/mtr3_38867523.jpg',
  '/assets/aistudio/mtr5_b18d00ad.webp',
  '/assets/aistudio/tssuei2_addc4bac.jpg',
];

const yieldFrame = () => new Promise<void>((resolve) => window.setTimeout(resolve, 12));

/**
 * Startup full-world asset preloader with granular progress & detail telemetry
 * so PBR textures, photos, and skyscraper facades are cached before spawning.
 */
export async function preloadAllGameAssets(
  quality: GraphicsQuality,
  onProgress: (percent: number, detail: string) => void
): Promise<void> {
  setMaterialQualityTier(quality);
  const maxAniso = quality === 'ultra' ? 8 : quality === 'medium' ? 4 : 2;
  const isFileProto = typeof window !== 'undefined' && window.location.protocol === 'file:';

  onProgress(8, 'Calibrando materiales PBR (asfalto, granito, ladrillo, madera)...');
  await yieldFrame();
  createPbrSurfaceMaterial('brick', maxAniso, 4, 4);
  createPbrSurfaceMaterial('granite', maxAniso, 4, 4);
  createPbrSurfaceMaterial('asphalt', maxAniso, 4, 4);
  createPbrSurfaceMaterial('wood_floor', maxAniso, 4, 4);
  onProgress(18, 'Generando texturas urbanas de Kowloon, Central y North Point...');
  await yieldFrame();

  createPromenadeTexture(maxAniso);
  createAsphaltTexture(maxAniso);
  createMallFloorTexture(maxAniso);
  createMtrMosaicTexture(maxAniso, '#b91c1c');
  createMtrMosaicTexture(maxAniso, '#ea580c');
  createSevenElevenTexture(maxAniso);
  createClockFaceTexture(maxAniso);

  onProgress(28, 'Precargando fachadas de rascacielos y edificios de Hong Kong...');
  await yieldFrame();
  const facadePairs: Array<[string, string]> = [
    ['#1e293b', '#bae6fd'],
    ['#0f172a', '#fde68a'],
    ['#1e1b4b', '#e0f2fe'],
    ['#0c4a6e', '#e0f2fe'],
    ['#334155', '#fde68a'],
    ['#78350f', '#fde047'],
    ['#082f49', '#bae6fd'],
    ['#312e81', '#bae6fd'],
    ['#1e1b4b', '#fef08a'],
  ];
  facadePairs.forEach(([b, l]) => {
    createBuildingFacadeTexture(b, l, 0.88, maxAniso);
    createBuildingFacadeTexture(b, l, 0.1, maxAniso);
  });

  const totalPhotos = ALL_WORLD_PHOTO_URLS.length;
  let loadedCount = 0;
  const batchSize = 4;

  for (let i = 0; i < totalPhotos; i += batchSize) {
    const batch = ALL_WORLD_PHOTO_URLS.slice(i, i + batchSize);
    await Promise.all(
      batch.map(
        (url) =>
          new Promise<void>((resolve) => {
            if (isFileProto || photoTextureCache.has(url)) {
              loadedCount += 1;
              resolve();
              return;
            }
            const timer = window.setTimeout(() => {
              loadedCount += 1;
              resolve();
            }, 900);
            loadSanitizedImageTexture(
              url,
              (tex, canvas) => {
                window.clearTimeout(timer);
                photoTextureCache.set(url, { tex, canvas });
                if (quality !== 'low' && !photoNormalCache.has(url)) {
                  const norm = generateNormalAndRoughnessMaps(canvas, 1.35, 0.45, 1, 1, maxAniso).normalMap;
                  photoNormalCache.set(url, norm);
                }
                loadedCount += 1;
                resolve();
              },
              { maxAnisotropy: maxAniso }
            );
          })
      )
    );
    const pct = 30 + Math.round((loadedCount / totalPhotos) * 58);
    const shortName = batch[0].split('/').pop() || 'textura';
    onProgress(pct, `Precargando texturas HD (${loadedCount}/${totalPhotos}): ${shortName}`);
    await yieldFrame();
  }

  interiorHdAssetsCached = true;
  onProgress(93, 'Preparando tranvías de Central, centros comerciales LED y Victoria Peak...');
  await yieldFrame();
  onProgress(100, 'Motor 3D optimizado y listo para despegar.');
}

/**
 * Architectural reflective curtain-wall crystal glass that glints dynamically as sunlight & camera angle shift.
 */
export function createCrystalGlassMaterial(
  tintHex = '#7dd3fc',
  emissiveHex = '#0ea5e9',
  emissiveIntensity = 0.26,
  opacity = 0.92
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: tintHex,
    metalness: 0.76,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 2.2,
    emissive: emissiveHex,
    emissiveIntensity,
    transparent: opacity < 1,
    opacity,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlintPhase = { value: 0 };
    mat.userData.shader = shader;
    shader.fragmentShader = 'uniform float uGlintPhase;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float viewFresnel = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), vec3(0.0, 0.25, 1.0))), 0.0, 1.0), 2.2);
      float glintWave = max(0.0, sin(vViewPosition.y * 0.22 + vViewPosition.x * 0.14 + uGlintPhase));
      diffuseColor.rgb += vec3(0.24, 0.36, 0.48) * (viewFresnel * 0.55 + pow(glintWave, 5.0) * 0.45);
      `
    );
  };
  return mat;
}

export function createPromenadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 64) {
          const offset = (y / 32) % 2 === 0 ? 0 : 32;
          const shade = 152 + ((x * 7 + y * 13) % 24);
          ctx.fillStyle = `rgb(${shade},${shade - 4},${shade - 9})`;
          ctx.fillRect((x + offset) % w, y, 62, 30);
        }
      }
      ctx.strokeStyle = 'rgba(40,38,36,0.28)';
      ctx.lineWidth = 2;
      for (let y = 0; y <= h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    { repeatX: 36, repeatY: 12, maxAnisotropy }
  );
}

export function createPbrSurfaceMaterial(
  key: 'brick' | 'granite' | 'asphalt' | 'wood_floor',
  maxAnisotropy: number,
  repeatX = 4,
  repeatY = 4
): THREE.MeshStandardMaterial {
  const cacheKey = `${key}_${repeatX}_${repeatY}_${activeGraphicsQuality}`;
  let maps = pbrMapsCache.get(cacheKey);
  if (!maps) {
    const tex = createCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        if (key === 'brick') {
          ctx.fillStyle = '#7c2d12';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 24) {
            const off = (y / 24) % 2 === 0 ? 0 : 28;
            for (let x = 0; x < w; x += 56) {
              const r = 135 + ((x * 5 + y * 3) % 35);
              ctx.fillStyle = `rgb(${r}, ${Math.round(r * 0.42)}, ${Math.round(r * 0.25)})`;
              ctx.fillRect((x + off) % w, y + 2, 52, 20);
            }
          }
          ctx.fillStyle = 'rgba(214, 211, 209, 0.25)';
          for (let y = 0; y < h; y += 24) ctx.fillRect(0, y, w, 2);
        } else if (key === 'granite') {
          ctx.fillStyle = '#9ca3af';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 64) {
            for (let x = 0; x < w; x += 64) {
              const g = 148 + ((x + y) % 28);
              ctx.fillStyle = `rgb(${g},${g - 2},${g - 5})`;
              ctx.fillRect(x + 2, y + 2, 60, 60);
            }
          }
        } else if (key === 'wood_floor') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 32) {
            const b = 105 + ((y * 7) % 34);
            ctx.fillStyle = `rgb(${b}, ${Math.round(b * 0.56)}, ${Math.round(b * 0.22)})`;
            ctx.fillRect(0, y + 1, w, 30);
          }
        } else {
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 2200; i++) {
            const v = 28 + (i % 24);
            ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
            ctx.fillRect((i * 73) % w, (i * 137) % h, 2, 2);
          }
        }
      },
      { repeatX, repeatY, maxAnisotropy }
    );
    const { normalMap, roughnessMap } = generateNormalAndRoughnessMaps(
      tex.image as HTMLCanvasElement,
      key === 'brick' ? 3.2 : 2.1,
      key === 'asphalt' ? 0.65 : 0.78,
      repeatX,
      repeatY,
      maxAnisotropy
    );
    maps = { map: tex, normalMap, roughnessMap };
    pbrMapsCache.set(cacheKey, maps);
  }
  return new THREE.MeshStandardMaterial({
    map: maps.map,
    normalMap: activeGraphicsQuality === 'low' ? null : maps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: activeGraphicsQuality === 'low' ? null : maps.roughnessMap,
    roughness: key === 'wood_floor' ? 0.45 : 0.78,
    metalness: 0.08,
  });
}

export function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#272a30';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        const v = 30 + ((i * 13) % 28);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(w * 0.48, 12, w * 0.04, 48);
      ctx.fillRect(w * 0.48, 84, w * 0.04, 48);
      ctx.fillRect(w * 0.48, 156, w * 0.04, 48);
    },
    { repeatX: 1, repeatY: 18, maxAnisotropy }
  );
}

export function createMallFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(217, 119, 6, 0.09)';
      ctx.fillRect(64, 64, 128, 128);
    },
    { repeatX: 8, repeatY: 8, maxAnisotropy }
  );
}

export function createMtrMosaicTexture(maxAnisotropy: number, baseColor: string): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        for (let x = 0; x < w; x += 16) {
          ctx.fillStyle = (x + y) % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(x + 1, y + 1, 14, 14);
        }
      }
    },
    { repeatX: 6, repeatY: 2, maxAnisotropy }
  );
}

export function createTileableShopfrontTexture(
  kind: 'chachaanteng' | 'dimsum' | 'luxury' | 'pharmacy' | 'shutter',
  titleZh: string,
  titleEn: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  return createCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      if (kind === 'shutter') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 14) {
          ctx.fillStyle = y % 28 === 0 ? '#475569' : '#94a3b8';
          ctx.fillRect(0, y, w, 10);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(titleZh, w / 2, h / 2);
        return;
      }

      const bg =
        kind === 'chachaanteng'
          ? '#1e293b'
          : kind === 'dimsum'
            ? '#7f1d1d'
            : kind === 'pharmacy'
              ? '#065f46'
              : '#18181b';
      const accent =
        kind === 'chachaanteng'
          ? '#f59e0b'
          : kind === 'dimsum'
            ? '#fde047'
            : kind === 'pharmacy'
              ? '#34d399'
              : '#e4e4e7';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // Illuminated Sign Fascia
      ctx.fillStyle = accent;
      ctx.fillRect(10, 10, w - 20, 66);
      ctx.fillStyle = bg;
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(titleZh, w / 2, 46);
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(titleEn, w / 2, 68);

      // Warm glazed shop windows with interior display silhouettes
      for (let gx = 20; gx < w - 30; gx += 160) {
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(gx, 92, 138, 144);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.fillRect(gx + 10, 110, 118, 22);
        ctx.fillRect(gx + 10, 152, 118, 22);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6;
        ctx.strokeRect(gx, 92, 138, 144);
      }
    },
    { maxAnisotropy }
  );
}

export function createContainerTexture(brand: string, bgHex: string, textHex = '#ffffff'): THREE.CanvasTexture {
  return createCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    // Corrugated steel vertical ribs
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, 0, 8, h);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = textHex;
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brand, w / 2, 138);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('HKG · 40HC · CONTAINER', w / 2, 190);
  });
}

export function createBilingualSignTexture(
  zhText: string,
  enText: string,
  bgColor: string,
  fgColor: string,
  borderColor?: string,
  maxAnisotropy?: number
): THREE.CanvasTexture {
  const key = `${zhText}|${enText}|${bgColor}|${fgColor}|${borderColor || ''}`;
  const cached = bilingualSignCache.get(key);
  if (cached) return cached;

  const tex = createCanvasTexture(
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      if (borderColor) {
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 10;
        ctx.strokeRect(8, 8, w - 16, h - 16);
      }
      ctx.fillStyle = fgColor;
      ctx.textAlign = 'center';
      ctx.font = 'bold 58px sans-serif';
      ctx.fillText(zhText, w / 2, 82);
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(enText, w / 2, 144);
    },
    { maxAnisotropy }
  );
  bilingualSignCache.set(key, tex);
  return tex;
}

export function createSevenElevenTexture(maxAnisotropy?: number): THREE.CanvasTexture {
  return createCanvasTexture(
    512,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, 38, w, 34);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 76, w, 26);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 52px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('7-ELEVEN  七仔 · 八達通', w / 2, 146);
    },
    { maxAnisotropy }
  );
}

export function createBuildingFacadeTexture(
  baseHex: string,
  litColor: string,
  isNightFactor: number,
  maxAnisotropy?: number
): THREE.CanvasTexture {
  const nightKey = isNightFactor > 0.35 ? 'n' : 'd';
  const key = `${baseHex}|${litColor}|${nightKey}|${activeGraphicsQuality}`;
  const cached = buildingFacadeCache.get(key);
  if (cached) return cached;

  const wRes = activeGraphicsQuality === 'low' ? 128 : 256;
  const hRes = activeGraphicsQuality === 'low' ? 256 : 512;
  const tex = createCanvasTexture(
    wRes,
    hRes,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      const cols = 8;
      const rows = 20;
      const padX = Math.max(2, Math.round(w * 0.014));
      const padY = Math.max(2, Math.round(h * 0.007));
      const cellW = w / cols;
      const cellH = h / rows;
      const officeCool = '#bae6fd';
      const warmApt = '#fde68a';
      const storeGold = '#fef08a';

      for (let r = 0; r < rows; r++) {
        const isGroundShop = r >= rows - 2;
        const isOfficeUpper = r < 9;
        for (let c = 0; c < cols; c++) {
          const lit = isGroundShop || (r * 7 + c * 11) % 6 !== 0;
          if (!lit) {
            ctx.fillStyle = '#0f172a';
          } else if (isNightFactor > 0.35) {
            ctx.fillStyle = isGroundShop
              ? storeGold
              : isOfficeUpper
                ? (c % 2 === 0 ? officeCool : litColor)
                : (r % 2 === 0 ? warmApt : litColor);
          } else {
            ctx.fillStyle = isGroundShop ? '#fef3c7' : '#94a3b8';
          }
          ctx.fillRect(c * cellW + padX, r * cellH + padY, cellW - padX * 2, cellH - padY * 2);

          // Recessed window mullion highlight + top blind bar
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(c * cellW + padX, r * cellH + padY, Math.max(1, padX * 0.5), cellH - padY * 2);
          ctx.fillStyle = 'rgba(15,23,42,0.22)';
          ctx.fillRect(c * cellW + padX, r * cellH + padY, cellW - padX * 2, Math.max(2, padY * 0.7));
        }
      }
    },
    { maxAnisotropy }
  );
  buildingFacadeCache.set(key, tex);
  return tex;
}

export function createWaterMaterial(isSoftwareGl: boolean): THREE.MeshStandardMaterial {
  const waterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0c4a6e'),
    roughness: isSoftwareGl ? 0.25 : 0.1,
    metalness: 0.72,
    envMapIntensity: 1.55,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    waterMat.userData.shader = shader;

    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float w1 = sin(position.x * 0.18 + uTime * 1.4) * 0.14;
      float w2 = cos(position.z * 0.24 - uTime * 1.1) * 0.11;
      transformed.y += w1 + w2;
      `
    );

    shader.fragmentShader = 'uniform float uTime;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float shimmer = sin(vViewPosition.x * 0.4 + uTime * 2.0) * cos(vViewPosition.z * 0.3 - uTime * 1.5);
      diffuseColor.rgb += vec3(0.02, 0.07, 0.10) * max(0.0, shimmer);
      `
    );
  };

  return waterMat;
}

export function createClockFaceTexture(maxAnisotropy?: number): THREE.CanvasTexture {
  return createCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.translate(w / 2, h / 2);
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 6);
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(-3, -108, 6, 18);
        ctx.restore();
      }
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -68);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(56, 22);
      ctx.stroke();
    },
    { maxAnisotropy }
  );
}

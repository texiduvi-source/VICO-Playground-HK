# Estado del Proyecto: VICO PLAYGROUND HK

## 1. Stack y Librerías Instaladas
- **Core & Runtime**: React 19.0.1, React DOM 19.0.1, Node.js (ESNext/ES2022), Express 4.21.2, TypeScript 7.0.2, tsx 4.21.0.
- **Build & Estilos**: Vite 8.3.0 (@vitejs/plugin-react), Tailwind CSS 4.3.3 (@tailwindcss/vite), Motion 12.23.24, Lucide React 0.546.0.
- **3D & Multimedia**: Three.js 0.187.0, Web Audio API (sintetizador de sonido procedural), Web Speech API (TTS cantonés/es/en), Web Audio/MediaRecorder (walkie-talkie).
- **Backend, Red & AI**: `@google/genai` 3.6.1 (Gemini 4 Hydrogen), `ws` 8.23.1 (WebSocket co-op), Multi-API AI Fusion (Grok, OpenRouter, DeepSeek, OpenAI), esbuild 0.25 (empaquetador PWA zip).

## 2. Árbol de Archivos y Función
- `server.ts`: Backend Express + WebSocket (/ws/coop), Multi-API AI Fusion, streaming GGUF HTTP 206, DLCs y exportador PWA HTML5 zip.
- `package.json`, `tsconfig.json`, `vite.config.ts`, `metadata.json`, `index.html`: Configuración del entorno, scripts, alias y punto de entrada SPA.
- `public/`: `manifest.json`, `sw.js` (PWA Service Worker offline) e iconos de la aplicación.
- `src/main.tsx`, `src/App.tsx`, `src/index.css`: Inicialización React (con `ErrorBoundary`), orquestador principal (HUD con botón de recarga segura, dock principal ocultable y anclable Abajo/Izq/Der, modo `Solo Conducir` en vehículos para ocultar menús manteniendo HUD vehicular elevado y controles de movimiento/cámara, mini pop-up FFXV de 700 preguntas en cantonés con atajos 1–4, racha, XP, jyutping/EN/ES y TTS local, watchdog de precarga 9s, co-op y loop global) y estilos Tailwind 4 + tema FFXV (`ffxv-panel`, `ffxv-choice`, `ffxv-diamond`).
- `src/components/`:
  - `ErrorBoundary.tsx`: Pantalla de recuperación FFXV ante fallos React con botones Reintentar y Recargar juego.
  - `WorldViewport.tsx`: Viewport Three.js 60fps con `createSafeWebGLRenderer` (fallbacks WebGL2/WebGL1 y overlay de recuperación sin colgar React), `renderer.compile()` inicial, sin `EffectComposer` en calidad baja, `viewportW/H` en caché, sombras ajustadas a rejilla de 2m, streaming throttled, `CubeCamera` desactivada en vuelo alto y cada 180 frames, `afterDraw` seguro y fallback `try/catch` en `composer.render()`/`renderer.render()`.
  - `SpeechBubbleOverlay.tsx`: Bocadillos 2D estilo FFXV/PlayStation Home con respuestas rápidas numeradas y SFX cristalino.
  - `TouchControls.tsx`: Joysticks y botones virtuales (incl. Acción `[E]`, Saltar y Correr más pequeños y separados sin solapamiento con clamping de viewport) con editor interactivo FFXV (escala, opacidad, presets Clásico/Zurdo/Compacto y arrastre).
  - `BydAndMissionPanel.tsx`: Concesionario BYD y misiones de 4 respuestas estilo FFXV con atajos 1–4/flechas/Enter y SFX cristalino.
  - `GameModals.tsx`: Hub central de diálogos y menús (perfil, SRS vocabulario, misiones, DLCs, taxi, biblioteca de edificios A1–Z1 y sliders de mando incl. Acción `[E]`).
  - `CoopModal.tsx`: Sistema multijugador (salas WiFi/BT `BT-XXXX` con fallback puente, lista de pares, chat y walkie-talkie).
  - `BoardGamesModal.tsx`: Minijuegos (billar, futbolín, ajedrez, damas, ludo, pares de jyutping, etc.).
  - `CreativeSandbox.tsx`: Taller 3D procedimental con IA generativa, personalización PBR, `createSafeWebGLRenderer`, recuperación `webglcontextlost`, `afterDraw` seguro y `forceContextLoss()` al desmontar.
  - `LegoModeModal.tsx`: Modo decoración de interiores y colocación de muebles en rascacielos.
  - `HolographicManual.tsx`: Manual de juego interactivo in-game con proyección holográfica.
- `src/game/`:
  - `types.ts`: Interfaces y tipos TypeScript estrictos (incl. `opacity` en `TouchControlSlot` y `hudDockMode` en `UserProfileRecord`).
  - `materials.ts`: Materiales PBR Three.js, shaders neón procedurales, caché `detectSoftwareWebGL()`, helper `createSafeWebGLRenderer()`, caché de texturas de fachadas y precarga asíncrona (`preloadAllGameAssets`).
  - `missions.ts`: Definición de misiones principales/secundarias y recompensas en XP y saldo Octopus HKD.
  - `i18n.ts`: Localización de textos de interfaz en español, inglés y chino tradicional.
  - `photoPrivacy.ts`: Gestión de modo foto, privacidad de transeúntes y marcas de agua.
  - `audio/`: `soundEngine.ts` (audio procedural + N2O + SFX FFXV `playFfxvCursor`/`Confirm`/`Error`), `ttsEngine.ts` (TTS Web Speech cantonés local), `useWalkieMic.ts` (captura micro co-op).
  - `dialogue/`: `dialogueEngine.ts` (motor híbrido offline/online), `dialogueBank150.ts`, `dialoguePackV2/V3.ts` (bancos de frases), `missionChoices4.ts`.
  - `education/`: `cantoneseCurriculum.ts` (CEFR A1-B2, SRS Leitner/SM-2, menú Dim Sum) y `cantoneseQuizBank500.ts` (700 preguntas locales situacionales).
  - `games/boardGamesBank.ts`: Reglas, lógica de estado y preguntas de minijuegos de mesa.
  - `lego/legoCatalog.ts`: Catálogo ampliado de rascacielos, ascensores, mobiliario, texturas y colores para el modo Lego.
  - `models/`: `avatarBuilder.ts`, `vehicles.ts`, `bydAndFleet.ts`, `sandboxGenerator.ts`.
  - `world/`: `streetExpansionAndDetails.ts` (6 distritos streamables en TST y HK Island con `InstancedMesh`: calles, aceras, farolas, árboles, mobiliario, marquesinas y torres).
  - `net/coopClient.ts`: Cliente WebSocket/Web Bluetooth/BroadcastChannel para sincronización multijugador en tiempo real.
  - `zones/tsim-sha-tsui/`: `buildingDirectory.ts`, `buildTSTZone.ts` (puente colgante/atirantado realista con `InstancedMesh`, pórticos bilingües, catenarias y límites ampliados), `hkRealWorldExpansion.ts`, `buildingInteriors.ts`, `hiddenBoxes.ts`, `worldObjects500.ts`.
- `src/storage/indexedDb.ts`: Capa de persistencia IndexedDB v4, 11 ObjectStores, `DEFAULT_TOUCH_LAYOUT` anti-solapamiento con migración automática y backup/restore JSON.

## 3. Esquema de Almacenamiento Local
- **localStorage / sessionStorage**: No se utilizan (0 claves; toda la persistencia se delega a IndexedDB).
- **IndexedDB**: Base de datos `vico_playground_hk_db` (versión 4) con 11 ObjectStores:
  - `save_state` (key: `id='current'`): `SaveStateRecord` (posición, rotación, cámara, saldo Octopus HKD, XP, misiones, `vocabNotebook: VocabEntry[]` con SRS, amigos, cajas).
  - `user_profile` (key: `id='profile'`): `UserProfileRecord` (avatar, estética, volumen audio, subtítulos, IA preferida, `touchLayout`).
  - `custom_library` (key: `id`): `SandboxAssetSpec[]` (ítems 3D generados o diseñados).
  - `downloaded_packs` (key: `id`): `DownloadedPackRecord[]` (DLCs de diálogos, texturas y NPCs instalados).
  - `dialogue_cache` (key: `key`): `{ key: string, payload: any, cachedAt: number }` (caché de respuestas IA online).
  - `scene_chunks` (key: `zoneId`): `SceneChunkSnapshot` (persistencia de grúas, ascensores y estado entre zonas).
  - `gguf_models` (key: `id`): `GgufDownloadRecord` (progreso, velocidad, estado y bytes descargados de modelos locales >=2GB).
  - `npc_chat_history` (key: `npcId`): `NpcChatHistoryRecord` (historial de conversación con NPCs, máx 40 mensajes).
  - `npc_knowledge_base` (key: `id`): `NpcKnowledgeEntry` (base autoaprendida de Q&A con ranking de aciertos).
  - `found_hidden_boxes` (key: `id`): `{ id: string, foundAt: number }` (registro de cajas secretas descubiertas).
  - `lego_rooms` (key: `id`): `LegoRoomSpec` (configuración de habitaciones decoradas y muebles en edificios).
- **Backup**: Exportación e importación integral en archivo JSON con contrato `BackupPayload` (versión 2).

## 4. Reglas de Diseño y Arquitectura Actuales
- **Arquitectura Offline-First con Fusión IA**: La app funciona de forma 100% autónoma en local (bancos de diálogos estáticos, TTS del navegador y modelos GGUF locales). Si hay conexión, utiliza Multi-API Fusion (/api/npc-chat, /api/sandbox-create) con failover ordenado (Gemini 4 -> Grok -> OpenRouter -> DeepSeek -> OpenAI).
- **Desacoplamiento 3D / React**: El motor Three.js (`WorldViewport`) corre a 60 FPS con bucle de animación nativo y se sincroniza con React mediante `WorldHudSnapshot`, referencias (`virtualInputRef`) y handles imperativos para evitar re-renders costosos.
- **Red y Multijugador en Tiempo Real**: Servidor WebSocket nativo (`/ws/coop`) para sincronización espacial de avatares, chat y walkie-talkie de voz mediante Web Audio/MediaRecorder.
- **Dirección de Arte e Identidad Visual**: Interfaz ciberurbana inmersiva de Hong Kong con tema oscuro profundo (`#0b0f17`), tipografías (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`), acentos de neón con resplandor PBR y bocadillos flotantes estilo PlayStation Home con asistencia didáctica bilingüe (cantonés tradicional, jyutping y traducción).

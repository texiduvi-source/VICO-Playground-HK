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
- `src/main.tsx`, `src/App.tsx`, `src/index.css`: Inicialización React, orquestador principal (HUD, panel Tesla ocultable y anclable Izq/Der, mini pop-up inferior derecho de 700 preguntas en cantonés con jyutping/EN/ES y TTS local, botón Volver a la calle, embarque Gold VIP en noria, co-op y loop global) y estilos base Tailwind 4.
- `src/components/`:
  - `WorldViewport.tsx`: Viewport Three.js 60fps, bloom + ShaderPass gaussiano 9-tap, sombras dinámicas 2048 que siguen al jugador, física, cámaras 1ª/3ª persona y Dron Libre 360°, viaje sentado en cabina Gold VIP de la noria, zonas de práctica en cantonés y clima.
  - `SpeechBubbleOverlay.tsx`: Bocadillos 2D estilo PlayStation Home proyectados desde coordenadas 3D.
  - `TouchControls.tsx`: Joysticks y botones virtuales personalizables para dispositivos móviles.
  - `GameModals.tsx`: Hub central de diálogos y menús (perfil, SRS vocabulario, misiones, DLCs, taxi, biblioteca de edificios A1–Z1 con mini mapa interactivo y botón Volver a la calle).
  - `CoopModal.tsx`: Sistema multijugador (salas WiFi/BT `BT-XXXX` con fallback puente, lista de pares, chat y walkie-talkie).
  - `BoardGamesModal.tsx`: Minijuegos (billar, futbolín, ajedrez, damas, ludo, pares de jyutping, etc.).
  - `CreativeSandbox.tsx`: Taller 3D procedimental con IA generativa y personalización PBR.
  - `LegoModeModal.tsx`: Modo decoración de interiores y colocación de muebles en rascacielos.
  - `HolographicManual.tsx`: Manual de juego interactivo in-game con proyección holográfica.
- `src/game/`:
  - `types.ts`: Interfaces y tipos TypeScript para entidades, red, UI, audio, quizzes locales y estado global.
  - `materials.ts`: Materiales PBR Three.js, shaders neón procedurales, caché de texturas de fachadas y precarga asíncrona con barra de progreso (`preloadAllGameAssets`).
  - `missions.ts`: Definición de misiones principales/secundarias y recompensas en XP y saldo Octopus HKD.
  - `i18n.ts`: Localización de textos de interfaz en español, inglés y chino tradicional.
  - `photoPrivacy.ts`: Gestión de modo foto, privacidad de transeúntes y marcas de agua.
  - `audio/`: `soundEngine.ts` (audio procedural + síntesis real N2O purge/afterburner), `ttsEngine.ts` (TTS Web Speech cantonés local), `useWalkieMic.ts` (captura micro co-op).
  - `dialogue/`: `dialogueEngine.ts` (motor híbrido offline/online), `dialogueBank150.ts`, `dialoguePackV2/V3.ts` (bancos de frases).
  - `education/`: `cantoneseCurriculum.ts` (CEFR A1-B2, SRS Leitner/SM-2, menú Dim Sum) y `cantoneseQuizBank500.ts` (700 preguntas locales situacionales: 500 base + 200 de chicas, chicos y niños con 4 respuestas aleatorias y TTS cantonés).
  - `games/boardGamesBank.ts`: Reglas, lógica de estado y preguntas de minijuegos de mesa.
  - `lego/legoCatalog.ts`: Catálogo ampliado de rascacielos, ascensores, mobiliario, texturas y colores para el modo Lego.
  - `models/`: `avatarBuilder.ts` (avatares hiperrealistas, marcha personalizada `applyGait`, sonrisa/piernas esculpidas en chicas filipinas), `vehicles.ts`, `bydAndFleet.ts` (Tesla 3/S/X/Cybertruck, BYD Seal/Han/Atto 3/Tang/Dolphin/Yangwang U9/U8 anfibio, concesionario gigante BYD, buque Ro-Ro 17:00↺18:00, océano + 5 islas y cockpits pilotables en barcos), `sandboxGenerator.ts`.
  - `world/`: `streetExpansionAndDetails.ts` (calles expandidas TST/HK Island, marquesinas detalladas y renderizado por zonas).
  - `dialogue/`: `dialogueEngine.ts`, `dialogueBank150.ts`, `dialoguePackV2/V3.ts` (bromas en inglés filipinas, BYD, Ro-Ro e islas), `missionChoices4.ts` (misiones/diálogos con 4 respuestas).
- `src/components/`: nuevos `BydAndMissionPanel.tsx`, `ZoneLoadingOverlay.tsx` (barra estilo PS3 Home con consejos) y `PWAInstallButton.tsx` (botón Install App superior + registro SW `v3`).
  - `net/coopClient.ts`: Cliente WebSocket/Web Bluetooth/BroadcastChannel para sincronización multijugador en tiempo real sin pérdida de enlace al crear sala.
  - `zones/tsim-sha-tsui/`: `buildingDirectory.ts` (biblioteca A1–Z1 + BYD, Ro-Ro e islas), `buildTSTZone.ts`, `hkRealWorldExpansion.ts`, `buildingInteriors.ts`, `hiddenBoxes.ts`, `worldObjects500.ts`.
- `src/storage/indexedDb.ts`: Capa de persistencia IndexedDB v4, 11 ObjectStores y backup/restore JSON.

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

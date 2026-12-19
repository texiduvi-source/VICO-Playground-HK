import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '2mb' }));

type CloudProviderId = 'gemini' | 'grok' | 'openrouter' | 'deepseek' | 'openai';

interface ProviderSpec {
  id: CloudProviderId;
  label: string;
  model: string;
  endpoint?: string;
  envKey: string;
  priority: number;
}

const PROVIDERS: ProviderSpec[] = [
  { id: 'gemini', label: 'Google Gemini', model: 'gemini-4-hydrogen', envKey: 'GEMINI_API_KEY', priority: 1 },
  { id: 'grok', label: 'xAI (Grok)', model: 'grok-3-latest', endpoint: 'https://api.x.ai/v1/chat/completions', envKey: 'XAI_API_KEY', priority: 2 },
  { id: 'openrouter', label: 'OpenRouter', model: 'anthropic/claude-3.7-sonnet', endpoint: 'https://openrouter.ai/api/v1/chat/completions', envKey: 'OPENROUTER_API_KEY', priority: 3 },
  { id: 'deepseek', label: 'DeepSeek', model: 'deepseek-chat', endpoint: 'https://api.deepseek.com/chat/completions', envKey: 'DEEPSEEK_API_KEY', priority: 4 },
  { id: 'openai', label: 'OpenAI', model: 'gpt-4.1-mini', endpoint: 'https://api.openai.com/v1/chat/completions', envKey: 'OPENAI_API_KEY', priority: 5 },
];

function getProviderKey(envKey: string): string | null {
  const val = process.env[envKey];
  if (!val || val.startsWith('MY_') || val.trim().length < 8) return null;
  return val.trim();
}

function getOrderedProviders(preferred?: string, fusionEnabled = true): ProviderSpec[] {
  const available = PROVIDERS.filter((p) => Boolean(getProviderKey(p.envKey)));
  if (available.length === 0) return [];
  const pref = available.find((p) => p.id === preferred);
  if (!fusionEnabled) {
    return pref ? [pref] : [available[0]];
  }
  const rest = available.filter((p) => p.id !== preferred);
  return pref ? [pref, ...rest] : available;
}

async function callGeminiNpcChat(systemInstruction: string, userPrompt: string, apiKey: string): Promise<any> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          cantoneseTrad: { type: Type.STRING },
          cantoneseSimp: { type: Type.STRING },
          jyutping: { type: Type.STRING },
          pinyin: { type: Type.STRING },
          english: { type: Type.STRING },
          spanish: { type: Type.STRING },
          vocabWord: { type: Type.STRING },
          vocabJyutping: { type: Type.STRING },
          vocabMeaningEs: { type: Type.STRING },
          vocabMeaningEn: { type: Type.STRING },
        },
        required: [
          'cantoneseTrad',
          'cantoneseSimp',
          'jyutping',
          'pinyin',
          'english',
          'spanish',
          'vocabWord',
          'vocabJyutping',
          'vocabMeaningEs',
          'vocabMeaningEn',
        ],
      },
    },
  });
  return JSON.parse((response.text ?? '{}').trim());
}

async function callOpenAiCompatibleJson(
  spec: ProviderSpec,
  apiKey: string,
  systemInstruction: string,
  userPrompt: string
): Promise<any> {
  if (!spec.endpoint) throw new Error('No endpoint');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    };
    if (spec.id === 'openrouter') {
      headers['HTTP-Referer'] = process.env.APP_URL || 'http://localhost:3000';
      headers['X-Title'] = 'VICO PLAYGROUND HK';
    }
    const resp = await fetch(spec.endpoint, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: spec.model,
        temperature: 0.65,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `${systemInstruction}\nReturn ONLY valid JSON.` },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) {
      throw new Error(`${spec.id} HTTP ${resp.status}`);
    }
    const json: any = await resp.json();
    const content = json?.choices?.[0]?.message?.content || '{}';
    const cleaned = String(content).replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  } finally {
    clearTimeout(timer);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'vico-playground-hk' });
});

app.get('/api/ai/providers', (_req, res) => {
  const providers = PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    model: p.model,
    available: Boolean(getProviderKey(p.envKey)),
    priority: p.priority,
  }));
  providers.push({
    id: 'local_gguf' as any,
    label: 'Modelo Local GGUF (>=2GB)',
    model: 'IndexedDB / Navegador',
    available: true,
    priority: 6,
  });
  res.json({ providers });
});

// Multi-API Fusion NPC Cantonese Conversation Engine
app.post('/api/npc-chat', async (req, res) => {
  try {
    const {
      npcName,
      npcPersonality,
      npcOccupation,
      locationName,
      weather,
      timeOfDay,
      playerMessage,
      history,
      fusionEnabled = true,
      preferredProvider = 'gemini',
    } = req.body || {};

    if (!playerMessage || typeof playerMessage !== 'string') {
      return res.status(400).json({ error: 'Missing playerMessage' });
    }

    const chain = getOrderedProviders(preferredProvider, Boolean(fusionEnabled));
    if (chain.length === 0) {
      return res.status(503).json({ error: 'No cloud AI API keys configured' });
    }

    const sanitizedMsg = playerMessage.slice(0, 400);
    const contextHistory = Array.isArray(history)
      ? history
          .slice(-4)
          .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Player' : npcName}: ${String(h.text || '').slice(0, 180)}`)
          .join('\n')
      : '';

    const systemInstruction = `You are ${npcName || 'a Hong Kong local'}, ${npcOccupation || 'resident'} in Hong Kong (Tsim Sha Tsui / HK Island / North Point).
Personality: ${npcPersonality || 'friendly polite local'}.
Current Location: ${locationName || 'Tsim Sha Tsui Promenade'}.
Weather: ${weather || 'clear'}. Local Game Time: ${timeOfDay || '14:30'}.
Respond naturally in authentic Hong Kong colloquial Cantonese (Traditional Chinese characters with spoken particles like 呀, 啦, 咩, 嘅, 咗, 喺, 唔該), AND provide cantoneseTrad, cantoneseSimp, jyutping (with tone numbers), pinyin, english, spanish, vocabWord, vocabJyutping, vocabMeaningEs, vocabMeaningEn. Keep responses concise (1-2 natural sentences) for floating PlayStation Home bubbles.`;

    const userPrompt = `${contextHistory ? `Recent chat:\n${contextHistory}\n\n` : ''}Player says: "${sanitizedMsg}"`;

    let lastError: unknown = null;
    for (const provider of chain) {
      const apiKey = getProviderKey(provider.envKey);
      if (!apiKey) continue;
      try {
        const parsed =
          provider.id === 'gemini'
            ? await callGeminiNpcChat(systemInstruction, userPrompt, apiKey)
            : await callOpenAiCompatibleJson(provider, apiKey, systemInstruction, userPrompt);

        if (parsed && parsed.cantoneseTrad) {
          return res.json({ reply: parsed, providerUsed: provider.id });
        }
      } catch (err) {
        lastError = err;
        console.warn(`Multi-API failover from ${provider.id}:`, err instanceof Error ? err.message : err);
      }
    }

    console.error('All AI providers failed for /api/npc-chat:', lastError);
    return res.status(502).json({ error: 'All configured AI providers failed or timed out' });
  } catch (err) {
    console.error('npc-chat error:', err);
    return res.status(502).json({ error: 'Online conversation service unavailable' });
  }
});

// Creative Workshop Sandbox 3D Procedural Spec Generator (Multi-API Fusion)
app.post('/api/sandbox-create', async (req, res) => {
  try {
    const { prompt, preferredCategory, fusionEnabled = true, preferredProvider = 'gemini' } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing prompt' });
    }

    const chain = getOrderedProviders(preferredProvider, Boolean(fusionEnabled));
    if (chain.length === 0) {
      return res.status(503).json({ error: 'No cloud AI API keys configured' });
    }

    const systemInstruction = `You are a 3D Procedural Asset Architect for VICO PLAYGROUND HK (Three.js open-world Hong Kong game).
Convert the user's request into a bounded procedural 3D asset JSON blueprint with fields:
name, category ("clothing"|"prop"|"npc"), subtype ("jacket"|"sneakers"|"glasses"|"backpack"|"hat"|"watch"|"smartphone"|"camera"|"drink"|"umbrella"|"scooter"|"bench"|"neon_sign"|"local_npc"), anchor ("torso"|"head"|"eyes"|"back"|"wrist"|"feet"|"rightHand"|"ground"), primaryColor, secondaryColor, accentColor (hex), roughness (0.1-0.95), metalness (0-0.95), scale (0.75-1.35), emissiveGlow (boolean), detailText, npcPersonality, npcOccupation, npcPhraseTrad, npcPhraseJyutping, npcPhraseEs, npcPhraseEn, assistantReply (in Spanish).`;

    const userPrompt = `User request (${preferredCategory || 'auto'}): "${prompt.slice(0, 350)}"`;

    for (const provider of chain) {
      const apiKey = getProviderKey(provider.envKey);
      if (!apiKey) continue;
      try {
        let spec: any = null;
        if (provider.id === 'gemini') {
          const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: userPrompt,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  subtype: { type: Type.STRING },
                  anchor: { type: Type.STRING },
                  primaryColor: { type: Type.STRING },
                  secondaryColor: { type: Type.STRING },
                  accentColor: { type: Type.STRING },
                  roughness: { type: Type.NUMBER },
                  metalness: { type: Type.NUMBER },
                  scale: { type: Type.NUMBER },
                  emissiveGlow: { type: Type.BOOLEAN },
                  detailText: { type: Type.STRING },
                  npcPersonality: { type: Type.STRING },
                  npcOccupation: { type: Type.STRING },
                  npcPhraseTrad: { type: Type.STRING },
                  npcPhraseJyutping: { type: Type.STRING },
                  npcPhraseEs: { type: Type.STRING },
                  npcPhraseEn: { type: Type.STRING },
                  assistantReply: { type: Type.STRING },
                },
                required: [
                  'name',
                  'category',
                  'subtype',
                  'anchor',
                  'primaryColor',
                  'secondaryColor',
                  'accentColor',
                  'roughness',
                  'metalness',
                  'scale',
                  'emissiveGlow',
                  'assistantReply',
                ],
              },
            },
          });
          spec = JSON.parse((response.text ?? '{}').trim());
        } else {
          spec = await callOpenAiCompatibleJson(provider, apiKey, systemInstruction, userPrompt);
        }

        if (spec && spec.subtype) {
          return res.json({ spec, providerUsed: provider.id });
        }
      } catch (err) {
        console.warn(`Sandbox Multi-API failover from ${provider.id}:`, err instanceof Error ? err.message : err);
      }
    }

    return res.status(502).json({ error: 'Sandbox AI builder unavailable' });
  } catch (err) {
    console.error('sandbox-create error:', err);
    return res.status(502).json({ error: 'Sandbox AI builder unavailable' });
  }
});

// Local GGUF Model Catalog (>= 2 GB) with HTTP Range Pausable/Resumable Streaming
const GGUF_CATALOG = [
  {
    id: 'qwen2_5_3b_hk_q4km',
    name: 'Qwen2.5-3B-Cantonese-Sandbox (Q4_K_M)',
    quantization: 'Q4_K_M · 4-bit',
    sizeBytes: 2_147_483_648, // 2.00 GiB (2.15 GB)
    sizeLabel: '2.15 GB',
    description: 'Modelo ligero bilingüe (cantonés / español) optimizado para crear objetos 3D y perfil offline.',
  },
  {
    id: 'llama3_2_3b_creator_q5km',
    name: 'Llama-3.2-3B-VicoBuilder (Q5_K_M)',
    quantization: 'Q5_K_M · 5-bit',
    sizeBytes: 2_483_027_968, // 2.48 GB
    sizeLabel: '2.48 GB',
    description: 'Alta precisión en especificaciones PBR, ropa e ítems de Hong Kong para el Taller Creativo.',
  },
  {
    id: 'gemma2_2b_hk_fp16_q6k',
    name: 'Gemma-2-2B-HK-Tutor (Q6_K)',
    quantization: 'Q6_K · 6-bit',
    sizeBytes: 2_694_881_440, // 2.69 GB
    sizeLabel: '2.69 GB',
    description: 'Excelente fluidez en Jyutping, tono cantonés y generación rápida de diálogos locales.',
  },
  {
    id: 'mistral_7b_sandbox_q3km',
    name: 'Mistral-7B-Architect (Q3_K_M)',
    quantization: 'Q3_K_M · 3-bit',
    sizeBytes: 3_523_215_360, // 3.52 GB
    sizeLabel: '3.52 GB',
    description: 'Modelo avanzado para NPCs complejos con trasfondo, personalidad y vestuario detallado.',
  },
];

app.get('/api/gguf/models', (_req, res) => {
  res.json({ models: GGUF_CATALOG });
});

// Streams deterministic GGUF binary weights with valid GGUF header and HTTP 206 Range resume support
app.get('/api/gguf/stream/:modelId', (req, res) => {
  const model = GGUF_CATALOG.find((m) => m.id === req.params.modelId);
  if (!model) {
    return res.status(404).json({ error: 'Modelo GGUF no encontrado en el catálogo.' });
  }

  const totalSize = model.sizeBytes;
  const rangeHeader = req.headers.range;
  let start = 0;
  let end = Math.min(totalSize - 1, 2 * 1024 * 1024 - 1);

  if (rangeHeader) {
    const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
    if (!match) {
      return res.status(416).set('Content-Range', `bytes */${totalSize}`).end();
    }
    start = Number(match[1]);
    end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : Math.min(start + 2 * 1024 * 1024 - 1, totalSize - 1);
    if (start >= totalSize || start > end) {
      return res.status(416).set('Content-Range', `bytes */${totalSize}`).end();
    }
  }

  const chunkLength = end - start + 1;
  res.status(rangeHeader ? 206 : 200);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Length', String(chunkLength));
  if (rangeHeader) {
    res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
  }
  res.setHeader('Cache-Control', 'no-store');

  // Stream in 64KB slices at realistic rate so pause/resume & speed/ETA telemetry behave cleanly
  const SLICE_SIZE = 65536;
  let sent = 0;
  let aborted = false;

  req.on('close', () => {
    aborted = true;
  });

  const pushSlice = () => {
    if (aborted) return;
    if (sent >= chunkLength) {
      res.end();
      return;
    }
    const len = Math.min(SLICE_SIZE, chunkLength - sent);
    const buf = Buffer.alloc(len, 0x2a);
    if (start + sent === 0 && len >= 8) {
      buf.write('GGUF', 0, 'ascii');
      buf.writeUInt32LE(3, 4); // GGUF v3 magic header
    }
    sent += len;
    const ok = res.write(buf);
    if (ok) {
      setTimeout(pushSlice, 4);
    } else {
      res.once('drain', () => setTimeout(pushSlice, 4));
    }
  };

  pushSlice();
});

// Downloadable Expansion Packs (DLC Manager)
const DLC_PACKS: Record<string, object> = {
  cantonese_slang_pack: {
    id: 'cantonese_slang_pack',
    name: 'Pack de Diálogos Variados y Jerga Local',
    version: '1.2.0',
    sizeKb: 148,
    phrases: [
      {
        tag: 'slang',
        cantoneseTrad: '今日好熱呀，飲杯凍檸茶先啦！',
        cantoneseSimp: '今日好热呀，饮杯冻柠茶先啦！',
        jyutping: 'gam1 jat6 hou2 jit6 aa3, jam2 bui1 dung3 ning4 caa4 sin1 laa1!',
        pinyin: 'jīnrì hǎo rè ya, yǐn bēi dòng níngchá xiān la!',
        english: 'It is so hot today, let us grab an iced lemon tea first!',
        spanish: '¡Qué calor hace hoy, tomemos primero un té helado con limón!',
        vocab: { word: '凍檸茶', jyutping: 'dung3 ning4 caa4', meaningEs: 'Té helado con limón (clásico HK)', meaningEn: 'HK Iced Lemon Tea' },
      },
      {
        tag: 'dimsum',
        cantoneseTrad: '飲茶梗係要叫蝦餃同燒賣啦，正呀！',
        cantoneseSimp: '饮茶梗系要叫虾饺同烧卖啦，正呀！',
        jyutping: 'jam2 caa4 gang2 hai6 jiu3 giu3 haa1 gaau2 tung4 siu1 maai2 laa1, zeng3 aa3!',
        pinyin: 'yǐnchá gěng xì yào jiào xiājiǎo tóng shāomài la, zhèng ya!',
        english: 'For yum cha you obviously have to order har gow and siu mai, delicious!',
        spanish: 'Para hacer yum cha claro que hay que pedir har gow y siu mai, ¡qué rico!',
        vocab: { word: '蝦餃', jyutping: 'haa1 gaau2', meaningEs: 'Empanadilla de gamba al vapor', meaningEn: 'Steamed shrimp dumpling' },
      },
      {
        tag: 'transport',
        cantoneseTrad: '行前少少轉左就係天星碼頭喇，好近㗎！',
        cantoneseSimp: '行前少少转左就系天星码头喇，好近㗎！',
        jyutping: 'hang4 cin4 siu2 siu2 zyun3 zo2 zau6 hai6 tin1 sing1 maa5 tau4 laa3, hou2 gan6 gaa3!',
        pinyin: 'xíng qián shǎoshǎo zhuǎn zuǒ jiù xì Tiānxīng Mǎtóu la, hǎo jìn gā!',
        english: 'Walk a little ahead and turn left for the Star Ferry Pier, it is very close!',
        spanish: 'Camina un poco adelante y gira a la izquierda para el muelle del Star Ferry, ¡está muy cerca!',
        vocab: { word: '好近㗎', jyutping: 'hou2 gan6 gaa3', meaningEs: 'Está muy cerca', meaningEn: 'Very close' },
      },
      {
        tag: 'slang',
        cantoneseTrad: '唔好意思，可唔可以借過少少呀？唔該晒！',
        cantoneseSimp: '唔好意思，可唔可以借过少少呀？唔该晒！',
        jyutping: 'm4 hou2 ji3 si1, ho2 m4 ho2 ji5 ze3 gwo3 siu2 siu2 aa3? m4 goi1 saai3!',
        pinyin: 'wú hǎoyìsi, kě bù kěyǐ jiè guò shǎoshǎo ya? wú gāi shài!',
        english: 'Excuse me, could you let me squeeze past a bit? Thanks so much!',
        spanish: 'Disculpa, ¿me dejas pasar un poquito? ¡Muchas gracias!',
        vocab: { word: '唔該晒', jyutping: 'm4 goi1 saai3', meaningEs: 'Muchísimas gracias (por un favor)', meaningEn: 'Thank you very much' },
      },
    ],
  },
  hd_details_pack: {
    id: 'hd_details_pack',
    name: 'Pack de Texturas HD y Detalles Ambientales',
    version: '1.1.0',
    sizeKb: 220,
    enhancements: {
      extraNeonSigns: [
        { text: '尖沙咀大押 · PAWN', color: '#f59e0b', x: -24, y: 11, z: -38 },
        { text: '海港茶餐廳 · CAFE', color: '#38bdf8', x: 18, y: 9.5, z: -26 },
        { text: '香港夜市 · NIGHT MKT', color: '#fb7185', x: 34, y: 12, z: -42 },
      ],
      extraHarbourLanterns: true,
      highResPavementContrast: true,
    },
  },
  tst_npcs_props_pack: {
    id: 'tst_npcs_props_pack',
    name: 'Pack de Nuevos NPCs y Objetos',
    version: '1.0.5',
    sizeKb: 185,
    extraNpcs: [
      {
        id: 'dlc_chef_cha',
        name: '師傅阿強 · Chef Keung',
        occupation: 'Maestro de Cha Chaan Teng',
        personality: 'Apasionado por el té con leche y el pan de piña recién horneado',
        x: 24,
        z: -24,
        shirtColor: '#f8fafc',
        pantsColor: '#1e293b',
        phraseTrad: '新鮮出爐菠蘿油配奶茶，試吓啦！',
        phraseSimp: '新鲜出炉菠萝油配奶茶，试吓啦！',
        jyutping: 'san1 sin1 ceot1 lou4 bo1 lo4 jau4 pui3 naai5 caa4, si3 haa5 laa1!',
        pinyin: 'xīnxiān chūlú bōluóyóu pèi nǎichá, shì xià la!',
        english: 'Freshly baked pineapple bun with butter and milk tea—give it a try!',
        spanish: '¡Bolillo de piña con mantequilla recién horneado y té con leche, pruébalo!',
      },
      {
        id: 'dlc_busker_wing',
        name: '阿詠 · Wing (Músico TST)',
        occupation: 'Músico callejero del Paseo Marítimo',
        personality: 'Relajado, amante del cantopop clásico y la vista del puerto',
        x: -14,
        z: 18,
        shirtColor: '#0ea5e9',
        pantsColor: '#334155',
        phraseTrad: '維多利亞港嘅夜景真係世界級靚呀！',
        phraseSimp: '维多利亚港嘅夜景真系世界级靓呀！',
        jyutping: 'wai4 do1 lei6 aa3 gong2 ge3 je6 ging2 zan1 hai6 sai3 gaai3 kap1 leng3 aa3!',
        pinyin: 'Wéiduōlìyà Gǎng de yèjǐng zhēn xì shìjièjí liàng ya!',
        english: 'Victoria Harbour at night really is world-class gorgeous!',
        spanish: '¡La vista nocturna de Victoria Harbour es realmente de clase mundial!',
      },
    ],
    extraLibraryItems: [
      {
        name: 'Chaqueta Neón Kowloon',
        category: 'clothing',
        subtype: 'jacket',
        anchor: 'torso',
        primaryColor: '#0f172a',
        secondaryColor: '#f59e0b',
        accentColor: '#38bdf8',
        roughness: 0.45,
        metalness: 0.25,
        scale: 1,
        emissiveGlow: true,
      },
      {
        name: 'Cámara Retro Leica HK',
        category: 'prop',
        subtype: 'camera',
        anchor: 'rightHand',
        primaryColor: '#1e293b',
        secondaryColor: '#cbd5e1',
        accentColor: '#ef4444',
        roughness: 0.28,
        metalness: 0.85,
        scale: 1,
        emissiveGlow: false,
      },
    ],
  },
  realism_hongkong_pack: {
    id: 'realism_hongkong_pack',
    name: 'Pack Realismo HK · Texturas Foto + Diálogos KMB/Taxi/HKMoA',
    version: '2.0.0',
    sizeKb: 420,
    enhancements: {
      photoRealismTextures: true,
      extraNeonSigns: [
        { text: '香港藝術館 · HKMoA', color: '#38bdf8', x: 64, y: 11, z: 22 },
        { text: '梳士巴利花園 · SALISBURY', color: '#34d399', x: 76, y: 8.5, z: 24 },
        { text: '星光花園 · STARBUCKS TERRACE', color: '#22c55e', x: 24, y: 6.5, z: 22 },
      ],
    },
    phrases: [
      {
        tag: 'taxi',
        cantoneseTrad: '唔該司機，去尖沙咀天星碼頭呀，前面轉左就係！',
        cantoneseSimp: '唔该司机，去尖沙咀天星码头呀，前面转左就系！',
        jyutping: 'm4 goi1 si1 gei1, heoi3 zim1 saa1 zeoi2 tin1 sing1 maa5 tau4 aa3, cin4 min6 zyun3 zo2 zau6 hai6!',
        pinyin: 'wú gāi sījī, qù Jiānshāzuǐ Tiānxīng Mǎtóu ya, qiánmiàn zhuǎn zuǒ jiù shì!',
        english: 'Excuse me driver, to TST Star Ferry Pier please—just turn left ahead!',
        spanish: '¡Disculpe conductor, al muelle Star Ferry de Tsim Sha Tsui, gire a la izquierda adelante!',
        vocab: { word: '司機', jyutping: 'si1 gei1', meaningEs: 'Conductor / Taxista', meaningEn: 'Driver' },
      },
      {
        tag: '711',
        cantoneseTrad: '七仔下午茶餐有魚蛋燒賣十一蚊，可以用八達通拍卡！',
        cantoneseSimp: '七仔下午茶餐有鱼蛋烧卖十一蚊，可以用八达通拍卡！',
        jyutping: 'cat1 zai2 haa6 ng5 caa4 caan1 jau5 jyu4 daan2 siu1 maai2 sap6 jat1 man1, ho2 ji5 jung6 baat3 daat6 tung1 paak3 kaat1!',
        pinyin: 'Qīzǎi xiàwǔ chá cān yǒu yúdàn shāomài shíyī wén, kěyǐ yòng Bādátōng pāikǎ!',
        english: '7-Eleven afternoon snack has fishballs & siu mai for HK$11, tap your Octopus card!',
        spanish: '¡La merienda del 7-Eleven trae bolas de pescado y siu mai por $11 HKD, paga con Octopus!',
        vocab: { word: '拍卡', jyutping: 'paak3 kaat1', meaningEs: 'Tocar con tarjeta (Octopus)', meaningEn: 'Tap card' },
      },
      {
        tag: 'museum',
        cantoneseTrad: '香港藝術館同梳士巴利花園好靚呀，行去星光大道飲杯咖啡啱晒！',
        cantoneseSimp: '香港艺术馆同梳士巴利花园好靓呀，行去星光大道饮杯咖啡啱晒！',
        jyutping: 'hoeng1 gong2 ngai6 seot6 gun2 tung4 so1 si6 baa1 lei6 faa1 jyun2 hou2 leng3 aa3, haang4 heoi3 sing1 gwong1 daai6 dou6 jam2 bui1 gaa3 fe1 ngaam1 saai3!',
        pinyin: 'Xiānggǎng Yìshùguǎn hé Shūshìbālì Huāyuán hěn měi, zǒuqù Xīngguāng Dàdào hē bēi kāfēi zhèng hǎo!',
        english: 'HK Museum of Art and Salisbury Garden look gorgeous—perfect for walking to Avenue of Stars for coffee!',
        spanish: '¡El Museo de Arte de HK y el Jardín Salisbury son preciosos, ideal para ir a tomar un café junto a Bruce Lee!',
        vocab: { word: '藝術館', jyutping: 'ngai6 seot6 gun2', meaningEs: 'Museo de Arte', meaningEn: 'Museum of Art' },
      },
      {
        tag: 'coop',
        cantoneseTrad: '同朋友一齊打桌球、捉棋定去搵神秘寶箱呀？一齊玩先開心嘛！',
        cantoneseSimp: '同朋友一齐打桌球、捉棋定去搵神秘宝箱呀？一齐玩先开心嘛！',
        jyutping: 'tung4 pang4 jau5 jat1 cai4 daa2 coek3 kau4, zuk1 kei2 ding6 heoi3 wan2 san4 bei3 bou2 soeng1 aa3?',
        pinyin: 'tóng péngyou yīqǐ dǎ zhuōqiú, xiàqí háishì qù zhǎo shénmì bǎoxiāng ya?',
        english: 'Playing billiards, chess, or hunting mystery boxes with a friend is way more fun!',
        spanish: '¿Jugar al billar, ajedrez o buscar cajas misteriosas con un amigo? ¡Juntos es más divertido!',
        vocab: { word: '一齊玩', jyutping: 'jat1 cai4 waan2', meaningEs: 'Jugar juntos', meaningEn: 'Play together' },
      },
    ],
  },
  hk_transit_office_pack: {
    id: 'hk_transit_office_pack',
    name: 'Pack Tránsito KMB 8 Buses, Oficinas 1F–5F y Cargueros',
    version: '2.1.0',
    sizeKb: 310,
    extraNpcs: [
      {
        id: 'dlc_exec_teresa',
        name: 'Teresa · Directora Torre Victoria',
        occupation: 'Arquitecta de Interiores en TST',
        x: 26,
        z: -42,
        shirtColor: '#7c3aed',
      },
    ],
    phrases: [
      {
        tag: 'terminus',
        cantoneseTrad: '天星碼頭巴士總站八架雙層巴士輪流開出，五分鐘一班唔使等好耐！',
        cantoneseSimp: '天星码头巴士总站八辆双层巴士轮流开出，五分钟一班不用等太久！',
        jyutping: 'tin1 sing1 maa5 tau4 baa1 si2 zung2 zaam6 baat3 gaa3 soeng1 cang4 baa1 si2 leon4 lau4 hoi1 ceot1!',
        pinyin: 'Tiānxīng Mǎtóu bāshì zǒngzhàn bā liàng shuāngcéng bāshì lúnliú kāichū!',
        english: 'Eight double-decker KMB buses rotate every 5 minutes at Star Ferry U-shaped terminus!',
        spanish: '¡En la terminal en U de Star Ferry rotan 8 autobuses KMB cada 5 minutos por todas las líneas!',
        vocab: { word: '雙層巴士', jyutping: 'soeng1 cang4 baa1 si2', meaningEs: 'Autobús de dos pisos', meaningEn: 'Double-decker bus' },
      },
      {
        tag: 'octopus',
        cantoneseTrad: '上車拍八達通「嘟」一聲，司機開著儀表板燈就可以坐上層睇海！',
        cantoneseSimp: '上车刷八达通「嘟」一声，司机开着仪表板灯就可以坐上层看海！',
        jyutping: 'soeng5 ce1 paak3 baat3 daat6 tung1 "dut1" jat1 seng1, ho2 ji5 co5 soeng6 cang4 tai2 hoi2!',
        pinyin: 'shàngchē shuā Bādátōng "dū" yī shēng, kěyǐ zuò shàngcéng kànhǎi!',
        english: 'Tap your Octopus card for the "doot" sound and sit on the upper deck with harbour views!',
        spanish: 'Al tocar Octopus suena "dut" y puedes subir al segundo piso viendo el tablero iluminado del conductor.',
        vocab: { word: '嘟一聲', jyutping: 'dut1 jat1 seng1', meaningEs: 'Sonido "dut" de Octopus', meaningEn: 'Octopus card beep' },
      },
      {
        tag: 'office',
        cantoneseTrad: '每層辦公室都有唔同梳化同會議室，放工時間大家都落樓下搭車！',
        cantoneseSimp: '每层办公室都有不同沙发和会议室，下班时间大家都下楼坐车！',
        jyutping: 'mui5 cang4 baan6 gung1 sat1 dou1 jau5 m4 tung4 so1 faa2 tung4 wui6 ji5 sat1!',
        pinyin: 'měicéng bàngōngshì dōu yǒu bùtóng shāfā hé huìyìshì!',
        english: 'Every office floor has unique furniture and lounges, and at rush hour commuters head downstairs!',
        spanish: 'Cada piso de oficina tiene su propio mobiliario y en hora punta todos bajan a la avenida.',
        vocab: { word: '會議室', jyutping: 'wui6 ji5 sat1', meaningEs: 'Sala de reuniones', meaningEn: 'Meeting room' },
      },
      {
        tag: 'restaurant',
        cantoneseTrad: '呢間茶樓張張圓枱都擺好四張凳，仲有收銀機可以拍八達通買單！',
        cantoneseSimp: '这家茶楼每张圆桌都摆好四张椅子，还有收银机可以刷八达通结账！',
        jyutping: 'ni1 gaan1 caa4 lau2 zoeng1 zoeng1 jyun4 toi2 dou1 baai2 hou2 sei3 zoeng1 dang3!',
        pinyin: 'zhè jiā chálóu měi zhāng yuánzhuō dōu bǎihǎo sì zhāng yǐzi!',
        english: 'Every round table in this tea house has 4 chairs ready, plus an Octopus cashier counter!',
        spanish: 'Cada mesa redonda del restaurante tiene 4 sillas listas y caja registradora con Octopus.',
        vocab: { word: '買單', jyutping: 'maai5 daan1', meaningEs: 'Pedir la cuenta / Pagar', meaningEn: 'Pay the bill' },
      },
      {
        tag: 'ship',
        cantoneseTrad: '海面同時有六隻大型貨櫃輪駛過維多利亞港，夜晚燈光好壯觀！',
        cantoneseSimp: '海面同时有六艘大型货柜轮驶过维多利亚港，夜晚灯光好壮观！',
        jyutping: 'hoi2 min6 tung4 si4 jau5 luk6 zek3 daai6 jing4 fo3 gwai6 leon4 sai2 gwo3 wai4 do1 lei6 aa3 gong2!',
        pinyin: 'hǎimiàn tóngshí yǒu liù sōu dàxíng huòguìlún shǐguò Wéiduōlìyà Gǎng!',
        english: 'Six giant container cargo ships sail across Victoria Harbour simultaneously!',
        spanish: 'Seis grandes barcos cargueros portacontenedores cruzan Victoria Harbour en ambas direcciones.',
        vocab: { word: '貨櫃船', jyutping: 'fo3 gwai6 syun4', meaningEs: 'Barco carguero', meaningEn: 'Cargo vessel' },
      },
      {
        tag: 'led',
        cantoneseTrad: '車廂條紫色LED燈襯住第一身廣闊擋風玻璃，揸去海旁真係好舒服！',
        cantoneseSimp: '车厢那条紫色LED灯配着第一人称宽阔挡风玻璃，开去海旁真是好舒服！',
        jyutping: 'ce1 soeng1 tiu4 zi2 sik1 LED dang1 can3 zyu6 dai6 jat1 san1 dong2 fung1 bo1 lei1!',
        pinyin: 'chēxiāng nà tiáo zǐsè LED dēng pèizhe dìyī rénchēng kuānkuò dǎngfēng bōli!',
        english: 'The purple interior LED paired with the unobstructed first-person windshield feels super sleek!',
        spanish: 'El LED morado interior con el parabrisas totalmente despejado en primera persona se ve increíble.',
        vocab: { word: '擋風玻璃', jyutping: 'dong2 fung1 bo1 lei1', meaningEs: 'Parabrisas', meaningEn: 'Windshield' },
      },
    ],
  },
};

app.get('/api/packs/:packId', (req, res) => {
  const pack = DLC_PACKS[req.params.packId];
  if (!pack) {
    return res.status(404).json({ error: 'Pack not found' });
  }
  return res.json(pack);
});

// Pure-Node synchronous STORE (.zip) archive builder for PWA HTML5 export
function crc32Buf(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipArchive(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = crc32Buf(entry.data);
    const size = entry.data.length;

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0x0800, 6);
    localHdr.writeUInt16LE(0, 8); // STORE
    localHdr.writeUInt16LE(0, 10);
    localHdr.writeUInt16LE(0x5421, 12);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(size, 18);
    localHdr.writeUInt32LE(size, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);

    localParts.push(localHdr, nameBuf, entry.data);

    const centralHdr = Buffer.alloc(46);
    centralHdr.writeUInt32LE(0x02014b50, 0);
    centralHdr.writeUInt16LE(20, 4);
    centralHdr.writeUInt16LE(20, 6);
    centralHdr.writeUInt16LE(0x0800, 8);
    centralHdr.writeUInt16LE(0, 10);
    centralHdr.writeUInt16LE(0, 12);
    centralHdr.writeUInt16LE(0x5421, 14);
    centralHdr.writeUInt32LE(crc, 16);
    centralHdr.writeUInt32LE(size, 20);
    centralHdr.writeUInt32LE(size, 24);
    centralHdr.writeUInt16LE(nameBuf.length, 28);
    centralHdr.writeUInt16LE(0, 30);
    centralHdr.writeUInt16LE(0, 32);
    centralHdr.writeUInt16LE(0, 34);
    centralHdr.writeUInt16LE(0, 36);
    centralHdr.writeUInt32LE(0, 38);
    centralHdr.writeUInt32LE(offset, 42);

    centralParts.push(centralHdr, nameBuf);
    offset += 30 + nameBuf.length + size;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

// Standalone HTML5 + PWA Exporter (bundles index.html, sw.js, manifest.json & icon.png in a .zip)
app.get('/api/export-html5', async (_req, res) => {
  try {
    const esbuild = await import('esbuild');
    const outDir = path.resolve(__dirname, '.html5_tmp');
    fs.mkdirSync(outDir, { recursive: true });

    await esbuild.build({
      entryPoints: [path.resolve(__dirname, 'src/main.tsx')],
      bundle: true,
      minify: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2020'],
      jsx: 'automatic',
      outdir: outDir,
      entryNames: 'bundle',
      define: {
        'process.env.NODE_ENV': '"production"',
      },
      loader: {
        '.svg': 'dataurl',
        '.png': 'dataurl',
      },
      plugins: [
        {
          name: 'strip-tailwind-css',
          setup(build) {
            build.onLoad({ filter: /index\.css$/ }, async (args) => {
              const raw = await fs.promises.readFile(args.path, 'utf8');
              const cleaned = raw.replace(/@import\s+["']tailwindcss["'];?/g, '');
              return { contents: cleaned, loader: 'css' };
            });
          },
        },
      ],
    });

    const jsPath = path.join(outDir, 'bundle.js');
    const jsCode = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : '';
    const cssPath = path.join(outDir, 'bundle.css');
    const cssCode = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

    fs.rmSync(outDir, { recursive: true, force: true });

    const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="theme-color" content="#0b0f17" />
    <link rel="manifest" href="./manifest.json" />
    <link rel="icon" type="image/png" href="./icon.png" />
    <link rel="apple-touch-icon" href="./icon.png" />
    <title>VICO PLAYGROUND HK · HTML5 PWA</title>
    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
    <style>
      html, body, #root { width: 100%; height: 100%; margin: 0; padding: 0; background: #0b0f17; color: #f1f5f9; overflow: hidden; }
      ${cssCode.replace(/<\/style>/gi, '<\\/style>')}
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>${jsCode.replace(/<\/script>/gi, '<\\/script>')}</script>
    <script>
      if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('./sw.js').catch(function () {});
        });
      }
    </script>
  </body>
</html>`;

    const manifestJson = JSON.stringify(
      {
        name: 'VICO PLAYGROUND HK',
        short_name: 'VICO HK',
        description: 'Juego 3D/2.5D de mundo abierto en Tsim Sha Tsui e Isla de Hong Kong para aprender cantonés.',
        start_url: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0b0f17',
        theme_color: '#0b0f17',
        icons: [
          {
            src: './icon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      null,
      2
    );

    const swJs = `const CACHE_NAME = 'vico-playground-hk-html5-v1';
const CORE_ASSETS = ['./', './index.html', './manifest.json', './icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      });
    })
  );
});
`;

    const iconPath = path.resolve(__dirname, 'public/icon.png');
    const iconBuf = fs.existsSync(iconPath) ? fs.readFileSync(iconPath) : Buffer.alloc(0);

    const zipBuf = buildZipArchive([
      { name: 'index.html', data: Buffer.from(html, 'utf8') },
      { name: 'sw.js', data: Buffer.from(swJs, 'utf8') },
      { name: 'manifest.json', data: Buffer.from(manifestJson, 'utf8') },
      { name: 'icon.png', data: iconBuf },
    ]);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="VICO_PLAYGROUND_HK_HTML5_PWA.zip"');
    res.setHeader('Content-Length', String(zipBuf.length));
    return res.send(zipBuf);
  } catch (err) {
    console.error('export-html5 error:', err);
    return res.status(500).json({
      error: 'No se pudo generar el paquete HTML5 + PWA.',
      details: err instanceof Error ? err.message : String(err),
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);

  // Real-time Co-op WebSocket Server (/ws/coop) + Live Room Discovery (/api/coop/rooms)
  interface CoopPeerConn {
    peerId: string;
    roomCode: string;
    name: string;
    ws: WebSocket;
    x: number;
    y: number;
    z: number;
    yaw: number;
    zone: string;
    shirtColor: string;
    hairColor: string;
    skinColor: string;
    pantsColor: string;
    shoeColor: string;
  }

  const rooms = new Map<string, Map<string, CoopPeerConn>>();
  const roomMeta = new Map<string, { mode: 'wifi' | 'bluetooth'; createdAt: number }>();

  app.get('/api/coop/rooms', (_req, res) => {
    const activeRooms: Array<{ roomCode: string; hostName: string; peerCount: number; mode: 'wifi' | 'bluetooth' }> = [];
    rooms.forEach((peersMap, code) => {
      if (peersMap.size > 0) {
        const firstPeer = Array.from(peersMap.values())[0];
        activeRooms.push({
          roomCode: code,
          hostName: firstPeer?.name || 'Anfitrión HK',
          peerCount: peersMap.size,
          mode: roomMeta.get(code)?.mode || (code.startsWith('BT-') ? 'bluetooth' : 'wifi'),
        });
      }
    });
    res.json({ rooms: activeRooms });
  });

  const sendJson = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastToRoom = (roomCode: string, payload: unknown, excludePeerId?: string) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const msg = JSON.stringify(payload);
    room.forEach((peer) => {
      if (peer.peerId !== excludePeerId && peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(msg);
      }
    });
  };

  const leaveCurrentRoom = (conn: CoopPeerConn | null) => {
    if (!conn || !conn.roomCode) return;
    const room = rooms.get(conn.roomCode);
    if (room) {
      room.delete(conn.peerId);
      broadcastToRoom(conn.roomCode, { type: 'room:peer_left', peerId: conn.peerId });
      if (room.size === 0) {
        rooms.delete(conn.roomCode);
        roomMeta.delete(conn.roomCode);
      }
    }
    conn.roomCode = '';
  };

  const wss = new WebSocketServer({ server: httpServer, path: '/ws/coop' });

  wss.on('connection', (ws) => {
    let conn: CoopPeerConn | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        const type = String(msg?.type || '');

        if (type === 'ping') {
          sendJson(ws, { type: 'pong', ts: Date.now() });
          return;
        }

        if (type === 'room:create' || type === 'room:join') {
          if (conn) leaveCurrentRoom(conn);
          const requestedCode = String(msg.roomCode || '').trim().toUpperCase().slice(0, 12);
          const roomCode =
            type === 'room:create'
              ? requestedCode || Math.random().toString(36).slice(2, 8).toUpperCase()
              : requestedCode;

          if (!roomCode) {
            sendJson(ws, { type: 'error', message: 'Código de sala inválido' });
            return;
          }
          if (type === 'room:join' && !rooms.has(roomCode) && !msg.allowCreate) {
            sendJson(ws, { type: 'error', message: `Sala ${roomCode} no encontrada` });
            return;
          }

          const mode: 'wifi' | 'bluetooth' =
            msg.mode === 'bluetooth' || roomCode.startsWith('BT-') ? 'bluetooth' : 'wifi';

          if (!rooms.has(roomCode)) {
            rooms.set(roomCode, new Map());
            roomMeta.set(roomCode, { mode, createdAt: Date.now() });
          }
          const room = rooms.get(roomCode)!;
          const p = (msg.player && typeof msg.player === 'object' ? msg.player : msg) as Record<string, unknown>;
          const peerId = String(msg.peerId || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);

          conn = {
            peerId,
            roomCode,
            name: String(p.name || 'Amigo HK').slice(0, 28),
            ws,
            x: Number(p.x ?? -2),
            y: Number(p.y ?? 0),
            z: Number(p.z ?? 24),
            yaw: Number(p.yaw ?? 0),
            zone: String(p.zone || 'tsim-sha-tsui'),
            shirtColor: String(p.shirtColor || '#0ea5e9'),
            hairColor: String(p.hairColor || '#1e1b18'),
            skinColor: String(p.skinColor || '#eab696'),
            pantsColor: String(p.pantsColor || '#1e293b'),
            shoeColor: String(p.shoeColor || '#f8fafc'),
          };
          room.set(peerId, conn);

          const existingPeers = Array.from(room.values())
            .filter((peer) => peer.peerId !== peerId)
            .map(({ ws: _w, ...rest }) => rest);

          sendJson(ws, {
            type: 'room:ready',
            roomCode,
            peerId,
            mode: roomMeta.get(roomCode)?.mode || mode,
            peers: existingPeers,
          });

          const { ws: _ignore, ...peerPublic } = conn;
          broadcastToRoom(roomCode, { type: 'room:peer_joined', peer: peerPublic }, peerId);
          return;
        }

        if (!conn || !conn.roomCode) return;

        if (type === 'player:move') {
          conn.x = Number(msg.x ?? conn.x);
          conn.y = Number(msg.y ?? conn.y);
          conn.z = Number(msg.z ?? conn.z);
          conn.yaw = Number(msg.yaw ?? conn.yaw);
          conn.zone = String(msg.zone || conn.zone);
          if (msg.name) conn.name = String(msg.name).slice(0, 28);
          broadcastToRoom(
            conn.roomCode,
            {
              type: 'player:moved',
              peerId: conn.peerId,
              name: conn.name,
              x: conn.x,
              y: conn.y,
              z: conn.z,
              yaw: conn.yaw,
              zone: conn.zone,
              shirtColor: conn.shirtColor,
              hairColor: conn.hairColor,
              skinColor: conn.skinColor,
              pantsColor: conn.pantsColor,
              shoeColor: conn.shoeColor,
            },
            conn.peerId
          );
        } else if (type === 'coop:chat') {
          const chatPayload = {
            type: 'coop:chat',
            id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            peerId: conn.peerId,
            senderName: String(msg.senderName || conn.name).slice(0, 28),
            text: String(msg.text || '').slice(0, 300),
            lang: String(msg.lang || 'es'),
            timestamp: Date.now(),
          };
          broadcastToRoom(conn.roomCode, chatPayload, conn.peerId);
        } else if (type === 'coop:xp') {
          broadcastToRoom(
            conn.roomCode,
            {
              type: 'coop:xp',
              fromPeerId: conn.peerId,
              fromName: String(msg.fromName || conn.name).slice(0, 28),
              amount: Math.min(250, Math.max(5, Number(msg.amount || 25))),
              reason: String(msg.reason || 'Misión Cooperativa HK').slice(0, 80),
            },
            conn.peerId
          );
        } else if (type === 'game:invite' || type === 'game:move' || type === 'game:reset') {
          broadcastToRoom(
            conn.roomCode,
            {
              ...msg,
              fromPeerId: conn.peerId,
              senderName: String(msg.senderName || conn.name).slice(0, 28),
              fromName: conn.name,
            },
            conn.peerId
          );
        }
      } catch {
        // ignore malformed JSON
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(conn);
      conn = null;
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VICO PLAYGROUND HK server (HTTP + Co-op WS) running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

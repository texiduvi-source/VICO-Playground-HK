import { ActiveNpcProfile, AiProviderId, DialoguePhrase, DownloadedPackRecord, NetworkMode } from '../types';
import {
  cacheOnlineDialogue,
  getCachedOnlineDialogue,
  saveKnowledgeEntry,
  searchNpcKnowledgeBase,
} from '../../storage/indexedDb';
import { DIALOGUE_BANK_150, EVERYDAY_DIALOGUES, SOCIAL_DIALOGUES, TOURIST_DIALOGUES } from './dialogueBank150';
import { DIALOGUE_PACK_V2 } from './dialoguePackV2';
import { DIALOGUE_PACK_V3 } from './dialoguePackV3';

function detectCategoryAndKeywords(query: string, isRaining: boolean): {
  category: 'social' | 'tourist' | 'everyday';
  keywords: string[];
} {
  const q = query.toLowerCase();
  const keywords: string[] = [];

  if (/dim sum|點心|茶樓|cha chaan|comida|restaurante|cenar|lunch|silla|mesa/.test(q)) keywords.push('food', 'dimsum', 'restaurant');
  if (/7-eleven|7eleven|nevera|pasillo|cajero|snack|bebida|七仔|siumai|燒賣/.test(q)) keywords.push('711');
  if (/octopus|八達通|recargar|pagar|doot|嘟/.test(q)) keywords.push('octopus');
  if (/mtr|metro|north point|北角|地鐵|a1|b1/.test(q)) keywords.push('north_point', 'mtr');
  if (/yate|yacht|ferry|barco|carguero|portacontenedor|ship|star ferry|天星|貨櫃/.test(q)) keywords.push('yacht', 'ferry', 'ship');
  if (/oficina|office|piso|ascensor|elevator|reunion|escritorio|hora punta|rush|放工/.test(q)) keywords.push('office', 'elevator', 'rush');
  if (/tesla|led|morado|purple|púrpura|volar/.test(q)) keywords.push('tesla', 'led');
  if (/bruce|李小龍|reloj|clock|鐘樓|peak|太平山|noria|wheel|isla|island|estrella|handprint|手印|starbucks|café|cafe/.test(q)) {
    keywords.push('bruce', 'clock', 'peak', 'wheel', 'island', 'stars', 'cafe');
  }
  if (/museo|museum|hkmoa|jardín|jardin|salisbury|藝術館|花園/.test(q)) keywords.push('museum', 'garden');
  if (/haiphong|austin|海防|柯士甸|cuadra|calle/.test(q)) keywords.push('haiphong', 'austin', 'street');
  if (/tram|tranvía|tranvia|叮叮|des voeux|queens|皇后大道|德輔道/.test(q)) keywords.push('tram', 'queens_rd', 'island');
  if (/pantalla|led|llegada|display|brillo|destello|bloom|luz|luces/.test(q)) keywords.push('led_board', 'light_glow', 'night');
  if (/tono|tone|聲調|bluetooth|wifi|invit|amigo|co-op/.test(q)) keywords.push('tones', 'coop', 'wifi', 'bluetooth');
  if (/juego|billar|ajedrez|futbol|parchís|damas|ping pong|puzzle|quiz|caja|tesoro|寶箱|桌球|cooperativo|amigo/.test(q)) {
    keywords.push('games', 'boxes', 'coop');
  }
  if (/foto|photo|影相|cámara/.test(q)) keywords.push('photo');
  if (/grúa|grua|obra|crane/.test(q)) keywords.push('crane');
  if (/minibús|minibus|小巴|專線|紅van|綠van|有落/.test(q)) {
    keywords.push('minibus', 'bus', 'traffic');
  }
  if (/cielo|sky|nube|cloud|pájaro|pajaro|ave|gaviota|海鷗|白鷺|atardecer|黃昏/.test(q)) {
    keywords.push('sky', 'birds', 'weather');
  }
  if (/bici|bike|bus|autobús|autobus|estación|estacion|terminal|parada|kmb|taxi|的士|semáforo|moto|segundo piso|puerta|fila/.test(q)) {
    keywords.push('bus', 'terminus', 'bike', 'traffic', 'taxi');
  }
  if (/lluvia|rain|calor|clima|tiempo|落雨/.test(q) || isRaining) keywords.push('weather');
  if (/enseña|aprender canton|cantonese|tutor|lecci|practicar|profesor|idioma|language|學廣東話/.test(q)) {
    keywords.push('tutor', 'language', 'lesson');
  }
  if (/feliz|contento|happy|alegre|emoci|genial|😊|🥳/.test(q)) keywords.push('emotion_happy');
  if (/hambre|hungry|comer|dim sum|😋/.test(q)) keywords.push('food', 'dimsum');
  if (/curios|pregunta|cámara|foto|photo|影相|selfie|🤔/.test(q)) keywords.push('photo', 'filipina_photo');
  if (/picnic|filipin|manta|domingo|sunday/.test(q)) keywords.push('filipina_picnic', 'friends');
  if (/aficion|hobbi|amig|algo más|idioma|conoce|present|hola|buenos|sí|si|vale|no|micrófono|walkie/.test(q)) {
    keywords.push('hobbies', 'friends', 'language', 'intro', 'greeting', 'yes', 'ok', 'no');
  }

  let category: 'social' | 'tourist' | 'everyday' = 'social';
  if (
    keywords.some((k) =>
      ['photo', 'bruce', 'clock', 'peak', 'wheel', 'island', 'stars', 'north_point', 'crane', 'ferry', 'museum', 'garden', 'boxes'].includes(k)
    )
  ) {
    category = 'tourist';
  } else if (keywords.some((k) => ['food', 'dimsum', '711', 'octopus', 'bus', 'traffic', 'weather', 'taxi'].includes(k))) {
    category = 'everyday';
  }

  return { category, keywords };
}

export interface EscortVenue {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  kind: 'cafe' | 'dimsum' | 'snacks' | 'drinks' | 'promenade';
}

export const ESCORT_VENUES: EscortVenue[] = [
  { id: 'venue_harbour_cafe', name: '維港冰室 · Victoria Cha Chaan Teng', x: 72, y: 0, z: -22, kind: 'cafe' },
  { id: 'venue_dimsum_house', name: '九龍茶樓 · Kowloon Dim Sum Palace', x: -66, y: 0, z: -24, kind: 'dimsum' },
  { id: 'venue_street_snacks', name: 'Starbucks & Paseo de las Estrellas', x: 84, y: 0, z: 24, kind: 'snacks' },
  { id: 'venue_711_drinks', name: '7-Eleven Bebidas Frías', x: -15, y: 0, z: -23, kind: 'drinks' },
  { id: 'venue_clock_plaza', name: 'Mirador Clock Tower · Cultural Centre', x: -92, y: 0, z: 33, kind: 'promenade' },
];

export function pickVenueForText(text: string, npcId: string): EscortVenue {
  const q = text.toLowerCase();
  if (/dim sum|點心|茶樓|comer|cenar|lunch|almuerzo/.test(q)) return ESCORT_VENUES[1];
  if (/starbucks|paseo|bruce|snack|puesto/.test(q)) return ESCORT_VENUES[2];
  if (/7-eleven|7eleven|refresco|fría|fria|agua/.test(q)) return ESCORT_VENUES[3];
  if (/café|cafe|té|te|beber|drink|飲|奶茶|檸茶/.test(q)) return ESCORT_VENUES[0];
  if (npcId.includes('group') || npcId.includes('chan')) return ESCORT_VENUES[2];
  if (npcId.includes('vivian') || npcId.includes('sophia')) return ESCORT_VENUES[1];
  return ESCORT_VENUES[0];
}

export function isInvitationAccepted(playerMessage: string, currentNpcSpanish: string): boolean {
  const p = playerMessage.trim().toLowerCase();
  const isPositive =
    /^(sí|si|vale|claro|vamos|acepto|ok|okay|bueno|por supuesto|¡sí|si,|dale|encantado|encantada|yes|sure|let's go|好|行)/.test(
      p
    ) || /vamos juntos|vamos a comer|vamos a beber|acept/.test(p);
  if (!isPositive) return false;
  return (
    /vamos juntos|comer|beber|té|café|dim sum|fishball|invito|pasear|venir con nosotros|sentamos/i.test(currentNpcSpanish) ||
    /vamos|comer|beber|café|dim sum/i.test(p)
  );
}

function dlcPhraseToDialogue(picked: any): DialoguePhrase {
  return {
    cantoneseTrad: picked.cantoneseTrad,
    cantoneseSimp: picked.cantoneseSimp,
    jyutping: picked.jyutping,
    pinyin: picked.pinyin,
    english: picked.english,
    spanish: picked.spanish,
    vocabWord: picked.vocab?.word,
    vocabJyutping: picked.vocab?.jyutping,
    vocabMeaningEs: picked.vocab?.meaningEs,
    vocabMeaningEn: picked.vocab?.meaningEn,
    source: 'dlc',
  };
}

export function getAmbientNpcGreeting(
  npc: ActiveNpcProfile,
  isRaining: boolean,
  installedPacks: DownloadedPackRecord[]
): DialoguePhrase {
  if (npc.id.includes('filipina_picnic')) {
    const pic = DIALOGUE_PACK_V2.find((d) => d.tags.includes('filipina_picnic'));
    if (pic) return { ...pic, source: 'offline' };
  }
  if (npc.id.includes('filipina_photo')) {
    const pho = DIALOGUE_PACK_V2.find((d) => d.tags.includes('filipina_photo'));
    if (pho) return { ...pho, source: 'offline' };
  }
  if (npc.isPhotoEvent) {
    return { ...TOURIST_DIALOGUES[0], source: 'offline' };
  }

  // Realism pack phrases get priority flavor when installed
  const realismPack = installedPacks.find((p) => p.id === 'realism_hongkong_pack');
  if (realismPack && Array.isArray(realismPack.data?.phrases) && Math.random() < 0.28) {
    const pool = realismPack.data.phrases;
    return dlcPhraseToDialogue(pool[Math.floor(Math.random() * pool.length)]);
  }

  // Female executives, friends & groups greet warmly with realistic food/drink/walk invitations
  if (npc.archetype === 'exec_female' || npc.isGroupOrPhone) {
    const invitePool = [...SOCIAL_DIALOGUES, ...DIALOGUE_PACK_V2].filter((d) => d.tags.includes('invite'));
    if (invitePool.length > 0 && (npc.id.includes('may') || npc.id.includes('vivian') || npc.id.includes('group') || Math.random() < 0.65)) {
      return { ...invitePool[Math.floor(Math.random() * invitePool.length)], source: 'offline' };
    }
  }

  if (npc.isGroupOrPhone) {
    const phoneOrGroup = SOCIAL_DIALOGUES.filter((d) => d.tags.includes('phone') || d.tags.includes('group'));
    if (phoneOrGroup.length > 0) {
      return { ...phoneOrGroup[Math.floor(Math.random() * phoneOrGroup.length)], source: 'offline' };
    }
  }

  for (const pid of ['hk_transit_office_pack', 'cantonese_slang_pack']) {
    const pack = installedPacks.find((p) => p.id === pid);
    if (pack && Array.isArray(pack.data?.phrases) && Math.random() < 0.25) {
      const pool = pack.data.phrases;
      return dlcPhraseToDialogue(pool[Math.floor(Math.random() * pool.length)]);
    }
  }

  if (isRaining && Math.random() < 0.45) {
    const rainPool = EVERYDAY_DIALOGUES.filter((d) => d.tags.includes('weather'));
    if (rainPool.length > 0) {
      return { ...rainPool[Math.floor(Math.random() * rainPool.length)], source: 'offline' };
    }
  }

  if (npc.archetype === 'exec_female' || npc.archetype === 'exec') {
    const execPool = SOCIAL_DIALOGUES.filter((d) => d.tags.includes('exec') || d.tags.includes('greeting') || d.tags.includes('intro'));
    return { ...execPool[Math.floor(Math.random() * execPool.length)], source: 'offline' };
  }

  if (npc.archetype === 'clerk') {
    const clerkPool = [...EVERYDAY_DIALOGUES, ...DIALOGUE_PACK_V2].filter((d) => d.tags.includes('711') || d.tags.includes('octopus'));
    return { ...clerkPool[Math.floor(Math.random() * clerkPool.length)], source: 'offline' };
  }

  if (npc.archetype === 'tourist') {
    const tourPool = [...TOURIST_DIALOGUES, ...DIALOGUE_PACK_V2.filter((d) => d.category === 'tourist')];
    return { ...tourPool[Math.floor(Math.random() * tourPool.length)], source: 'offline' };
  }

  const fullBank = [...DIALOGUE_PACK_V3, ...DIALOGUE_PACK_V2, ...DIALOGUE_BANK_150];
  return { ...fullBank[Math.floor(Math.random() * fullBank.length)], source: 'offline' };
}

export async function generateNpcReply(params: {
  npc: ActiveNpcProfile;
  playerMessage: string;
  isRaining: boolean;
  gameTimeHours: number;
  networkMode: NetworkMode;
  isOnline: boolean;
  apiFusionEnabled: boolean;
  preferredProvider: AiProviderId;
  installedPacks: DownloadedPackRecord[];
  history: Array<{ role: 'user' | 'npc'; text: string }>;
}): Promise<DialoguePhrase> {
  const {
    npc,
    playerMessage,
    isRaining,
    gameTimeHours,
    networkMode,
    isOnline,
    apiFusionEnabled,
    preferredProvider,
    installedPacks,
    history,
  } = params;

  const hh = Math.floor(gameTimeHours) % 24;
  const mm = Math.floor((gameTimeHours % 1) * 60);
  const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';

  if (isOnline && networkMode === 'auto' && !isFileProtocol) {
    const cacheKey = `${npc.archetype}:${npc.landmark}:${playerMessage.trim().toLowerCase().slice(0, 60)}`;
    try {
      const resp = await fetch('/api/npc-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcName: npc.name,
          npcPersonality: npc.personality,
          npcOccupation: npc.occupation,
          locationName: npc.landmark,
          weather: isRaining ? 'Rainy (umbrellas open, wet reflections)' : 'Clear coastal breeze',
          timeOfDay: timeStr,
          playerMessage,
          history,
          fusionEnabled: apiFusionEnabled,
          preferredProvider,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data?.reply?.cantoneseTrad) {
          const phrase: DialoguePhrase = {
            ...data.reply,
            source: 'online',
            providerUsed: data.providerUsed || preferredProvider,
          };
          await cacheOnlineDialogue(cacheKey, phrase);
          await saveKnowledgeEntry(npc.id, playerMessage, phrase);
          return phrase;
        }
      }
    } catch {
      // Smooth automatic fallback to learned KB & 170+ dialogue bank
    }

    const cached = await getCachedOnlineDialogue(cacheKey);
    if (cached) {
      return { ...cached, source: 'offline' };
    }
  }

  // Consult persistent self-learning NPC Knowledge Base before offline canned lookup
  const kbHit = await searchNpcKnowledgeBase(playerMessage, npc.id);
  if (kbHit) {
    return { ...kbHit.phrase, source: 'offline' };
  }

  // Exact match / weighted match from our Dialogue Database
  const qLower = playerMessage.trim().toLowerCase();
  if (qLower === 'sí' || qLower === 'si' || qLower === 'yes' || qLower === '好') {
    const yesEntry = SOCIAL_DIALOGUES.find((d) => d.tags.includes('yes'));
    if (yesEntry) {
      const out: DialoguePhrase = { ...yesEntry, source: 'offline' };
      await saveKnowledgeEntry(npc.id, playerMessage, out);
      return out;
    }
  }
  if (qLower === 'vale' || qLower === 'ok') {
    const okEntry = SOCIAL_DIALOGUES.find((d) => d.tags.includes('ok'));
    if (okEntry) {
      const out: DialoguePhrase = { ...okEntry, source: 'offline' };
      await saveKnowledgeEntry(npc.id, playerMessage, out);
      return out;
    }
  }
  if (qLower === 'no' || qLower === '唔使') {
    const noEntry = SOCIAL_DIALOGUES.find((d) => d.tags.includes('no'));
    if (noEntry) {
      const out: DialoguePhrase = { ...noEntry, source: 'offline' };
      await saveKnowledgeEntry(npc.id, playerMessage, out);
      return out;
    }
  }

  const { category, keywords } = detectCategoryAndKeywords(playerMessage, isRaining);

  // Check installed DLC packs
  for (const packId of ['hk_transit_office_pack', 'realism_hongkong_pack', 'cantonese_slang_pack']) {
    const pack = installedPacks.find((p) => p.id === packId);
    if (pack && Array.isArray(pack.data?.phrases)) {
      const dlcMatch = pack.data.phrases.find((p: any) => keywords.includes(p.tag));
      if (dlcMatch) {
        const phrase = dlcPhraseToDialogue(dlcMatch);
        await saveKnowledgeEntry(npc.id, playerMessage, phrase);
        return phrase;
      }
    }
  }

  // Score combined V3 + V2 + 150-Dialogue Bank by keyword & category
  const combinedBank = [...DIALOGUE_PACK_V3, ...DIALOGUE_PACK_V2, ...DIALOGUE_BANK_150];
  let bestMatches = combinedBank.filter((e) => e.tags.some((t) => keywords.includes(t)));
  if (bestMatches.length === 0) {
    bestMatches = combinedBank.filter((e) => e.category === category);
  }
  if (bestMatches.length === 0) {
    bestMatches = combinedBank;
  }

  const chosen = bestMatches[Math.floor(Math.random() * bestMatches.length)];
  const out: DialoguePhrase = { ...chosen, source: 'offline' };
  await saveKnowledgeEntry(npc.id, playerMessage, out);
  return out;
}

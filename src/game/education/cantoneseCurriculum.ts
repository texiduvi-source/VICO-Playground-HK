import { CefrLevel, TaxiDestinationOption, VocabEntry } from '../types';

export interface CefrStageSpec {
  level: CefrLevel;
  titleEs: string;
  titleEn: string;
  titleZh: string;
  minXp: number;
  maxXp: number;
  focusEs: string;
  coreVocab: Array<{ word: string; jyutping: string; meaningEs: string; meaningEn: string; toneTag: number }>;
}

export const CEFR_CURRICULUM: CefrStageSpec[] = [
  {
    level: 'A1',
    titleEs: 'Superviviente A1',
    titleEn: 'A1 Survivor',
    titleZh: 'A1 生存入門',
    minXp: 0,
    maxXp: 200,
    focusEs: 'Saludos esenciales, agradecer con 唔該/多謝, tarjeta Octopus, agua y pedir platos básicos.',
    coreVocab: [
      { word: '唔該', jyutping: 'm4 goi1', meaningEs: 'Por favor / Gracias (servicio)', meaningEn: 'Please / Thank you', toneTag: 1 },
      { word: '多謝', jyutping: 'do1 ze6', meaningEs: 'Muchas gracias (regalo)', meaningEn: 'Thank you (gift)', toneTag: 6 },
      { word: '八達通', jyutping: 'baat3 daat6 tung1', meaningEs: 'Tarjeta Octopus', meaningEn: 'Octopus Card', toneTag: 1 },
      { word: '蝦餃', jyutping: 'haa1 gaau2', meaningEs: 'Har Gow (gamba)', meaningEn: 'Shrimp Dumpling', toneTag: 2 },
    ],
  },
  {
    level: 'A2',
    titleEs: 'Viajero A2',
    titleEn: 'A2 Explorer',
    titleZh: 'A2 旅遊街坊',
    minXp: 200,
    maxXp: 480,
    focusEs: 'Direcciones en Tsim Sha Tsui, autobús KMB, taxis por calles reales y cruzar en Star Ferry.',
    coreVocab: [
      { word: '天星小輪', jyutping: 'tin1 sing1 siu2 leon4', meaningEs: 'Star Ferry', meaningEn: 'Star Ferry', toneTag: 4 },
      { word: '巴士站', jyutping: 'baa1 si2 zaam6', meaningEs: 'Parada de autobús', meaningEn: 'Bus stop', toneTag: 6 },
      { word: '的士', jyutping: 'dik1 si2', meaningEs: 'Taxi de Hong Kong', meaningEn: 'HK Taxi', toneTag: 2 },
      { word: '幾多錢', jyutping: 'gei2 do1 cin2', meaningEs: '¿Cuánto cuesta?', meaningEn: 'How much is it?', toneTag: 2 },
    ],
  },
  {
    level: 'B1',
    titleEs: 'Local B1',
    titleEn: 'B1 Local',
    titleZh: 'B1 本地通',
    minXp: 480,
    maxXp: 850,
    focusEs: 'Charla fluida caminando en citas, cultura Cha Chaan Teng, negociación y pares tonales 1–6.',
    coreVocab: [
      { word: '凍檸茶', jyutping: 'dung3 ning4 caa4', meaningEs: 'Té helado con limón', meaningEn: 'Iced Lemon Tea', toneTag: 4 },
      { word: '埋單', jyutping: 'maai4 daan1', meaningEs: 'La cuenta, por favor', meaningEn: 'Check, please', toneTag: 1 },
      { word: '絲襪奶茶', jyutping: 'si1 mat6 naai5 caa4', meaningEs: 'Té con leche estilo HK', meaningEn: 'HK Milk Tea', toneTag: 5 },
      { word: '行街', jyutping: 'haang4 gaai1', meaningEs: 'Pasear por las tiendas', meaningEn: 'Stroll & shop', toneTag: 4 },
    ],
  },
  {
    level: 'B2',
    titleEs: 'Maestro B2',
    titleEn: 'B2 Master',
    titleZh: 'B2 廣東話達人',
    minXp: 850,
    maxXp: 1500,
    focusEs: 'Expresiones idiomáticas de Hong Kong, arquitectura, museos, finanzas en Central y dominio tonal.',
    coreVocab: [
      { word: '藝術館', jyutping: 'ngai6 seot6 gun2', meaningEs: 'Museo de Arte (HKMoA)', meaningEn: 'Museum of Art', toneTag: 2 },
      { word: '摩天輪', jyutping: 'mo1 tin1 leon4', meaningEs: 'Noria de Central', meaningEn: 'Observation Wheel', toneTag: 4 },
      { word: '維多利亞港', jyutping: 'wai4 do1 lei6 aa3 gong2', meaningEs: 'Puerto Victoria', meaningEn: 'Victoria Harbour', toneTag: 2 },
      { word: '好犀利', jyutping: 'hou2 sai1 lei6', meaningEs: '¡Impresionante!', meaningEn: 'Awesome / Impressive!', toneTag: 6 },
    ],
  },
];

export function getCefrProgress(xp: number): {
  current: CefrStageSpec;
  next: CefrStageSpec | null;
  progressPct: number;
} {
  let idx = 0;
  for (let i = 0; i < CEFR_CURRICULUM.length; i++) {
    if (xp >= CEFR_CURRICULUM[i].minXp) idx = i;
  }
  const current = CEFR_CURRICULUM[idx];
  const next = CEFR_CURRICULUM[idx + 1] || null;
  const span = Math.max(1, current.maxXp - current.minXp);
  const pct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPct: pct };
}

/**
 * SM-2-lite Spaced Repetition Scheduler for Cantonese Vocabulary
 */
const SRS_INTERVALS_MS = [
  60 * 1000,           // Box 0: 1 minute (missed / brand new)
  10 * 60 * 1000,      // Box 1: 10 minutes
  6 * 60 * 60 * 1000,  // Box 2: 6 hours
  24 * 60 * 60 * 1000, // Box 3: 1 day
  3 * 24 * 3600 * 1000,// Box 4: 3 days
  7 * 24 * 3600 * 1000 // Box 5: 7 days (mastered)
];

export function scheduleVocabReview(entry: VocabEntry, remembered: boolean): VocabEntry {
  const prevBox = entry.srsBox ?? 0;
  const prevEase = entry.ease ?? 2.5;
  const nextBox = remembered ? Math.min(SRS_INTERVALS_MS.length - 1, prevBox + 1) : 0;
  const nextEase = remembered
    ? Math.min(3.0, Number((prevEase + 0.1).toFixed(2)))
    : Math.max(1.3, Number((prevEase - 0.25).toFixed(2)));
  const interval = SRS_INTERVALS_MS[nextBox] * (remembered ? Math.max(0.85, nextEase / 2.5) : 1);
  return {
    ...entry,
    srsBox: nextBox,
    ease: nextEase,
    nextReviewAt: Date.now() + Math.round(interval),
    failCount: (entry.failCount ?? 0) + (remembered ? 0 : 1),
    correctCount: (entry.correctCount ?? 0) + (remembered ? 1 : 0),
  };
}

export function isVocabDue(entry: VocabEntry, now = Date.now()): boolean {
  return !entry.nextReviewAt || entry.nextReviewAt <= now;
}

export interface ToneMinimalPairItem {
  id: string;
  syllableGroup: string;
  toneNumber: 1 | 2 | 3 | 4 | 5 | 6;
  toneNameEs: string;
  contour: string;
  char: string;
  jyutping: string;
  meaningEs: string;
  meaningEn: string;
  examplePhraseZh: string;
  exampleJyutping: string;
}

export const CANTONESE_TONE_PAIRS: ToneMinimalPairItem[] = [
  {
    id: 't_si_1',
    syllableGroup: 'si',
    toneNumber: 1,
    toneNameEs: 'Tono 1 · Alto Plano (55)',
    contour: 'ˉ 55',
    char: '詩',
    jyutping: 'si1',
    meaningEs: 'Poema / Poesía',
    meaningEn: 'Poem',
    examplePhraseZh: '寫一首詩',
    exampleJyutping: 'se2 jat1 sau2 si1',
  },
  {
    id: 't_si_2',
    syllableGroup: 'si',
    toneNumber: 2,
    toneNameEs: 'Tono 2 · Alto Ascendente (25)',
    contour: 'ˊ 25',
    char: '史',
    jyutping: 'si2',
    meaningEs: 'Historia',
    meaningEn: 'History',
    examplePhraseZh: '香港歷史',
    exampleJyutping: 'hoeng1 gong2 lik6 si2',
  },
  {
    id: 't_si_3',
    syllableGroup: 'si',
    toneNumber: 3,
    toneNameEs: 'Tono 3 · Medio Plano (33)',
    contour: '˗ 33',
    char: '試',
    jyutping: 'si3',
    meaningEs: 'Probar / Intentar',
    meaningEn: 'Try / Test',
    examplePhraseZh: '試吓呢個',
    exampleJyutping: 'si3 haa5 ni1 go3',
  },
  {
    id: 't_si_4',
    syllableGroup: 'si',
    toneNumber: 4,
    toneNameEs: 'Tono 4 · Bajo Descendente (21)',
    contour: 'ˎ 21',
    char: '時',
    jyutping: 'si4',
    meaningEs: 'Tiempo / Hora',
    meaningEn: 'Time / Hour',
    examplePhraseZh: '準時到達',
    exampleJyutping: 'zeon2 si4 dou3 daat6',
  },
  {
    id: 't_si_5',
    syllableGroup: 'si',
    toneNumber: 5,
    toneNameEs: 'Tono 5 · Bajo Ascendente (23)',
    contour: 'ˏ 23',
    char: '市',
    jyutping: 'si5',
    meaningEs: 'Mercado / Ciudad',
    meaningEn: 'Market / City',
    examplePhraseZh: '去街市買菜',
    exampleJyutping: 'heoi3 gaai1 si5 maai5 coi3',
  },
  {
    id: 't_si_6',
    syllableGroup: 'si',
    toneNumber: 6,
    toneNameEs: 'Tono 6 · Bajo Plano (22)',
    contour: 'ˍ 22',
    char: '事',
    jyutping: 'si6',
    meaningEs: 'Asunto / Trabajo',
    meaningEn: 'Matter / Affair',
    examplePhraseZh: '唔緊要，小事',
    exampleJyutping: 'm4 gan2 jiu3, siu2 si6',
  },
  {
    id: 't_fu_1',
    syllableGroup: 'fu',
    toneNumber: 1,
    toneNameEs: 'Tono 1 · Alto Plano (55)',
    contour: 'ˉ 55',
    char: '夫',
    jyutping: 'fu1',
    meaningEs: 'Kung Fu / Esfuerzo',
    meaningEn: 'Kung Fu / Master',
    examplePhraseZh: '李小龍功夫',
    exampleJyutping: 'lei5 siu2 lung4 gung1 fu1',
  },
  {
    id: 't_fu_2',
    syllableGroup: 'fu',
    toneNumber: 2,
    toneNameEs: 'Tono 2 · Alto Ascendente (25)',
    contour: 'ˊ 25',
    char: '苦',
    jyutping: 'fu2',
    meaningEs: 'Amargo / Café fuerte',
    meaningEn: 'Bitter',
    examplePhraseZh: '呢杯咖啡少少苦',
    exampleJyutping: 'ni1 bui1 gaa3 fe1 siu2 siu2 fu2',
  },
  {
    id: 't_fu_3',
    syllableGroup: 'fu',
    toneNumber: 3,
    toneNameEs: 'Tono 3 · Medio Plano (33)',
    contour: '˗ 33',
    char: '褲',
    jyutping: 'fu3',
    meaningEs: 'Pantalones',
    meaningEn: 'Trousers / Pants',
    examplePhraseZh: '買條新褲',
    exampleJyutping: 'maai5 tiu4 san1 fu3',
  },
  {
    id: 't_fan_1',
    syllableGroup: 'fan',
    toneNumber: 1,
    toneNameEs: 'Tono 1 · Alto Plano (55)',
    contour: 'ˉ 55',
    char: '分',
    jyutping: 'fan1',
    meaningEs: 'Minuto / Dividir',
    meaningEn: 'Minute / Point',
    examplePhraseZh: '等五分鐘',
    exampleJyutping: 'dang2 ng5 fan1 zung1',
  },
  {
    id: 't_fan_3',
    syllableGroup: 'fan',
    toneNumber: 3,
    toneNameEs: 'Tono 3 · Medio Plano (33)',
    contour: '˗ 33',
    char: '訓',
    jyutping: 'fan3',
    meaningEs: 'Dormir / Descansar',
    meaningEn: 'Sleep',
    examplePhraseZh: '返酒店訓覺',
    exampleJyutping: 'faan1 zau2 dim3 fan3 gaau3',
  },
  {
    id: 't_fan_6',
    syllableGroup: 'fan',
    toneNumber: 6,
    toneNameEs: 'Tono 6 · Bajo Plano (22)',
    contour: 'ˍ 22',
    char: '份',
    jyutping: 'fan6',
    meaningEs: 'Porción / Ración',
    meaningEn: 'Portion / Share',
    examplePhraseZh: '要一份點心',
    exampleJyutping: 'jiu3 jat1 fan6 dim2 sam1',
  },
];

export function evaluateToneSpeech(spokenText: string, target: ToneMinimalPairItem): {
  matched: boolean;
  score: number;
  feedbackEs: string;
} {
  const clean = spokenText.trim().toLowerCase();
  if (!clean) {
    return { matched: false, score: 0, feedbackEs: 'No se escuchó voz. Mantén pulsado el micrófono al hablar.' };
  }
  const hasChar = clean.includes(target.char);
  const baseSyllable = target.jyutping.replace(/[0-9]/g, '');
  const hasJyutpingExact = clean.includes(target.jyutping);
  const hasSyllable = clean.includes(baseSyllable);
  const hasExample = target.examplePhraseZh.split('').some((ch) => clean.includes(ch));

  if (hasChar || hasJyutpingExact) {
    return {
      matched: true,
      score: 100,
      feedbackEs: `¡Excelente! Reconocido "${target.char}" (${target.jyutping}) con ${target.toneNameEs}.`,
    };
  }
  if (hasExample || hasSyllable) {
    return {
      matched: true,
      score: 78,
      feedbackEs: `Buena pronunciación de "${baseSyllable}". Ajusta el contorno ${target.contour} para clavarlo.`,
    };
  }
  return {
    matched: false,
    score: 35,
    feedbackEs: `Detectado "${spokenText}". Intenta pronunciar "${target.char}" (${target.jyutping}) · ${target.toneNameEs}.`,
  };
}

export interface StoryStepSpec {
  id: string;
  titleEs: string;
  titleEn: string;
  titleZh: string;
  cantoneseTarget: string;
  jyutpingTarget: string;
  hintEs: string;
  xpReward: number;
  teleportTarget: { x: number; y: number; z: number; yaw: number };
}

export interface StoryChapterSpec {
  id: string;
  number: number;
  titleEs: string;
  titleEn: string;
  titleZh: string;
  subtitleEs: string;
  steps: StoryStepSpec[];
}

export const STORY_CHAPTERS: StoryChapterSpec[] = [
  {
    id: 'ch_1_kowloon',
    number: 1,
    titleEs: 'Capítulo 1: Tu Primer Día en Kowloon',
    titleEn: 'Chapter 1: First Day in Kowloon',
    titleZh: '第一章：九龍初體驗',
    subtitleEs: 'Aterriza en Tsim Sha Tsui, recarga tu Octopus, pide Dim Sum real en 3D y toma el Star Ferry.',
    steps: [
      {
        id: 'st_1_octopus',
        titleEs: '1. Consigue o recarga tu Octopus en 7-Eleven',
        titleEn: '1. Top up Octopus at 7-Eleven',
        titleZh: '1. 喺七仔增值八達通',
        cantoneseTarget: '唔該，八達通增值。',
        jyutpingTarget: 'm4 goi1, baat3 daat6 tung1 zang1 zik6',
        hintEs: 'Ve al 7-Eleven de Peking/Nathan Rd y recarga tu tarjeta Octopus.',
        xpReward: 75,
        teleportTarget: { x: -16, y: 0, z: -22, yaw: 0 },
      },
      {
        id: 'st_1_dimsum',
        titleEs: '2. Pide un Dim Sum en el Restaurante de Calle',
        titleEn: '2. Order 3D Dim Sum at Street Restaurant',
        titleZh: '2. 喺九龍茶樓叫一籠蝦餃',
        cantoneseTarget: '唔該，要一籠蝦餃同凍檸茶！',
        jyutpingTarget: 'm4 goi1, jiu3 jat1 lung4 haa1 gaau2 tung4 dung3 ning4 caa4',
        hintEs: 'Entra al restaurante 九龍茶樓 (Canton/Peking Rd) y haz clic directo en un plato 3D de la mesa.',
        xpReward: 95,
        teleportTarget: { x: -64, y: 0, z: -28, yaw: 0 },
      },
      {
        id: 'st_1_clock_ferry',
        titleEs: '3. Camina de la Torre del Reloj al Star Ferry',
        titleEn: '3. Walk Clock Tower to Star Ferry Pier',
        titleZh: '3. 由鐘樓行去天星碼頭搭船',
        cantoneseTarget: '請問天星碼頭點行呀？',
        jyutpingTarget: 'cing2 man6 tin1 sing1 maa5 tau4 dim2 haang4 aa3',
        hintEs: 'Recorre el extremo Oeste frente a la Torre del Reloj, entra al pasillo del Star Ferry y cruza la bahía.',
        xpReward: 110,
        teleportTarget: { x: -120, y: 0, z: 32, yaw: Math.PI },
      },
    ],
  },
  {
    id: 'ch_2_harbour_culture',
    number: 2,
    titleEs: 'Capítulo 2: Arte, K11 MUSEA y Central',
    titleEn: 'Chapter 2: Art, K11 MUSEA & Central',
    titleZh: '第二章：文化藝術與中環海濱',
    subtitleEs: 'Visita el Cultural Centre, el Museo de Arte HKMoA, las escaleras de K11 MUSEA y la Noria de Central.',
    steps: [
      {
        id: 'st_2_hkcc_hkmoa',
        titleEs: '1. Explora el Cultural Centre y HKMoA en el Paseo',
        titleEn: '1. Visit Cultural Centre & HKMoA',
        titleZh: '1. 參觀香港文化中心同藝術館',
        cantoneseTarget: '藝術館好靚，影張相先！',
        jyutpingTarget: 'ngai6 seot6 gun2 hou2 leng3, jing2 zoeng1 soeng2 sin1',
        hintEs: 'Pasea por el tramo centro-oeste frente al Cultural Centre y el HKMoA.',
        xpReward: 90,
        teleportTarget: { x: -24, y: 0, z: 26, yaw: Math.PI },
      },
      {
        id: 'st_2_k11_bruce',
        titleEs: '2. Sube por las escaleras mecánicas de K11 MUSEA y saluda a Bruce Lee',
        titleEn: '2. Ride K11 MUSEA Escalator & visit Bruce Lee',
        titleZh: '2. 逛 K11 MUSEA 再去星光大道李小龍像',
        cantoneseTarget: '李小龍好犀利！去飲杯咖啡。',
        jyutpingTarget: 'lei5 siu2 lung4 hou2 sai1 lei6! heoi3 jam2 bui1 gaa3 fe1',
        hintEs: 'Sube por las escaleras mecánicas del mall K11 MUSEA y luego sal hacia Starbucks y Bruce Lee al Este.',
        xpReward: 110,
        teleportTarget: { x: 86, y: 0, z: 28, yaw: Math.PI },
      },
      {
        id: 'st_2_central_wheel',
        titleEs: '3. Cruza a Central Waterfront (Noria y Carrusel AIA)',
        titleEn: '3. Cross to Central AIA Vitality Park & Wheel',
        titleZh: '3. 過海去中環摩天輪同旋轉木馬',
        cantoneseTarget: '中環摩天輪好浪漫！',
        jyutpingTarget: 'zung1 waan4 mo1 tin1 leon4 hou2 long6 maan6',
        hintEs: 'Llega a Hong Kong Island y visita Central Pier 7, el tiovivo y la Gran Noria.',
        xpReward: 130,
        teleportTarget: { x: 4, y: 0, z: 168, yaw: 0 },
      },
    ],
  },
  {
    id: 'ch_3_local_life',
    number: 3,
    titleEs: 'Capítulo 3: Vida Local, Autobús KMB y Taxis',
    titleEn: 'Chapter 3: Local Life, KMB Bus & Taxis',
    titleZh: '第三章：九巴、的士與夜生活',
    subtitleEs: 'Toma un taxi por las calles de TST, súbete a un autobús KMB y domina los 6 tonos.',
    steps: [
      {
        id: 'st_3_taxi_ride',
        titleEs: '1. Pide un Taxi Rojo HK y elige destino de calle',
        titleEn: '1. Take a Red HK Taxi to a street destination',
        titleZh: '1. 搭香港紅的去指定街道',
        cantoneseTarget: '唔該，去彌敦道同北京道交界。',
        jyutpingTarget: 'm4 goi1, heoi3 nei4 deon1 dou6 tung4 bak1 ging1 dou6 gaau1 gaai3',
        hintEs: 'Súbete a un taxi libre (con luz verde 空車) y selecciona destino en el mapa de calles.',
        xpReward: 120,
        teleportTarget: { x: -6, y: 0, z: 11, yaw: 0 },
      },
      {
        id: 'st_3_tone_practice',
        titleEs: '2. Completa 3 ejercicios en el Entrenador de Tonos (1–6)',
        titleEn: '2. Complete 3 exercises in Tone Trainer (1–6)',
        titleZh: '2. 完成三個廣東話六聲練習',
        cantoneseTarget: '詩史試時市事！',
        jyutpingTarget: 'si1 si2 si3 si4 si5 si6',
        hintEs: 'Abre Misiones -> Entrenador de Tonos (1–6) y practica los pares mínimos.',
        xpReward: 140,
        teleportTarget: { x: 0, y: 0, z: 24, yaw: Math.PI },
      },
    ],
  },
];

export const DIM_SUM_MENU: Array<{
  key: string;
  nameZh: string;
  jyutping: string;
  nameEs: string;
  nameEn: string;
  priceHkd: number;
  color: string;
  orderPhraseZh: string;
  orderPhraseJyutping: string;
}> = [
  {
    key: 'hargow',
    nameZh: '晶瑩蝦餃',
    jyutping: 'zing1 jing4 haa1 gaau2',
    nameEs: 'Har Gow (Empanadillas de Gamba)',
    nameEn: 'Har Gow (Shrimp Dumplings)',
    priceHkd: 42,
    color: '#fecdd3',
    orderPhraseZh: '唔該，要一籠蝦餃！',
    orderPhraseJyutping: 'm4 goi1, jiu3 jat1 lung4 haa1 gaau2!',
  },
  {
    key: 'siumai',
    nameZh: '蟹籽燒賣',
    jyutping: 'haai5 zi2 siu1 maai2',
    nameEs: 'Siu Mai (Cerdo y Cangrejo)',
    nameEn: 'Siu Mai (Pork & Roe Dumplings)',
    priceHkd: 38,
    color: '#fde047',
    orderPhraseZh: '唔該，嚟一籠燒賣！',
    orderPhraseJyutping: 'm4 goi1, lai4 jat1 lung4 siu1 maai2!',
  },
  {
    key: 'charsiubao',
    nameZh: '蜜汁叉燒包',
    jyutping: 'mat6 zap1 caa1 siu1 baau1',
    nameEs: 'Char Siu Bao (Bollo de Cerdo Asado)',
    nameEn: 'Char Siu Bao (BBQ Pork Buns)',
    priceHkd: 34,
    color: '#fef3c7',
    orderPhraseZh: '唔該，要三個叉燒包！',
    orderPhraseJyutping: 'm4 goi1, jiu3 saam1 go3 caa1 siu1 baau1!',
  },
  {
    key: 'eggtart',
    nameZh: '酥皮蛋撻',
    jyutping: 'sou1 pei4 daan6 taat1',
    nameEs: 'Daan Tat (Tartaleta de Huevo HK)',
    nameEn: 'HK Puff Pastry Egg Tarts',
    priceHkd: 24,
    color: '#f59e0b',
    orderPhraseZh: '唔該，兩個熱辣辣蛋撻！',
    orderPhraseJyutping: 'm4 goi1, loeng5 go3 jit6 laat6 laat6 daan6 taat1!',
  },
  {
    key: 'milktea',
    nameZh: '絲襪奶茶',
    jyutping: 'si1 mat6 naai5 caa4',
    nameEs: 'Té con Leche de Seda HK',
    nameEn: 'HK Silk-Stocking Milk Tea',
    priceHkd: 26,
    color: '#d97706',
    orderPhraseZh: '唔該，一杯熱絲襪奶茶！',
    orderPhraseJyutping: 'm4 goi1, jat1 bui1 jit6 si1 mat6 naai5 caa4!',
  },
  {
    key: 'lemontea',
    nameZh: '凍檸茶',
    jyutping: 'dung3 ning4 caa4',
    nameEs: 'Té Helado con Limón (Dung Ning Cha)',
    nameEn: 'Iced Lemon Tea',
    priceHkd: 24,
    color: '#eab308',
    orderPhraseZh: '唔該，一杯凍檸茶少甜！',
    orderPhraseJyutping: 'm4 goi1, jat1 bui1 dung3 ning4 caa4 siu2 tim4!',
  },
  {
    key: 'roastgoose',
    nameZh: '脆皮燒鵝飯',
    jyutping: 'ceoi3 pei4 siu1 ngo4 faan6',
    nameEs: 'Ganso Asado Crujiente HK (Siu Ngo)',
    nameEn: 'Crispy Roast Goose Rice',
    priceHkd: 72,
    color: '#b45309',
    orderPhraseZh: '唔該，一碟脆皮燒鵝飯！',
    orderPhraseJyutping: 'm4 goi1, jat1 dip6 ceoi3 pei4 siu1 ngo4 faan6!',
  },
  {
    key: 'wonton',
    nameZh: '鮮蝦雲吞麵',
    jyutping: 'sin1 haa1 wan4 tan1 min6',
    nameEs: 'Fideos Wonton de Gamba',
    nameEn: 'Shrimp Wonton Noodle Soup',
    priceHkd: 48,
    color: '#fef08a',
    orderPhraseZh: '唔該，一碗鮮蝦雲吞麵！',
    orderPhraseJyutping: 'm4 goi1, jat1 wun2 sin1 haa1 wan4 tan1 min6!',
  },
  {
    key: 'pineapplebun',
    nameZh: '鮮油菠蘿包',
    jyutping: 'sin1 jau4 bo1 lo4 baau1',
    nameEs: 'Bollo Piña con Mantequilla (Bo Lo Yau)',
    nameEn: 'Pineapple Bun with Butter',
    priceHkd: 18,
    color: '#f59e0b',
    orderPhraseZh: '唔該，一個熱菠蘿油！',
    orderPhraseJyutping: 'm4 goi1, jat1 go3 jit6 bo1 lo4 jau4!',
  },
];

export const TAXI_DESTINATIONS: TaxiDestinationOption[] = [
  {
    id: 'taxi_star_ferry',
    nameEs: 'Star Ferry Pier & Terminal de Buses',
    nameEn: 'Star Ferry Pier & Bus Terminus',
    nameZh: '天星碼頭巴士總站',
    streetLabel: 'Salisbury Rd West (TST Pier)',
    fareHkd: 29,
    x: -116,
    y: 0,
    z: 10,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_clock_hkcc',
    nameEs: 'Torre del Reloj y Cultural Centre',
    nameEn: 'TST Clock Tower & Cultural Centre',
    nameZh: '尖沙咀鐘樓 · 文化中心',
    streetLabel: 'Salisbury Rd (Frente HKCC)',
    fareHkd: 29,
    x: -74,
    y: 0,
    z: 10,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_hkmoa_k11',
    nameEs: 'HKMoA & K11 MUSEA (Victoria Dockside)',
    nameEn: 'HK Museum of Art & K11 MUSEA',
    nameZh: '香港藝術館 · K11 MUSEA',
    streetLabel: 'Salisbury Rd Center (Dockside)',
    fareHkd: 32,
    x: 24,
    y: 0,
    z: 10,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_bruce_starbucks',
    nameEs: 'Avenue of Stars, Bruce Lee & Starbucks',
    nameEn: 'Avenue of Stars, Bruce Lee & Starbucks',
    nameZh: '星光大道 · 李小龍像 · 星巴克',
    streetLabel: 'Salisbury Rd East Promenade',
    fareHkd: 35,
    x: 84,
    y: 0,
    z: 10,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_nathan_peking',
    nameEs: 'Cruce Nathan Rd & Peking Rd (7-Eleven / MTR)',
    nameEn: 'Nathan Rd & Peking Rd (TST MTR A1)',
    nameZh: '彌敦道 · 北京道交界',
    streetLabel: 'Nathan Road / Peking Road',
    fareHkd: 29,
    x: 0,
    y: 0,
    z: -36,
    yaw: 0,
  },
  {
    id: 'taxi_canton_dimsum',
    nameEs: 'Canton Rd & Restaurante 九龍茶樓 Dim Sum',
    nameEn: 'Canton Rd & Kowloon Dim Sum Palace',
    nameZh: '廣東道 · 九龍茶樓',
    streetLabel: 'Canton Road / Peking Road',
    fareHkd: 34,
    x: -66,
    y: 0,
    z: -36,
    yaw: -Math.PI / 2,
  },
  {
    id: 'taxi_chatham_cafe',
    nameEs: 'Chatham Rd South & Cha Chaan Teng Victoria',
    nameEn: 'Chatham Rd South & Victoria Cha Chaan Teng',
    nameZh: '漆咸道南 · 維港冰室',
    streetLabel: 'Chatham Road South / Mody Road',
    fareHkd: 36,
    x: 74,
    y: 0,
    z: -36,
    yaw: Math.PI / 2,
  },
  {
    id: 'taxi_central_wheel',
    nameEs: 'Hong Kong Island · Noria Central & Pier 7',
    nameEn: 'HK Island · Observation Wheel & Pier 7',
    nameZh: '中環摩天輪 · 7號碼頭',
    streetLabel: 'Man Kwong St (Cross-Harbour Tunnel)',
    fareHkd: 98,
    x: -14,
    y: 0,
    z: 162,
    yaw: 0,
  },
];

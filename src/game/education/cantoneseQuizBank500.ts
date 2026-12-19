import { QuizTriggerKind } from '../types';

export interface CantoneseQuizOptionSeed {
  zh: string;
  jyutping: string;
  en: string;
  es: string;
}

export interface CantoneseQuizQuestion {
  id: string;
  kind: QuizTriggerKind;
  speakerRole: string;
  questionZh: string;
  questionJyutping: string;
  questionEn: string;
  questionEs: string;
  correct: CantoneseQuizOptionSeed;
  wrong: CantoneseQuizOptionSeed[];
}

export interface ShuffledQuizOption extends CantoneseQuizOptionSeed {
  isCorrect: boolean;
}

export interface ShuffledQuizRound {
  id: string;
  kind: QuizTriggerKind;
  speakerName: string;
  venueName: string;
  questionZh: string;
  questionJyutping: string;
  questionEn: string;
  questionEs: string;
  options: ShuffledQuizOption[];
}

interface SeatCountSpec {
  n: number;
  zh: string;
  jyut: string;
  en: string;
  es: string;
}

const SEAT_COUNTS: SeatCountSpec[] = [
  { n: 1, zh: '一', jyut: 'jat1', en: '1', es: '1' },
  { n: 2, zh: '兩', jyut: 'loeng5', en: '2', es: '2' },
  { n: 3, zh: '三', jyut: 'saam1', en: '3', es: '3' },
  { n: 4, zh: '四', jyut: 'sei3', en: '4', es: '4' },
  { n: 5, zh: '五', jyut: 'ng5', en: '5', es: '5' },
  { n: 6, zh: '六', jyut: 'luk6', en: '6', es: '6' },
  { n: 7, zh: '七', jyut: 'cat1', en: '7', es: '7' },
  { n: 8, zh: '八', jyut: 'baat3', en: '8', es: '8' },
];

function buildRestaurantSeatingQuestions(): CantoneseQuizQuestion[] {
  const list: CantoneseQuizQuestion[] = [];

  // 1-24: Waitresses asking how many people ("請問幾位呀？") for 1..8 people across 3 styles -> 24 questions
  const guestPromptStyles = [
    {
      qZh: '歡迎光臨！請問幾位呀？',
      qJyut: 'fun1 jing4 gwong1 lam4! cing2 man6 gei2 wai2 aa3?',
      qEn: 'Welcome! How many people in your party?',
      qEs: '¡Bienvenido! ¿Cuántas personas son?',
      ansPrefixZh: '唔該，',
      ansPrefixJyut: 'm4 goi1, ',
      ansSuffixZh: '位呀。',
      ansSuffixJyut: 'wai2 aa3.',
      enLabel: (n: number) => `Excuse me, table for ${n} please.`,
      esLabel: (n: number) => `Por favor, mesa para ${n}.`,
    },
    {
      qZh: '小姐／先生，裡面請！你哋一共幾多位？',
      qJyut: 'siu2 ze2 / sin1 saang1, leoi5 min6 cing2! nei5 dei6 jat1 gung6 gei2 do1 wai2?',
      qEn: 'Come on inside! How many guests altogether?',
      qEs: '¡Pase adelante! ¿Cuántos son en total?',
      ansPrefixZh: '我哋一共',
      ansPrefixJyut: 'ngo5 dei6 jat1 gung6 ',
      ansSuffixZh: '位。',
      ansSuffixJyut: 'wai2.',
      enLabel: (n: number) => `We are ${n} people altogether.`,
      esLabel: (n: number) => `Somos ${n} en total.`,
    },
    {
      qZh: '你好，要唔要搭檯定等檯？請問幾位？',
      qJyut: 'nei5 hou2, jiu3 m4 jiu3 daap3 toi2 ding6 dang2 toi2? cing2 man6 gei2 wai2?',
      qEn: 'Hello, sharing a table or waiting? How many people?',
      qEs: 'Hola, ¿comparten mesa o esperan? ¿Cuántas personas?',
      ansPrefixZh: '得',
      ansPrefixJyut: 'dak1 ',
      ansSuffixZh: '位，唔使搭檯喇。',
      ansSuffixJyut: 'wai2, m4 sai2 daap3 toi2 laa3.',
      enLabel: (n: number) => `Just ${n} of us, no need to share a table.`,
      esLabel: (n: number) => `Solo ${n}, no hace falta compartir mesa.`,
    },
  ];

  let idx = 1;
  for (const style of guestPromptStyles) {
    for (const sc of SEAT_COUNTS) {
      const targetNum = sc.n;
      const others = SEAT_COUNTS.filter((o) => o.n !== targetNum).slice(0, 2);
      const wrong: CantoneseQuizOptionSeed[] = [
        {
          zh: `${style.ansPrefixZh}${others[0].zh}${style.ansSuffixZh} (要減半價？)`,
          jyutping: `${style.ansPrefixJyut}${others[0].jyut} ${style.ansSuffixJyut}`,
          en: `Half price for ${others[0].n}? (Not answering the headcount)`,
          es: `¿Mitad de precio para ${others[0].n}? (No responde cuántas personas)`,
        },
        {
          zh: '麻煩幫我截的士去機場。',
          jyutping: 'maa4 faan4 bong1 ngo5 zit6 dik1 si2 heoi3 gei1 coeng4.',
          en: 'Please hail a taxi to the airport for me.',
          es: 'Por favor llámeme un taxi al aeropuerto.',
        },
        {
          zh: '呢隻錶幾多錢？我想試戴。',
          jyutping: 'ni1 zek3 biu1 gei2 do1 cin2? ngo5 soeng2 si3 daai3.',
          en: 'How much is this watch? I want to try it on.',
          es: '¿Cuánto cuesta este reloj? Quiero probármelo.',
        },
        {
          zh: '請你講慢啲，我唔坐巴士。',
          jyutping: 'cing2 nei5 gong2 maan6 di1, ngo5 m4 co5 baa1 si2.',
          en: 'Please speak slower, I am not taking the bus.',
          es: 'Hable más lento, no tomo el autobús.',
        },
      ];
      list.push({
        id: `q_rest_${idx++}`,
        kind: 'restaurant_seating',
        speakerRole: 'Mesera (茶樓侍應)',
        questionZh: `${style.qZh} (答：${sc.n}位)`,
        questionJyutping: `${style.qJyut} [→ ${sc.n} wai2]`,
        questionEn: `${style.qEn} (Target: ${sc.n} person${sc.n > 1 ? 's' : ''})`,
        questionEs: `${style.qEs} (Objetivo: ${sc.n} persona${sc.n > 1 ? 's' : ''})`,
        correct: {
          zh: `${style.ansPrefixZh}${sc.zh}${style.ansSuffixZh}`,
          jyutping: `${style.ansPrefixJyut}${sc.jyut} ${style.ansSuffixJyut}`,
          en: style.enLabel(sc.n),
          es: style.esLabel(sc.n),
        },
        wrong,
      });
    }
  }

  // 25-48: Waitresses asking how many chairs ("想要幾多張櫈呀？") for 1..8 chairs across 3 contexts -> 24 questions
  const chairContexts = [
    {
      qZh: '呢張檯夠唔夠坐？你想要幾多張櫈？',
      qJyut: 'ni1 zoeng1 toi2 gau3 m4 gau3 co5? nei5 soeng2 jiu3 gei2 do1 zoeng1 dang3?',
      qEn: 'Is this table enough? How many chairs do you want?',
      qEs: '¿Alcanza esta mesa? ¿Cuántas sillas quiere?',
      cZh: (s: SeatCountSpec) => `唔該畀${s.zh}張櫈我哋，多謝！`,
      cJyut: (s: SeatCountSpec) => `m4 goi1 bei2 ${s.jyut} zoeng1 dang3 ngo5 dei6, do1 ze6!`,
      cEn: (n: number) => `Please give us ${n} chair${n > 1 ? 's' : ''}, thank you!`,
      cEs: (n: number) => `Por favor denos ${n} silla${n > 1 ? 's' : ''}, ¡gracias!`,
    },
    {
      qZh: '邊個位呀？需要加多幾張櫈先夠坐？',
      qJyut: 'bin1 go3 wai2 aa3? seoi1 jiu3 gaa1 do1 gei2 zoeng1 dang3 sin1 gau3 co5?',
      qEn: 'Which seat? How many chairs do you need altogether?',
      qEs: '¿Qué lugar prefiere? ¿Cuántas sillas necesitan?',
      cZh: (s: SeatCountSpec) => `擺多${s.zh}張櫈就啱啱好喇。`,
      cJyut: (s: SeatCountSpec) => `baai2 do1 ${s.jyut} zoeng1 dang3 zau6 ngaam1 ngaam1 hou2 laa3.`,
      cEn: (n: number) => `Adding ${n} chair${n > 1 ? 's' : ''} will be just right.`,
      cEs: (n: number) => `Con ${n} silla${n > 1 ? 's' : ''} más quedará perfecto.`,
    },
    {
      qZh: '有冇帶小朋友？要幾張大人櫈？',
      qJyut: 'jau5 mou5 daai3 siu2 pang4 jau5? jiu3 gei2 zoeng1 daai6 jan4 dang3?',
      qEn: 'Are you bringing kids? How many adult chairs do you want?',
      qEs: '¿Vienen con niños? ¿Cuántas sillas para adulto quieren?',
      cZh: (s: SeatCountSpec) => `要${s.zh}張大人櫈唔該。`,
      cJyut: (s: SeatCountSpec) => `jiu3 ${s.jyut} zoeng1 daai6 jan4 dang3 m4 goi1.`,
      cEn: (n: number) => `${n} adult chair${n > 1 ? 's' : ''}, please.`,
      cEs: (n: number) => `${n} silla${n > 1 ? 's' : ''} de adulto, por favor.`,
    },
  ];

  for (const ctx of chairContexts) {
    for (const sc of SEAT_COUNTS) {
      const altA = SEAT_COUNTS[(sc.n + 2) % SEAT_COUNTS.length];
      list.push({
        id: `q_rest_${idx++}`,
        kind: 'restaurant_seating',
        speakerRole: 'Mesera (茶樓侍應)',
        questionZh: `${ctx.qZh} (答：${sc.n}張櫈)`,
        questionJyutping: `${ctx.qJyut} [→ ${sc.n} zoeng1 dang3]`,
        questionEn: `${ctx.qEn} (Target: ${sc.n} chair${sc.n > 1 ? 's' : ''})`,
        questionEs: `${ctx.qEs} (Objetivo: ${sc.n} silla${sc.n > 1 ? 's' : ''})`,
        correct: {
          zh: ctx.cZh(sc),
          jyutping: ctx.cJyut(sc),
          en: ctx.cEn(sc.n),
          es: ctx.cEs(sc.n),
        },
        wrong: [
          {
            zh: `我只要${altA.zh}張八達通。`,
            jyutping: `ngo5 zi2 jiu3 ${altA.jyut} zoeng1 baat3 daat6 tung1.`,
            en: `I only want ${altA.n} Octopus cards.`,
            es: `Solo quiero ${altA.n} tarjetas Octopus.`,
          },
          {
            zh: '請問地鐵站喺邊度？',
            jyutping: 'cing2 man6 dei6 tit3 zaam6 hai2 bin1 dou6?',
            en: 'Excuse me, where is the MTR station?',
            es: 'Disculpe, ¿dónde está la estación de metro?',
          },
          {
            zh: '唔使膠袋喇，多謝。',
            jyutping: 'm4 sai2 gaau1 doi2 laa3, do1 ze6.',
            en: 'No plastic bag needed, thanks.',
            es: 'No necesito bolsa plástica, gracias.',
          },
          {
            zh: '今日天星小輪開唔開？',
            jyutping: 'gam1 jat6 tin1 sing1 siu2 leon4 hoi1 m4 hoi1?',
            en: 'Is the Star Ferry running today?',
            es: '¿Funciona hoy el Star Ferry?',
          },
        ],
      });
    }
  }

  // 49-60: Additional authentic Cha Chaan Teng / Dim Sum seating & tea etiquette (12 handcrafted 5-option items)
  const extraSeating: Array<{
    qZh: string;
    qJyut: string;
    qEn: string;
    qEs: string;
    c: CantoneseQuizOptionSeed;
    w: CantoneseQuizOptionSeed[];
  }> = [
    {
      qZh: '想坐卡位定係圓檯呀？',
      qJyut: 'soeng2 co5 kaa1 wai2 ding6 hai6 jyun4 toi2 aa3?',
      qEn: 'Would you like a booth seat or a round table?',
      qEs: '¿Prefiere sentarse en sofá cabina (booth) o mesa redonda?',
      c: { zh: '如果方便嘅話，我想坐卡位唔該。', jyutping: 'jyu4 gwo2 fong1 bin6 ge3 waa2, ngo5 soeng2 co5 kaa1 wai2 m4 goi1.', en: 'If possible, I would like a booth seat please.', es: 'Si es posible, prefiero un asiento de cabina (booth) por favor.' },
      w: [
        { zh: '我想買一張船飛去中環。', jyutping: 'ngo5 soeng2 maai5 jat1 zoeng1 syun4 fei1 heoi3 zung1 waan4.', en: 'I want to buy a ferry ticket to Central.', es: 'Quiero comprar un boleto de ferry a Central.' },
        { zh: '呢度唔准泊車。', jyutping: 'ni1 dou6 m4 zeon2 paak3 ce1.', en: 'No parking here.', es: 'No se permite estacionar aquí.' },
        { zh: '我有八達通，唔使散紙。', jyutping: 'ngo5 jau5 baat3 daat6 tung1, m4 sai2 saan2 zi2.', en: 'I have an Octopus card, no coins needed.', es: 'Tengo tarjeta Octopus, no necesito monedas.' },
        { zh: '件衫有冇大碼？', jyutping: 'gin6 saam1 jau5 mou5 daai6 maa5?', en: 'Do you have this shirt in large?', es: '¿Tiene esta camisa en talla grande?' },
      ],
    },
    {
      qZh: '窗邊個位好唔好？可以望到維港！',
      qJyut: 'coeng1 bin1 go3 wai2 hou2 m4 hou2? ho2 ji5 mong6 dou3 wai4 gong2!',
      qEn: 'How about this window seat? You can see Victoria Harbour!',
      qEs: '¿Le parece bien esta mesa junto a la ventana? ¡Tiene vista al puerto!',
      c: { zh: '好呀！窗邊好靚，唔該晒你！', jyutping: 'hou2 aa3! coeng1 bin1 hou2 leng3, m4 goi1 saai3 nei5!', en: 'Yes please! The window view is lovely, thank you so much!', es: '¡Sí! La vista por la ventana es preciosa, ¡muchas gracias!' },
      w: [
        { zh: '我唔買雨傘喇。', jyutping: 'ngo5 m4 maai5 jyu5 saan3 laa3.', en: 'I am not buying an umbrella.', es: 'No compro un paraguas.' },
        { zh: '去尖沙咀要幾多個站？', jyutping: 'heoi3 zim1 saa1 zeoi2 jiu3 gei2 do1 go3 zaam6?', en: 'How many stops to Tsim Sha Tsui?', es: '¿Cuántas paradas hasta Tsim Sha Tsui?' },
        { zh: '幫我叮熱個飯盒唔該。', jyutping: 'bong1 ngo5 ding1 jit6 go3 faan6 hap2 m4 goi1.', en: 'Please microwave my lunchbox.', es: 'Por favor caliente mi caja de comida.' },
        { zh: '我隻手錶壞咗。', jyutping: 'ngo5 zek3 sau2 biu1 waai6 zo2.', en: 'My watch is broken.', es: 'Mi reloj está dañado.' },
      ],
    },
    {
      qZh: '要唔要一張BB櫈（嬰兒椅）？',
      qJyut: 'jiu3 m4 jiu3 jat1 zoeng1 BB dang3?',
      qEn: 'Do you need a baby high chair?',
      qEs: '¿Necesita una silla alta para bebé?',
      c: { zh: '唔使喇，我哋都係大人，四張普通櫈得喇。', jyutping: 'm4 sai2 laa3, ngo5 dei6 dou1 hai6 daai6 jan4, sei3 zoeng1 pou2 tung1 dang3 dak1 laa3.', en: 'No need, we are all adults, 4 regular chairs are fine.', es: 'No hace falta, somos adultos, con 4 sillas normales basta.' },
      w: [
        { zh: '幫我增值一百蚊。', jyutping: 'bong1 ngo5 zang1 zik6 jat1 baak3 man1.', en: 'Top up 100 dollars for me.', es: 'Recargue 100 dólares por favor.' },
        { zh: '呢班車去唔去北角？', jyutping: 'ni1 baan1 ce1 heoi3 m4 heoi3 bak1 gok3?', en: 'Does this bus go to North Point?', es: '¿Este bus va a North Point?' },
        { zh: '聽日會唔會落雨？', jyutping: 'ting1 jat6 wui5 m4 wui5 lok6 jyu5?', en: 'Will it rain tomorrow?', es: '¿Lloverá mañana?' },
        { zh: '我條褲太長，有冇細一碼？', jyutping: 'ngo5 tiu4 fu3 taai3 coeng4, jau5 mou5 sai3 jat1 maa5?', en: 'These pants are too long, any smaller size?', es: 'Este pantalón es largo, ¿talla más chica?' },
      ],
    },
    {
      qZh: '位齊未呀？仲有朋友會嚟嗎？',
      qJyut: 'wai2 cai4 mei6 aa3? zung6 jau5 pang4 jau5 wui5 lei4 maa3?',
      qEn: 'Is your whole party here yet? Are more friends coming?',
      qEs: '¿Ya están todos aquí o vienen más amigos?',
      c: { zh: '仲有一位朋友塞緊車，總共三位唔該。', jyutping: 'zung6 jau5 jat1 wai2 pang4 jau5 sak1 gan2 ce1, zung2 gung6 saam1 wai2 m4 goi1.', en: 'One friend is stuck in traffic, 3 people in total please.', es: 'Falta un amigo por el tráfico, seremos 3 en total por favor.' },
      w: [
        { zh: '我唔食辣，唔該。', jyutping: 'ngo5 m4 sik6 laat6, m4 goi1.', en: 'I do not eat spicy food.', es: 'No como picante, gracias.' },
        { zh: '地鐵尾班車幾點？', jyutping: 'dei6 tit3 mei5 baan1 ce1 gei2 dim2?', en: 'When is the last MTR train?', es: '¿A qué hora sale el último metro?' },
        { zh: '請你講一次電話號碼。', jyutping: 'cing2 nei5 gong2 jat1 ci3 din6 waa2 hou6 maa5.', en: 'Please repeat the phone number.', es: 'Repita el número de teléfono.' },
        { zh: '買單包唔包加一？', jyutping: 'maai4 daan1 baau1 m4 baau1 gaa1 jat1?', en: 'Does the bill include 10% service?', es: '¿La cuenta incluye 10% de servicio?' },
      ],
    },
    {
      qZh: '請問想飲咩茶？香片、普洱定鐵觀音？',
      qJyut: 'cing2 man6 soeng2 jam2 me1 caa4? hoeng1 pin2, pou2 nei2 ding6 tit3 gun1 jam1?',
      qEn: 'What tea would you like? Jasmine, Pu-erh, or Tieguanyin?',
      qEs: '¿Qué té prefiere? ¿Jazmín, Pu-erh o Tieguanyin?',
      c: { zh: '唔該一壺普洱，同埋加多兩隻茶杯。', jyutping: 'm4 goi1 jat1 wu2 pou2 nei2, tung4 maai4 gaa1 do1 loeng5 zek3 caa4 bui1.', en: 'A pot of Pu-erh tea please, and two extra teacups.', es: 'Una tetera de Pu-erh por favor, y dos tazas extra.' },
      w: [
        { zh: '我想搭山頂纜車。', jyutping: 'ngo5 soeng2 daap3 saan1 deng2 laam6 ce1.', en: 'I want to ride the Peak Tram.', es: 'Quiero subir al Peak Tram.' },
        { zh: '摩天輪VIP通道喺邊？', jyutping: 'mo1 tin1 leon4 VIP tung1 dou6 hai2 bin1?', en: 'Where is the Ferris wheel VIP lane?', es: '¿Dónde está el acceso VIP de la noria?' },
        { zh: '我要兩個膠袋。', jyutping: 'ngo5 jiu3 loeng5 go3 gaau1 doi2.', en: 'I want two plastic bags.', es: 'Quiero dos bolsas plásticas.' },
        { zh: '條路點樣行過去？', jyutping: 'tiu4 lou6 dim2 joeng2 haang4 gwo3 heoi3?', en: 'How do I walk across that street?', es: '¿Cómo se cruza esa calle?' },
      ],
    },
    {
      qZh: '而家好旺場，介唔介意同其他人搭檯？',
      qJyut: 'ji4 gaa1 hou2 wong6 coeng4, gaai3 m4 gaai3 ji3 tung4 kei4 taa1 jan4 daap3 toi2?',
      qEn: 'We are very busy right now, do you mind sharing a table?',
      qEs: 'Estamos llenos ahora, ¿le importa compartir mesa?',
      c: { zh: '冇問題呀！我得一個人，搭檯好方便。', jyutping: 'mou5 man6 tai4 aa3! ngo5 dak1 jat1 go3 jan4, daap3 toi2 hou2 fong1 bin6.', en: 'No problem! It is just me, sharing a table is convenient.', es: '¡Sin problema! Solo soy una persona, compartir es muy práctico.' },
      w: [
        { zh: '我部電話無電喇。', jyutping: 'ngo5 bou6 din6 waa2 mou5 din6 laa3.', en: 'My phone battery is dead.', es: 'Mi teléfono se quedó sin batería.' },
        { zh: '唔好意思，車費幾多？', jyutping: 'm4 hou2 ji3 si1, ce1 fai3 gei2 do1?', en: 'Excuse me, how much is the bus fare?', es: 'Disculpe, ¿cuánto cuesta el pasaje?' },
        { zh: '今日啲魚蛋好彈牙。', jyutping: 'gam1 jat6 di1 jyu2 daan2 hou2 daan6 ngaa4.', en: 'Today the fishballs are very bouncy.', es: 'Las bolitas de pescado están bien firmes hoy.' },
        { zh: '洗手間要唔要鎖匙？', jyutping: 'sai2 sau2 gaan1 jiu3 m4 jiu3 so2 si4?', en: 'Does the restroom need a key?', es: '¿El baño necesita llave?' },
      ],
    },
    {
      qZh: '先生，二樓仲有大檯，要唔要行上去坐？',
      qJyut: 'sin1 saang1, ji6 lau2 zung6 jau5 daai6 toi2, jiu3 m4 jiu3 haang4 soeng5 heoi3 co5?',
      qEn: 'Sir, there is still a big table on 2F, want to go upstairs?',
      qEs: 'Señor, arriba en el 2.º piso hay mesa grande, ¿quiere subir?',
      c: { zh: '好吖！我哋有六個人，坐大檯啱晒。', jyutping: 'hou2 aa1! ngo5 dei6 jau5 luk6 go3 jan4, co5 daai6 toi2 ngaam1 saai3.', en: 'Great! There are 6 of us, a big table fits perfectly.', es: '¡Genial! Somos 6 personas, una mesa grande es ideal.' },
      w: [
        { zh: '叮叮車從後門上車。', jyutping: 'ding1 ding1 ce1 cung4 hau6 mun4 soeng5 ce1.', en: 'Board the tram at the rear door.', es: 'Al tranvía se sube por detrás.' },
        { zh: '便利店廿四小時營業。', jyutping: 'bin6 lei6 dim3 jaa6 sei3 siu2 si4 jing4 jip6.', en: 'Convenience store open 24 hours.', es: 'La tienda abre 24 horas.' },
        { zh: '呢張相影得好好。', jyutping: 'ni1 zoeng1 soeng3 jing2 dak1 hou2 hou2.', en: 'This photo came out nicely.', es: 'Esta foto salió muy bien.' },
        { zh: '我想兌換港幣。', jyutping: 'ngo5 soeng2 deoi3 wun6 gong2 bai6.', en: 'I want to exchange HKD.', es: 'Quiero cambiar dólares de Hong Kong.' },
      ],
    },
    {
      qZh: '點心紙喺檯面，睇啱寫落張紙度叫我就得。',
      qJyut: 'dim2 sam1 zi2 hai2 toi2 min6, tai2 ngaam1 se2 lok6 zoeng1 zi2 dou6 giu3 ngo5 zau6 dak1.',
      qEn: 'The dim sum order sheet is on the table; mark what you want and call me.',
      qEs: 'La hoja para pedir Dim Sum está en la mesa; márquela y llámeme.',
      c: { zh: '明白唔該！請畀多兩對筷子同兩隻碟。', jyutping: 'ming4 baak6 m4 goi1! cing2 bei2 do1 loeng5 deoi3 faai3 zi2 tung4 loeng5 zek3 dip2.', en: 'Got it thanks! Please also bring 2 more pairs of chopsticks and plates.', es: '¡Entendido gracias! Traiga 2 pares más de palillos y platitos.' },
      w: [
        { zh: '天星小輪十分鐘一班。', jyutping: 'tin1 sing1 siu2 leon4 sap6 fan1 zung1 jat1 baan1.', en: 'Star Ferry runs every 10 minutes.', es: 'El ferry pasa cada 10 minutos.' },
        { zh: '去海港城轉左行五分鐘。', jyutping: 'heoi3 hoi2 gong2 sing4 zyun2 zo2 haang4 ng5 fan1 zung1.', en: 'Turn left for 5 minutes to Harbour City.', es: 'Gire a la izquierda 5 minutos hacia Harbour City.' },
        { zh: '今日維港有煙花睇。', jyutping: 'gam1 jat6 wai4 gong2 jau5 jin1 faa1 tai2.', en: 'There are fireworks at the harbour today.', es: 'Hoy hay fuegos artificiales en la bahía.' },
        { zh: '我張八達通負數喇。', jyutping: 'ngo5 zoeng1 baat3 daat6 tung1 fu6 sou3 laa3.', en: 'My Octopus card balance is negative.', es: 'Mi tarjeta Octopus quedó en negativo.' },
      ],
    },
    {
      qZh: '請問有冇訂檯？如果冇訂要等大約十分鐘。',
      qJyut: 'cing2 man6 jau5 mou5 deng6 toi2? jyu4 gwo2 mou5 deng6 jiu3 dang2 daai6 joek3 sap6 fan1 zung1.',
      qEn: 'Do you have a reservation? Walk-ins wait about 10 minutes.',
      qEs: '¿Tiene reserva? Sin reserva son unos 10 minutos de espera.',
      c: { zh: '冇訂檯呀，我哋兩位可以等十分鐘拎飛。', jyutping: 'mou5 deng6 toi2 aa3, ngo5 dei6 loeng5 wai2 ho2 ji5 dang2 sap6 fan1 zung1 ling1 fei1.', en: 'No reservation; 2 of us can wait 10 mins and take a ticket.', es: 'Sin reserva; somos 2 y podemos esperar 10 minutos con turno.' },
      w: [
        { zh: '唔該幫我攞杯凍水。', jyutping: 'm4 goi1 bong1 ngo5 lo2 bui1 dung3 seoi2.', en: 'Get me an iced water.', es: 'Tráigame un vaso con agua fría.' },
        { zh: '巴士站喺前面街角。', jyutping: 'baa1 si2 zaam6 hai2 cin4 min6 gaai1 gok3.', en: 'Bus stop is at the corner.', es: 'La parada está en la esquina.' },
        { zh: '請問邊部升降機上頂樓？', jyutping: 'cing2 man6 bin1 bou6 sing1 gong3 gei1 soeng5 deng2 lau2?', en: 'Which elevator goes to the roof?', es: '¿Qué ascensor sube a la azotea?' },
        { zh: '我想買兩包紙巾。', jyutping: 'ngo5 soeng2 maai5 loeng5 baau1 zi2 gan1.', en: 'I want to buy two packs of tissues.', es: 'Quiero comprar dos paquetes de pañuelos.' },
      ],
    },
    {
      qZh: '凍飲加三蚊，熱飲唔使加錢，想點邊樣？',
      qJyut: 'dung3 jam2 gaa1 saam1 man1, jit6 jam2 m4 sai2 gaa1 cin2, soeng2 dim2 bin1 joeng6?',
      qEn: 'Iced drinks are +HK$3, hot drinks have no surcharge. Which would you like?',
      qEs: 'Bebida fría cuesta +HK$3, caliente sin recargo. ¿Cuál prefiere?',
      c: { zh: '兩杯凍奶茶少甜少冰，同埋一位熱檸水。', jyutping: 'loeng5 bui1 dung3 naai5 caa4 siu2 tim4 siu2 bing1, tung4 maai4 jat1 wai2 jit6 ning4 seoi2.', en: 'Two iced milk teas less sweet/ice, plus one hot lemon water.', es: 'Dos tés con leche helados poco dulces y menos hielo, y un agua tibia con limón.' },
      w: [
        { zh: '我要坐摩天輪八號車廂。', jyutping: 'ngo5 jiu3 co5 mo1 tin1 leon4 baat3 hou6 ce1 soeng1.', en: 'I want gondola #8.', es: 'Quiero subir a la cabina 8.' },
        { zh: '呢度距離中環幾遠？', jyutping: 'ni1 dou6 keoi5 lei4 zung1 waan4 gei2 jyun5?', en: 'How far is Central from here?', es: '¿Qué tan lejos queda Central?' },
        { zh: '旋轉木馬好靚呀！', jyutping: 'syun4 zyun2 muk6 maa5 hou2 leng3 aa3!', en: 'The carousel horses look gorgeous!', es: '¡Qué lindo el carrusel de caballitos!' },
        { zh: '可唔可以借支筆？', jyutping: 'ho2 m4 ho2 ji5 ze3 zi1 bat1?', en: 'Can I borrow a pen?', es: '¿Me presta un bolígrafo?' },
      ],
    },
    {
      qZh: '外賣定堂食呀？堂食可以入裡面搵位坐。',
      qJyut: 'ngoi6 maai6 ding6 tong4 sik6 aa3? tong4 sik6 ho2 ji5 jap6 leoi5 min6 wan2 wai2 co5.',
      qEn: 'Takeaway or dine-in? For dine-in please find a seat inside.',
      qEs: '¿Para llevar o comer aquí? Para comer aquí pase adentro a buscar silla.',
      c: { zh: '堂食呀，我哋三位想坐近冷氣嗰張檯。', jyutping: 'tong4 sik6 aa3, ngo5 dei6 saam1 wai2 soeng2 co5 gan6 laang5 hei3 go2 zoeng1 toi2.', en: 'Dine-in! Three of us want that table near the AC.', es: '¡Para comer aquí! Somos 3 y queremos esa mesa cerca del aire.' },
      w: [
        { zh: '有落，前面巴士站唔該！', jyutping: 'jau5 lok6, cin4 min6 baa1 si2 zaam6 m4 goi1!', en: 'Stopping at the next bus stop please!', es: '¡Bajo en la próxima parada!' },
        { zh: '幫我睇吓條路點行。', jyutping: 'bong1 ngo5 tai2 haa5 tiu4 lou6 dim2 haang4.', en: 'Help me check the route.', es: 'Ayúdeme a ver la ruta.' },
        { zh: '香港夜景世界第一！', jyutping: 'hoeng1 gong2 je6 ging2 sai3 gaai3 dai6 jat1!', en: 'Hong Kong night view is #1!', es: '¡La vista nocturna de HK es única!' },
        { zh: '請問幾點關門？', jyutping: 'cing2 man6 gei2 dim2 gwaan1 mun4?', en: 'What time do you close?', es: '¿A qué hora cierran?' },
      ],
    },
    {
      qZh: '食完想要埋單定加多壺水先？',
      qJyut: 'sik6 jyun4 soeng2 jiu3 maai4 daan1 ding6 gaa1 do1 wu2 seoi2 sin1?',
      qEn: 'Ready for the bill or would you like hot water refilled first?',
      qEs: '¿Desea pedir la cuenta ya o más agua caliente en la tetera?',
      c: { zh: '唔該埋單吖，用八達通畀錢。', jyutping: 'm4 goi1 maai4 daan1 aa1, jung6 baat3 daat6 tung1 bei2 cin2.', en: 'Check please, I will pay by Octopus card.', es: 'La cuenta por favor, pago con tarjeta Octopus.' },
      w: [
        { zh: '加兩張木馬票唔該。', jyutping: 'gaa1 loeng5 zoeng1 muk6 maa5 piu3 m4 goi1.', en: 'Two carousel tickets please.', es: 'Dos boletos para el carrusel.' },
        { zh: '地鐵紅線去尖沙咀。', jyutping: 'dei6 tit3 hung4 sin3 heoi3 zim1 saa1 zeoi2.', en: 'Red line goes to TST.', es: 'La línea roja va a Tsim Sha Tsui.' },
        { zh: '今天氣溫廿八度。', jyutping: 'gam1 tin1 hei3 wan1 jaa6 baat3 dou6.', en: 'Temperature is 28°C today.', es: 'Hoy hacen 28 grados.' },
        { zh: '我唔使試身室。', jyutping: 'ngo5 m4 sai2 si3 san1 sat1.', en: 'No fitting room needed.', es: 'No necesito probador.' },
      ],
    },
  ];

  for (const ex of extraSeating) {
    list.push({
      id: `q_rest_${idx++}`,
      kind: 'restaurant_seating',
      speakerRole: 'Mesera (茶樓侍應)',
      questionZh: ex.qZh,
      questionJyutping: ex.qJyut,
      questionEn: ex.qEn,
      questionEs: ex.qEs,
      correct: ex.c,
      wrong: ex.w,
    });
  }

  return list; // Exact 60 items
}

function build7ElevenQuestions(): CantoneseQuizQuestion[] {
  const items: Array<{ zh: string; jyut: string; en: string; es: string; price: number }> = [
    { zh: '魚蛋燒賣', jyut: 'jyu2 daan2 siu1 maai2', en: 'curry fishballs & siu mai', es: 'bolitas de pescado y siu mai', price: 18 },
    { zh: '維他檸檬茶', jyut: 'wai4 taa1 ning4 mung1 caa4', en: 'VLT lemon tea', es: 'té frío de limón VLT', price: 11 },
    { zh: '鮮奶菠蘿包', jyut: 'sin1 naai5 bo1 lo4 baau1', en: 'pineapple bun', es: 'pan de piña', price: 14 },
    { zh: '微波撈麵飯盒', jyut: 'mei4 bo1 lou1 min6 faan6 hap2', en: 'microwave bento box', es: 'caja de comida caliente', price: 32 },
    { zh: '罐裝絲襪奶茶', jyut: 'gun3 zong1 si1 mat6 naai5 caa4', en: 'canned HK milk tea', es: 'té con leche en lata', price: 15 },
    { zh: '支裝礦泉水', jyut: 'zi1 zong1 kong3 cyun4 seoi2', en: 'bottled water', es: 'agua embotellada', price: 9 },
    { zh: '茶葉蛋兩隻', jyut: 'caa4 jip6 daan2 loeng5 zek3', en: 'two tea eggs', es: 'dos huevos al té', price: 12 },
    { zh: '豬扒三文治', jyut: 'zyu1 paa2 saam1 man4 zi6', en: 'pork chop sandwich', es: 'sándwich de cerdo', price: 24 },
    { zh: '熱辣辣腸仔包', jyut: 'jit6 laat6 laat6 coeng2 zai2 baau1', en: 'hot sausage bun', es: 'pan con salchicha', price: 13 },
    { zh: '芒果布甸甜品', jyut: 'mong1 gwo2 bou3 din1 tim4 ban2', en: 'mango pudding', es: 'pudín de mango', price: 19 },
    { zh: '縮骨雨傘', jyut: 'suk1 gwat1 jyu5 saan3', en: 'folding umbrella', es: 'paraguas plegable', price: 65 },
    { zh: '紙巾兩包', jyut: 'zi2 gan1 loeng5 baau1', en: 'two tissue packs', es: 'dos paquetes de pañuelos', price: 8 },
    { zh: '香港電話數據卡', jyut: 'hoeng1 gong2 din6 waa2 sou3 geoi3 kaat1', en: 'HK data SIM card', es: 'tarjeta SIM de datos HK', price: 88 },
    { zh: '薄荷香口膠', jyut: 'bok6 ho4 hoeng1 hau2 gaau1', en: 'mint chewing gum', es: 'chicle de menta', price: 10 },
    { zh: '熱豆漿', jyut: 'jit6 dau6 zoeng1', en: 'hot soy milk', es: 'leche de soya caliente', price: 11 },
    { zh: '冰凍可樂', jyut: 'bing1 dung3 ho2 lok6', en: 'iced cola', es: 'refresco de cola frío', price: 12 },
    { zh: '瑞士卷蛋糕', jyut: 'seoi6 si6 gyun2 daan6 gou1', en: 'Swiss roll cake', es: 'pastelillo enrollado', price: 16 },
    { zh: '蒜蓉辣醬燒賣', jyut: 'syun3 jung4 laat6 zoeng3 siu1 maai2', en: 'garlic chili siu mai', es: 'siu mai picante al ajo', price: 20 },
    { zh: '朱古力雪糕', jyut: 'zyu1 gu1 lik1 syut3 gou1', en: 'chocolate ice cream', es: 'helado de chocolate', price: 22 },
    { zh: '烏龍無糖茶', jyut: 'wu1 lung4 mou4 tong4 caa4', en: 'unsweetened oolong tea', es: 'té oolong sin azúcar', price: 13 },
  ];

  // 6 authentic 7-Eleven clerk questions x 20 items = 120 unique questions!
  const templates = [
    (it: (typeof items)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_711_${i * 6 + 1}`,
      kind: 'shop_7eleven',
      speakerRole: 'Cajero 7-Eleven (店員)',
      questionZh: `呢個${it.zh}一共 $${it.price}，請問八達通定現金呀？`,
      questionJyutping: `ni1 go3 ${it.jyut} jat1 gung6 $${it.price}, cing2 man6 baat3 daat6 tung1 ding6 jin6 gam1 aa3?`,
      questionEn: `This ${it.en} is $${it.price} total. Paying by Octopus or cash?`,
      questionEs: `Este/a ${it.es} cuesta $${it.price}. ¿Paga con Octopus o efectivo?`,
      correct: {
        zh: '我用八達通「嘟」一聲畀錢唔該。',
        jyutping: 'ngo5 jung6 baat3 daat6 tung1 dut1 jat1 seng1 bei2 cin2 m4 goi1.',
        en: 'I will tap my Octopus card to pay, please.',
        es: 'Pago tocando con mi tarjeta Octopus, por favor.',
      },
      wrong: [
        { zh: '我哋三位坐窗邊。', jyutping: 'ngo5 dei6 saam1 wai2 co5 coeng1 bin1.', en: 'Three of us by the window.', es: 'Somos tres junto a la ventana.' },
        { zh: '下一班天星小輪幾點開？', jyutping: 'haa6 jat1 baan1 tin1 sing1 siu2 leon4 gei2 dim2 hoi1?', en: 'When does the next Star Ferry depart?', es: '¿Cuándo sale el próximo Star Ferry?' },
        { zh: '幫我開大啲部冷氣機。', jyutping: 'bong1 ngo5 hoi1 daai6 di1 bou6 laang5 hei3 gei1.', en: 'Turn up the air conditioner.', es: 'Suba más el aire acondicionado.' },
      ],
    }),
    (it: (typeof items)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_711_${i * 6 + 2}`,
      kind: 'shop_7eleven',
      speakerRole: 'Cajero 7-Eleven (店員)',
      questionZh: `買${it.zh}要唔要一蚊膠袋？（HK$1 膠袋徵費）`,
      questionJyutping: `maai5 ${it.jyut} jiu3 m4 jiu3 jat1 man1 gaau1 doi2?`,
      questionEn: `Buying ${it.en}: do you need a $1 plastic bag?`,
      questionEs: `Al llevar ${it.es}: ¿desea una bolsa plástica de HK$1?`,
      correct: {
        zh: '唔使膠袋喇，我自己有環保袋，唔該！',
        jyutping: 'm4 sai2 gaau1 doi2 laa3, ngo5 zi6 gei2 jau5 waan4 bou2 doi2, m4 goi1!',
        en: 'No plastic bag needed, I brought my own eco-bag, thanks!',
        es: 'No hace falta bolsa, traigo mi propia bolsa reusable, ¡gracias!',
      },
      wrong: [
        { zh: '我想去九龍茶樓飲早茶。', jyutping: 'ngo5 soeng2 heoi3 gau2 lung4 caa4 lau2 jam2 zou2 caa4.', en: 'I want to go to Kowloon Dim Sum.', es: 'Quiero ir al restaurante de Dim Sum.' },
        { zh: '前面有紅綠燈要停車。', jyutping: 'cin4 min6 jau5 hung4 luk6 dang1 jiu3 ting4 ce1.', en: 'Stop at the red traffic light ahead.', es: 'Hay semáforo rojo adelante.' },
        { zh: '呢張木馬飛係金色嘅。', jyutping: 'ni1 zoeng1 muk6 maa5 fei1 hai6 gam1 sik1 ge3.', en: 'This carousel ticket is gold.', es: 'Este boleto de carrusel es dorado.' },
      ],
    }),
    (it: (typeof items)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_711_${i * 6 + 3}`,
      kind: 'shop_7eleven',
      speakerRole: 'Cajero 7-Eleven (店員)',
      questionZh: `${it.zh}洗唔洗幫你用微波爐「叮」熱佢？`,
      questionJyutping: `${it.jyut} sai2 m4 sai2 bong1 nei5 jung6 mei4 bo1 lou4 ding1 jit6 keoi5?`,
      questionEn: `Would you like me to microwave ("ding") the ${it.en} for you?`,
      questionEs: `¿Quiere que le caliente (${it.es}) en el microondas?`,
      correct: {
        zh: '好呀，唔該幫我叮熱少少，方便即刻食。',
        jyutping: 'hou2 aa3, m4 goi1 bong1 ngo5 ding1 jit6 siu2 siu2, fong1 bin6 zik1 hak1 sik6.',
        en: 'Yes please heat it up slightly so I can eat it right away.',
        es: 'Sí por favor, caliéntelo un poco para comerlo de una vez.',
      },
      wrong: [
        { zh: '麻煩畀五張大人櫈我。', jyutping: 'maa4 faan4 bei2 ng5 zoeng1 daai6 jan4 dang3 ngo5.', en: 'Give me 5 adult chairs.', es: 'Deme 5 sillas de adulto.' },
        { zh: '請問中環碼頭點樣行去？', jyutping: 'cing2 man6 zung1 waan4 maa5 tau4 dim2 joeng2 haang4 heoi3?', en: 'How do I walk to Central Pier?', es: '¿Cómo camino al muelle de Central?' },
        { zh: '我要搭紅色的士過海。', jyutping: 'ngo5 jiu3 daap3 hung4 sik1 dik1 si2 gwo3 hoi2.', en: 'I am taking a red taxi cross-harbour.', es: 'Tomo un taxi rojo por el túnel.' },
      ],
    }),
    (it: (typeof items)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_711_${i * 6 + 4}`,
      kind: 'shop_7eleven',
      speakerRole: 'Cajero 7-Eleven (店員)',
      questionZh: `拎走${it.zh}嘅話，要唔要飲管或者竹籤餐具？`,
      questionJyutping: `ling1 zau2 ${it.jyut} ge3 waa2, jiu3 m4 jiu3 jam2 gun2 waak6 ze2 zuk1 cim1 caan1 geoi6?`,
      questionEn: `Taking the ${it.en} to go—do you need a straw or skewers/utensils?`,
      questionEs: `Al llevar ${it.es}, ¿necesita popote/pajilla o palillos/cubiertos?`,
      correct: {
        zh: '畀一支我夠喇，唔好浪費，唔該晒！',
        jyutping: 'bei2 jat1 zi1 ngo5 gau3 laa3, m4 hou2 long6 fai3, m4 goi1 saai3!',
        en: 'Just one is enough so nothing goes to waste, thank you!',
        es: 'Con uno basta para no desperdiciar, ¡muchas gracias!',
      },
      wrong: [
        { zh: '張八達通已經過期喇。', jyutping: 'zoeng1 baat3 daat6 tung1 ji5 ging1 gwo3 kei4 laa3.', en: 'The Octopus card expired.', es: 'La tarjeta Octopus venció.' },
        { zh: '摩天輪轉一圈十五分鐘。', jyutping: 'mo1 tin1 leon4 zyun3 jat1 hyun1 sap6 ng5 fan1 zung1.', en: 'One Ferris wheel loop takes 15 mins.', es: 'La noria tarda 15 minutos.' },
        { zh: '我想買一對波鞋。', jyutping: 'ngo5 soeng2 maai5 jat1 deoi3 bo1 haai4.', en: 'I want to buy sneakers.', es: 'Quiero comprar tenis.' },
      ],
    }),
    (it: (typeof items)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_711_${i * 6 + 5}`,
      kind: 'shop_7eleven',
      speakerRole: 'Cajero 7-Eleven (店員)',
      questionZh: `買完${it.zh}，需要單據（收據）定幫你掉咗佢？`,
      questionJyutping: `maai5 jyun4 ${it.jyut}, seoi1 jiu3 daan1 geoi3 ding6 bong1 nei5 diu6 zo2 keoi5?`,
      questionEn: `For your ${it.en}, do you want the receipt or should I toss it?`,
      questionEs: `Por su compra de ${it.es}, ¿quiere el recibo o lo tiro?`,
      correct: {
        zh: '我要張單據對數，唔該遞畀我。',
        jyutping: 'ngo5 jiu3 zoeng1 daan1 geoi3 deoi3 sou3, m4 goi1 dai6 bei2 ngo5.',
        en: 'I would like the receipt to check the bill, hand it to me please.',
        es: 'Sí quiero el recibo para revisar, pásamelo por favor.',
      },
      wrong: [
        { zh: '尖沙咀海濱今日好大風。', jyutping: 'zim1 saa1 zeoi2 hoi2 ban1 gam1 jat6 hou2 daai6 fung1.', en: 'It is windy on TST promenade today.', es: 'Hace viento en el paseo marítimo.' },
        { zh: '呢度有兩架KMB雙層巴士。', jyutping: 'ni1 dou6 jau5 loeng5 gaa3 KMB soeng1 cang4 baa1 si2.', en: 'There are two double-decker buses.', es: 'Hay dos buses de dos pisos.' },
        { zh: '我鍾意食蛋撻同菠蘿油。', jyutping: 'ngo5 zung1 ji3 sik6 daan6 taat1 tung4 bo1 lo4 jau4.', en: 'I love egg tarts and pineapple buns.', es: 'Me gustan las tartas de huevo.' },
      ],
    }),
    (it: (typeof items)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_711_${i * 6 + 6}`,
      kind: 'shop_7eleven',
      speakerRole: 'Cajero 7-Eleven (店員)',
      questionZh: `八達通餘額唔夠買${it.zh}，要唔要順便增值一百蚊？`,
      questionJyutping: `baat3 daat6 tung1 jyu4 ngaak6 m4 gau3 maai5 ${it.jyut}, jiu3 m4 jiu3 seon6 bin2 zang1 zik6 jat1 baak3 man1?`,
      questionEn: `Low Octopus balance for ${it.en}—want to top up HK$100 here?`,
      questionEs: `Saldo bajo en Octopus para ${it.es}: ¿quiere recargar HK$100 aquí?`,
      correct: {
        zh: '好呀，唔該幫我八達通增值一百蚊現金。',
        jyutping: 'hou2 aa3, m4 goi1 bong1 ngo5 baat3 daat6 tung1 zang1 zik6 jat1 baak3 man1 jin6 gam1.',
        en: 'Yes please, top up HK$100 in cash onto my Octopus card.',
        es: 'Sí por favor, recargue HK$100 en efectivo a mi tarjeta Octopus.',
      },
      wrong: [
        { zh: '我要兩位，多謝。', jyutping: 'ngo5 jiu3 loeng5 wai2, do1 ze6.', en: 'Table for two, thanks.', es: 'Mesa para dos, gracias.' },
        { zh: '山頂風景真係好靚。', jyutping: 'saan1 deng2 fung1 ging2 zan1 hai6 hou2 leng3.', en: 'The Peak scenery is stunning.', es: 'La vista desde The Peak es bella.' },
        { zh: '試身室喺右手邊轉角。', jyutping: 'si3 san1 sat1 hai2 jau6 sau2 bin1 zyun2 gok3.', en: 'Fitting room is around the right corner.', es: 'El probador está a la derecha.' },
      ],
    }),
  ];

  const out: CantoneseQuizQuestion[] = [];
  items.forEach((it, idx) => {
    for (const makeQ of templates) {
      out.push(makeQ(it, idx));
    }
  });
  return out; // 20 * 6 = 120 items
}

function buildMallShopQuestions(): CantoneseQuizQuestion[] {
  const goods: Array<{ zh: string; jyut: string; en: string; es: string; store: string }> = [
    { zh: '波鞋', jyut: 'bo1 haai4', en: 'sneakers', es: 'tenis deportivos', store: 'Zapatería Harbour Mall' },
    { zh: '風褸外套', jyut: 'fung1 lau1 ngoi6 tou3', en: 'windbreaker jacket', es: 'chamarra rompevientos', store: 'Boutique IFC Mall' },
    { zh: '太陽眼鏡', jyut: 'taai3 joeng4 ngaan5 geng2', en: 'sunglasses', es: 'lentes de sol', store: 'Óptica Central' },
    { zh: '無線耳機', jyut: 'mou4 sin3 ji5 gei1', en: 'wireless earbuds', es: 'audífonos inalámbricos', store: 'Tienda Tech IFC' },
    { zh: '背囊書包', jyut: 'bui3 nong4 syu1 baau1', en: 'backpack', es: 'mochila urbana', store: 'Tienda Viajes HK' },
    { zh: '真絲領呔', jyut: 'zan1 si1 leng5 taai1', en: 'silk tie', es: 'corbata de seda', store: 'Sastrería Landmark' },
    { zh: '陶瓷茶壺禮盒', jyut: 'tou4 ci4 caa4 wu2 lai5 hap2', en: 'ceramic tea gift set', es: 'set de té de regalo', store: 'Casa de Té Cityplaza' },
    { zh: '港式蛋卷鐵罐', jyut: 'gong2 sik1 daan6 gyun2 tit3 gun3', en: 'HK egg roll tin box', es: 'lata de barquillos HK', store: 'Panadería HK' },
    { zh: '智能手錶', jyut: 'zi3 nang4 sau2 biu1', en: 'smartwatch', es: 'reloj inteligente', store: 'Relojería TST' },
    { zh: '純棉T恤', jyut: 'seon4 min4 T seot1', en: 'cotton T-shirt', es: 'playera de algodón', store: 'Moda Causeway Bay' },
    { zh: '香港風景明信片', jyut: 'hoeng1 gong2 fung1 ging2 ming4 seon3 pin2', en: 'HK postcard pack', es: 'postales de Hong Kong', store: 'Librería Mall' },
    { zh: '潤手霜禮盒', jyut: 'jeon6 sau2 soeng1 lai5 hap2', en: 'hand cream gift box', es: 'crema de manos', store: 'Farmacia & Cosmética' },
    { zh: '珍珠奶茶 (手搖飲品)', jyut: 'zan1 zyu1 naai5 caa4', en: 'pearl milk tea', es: 'té boba con perlas', store: 'Boba Bar Mall' },
    { zh: '牛仔長褲', jyut: 'ngau4 zai2 coeng4 fu3', en: 'denim jeans', es: 'pantalón mezclilla', store: 'Boutique Denim' },
    { zh: '手提電風扇', jyut: 'sau2 tai4 din6 fung1 sin3', en: 'portable mini fan', es: 'ventilador portátil', store: 'Electro Shop TST' },
    { zh: '老婆餅禮盒', jyut: 'lou5 po4 beng2 lai5 hap2', en: 'wife cake gift box', es: 'cajita de pasteles tradicionales', store: 'Pastelería Tradicional' },
    { zh: '運動鴨舌帽', jyut: 'wan6 dung6 aap3 sit3 mou2', en: 'baseball cap', es: 'gorra deportiva', store: 'Sport Shop Mall' },
    { zh: '護膚保濕面膜', jyut: 'wu6 fu1 bou2 sap1 min6 mok2', en: 'hydrating face mask', es: 'mascarilla facial', store: 'Beauty Central' },
    { zh: 'USB充電寶', jyut: 'USB cung1 din6 bou2', en: 'power bank charger', es: 'batería portátil', store: 'Gadget Corner' },
    { zh: '香港模型小巴', jyut: 'hoeng1 gong2 mou4 jing4 siu2 baa1', en: 'HK minibus die-cast model', es: 'minibús HK a escala', store: 'Souvenirs Hong Kong' },
  ];

  // 6 authentic mall clerk questions x 20 goods = 120 unique questions!
  const scenarios = [
    (g: (typeof goods)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_mall_${i * 6 + 1}`,
      kind: 'mall_shop',
      speakerRole: `Dependienta · ${g.store}`,
      questionZh: `歡迎參觀！呢款${g.zh}今日做緊八折優惠，想唔想睇睇？`,
      questionJyutping: `fun1 jing4 caam1 gun1! ni1 fun2 ${g.jyut} gam1 jat6 zou6 gan2 baat3 zit3 jau1 wai6, soeng2 m4 soeng2 tai2 tai2?`,
      questionEn: `Welcome! This ${g.en} is 20% off ("8-fold") today. Care to take a look?`,
      questionEs: `¡Bienvenido! Hoy este artículo (${g.es}) tiene 20% de descuento. ¿Quiere verlo?`,
      correct: {
        zh: '好呀！請問折實之後賣幾多錢？',
        jyutping: 'hou2 aa3! cing2 man6 zit3 sat6 zi1 hau6 maai6 gei2 do1 cin2?',
        en: 'Sure! How much is it after the discount?',
        es: '¡Claro! ¿Cuánto cuesta ya con el descuento?',
      },
      wrong: [
        { zh: '我要搭頭等車廂。', jyutping: 'ngo5 jiu3 daap3 tau4 dang2 ce1 soeng1.', en: 'I want First Class train car.', es: 'Quiero subir en Primera Clase.' },
        { zh: '請問點去茶樓四號檯？', jyutping: 'cing2 man6 dim2 heoi3 caa4 lau2 sei3 hou6 toi2?', en: 'Where is dim sum table 4?', es: '¿Dónde está la mesa 4?' },
        { zh: '紅綠燈壞咗呀！', jyutping: 'hung4 luk6 dang1 waai6 zo2 aa3!', en: 'The traffic light is broken!', es: '¡El semáforo no funciona!' },
      ],
    }),
    (g: (typeof goods)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_mall_${i * 6 + 2}`,
      kind: 'mall_shop',
      speakerRole: `Dependienta · ${g.store}`,
      questionZh: `呢個${g.zh}有黑色、白色同深藍色，你鍾意邊隻色？`,
      questionJyutping: `ni1 go3 ${g.jyut} jau5 hak1 sik1, baak6 sik1 tung4 sam1 laam4 sik1, nei5 zung1 ji3 bin1 zek3 sik1?`,
      questionEn: `This ${g.en} comes in black, white, and navy. Which color do you prefer?`,
      questionEs: `Tenemos ${g.es} en negro, blanco y azul marino. ¿Qué color prefiere?`,
      correct: {
        zh: '我想睇下深藍色嗰款，唔該攞畀我試下。',
        jyutping: 'ngo5 soeng2 tai2 haa5 sam1 laam4 sik1 go2 fun2, m4 goi1 lo2 bei2 ngo5 si3 haa5.',
        en: 'I would like to check out the navy blue one, please let me try it.',
        es: 'Quiero ver el azul marino, pásamelo para probarlo por favor.',
      },
      wrong: [
        { zh: '唔該一籠蟹籽燒賣。', jyutping: 'm4 goi1 jat1 lung4 haai5 zi2 siu1 maai2.', en: 'One basket of siu mai please.', es: 'Una canasta de siu mai.' },
        { zh: '我哋一行七個人。', jyutping: 'ngo5 dei6 jat1 hang4 cat1 go3 jan4.', en: 'We are a group of 7.', es: 'Somos un grupo de 7.' },
        { zh: '前面的士站有車等緊。', jyutping: 'cin4 min6 dik1 si2 zaam6 jau5 ce1 dang2 gan2.', en: 'Taxis are waiting ahead.', es: 'Hay taxis esperando adelante.' },
      ],
    }),
    (g: (typeof goods)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_mall_${i * 6 + 3}`,
      kind: 'mall_shop',
      speakerRole: `Dependienta · ${g.store}`,
      questionZh: `買${g.zh}係咪自己用定係送禮？需要禮物包裝嗎？`,
      questionJyutping: `maai5 ${g.jyut} hai6 mai6 zi6 gei2 jung6 ding6 hai6 sung3 lai5? seoi1 jiu3 lai5 mat6 baau1 zong1 maa3?`,
      questionEn: `Is the ${g.en} for yourself or a gift? Need gift wrapping?`,
      questionEs: `¿El/la ${g.es} es para usted o para regalo? ¿Quiere envoltura de regalo?`,
      correct: {
        zh: '係送畀朋友做手信，唔該幫我包得靚啲！',
        jyutping: 'hai6 sung3 bei2 pang4 jau5 zou6 sau2 seon3, m4 goi1 bong1 ngo5 baau1 dak1 leng3 di1!',
        en: 'It is a souvenir gift for a friend, please wrap it nicely!',
        es: 'Es un regalo de recuerdo para un amigo, ¡envuélvalo bonito por favor!',
      },
      wrong: [
        { zh: '天星小輪可以過海去中環。', jyutping: 'tin1 sing1 siu2 leon4 ho2 ji5 gwo3 hoi2 heoi3 zung1 waan4.', en: 'Star Ferry crosses to Central.', es: 'El ferry cruza a Central.' },
        { zh: '唔好意思，凍檸茶走甜。', jyutping: 'm4 hou2 ji3 si1, dung3 ning4 caa4 zau2 tim4.', en: 'Iced lemon tea no sugar.', es: 'Té con limón sin azúcar.' },
        { zh: '扶手電梯行緊上去二樓。', jyutping: 'fu4 sau2 din6 tai1 haang4 gan2 soeng5 heoi3 ji6 lau2.', en: 'Escalator goes up to 2F.', es: 'La escalera sube al 2.º piso.' },
      ],
    }),
    (g: (typeof goods)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_mall_${i * 6 + 4}`,
      kind: 'mall_shop',
      speakerRole: `Dependienta · ${g.store}`,
      questionZh: `如果大細唔啱，${g.zh}可以七日內憑單據免費換款。`,
      questionJyutping: `jyu4 gwo2 daai6 sai3 m4 ngaam1, ${g.jyut} ho2 ji5 cat1 jat6 noi6 pang4 daan1 geoi3 min5 fai3 wun6 fun2.`,
      questionEn: `If the fit is off, you can exchange the ${g.en} within 7 days with the receipt.`,
      questionEs: `Si no le queda, puede cambiar (${g.es}) gratis en 7 días con recibo.`,
      correct: {
        zh: '太好喇！咁我安心買呢個新貨，唔該晒。',
        jyutping: 'taai3 hou2 laa3! gam2 ngo5 on1 sam1 maai5 ni1 go3 san1 fo3, m4 goi1 saai3.',
        en: 'Awesome! Then I feel comfortable buying this new one, thanks.',
        es: '¡Excelente! Así lo compro tranquilo, muchas gracias.',
      },
      wrong: [
        { zh: '呢架紅色小巴去旺角。', jyutping: 'ni1 gaa3 hung4 sik1 siu2 baa1 heoi3 wong6 gok3.', en: 'This red minibus goes to Mong Kok.', es: 'Este minibús rojo va a Mong Kok.' },
        { zh: '摩天輪嘅風景好浪漫。', jyutping: 'mo1 tin1 leon4 ge3 fung1 ging2 hou2 long6 maan6.', en: 'The Ferris wheel view is romantic.', es: 'La vista desde la noria es romántica.' },
        { zh: '請畀一碗雲吞麵。', jyutping: 'cing2 bei2 jat1 wun2 wan4 tan1 min6.', en: 'A bowl of wonton noodles please.', es: 'Un plato de fideos wonton.' },
      ],
    }),
    (g: (typeof goods)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_mall_${i * 6 + 5}`,
      kind: 'mall_shop',
      speakerRole: `Dependienta · ${g.store}`,
      questionZh: `我哋收信用卡、八達通同電子支付，買${g.zh}想點畀？`,
      questionJyutping: `ngo5 dei6 sau1 seon3 jung6 kaat1, baat3 daat6 tung1 tung4 din6 zi2 zi1 fu6, maai5 ${g.jyut} soeng2 dim2 bei2?`,
      questionEn: `We accept credit cards, Octopus, and mobile pay. How would you pay for ${g.en}?`,
      questionEs: `Aceptamos tarjeta, Octopus y pago móvil por ${g.es}. ¿Cómo paga?`,
      correct: {
        zh: '用信用卡或者八達通都可以，呢度嘟卡。',
        jyutping: 'jung6 seon3 jung6 kaat1 waak6 ze2 baat3 daat6 tung1 dou1 ho2 ji5, ni1 dou6 dut1 kaat1.',
        en: 'Credit card or Octopus is fine—tapping my card right here.',
        es: 'Con tarjeta o Octopus está bien, aquí toco el lector.',
      },
      wrong: [
        { zh: '前面就係香港藝術館。', jyutping: 'cin4 min6 zau6 hai6 hoeng1 gong2 ngai6 seot6 gun2.', en: 'Ahead is the HK Museum of Art.', es: 'Adelante está el Museo de Arte.' },
        { zh: '巴士上層前面仲有空位。', jyutping: 'baa1 si2 soeng6 cang4 cin4 min6 zung6 jau5 hung1 wai2.', en: 'Front upper deck seats are free.', es: 'Hay asientos libres arriba.' },
        { zh: '今日啲小朋友喺度玩木馬。', jyutping: 'gam1 jat6 di1 siu2 pang4 jau5 hai2 dou6 waan2 muk6 maa5.', en: 'Kids are playing on the carousel.', es: 'Los niños juegan en el carrusel.' },
      ],
    }),
    (g: (typeof goods)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_mall_${i * 6 + 6}`,
      kind: 'mall_shop',
      speakerRole: `Dependienta · ${g.store}`,
      questionZh: `商場會員買${g.zh}可以儲積分換泊車優惠，你係咪會員？`,
      questionJyutping: `soeng1 coeng4 wui2 jyun4 maai5 ${g.jyut} ho2 ji5 cou5 zik1 fan1 wun6 paak3 ce1 jau1 wai6, nei5 hai6 mai6 wui2 jyun4?`,
      questionEn: `Mall members earn points on ${g.en} for parking perks. Are you a member?`,
      questionEs: `Los socios ganan puntos al comprar ${g.es} para estacionamiento. ¿Es socio?`,
      correct: {
        zh: '我仲未登記，不過可以幫我儲分嗎？多謝！',
        jyutping: 'ngo5 zung6 mei6 dang1 gei3, bat1 gwo3 ho2 ji5 bong1 ngo5 cou5 fan1 maa3? do1 ze6!',
        en: 'Not registered yet, can you still help me earn points? Thanks!',
        es: 'Aún no estoy registrado, ¿me ayuda a acumular puntos? ¡Gracias!',
      },
      wrong: [
        { zh: '唔該減冰減甜，多謝。', jyutping: 'm4 goi1 gaam2 bing1 gaam2 tim4, do1 ze6.', en: 'Less ice and less sweet thanks.', es: 'Menos hielo y menos dulce.' },
        { zh: '天台花園可以睇日落。', jyutping: 'tin1 toi2 faa1 jyun2 ho2 ji5 tai2 jat6 lok6.', en: 'Watch the sunset on the rooftop.', es: 'En la azotea se ve el atardecer.' },
        { zh: '我要兩位圓檯，唔好搭檯。', jyutping: 'ngo5 jiu3 loeng5 wai2 jyun4 toi2, m4 hou2 daap3 toi2.', en: 'Round table for 2, no sharing.', es: 'Mesa redonda para 2.' },
      ],
    }),
  ];

  const out: CantoneseQuizQuestion[] = [];
  goods.forEach((g, idx) => {
    for (const makeQ of scenarios) {
      out.push(makeQ(g, idx));
    }
  });
  return out; // 20 * 6 = 120 items
}

function buildTransitQuestions(): CantoneseQuizQuestion[] {
  const destinations: Array<{ zh: string; jyut: string; en: string; es: string }> = [
    { zh: '尖沙咀 (Tsim Sha Tsui)', jyut: 'zim1 saa1 zeoi2', en: 'Tsim Sha Tsui', es: 'Tsim Sha Tsui' },
    { zh: '中環碼頭 (Central Pier)', jyut: 'zung1 waan4 maa5 tau4', en: 'Central Pier', es: 'Muelle de Central' },
    { zh: '北角 (North Point)', jyut: 'bak1 gok3', en: 'North Point', es: 'North Point' },
    { zh: '銅鑼灣 (Causeway Bay)', jyut: 'tung4 lo4 waan1', en: 'Causeway Bay', es: 'Causeway Bay' },
    { zh: '灣仔會展 (Wan Chai)', jyut: 'waan1 zai2', en: 'Wan Chai', es: 'Wan Chai' },
    { zh: '金鐘 (Admiralty)', jyut: 'gam1 zung1', en: 'Admiralty', es: 'Admiralty' },
    { zh: '旺角 (Mong Kok)', jyut: 'wong6 gok3', en: 'Mong Kok', es: 'Mong Kok' },
    { zh: '香港山頂 (The Peak)', jyut: 'saan1 deng2', en: 'Victoria Peak', es: 'Victoria Peak' },
    { zh: '紅磡 (Hung Hom)', jyut: 'hung4 ham3', en: 'Hung Hom', es: 'Hung Hom' },
    { zh: '香港摩天輪 (Observation Wheel)', jyut: 'hoeng1 gong2 mo1 tin1 leon4', en: 'HK Observation Wheel', es: 'Noria de Hong Kong' },
  ];

  // 10 transit scenarios x 10 destinations = 100 unique questions!
  const makers = [
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 1}`,
      kind: 'transit',
      speakerRole: 'Personal de Transporte HK',
      questionZh: `去${d.zh}搭地鐵要喺邊個出口行出去最近？`,
      questionJyutping: `heoi3 ${d.jyut} daap3 dei6 tit3 jiu3 hai2 bin1 go3 ceot1 hau2 haang4 ceot1 heoi3 zeoi3 kan5?`,
      questionEn: `Taking the MTR to ${d.en}, which exit is closest?`,
      questionEs: `Al ir en metro (MTR) a ${d.es}, ¿qué salida queda más cerca?`,
      correct: {
        zh: '睇清楚月台黃色指示牌，跟住海濱出口行就啱喇！',
        jyutping: 'tai2 cing1 co2 jyut6 toi4 wong4 sik1 zi2 si6 paai2, gan1 zyu6 hoi2 ban1 ceot1 hau2 haang4 zau6 ngaam1 laa3!',
        en: 'Follow the yellow concourse signs toward the waterfront exit!',
        es: 'Siga los letreros amarillos hacia la salida del paseo marítimo.',
      },
      wrong: [
        { zh: '唔該給我四雙筷子。', jyutping: 'm4 goi1 kap1 ngo5 sei3 soeng1 faai3 zi2.', en: 'Four pairs of chopsticks please.', es: 'Cuatro pares de palillos.' },
        { zh: '我想試下呢件藍色外套。', jyutping: 'ngo5 soeng2 si3 haa5 ni1 gin6 laam4 sik1 ngoi6 tou3.', en: 'Want to try this blue jacket.', es: 'Quiero probar esa chamarra azul.' },
        { zh: '便利店唔收八達通㗎。', jyutping: 'bin6 lei6 dim3 m4 sau1 baat3 daat6 tung1 gaa3.', en: '7-Eleven rejects Octopus.', es: '7-Eleven no acepta Octopus.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 2}`,
      kind: 'transit',
      speakerRole: 'Conductor de Taxi (的士司機)',
      questionZh: `老闆上車！去${d.zh}行海底隧道定西區隧道好？`,
      questionJyutping: `lou5 baan2 soeng5 ce1! heoi3 ${d.jyut} haang4 hoi2 dai2 seoi6 dou6 ding6 sai1 keoi1 seoi6 dou6 hou2?`,
      questionEn: `Hop in! For ${d.en}, should we take the Cross-Harbour or Western Tunnel?`,
      questionEs: `¡Suba! Para ir a ${d.es}, ¿tomamos el túnel central o el del oeste?`,
      correct: {
        zh: '邊條隧道最快就揀邊條，我趕時間唔該！',
        jyutping: 'bin1 tiu4 seoi6 dou6 zeoi3 faai3 zau6 gaan2 bin1 tiu4, ngo5 gon2 si4 gaan3 m4 goi1!',
        en: 'Whichever tunnel is fastest, I am in a bit of a hurry please!',
        es: 'El túnel que sea más rápido, llevo prisa por favor.',
      },
      wrong: [
        { zh: '麻煩加多兩張嬰兒櫈。', jyutping: 'maa4 faan4 gaa1 do1 loeng5 zoeng1 jing1 ji4 dang3.', en: 'Add two baby chairs.', es: 'Agregue dos sillas de bebé.' },
        { zh: '魚蛋唔好落咖喱汁。', jyutping: 'jyu2 daan2 m4 hou2 lok6 gaa3 lei1 zap1.', en: 'No curry sauce on fishballs.', es: 'Sin salsa curry en las bolitas.' },
        { zh: '呢條牛仔褲太緊喇。', jyutping: 'ni1 tiu4 ngau4 zai2 fu3 taai3 gan2 laa3.', en: 'These jeans are too tight.', es: 'Este pantalón queda apretado.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 3}`,
      kind: 'transit',
      speakerRole: 'Capitán Star Ferry (渡輪船員)',
      questionZh: `往${d.zh}嘅渡輪準備開船！坐上層甲板定下層？`,
      questionJyutping: `wong5 ${d.jyut} ge3 deoi6 leon4 zeon2 bei6 hoi1 syun4! co5 soeng6 cang4 gaap3 baan2 ding6 haa6 cang4?`,
      questionEn: `Ferry to ${d.en} is departing! Upper deck or lower deck?`,
      questionEs: `¡El ferry hacia ${d.es} está zarpando! ¿Cubierta superior o inferior?`,
      correct: {
        zh: '坐上層可以吹海風睇風景，非常舒服！',
        jyutping: 'co5 soeng6 cang4 ho2 ji5 ceoi1 hoi2 fung1 tai2 fung1 ging2, fei1 soeng4 syu1 fuk6!',
        en: 'Upper deck to enjoy the sea breeze and harbour views!',
        es: '¡En la cubierta superior para disfrutar la brisa y la vista del puerto!',
      },
      wrong: [
        { zh: '我要買一盒鳳梨酥。', jyutping: 'ngo5 jiu3 maai5 jat1 hap2 fung6 lei4 sou1.', en: 'I want pineapple cakes.', es: 'Quiero pastelitos de piña.' },
        { zh: '呢隻奶茶要半糖走冰。', jyutping: 'ni1 zek3 naai5 caa4 jiu3 bun3 tong4 zau2 bing1.', en: 'Milk tea half sugar no ice.', es: 'Té con leche sin hielo.' },
        { zh: '請問幾位飲茶？', jyutping: 'cing2 man6 gei2 wai2 jam2 caa4?', en: 'How many for tea?', es: '¿Cuántos son para té?' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 4}`,
      kind: 'transit',
      speakerRole: 'Chofer Minibús HK (小巴司機)',
      questionZh: `呢架綠色小巴經${d.zh}，落車記得大聲講咩？`,
      questionJyutping: `ni1 gaa3 luk6 sik1 siu2 baa1 ging1 ${d.jyut}, lok6 ce1 gei3 dak1 daai6 seng1 gong2 me1?`,
      questionEn: `This green minibus passes ${d.en}. What do you shout when getting off?`,
      questionEs: `Este minibús verde pasa por ${d.es}. ¿Qué grita al bajar?`,
      correct: {
        zh: '「前面有落，唔該！」（司機就會停車）',
        jyutping: 'cin4 min6 jau5 lok6, m4 goi1!',
        en: '"Getting off ahead, please!" (Jau lok, m goi!)',
        es: '"¡Bajo adelante, por favor!" (Yau lok, m goi!)',
      },
      wrong: [
        { zh: '「恭喜發財，利是逗來！」', jyutping: 'gung1 hei2 faat3 coi4!', en: '"Happy New Year!"', es: '"¡Feliz Año Nuevo!"' },
        { zh: '「幫我叮熱個蛋撻！」', jyutping: 'bong1 ngo5 ding1 jit6 go3 daan6 taat1!', en: '"Microwave my egg tart!"', es: '"¡Caliente mi tarta!"' },
        { zh: '「幾多張大人櫈？」', jyutping: 'gei2 do1 zoeng1 daai6 jan4 dang3?', en: '"How many adult chairs?"', es: '"¿Cuántas sillas?"' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 5}`,
      kind: 'transit',
      speakerRole: 'Tranvía Ding Ding (香港電車)',
      questionZh: `坐叮叮車去${d.zh}，落車嗰陣應該喺邊個門畀錢？`,
      questionJyutping: `co5 ding1 ding1 ce1 heoi3 ${d.jyut}, lok6 ce1 go2 zan6 jing1 goi1 hai2 bin1 go3 mun4 bei2 cin2?`,
      questionEn: `Riding the Ding Ding tram toward ${d.en}, which door do you pay & exit from?`,
      questionEs: `En el tranvía Ding Ding rumbo a ${d.es}, ¿por qué puerta paga y baja?`,
      correct: {
        zh: '後門上車、前門拍八達通畀三蚊落車！',
        jyutping: 'hau6 mun4 soeng5 ce1, cin4 mun4 paak3 baat3 daat6 tung1 bei2 saam1 man1 lok6 ce1!',
        en: 'Board at the rear door, tap Octopus HK$3 and exit at the front!',
        es: 'Se sube por detrás, ¡y se paga HK$3 al bajar por la puerta delantera!',
      },
      wrong: [
        { zh: '企喺車頂唔使畀錢。', jyutping: 'kei5 hai2 ce1 deng2 m4 sai2 bei2 cin2.', en: 'Stand on the roof for free.', es: 'En el techo es gratis.' },
        { zh: '要同車長講想要卡位。', jyutping: 'jiu3 tung4 ce1 zoeng2 gong2 soeng2 jiu3 kaa1 wai2.', en: 'Ask driver for a dining booth.', es: 'Pedir mesa sofá al chofer.' },
        { zh: '要先去七十一買飛。', jyutping: 'jiu3 sin1 heoi3 cat1 sap6 jat1 maai5 fei1.', en: 'Buy ticket at 7-Eleven first.', es: 'Comprar boleto en 7-Eleven.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 6}`,
      kind: 'transit',
      speakerRole: 'Guía Bus KMB (巴士站大使)',
      questionZh: `去${d.zh}嘅KMB雙層巴士就到站，入閘上車要注意啲咩？`,
      questionJyutping: `heoi3 ${d.jyut} ge3 KMB soeng1 cang4 baa1 si2 zau6 dou3 zaam6, jap6 zaap6 soeng5 ce1 jiu3 zyu3 ji3 di1 me1?`,
      questionEn: `Your KMB bus to ${d.en} is arriving. What is the local boarding rule?`,
      questionEs: `Llega el autobús KMB hacia ${d.es}. ¿Cuál es la costumbre al subir?`,
      correct: {
        zh: '順序排隊上車，前門拍八達通，坐上層要扣安全帶！',
        jyutping: 'seon6 zeoi6 paai4 deoi2 soeng5 ce1, cin4 mun4 paak3 baat3 daat6 tung1, co5 soeng6 cang4 jiu3 kau3 on1 cyun4 daai2!',
        en: 'Queue neatly, tap Octopus at the front door, and buckle up upstairs!',
        es: '¡Hacer fila ordenada, pagar al subir y abrochar cinturón arriba!',
      },
      wrong: [
        { zh: '上車要帶兩支雨傘。', jyutping: 'soeng5 ce1 jiu3 daai3 loeng5 zi1 jyu5 saan3.', en: 'Must bring two umbrellas.', es: 'Traer dos paraguas.' },
        { zh: '要喺茶樓先可以上車。', jyutping: 'jiu3 hai2 caa4 lau2 sin1 ho2 ji5 soeng5 ce1.', en: 'Board inside dim sum hall.', es: 'Subir dentro del restaurante.' },
        { zh: '唔好睇電子顯示屏。', jyutping: 'm4 hou2 tai2 din6 zi2 hin2 si6 ping4.', en: 'Ignore the LED display.', es: 'Ignorar la pantalla LED.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 7}`,
      kind: 'transit',
      speakerRole: 'Anfitriona Noria (摩天輪接待員)',
      questionZh: `歡迎嚟${d.zh}摩天輪！你有Gold VIP通行證，想點上車廂？`,
      questionJyutping: `fun1 jing4 lei4 ${d.jyut} mo1 tin1 leon4! nei5 jau5 Gold VIP tung1 hang4 zing3, soeng2 dim2 soeng5 ce1 soeng1?`,
      questionEn: `Welcome near the Observation Wheel (${d.en})! You hold a Gold VIP Pass—how do you board?`,
      questionEs: `¡Bienvenido junto a la noria (${d.es})! Tienes Pase Gold VIP, ¿cómo subes?`,
      correct: {
        zh: '我有Gold VIP快證，唔使排隊直接入金色VIP車廂坐低！',
        jyutping: 'ngo5 jau5 Gold VIP faai3 zing3, m4 sai2 paai4 deoi2 zik6 zip3 jap6 gam1 sik1 VIP ce1 soeng1 co5 dai1!',
        en: 'I have the Gold VIP Express Pass—skip the queue straight into the Gold VIP cabin!',
        es: '¡Tengo Pase Gold VIP: paso directo sin fila y me siento en la cabina VIP dorada!',
      },
      wrong: [
        { zh: '我去後巷等兩個鐘。', jyutping: 'ngo5 heoi3 hau6 hong2 dang2 loeng5 go3 zung1.', en: 'Wait two hours in the alley.', es: 'Esperar dos horas atrás.' },
        { zh: '我想買三碗雲吞麵上車。', jyutping: 'ngo5 soeng2 maai5 saam1 wun2 wan4 tan1 min6.', en: 'Buy 3 wonton noodles.', es: 'Comprar 3 fideos.' },
        { zh: '呢度係地下室停車場。', jyutping: 'ni1 dou6 hai6 dei6 haa6 sat1 ting4 ce1 coeng4.', en: 'This is a basement garage.', es: 'Esto es estacionamiento.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 8}`,
      kind: 'transit',
      speakerRole: 'Asistente MTR (港鐵站務員)',
      questionZh: `喺站內搵去${d.zh}嘅月台，八達通入閘前有咩提示？`,
      questionJyutping: `hai2 zaam6 noi6 wan2 heoi3 ${d.jyut} ge3 jyut6 toi4, baat3 daat6 tung1 jap6 zaap6 cin4 jau5 me1 tai4 si6?`,
      questionEn: `Heading to the platform for ${d.en}, any reminder before tapping through the MTR gate?`,
      questionEs: `Al ir al andén rumbo a ${d.es}, ¿qué se recuerda antes del torniquete?`,
      correct: {
        zh: '請保持車廂同月台飲食禁止（唔好飲水食嘢），靠右企定左邊行。',
        jyutping: 'cing2 bou2 ci4 ce1 soeng1 tung4 jyut6 toi4 jam2 sik6 gam3 zi2, kaau3 jau6 kei5 ding6 zo2 bin1 haang4.',
        en: 'No eating/drinking inside paid MTR areas, and stand right on escalators!',
        es: '¡Prohibido comer/beber dentro del MTR y quédese a la derecha en la escalera!',
      },
      wrong: [
        { zh: '可以喺車廂開派對食燒鵝。', jyutping: 'ho2 ji5 hai2 ce1 soeng1 sik6 siu1 ngo4.', en: 'Eat roast goose on the train.', es: 'Comer ganso asado en el tren.' },
        { zh: '搭地鐵唔可以用八達通。', jyutping: 'daap3 dei6 tit3 m4 ho2 ji5 jung6 baat3 daat6 tung1.', en: 'Octopus banned in MTR.', es: 'MTR no acepta Octopus.' },
        { zh: '要行落去十樓地庫。', jyutping: 'jiu3 haang4 lok6 heoi3 sap6 lau2 dei6 fu3.', en: 'Walk down 10 floors.', es: 'Bajar 10 pisos.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 9}`,
      kind: 'transit',
      speakerRole: 'Operador Puente Victoria (跨海橋務員)',
      questionZh: `渣車經過過海大橋去${d.zh}，睇到邊兩個海傍區？`,
      questionJyutping: `zaa1 ce1 ging1 gwo3 gwo3 hoi2 daai6 kiu4 heoi3 ${d.jyut}, tai2 dou3 bin1 loeng5 go3 hoi2 bong2 keoi1?`,
      questionEn: `Driving across the harbour bridge toward ${d.en}, which two waterfronts connect here?`,
      questionEs: `Al cruzar el puente hacia ${d.es}, ¿qué dos zonas conecta Victoria Harbour?`,
      correct: {
        zh: '九龍尖沙咀同埋港島中環・北角！',
        jyutping: 'gau2 lung4 zim1 saa1 zeoi2 tung4 maai4 gong2 dou2 zung1 waan4 bak1 gok3!',
        en: 'Kowloon Tsim Sha Tsui and Hong Kong Island (Central / North Point)!',
        es: '¡Kowloon Tsim Sha Tsui y la Isla de Hong Kong (Central / North Point)!',
      },
      wrong: [
        { zh: '巴黎同埋倫敦。', jyutping: 'baa1 lai4 tung4 maai4 leon4 deon1.', en: 'Paris and London.', es: 'París y Londres.' },
        { zh: '要坐熱氣球先到。', jyutping: 'jiu3 co5 jit6 hei3 kau4 sin1 dou3.', en: 'Requires hot air balloon.', es: 'Solo en globo aerostático.' },
        { zh: '我想要四張圓檯。', jyutping: 'ngo5 soeng2 jiu3 sei3 zoeng1 jyun4 toi2.', en: 'I want four round tables.', es: 'Quiero cuatro mesas redondas.' },
      ],
    }),
    (d: (typeof destinations)[number], i: number): CantoneseQuizQuestion => ({
      id: `q_tr_${i * 10 + 10}`,
      kind: 'transit',
      speakerRole: 'Voz Estación Central',
      questionZh: `想快啲到達${d.zh}睇風景，問路時最有禮貌嘅廣東話開頭係？`,
      questionJyutping: `soeng2 faai3 di1 dou3 daat6 ${d.jyut} tai2 fung1 ging2, man6 lou6 si4 zeoi3 jau5 lai5 maau6 ge3 gwong2 dung1 waa2 hoi1 tau4 hai6?`,
      questionEn: `Asking directions to ${d.en}, what is the most polite Cantonese opener?`,
      questionEs: `Al pedir indicaciones hacia ${d.es}, ¿cómo se empieza educadamente en cantonés?`,
      correct: {
        zh: `「唔該借問聲，請問${d.zh.split(' ')[0]}點行呀？」`,
        jyutping: `m4 goi1 ze3 man6 seng1, cing2 man6 ${d.jyut} dim2 haang4 aa3?`,
        en: `"Excuse me, may I ask how to walk to ${d.en}?" (M goi ze man seng...)`,
        es: `"Disculpe, ¿me indica cómo llegar a ${d.es}?" (M goi ze man seng...)`,
      },
      wrong: [
        { zh: '「唔好講嘢！」', jyutping: 'm4 hou2 gong2 je5!', en: '"Do not talk!"', es: '"¡No hable!"' },
        { zh: '「畀三個膠袋！」', jyutping: 'bei2 saam1 go3 gaau1 doi2!', en: '"Give 3 bags!"', es: '"¡Déme 3 bolsas!"' },
        { zh: '「熱奶茶落冰塊！」', jyutping: 'jit6 naai5 caa4 lok6 bing1 faai3!', en: '"Put ice in hot tea!"', es: '"¡Ponga hielo al té!"' },
      ],
    }),
  ];

  const out: CantoneseQuizQuestion[] = [];
  destinations.forEach((d, idx) => {
    for (const makeQ of makers) {
      out.push(makeQ(d, idx));
    }
  });
  return out; // 10 * 10 = 100 items
}

function buildStreetNpcQuestions(): CantoneseQuizQuestion[] {
  const topics: Array<{
    zh: string;
    jyut: string;
    en: string;
    es: string;
    okZh: string;
    okJyut: string;
    okEn: string;
    okEs: string;
  }> = [
    {
      zh: '早晨！今日天氣幾好喎，你去邊度玩呀？',
      jyut: 'zou2 san4! gam1 jat6 tin1 hei3 gei2 hou2 wo3, nei5 heoi3 bin1 dou6 waan2 aa3?',
      en: 'Good morning! Lovely weather today—where are you heading?',
      es: '¡Buenos días! Qué buen clima hoy, ¿a dónde vas a pasear?',
      okZh: '早晨！我想行海濱花園，順便學幾句廣東話！',
      okJyut: 'zou2 san4! ngo5 soeng2 haang4 hoi2 ban1 faa1 jyun2, seon6 bin2 hok6 gei2 geoi3 gwong2 dung1 waa2!',
      okEn: 'Good morning! Strolling the promenade and practicing Cantonese!',
      okEs: '¡Buenos días! Paseando por la bahía y practicando cantonés.',
    },
    {
      zh: '你講廣東話幾準喎！學咗幾耐呀？',
      jyut: 'nei5 gong2 gwong2 dung1 waa2 gei2 zeon2 wo3! hok6 zo2 gei2 noi6 aa3?',
      en: 'Your Cantonese sounds accurate! How long have you studied?',
      es: '¡Tu cantonés suena muy bien! ¿Cuánto tiempo llevas estudiando?',
      okZh: '多謝讚賞！我仲學習緊九聲六調，每日練習！',
      okJyut: 'do1 ze6 zaan3 soeng2! ngo5 zung6 hok6 zaap6 gan2 gau2 sing1 luk6 diu6, mui5 jat6 lin6 zaap6!',
      okEn: 'Thanks for the compliment! Still practicing the 9 tones daily!',
      okEs: '¡Gracias por el cumplido! Sigo practicando los tonos todos los días.',
    },
    {
      zh: '食咗飯未呀？（香港人最親切問候！）',
      jyut: 'sik6 zo2 faan6 mei6 aa3?',
      en: 'Have you eaten yet? (Classic affectionate HK greeting!)',
      es: '¿Ya comiste? (¡Saludo clásico cariñoso de Hong Kong!)',
      okZh: '未呀，啱啱想去茶樓嘆一盅兩件（飲茶點心）！',
      okJyut: 'mei6 aa3, ngaam1 ngaam1 soeng2 heoi3 caa4 lau2 taan3 jat1 zung1 loeng5 gin6!',
      okEn: 'Not yet! About to enjoy yum cha dim sum at the tea house!',
      okEs: 'Todavía no, ¡justo voy a disfrutar Dim Sum en el restaurante!',
    },
    {
      zh: '夜晚八點維港有幻彩詠香江同煙花，睇唔睇？',
      jyut: 'je6 maan5 baat3 dim2 wai4 gong2 jau5 waan6 coi2 wing6 hoeng1 gong1, tai2 m4 tai2?',
      en: 'At 8 PM Victoria Harbour has the Symphony of Lights & fireworks—watching?',
      es: 'A las 8 PM hay luces y fuegos artificiales en Victoria Harbour, ¿los ves?',
      okZh: '一定要睇！喺星光大道睇維港夜景最靚！',
      okJyut: 'jat1 ding6 jiu3 tai2! hai2 sing1 gwong1 daai6 dou6 tai2 wai4 gong2 je6 ging2 zeoi3 leng3!',
      okEn: 'Definitely! Avenue of Stars has the best harbour night view!',
      okEs: '¡Seguro! Desde Avenue of Stars se ve espectacular.',
    },
    {
      zh: '你試過港式蛋撻同菠蘿油未？邊樣好食啲？',
      jyut: 'nei5 si3 gwo3 gong2 sik1 daan6 taat1 tung4 bo1 lo4 jau4 mei6? bin1 joeng6 hou2 sik6 di1?',
      en: 'Have you tried HK egg tarts and butter pineapple buns? Which is better?',
      es: '¿Has probado la tarta de huevo y el pan de piña? ¿Cuál te gusta más?',
      okZh: '兩樣都超好食！啱啱出爐熱辣辣最正！',
      okJyut: 'loeng5 joeng6 dou1 ciu1 hou2 sik6! ngaam1 ngaam1 ceot1 lou4 jit6 laat6 laat6 zeoi3 zeng3!',
      okEn: 'Both are awesome! Piping hot fresh out of the oven is the best!',
      okEs: '¡Los dos están deliciosos, recién horneados son lo máximo!',
    },
    {
      zh: '落雨唔怕，香港商場同天橋大部分都有瓦遮頭。',
      jyut: 'lok6 jyu5 m4 paa3, hoeng1 gong2 soeng1 coeng4 tung4 tin1 kiu4 daai6 bou6 fan6 dou1 jau5 ngaa5 ze1 tau4.',
      en: 'Do not worry about rain—HK malls and footbridges keep you dry!',
      es: 'No temas la lluvia, ¡los centros comerciales y puentes tienen techo!',
      okZh: '係呀！香港行街好方便，四通八達！',
      okJyut: 'hai6 aa3! hoeng1 gong2 haang4 gaai1 hou2 fong1 bin6, sei3 tung1 baat3 daat6!',
      okEn: 'Yes! Walking around HK malls is super well-connected!',
      okEs: '¡Sí! Caminar por Hong Kong conectado es comodísimo.',
    },
    {
      zh: '想買香港特色手信送畀家人，有咩推介？',
      jyut: 'soeng2 maai5 hoeng1 gong2 dak6 sik1 sau2 seon3 sung3 bei2 gaa1 jan4, jau5 me1 teoi1 gaai3?',
      en: 'Want to buy HK specialty souvenirs for family—any recommendation?',
      es: '¿Qué recuerdo típico de HK recomiendas regalar a la familia?',
      okZh: '可以買老婆餅、蝴蝶酥或者茶葉禮盒，好得體！',
      okJyut: 'ho2 ji5 maai5 lou5 po4 beng2, wu4 dip6 sou1 waak6 ze2 caa4 jip6 lai5 hap2, hou2 dak1 tai2!',
      okEn: 'Wife cakes, palmier pastries, or fine tea gift boxes are thoughtful!',
      okEs: '¡Pastelillos tradicionales, hojaldres o cajas de té quedan geniales!',
    },
    {
      zh: '請問「唔該」同「多謝」喺廣東話有咩分別？',
      jyut: 'cing2 man6 m4 goi1 tung4 do1 ze6 hai2 gwong2 dung1 waa2 jau5 me1 fan1 bit6?',
      en: 'What is the difference between "m goi" and "do ze" in Cantonese?',
      es: '¿Qué diferencia hay entre "m goi" y "do ze" en cantonés?',
      okZh: '人哋幫你忙講「唔該」，人哋送禮畀你講「多謝」！',
      okJyut: 'jan4 dei6 bong1 nei5 mong4 gong2 m4 goi1, jan4 dei6 sung3 lai5 bei2 nei5 gong2 do1 ze6!',
      okEn: '"M goi" is for favors/service; "Do ze" is for gifts & compliments!',
      okEs: '"M goi" es por favores o servicio; "¡Do ze" es por regalos o cumplidos!',
    },
    {
      zh: '星光大道仲有李小龍銅像同明星手印，你影相未？',
      jyut: 'sing1 gwong1 daai6 dou6 zung6 jau5 lei5 siu2 lung4 tung4 zoeng6 tung4 ming4 sing1 sau2 jan3, nei5 jing2 soeng2 mei6?',
      en: 'Avenue of Stars has Bruce Lee statue & celebrity handprints—taken photos yet?',
      es: 'En Avenue of Stars está la estatua de Bruce Lee y huellas—¿ya tomaste foto?',
      okZh: '影咗喇！仲同好多香港電影海報影相添！',
      okJyut: 'jing2 zo2 laa3! zung6 tung4 hou2 do1 hoeng1 gong2 din6 jing2 hoi2 bou3 jing2 soeng2 tim1!',
      okEn: 'Yes! I also snapped photos along the HK cinema plaques!',
      okEs: '¡Sí! ¡Y también tomé fotos en las placas de cine de HK!',
    },
    {
      zh: '中環海濱有旋轉木馬同摩天輪，啲小朋友玩得好開心！',
      jyut: 'zung1 waan4 hoi2 ban1 jau5 syun4 zyun2 muk6 maa5 tung4 mo1 tin1 leon4, di1 siu2 pang4 jau5 waan2 dak1 hou2 hoi1 sam1!',
      en: 'Central harbourfront has the carousel and Observation Wheel—kids love it!',
      es: '¡En Central están el carrusel y la noria, los niños se divierten muchísimo!',
      okZh: '係呀！坐上摩天輪仲可以360度望晒成個維港！',
      okJyut: 'hai6 aa3! co5 soeng5 mo1 tin1 leon4 zung6 ho2 ji5 360 dou6 mong6 saai3 sing4 go3 wai4 gong2!',
      okEn: 'Yes! Riding the Observation Wheel gives a 360° view over Victoria Harbour!',
      okEs: '¡Sí! Desde la noria se ve todo Victoria Harbour en 360°!',
    },
  ];

  // Expand 10 rich topics x 10 distinct HK local speakers/situations = 100 unique questions -> Total = 60 + 120 + 120 + 100 + 100 = 500!
  const districtContexts = [
    { role: 'Abuelo Chan (星光大道)', ctxZh: '喺尖沙咀散步時：', ctxJyut: 'hai2 zim1 saa1 zeoi2: ', ctxEn: '[Tsim Sha Tsui] ', ctxEs: '[Tsim Sha Tsui] ' },
    { role: 'Corredor Sam (海濱長廊)', ctxZh: '喺海濱跑步途中：', ctxJyut: 'hai2 hoi2 ban1: ', ctxEn: '[Waterfront] ', ctxEs: '[Paseo Marítimo] ' },
    { role: 'Ejecutiva May (中環IFC)', ctxZh: '喺中環放工時間：', ctxJyut: 'hai2 zung1 waan4: ', ctxEn: '[Central IFC] ', ctxEs: '[Central IFC] ' },
    { role: 'Guía Chloe (中環碼頭)', ctxZh: '喺中環碼頭旁邊：', ctxJyut: 'hai2 zung1 waan4 maa5 tau4: ', ctxEn: '[Central Pier] ', ctxEs: '[Muelle Central] ' },
    { role: 'Vecino Ming (北角春秧街)', ctxZh: '喺北角電車街：', ctxJyut: 'hai2 bak1 gok3: ', ctxEn: '[North Point] ', ctxEs: '[North Point] ' },
    { role: 'Turista Mei (香港文化中心)', ctxZh: '喺文化中心廣場：', ctxJyut: 'hai2 man4 faa3 zung1 sam1: ', ctxEn: '[Cultural Centre] ', ctxEs: '[Centro Cultural] ' },
    { role: 'Amiga Joy (維園草地)', ctxZh: '喺維多利亞公園野餐：', ctxJyut: 'hai2 wai4 jyun4: ', ctxEn: '[Victoria Park] ', ctxEs: '[Victoria Park] ' },
    { role: 'Vendedor Kwok (銅鑼灣)', ctxZh: '喺銅鑼灣熱鬧街頭：', ctxJyut: 'hai2 tung4 lo4 waan1: ', ctxEn: '[Causeway Bay] ', ctxEs: '[Causeway Bay] ' },
    { role: 'Conserje Carmen (商場大堂)', ctxZh: '喺商場服務台：', ctxJyut: 'hai2 soeng1 coeng4: ', ctxEn: '[Harbour Mall] ', ctxEs: '[Mall HK] ' },
    { role: 'Estudiante Leo (山頂纜車旁)', ctxZh: '喺山頂風景區：', ctxJyut: 'hai2 saan1 deng2: ', ctxEn: '[The Peak] ', ctxEs: '[The Peak] ' },
  ];

  const wrongPool: CantoneseQuizOptionSeed[] = [
    { zh: '幫我開冷氣機同換檯布。', jyutping: 'bong1 ngo5 hoi1 laang5 hei3 gei1.', en: 'Turn on AC and change tablecloth.', es: 'Prenda el clima y cambie el mantel.' },
    { zh: '我張八達通唔見咗一隻耳機。', jyutping: 'ngo5 zoeng1 baat3 daat6 tung1 m4 gin3 zo2.', en: 'I lost one earbud on my Octopus.', es: 'Perdí un audífono.' },
    { zh: '請給我三張膠袋坐的士。', jyutping: 'cing2 kap1 ngo5 saam1 zoeng1 gaau1 doi2.', en: 'Give 3 plastic bags for taxi.', es: 'Tres bolsas plásticas para el taxi.' },
    { zh: '我唔識游水所以搭微波爐。', jyutping: 'ngo5 m4 sik1 jau4 seoi2.', en: 'Cannot swim so take microwave.', es: 'No sé nadar así que uso microondas.' },
  ];

  const out: CantoneseQuizQuestion[] = [];
  let qNum = 1;
  districtContexts.forEach((dc, dIdx) => {
    topics.forEach((tp, tIdx) => {
      const wStart = (dIdx + tIdx) % wrongPool.length;
      const w1 = wrongPool[wStart];
      const w2 = wrongPool[(wStart + 1) % wrongPool.length];
      const w3 = wrongPool[(wStart + 2) % wrongPool.length];
      out.push({
        id: `q_npc_${qNum++}`,
        kind: 'street_npc',
        speakerRole: dc.role,
        questionZh: `${dc.ctxZh}${tp.zh}`,
        questionJyutping: `${dc.ctxJyut}${tp.jyut}`,
        questionEn: `${dc.ctxEn}${tp.en}`,
        questionEs: `${dc.ctxEs}${tp.es}`,
        correct: {
          zh: tp.okZh,
          jyutping: tp.okJyut,
          en: tp.okEn,
          es: tp.okEs,
        },
        wrong: [w1, w2, w3],
      });
    });
  });

  return out; // 10 * 10 = 100 items
}

function buildYouthAndKidsQuestions(): CantoneseQuizQuestion[] {
  const out: CantoneseQuizQuestion[] = [];

  // 1. 70 Questions from HK Girls (Chicas · 香港女生): 10 topics x 7 variations
  const girlPersonas: Array<{ id: string; role: string; ctxZh: string; ctxJyut: string; ctxEn: string; ctxEs: string }> = [
    { id: 'g1', role: 'Chica en café K11 (香港女生)', ctxZh: '我同朋友飲嘢，', ctxJyut: 'ngo5 tung4 pang4 jau5 jam2 je5, ', ctxEn: 'With my friends for drinks, ', ctxEs: 'Tomando algo con amigas, ' },
    { id: 'g2', role: 'Estudiante en TST (女學生)', ctxZh: '放學去行街，', ctxJyut: 'fong3 hok6 heoi3 haang4 gaai1, ', ctxEn: 'Walking around after class, ', ctxEs: 'Paseando tras clase, ' },
    { id: 'g3', role: 'Chica en Harbour City (女生)', ctxZh: '喺商場睇緊衫，', ctxJyut: 'hai2 soeng1 coeng4 tai2 gan2 saam1, ', ctxEn: 'Checking outfits in the mall, ', ctxEs: 'Mirando ropa en el centro comercial, ' },
    { id: 'g4', role: 'Chica en Avenue of Stars (女生)', ctxZh: '喺海邊影緊相，', ctxJyut: 'hai2 hoi2 bin1 jing2 gan2 soeng2, ', ctxEn: 'Taking photos by the harbour, ', ctxEs: 'Haciendo fotos junto al puerto, ' },
    { id: 'g5', role: 'Chica en Causeway Bay (港女)', ctxZh: '銅鑼灣好多人呀，', ctxJyut: 'tung4 lo4 waan1 hou2 do1 jan4 aa3, ', ctxEn: 'Causeway Bay is so lively, ', ctxEs: 'Causeway Bay está muy animado, ' },
    { id: 'g6', role: 'Chica en pastelería HK (女生)', ctxZh: '想買蛋撻做下午茶，', ctxJyut: 'soeng2 maai5 daan6 taat1 zou6 haa6 ng5 caa4, ', ctxEn: 'Buying egg tarts for tea time, ', ctxEs: 'Comprando tartaletas para la merienda, ' },
    { id: 'g7', role: 'Chica en MTR Central (女白領)', ctxZh: '我趕住搭地鐵返工，', ctxJyut: 'ngo5 gon2 zyu6 daap3 dei6 tit3 faan1 gung1, ', ctxEn: 'Heading to work by MTR, ', ctxEs: 'Yendo al trabajo en MTR, ' },
  ];

  const girlTopics: Array<{
    zh: string; jyut: string; en: string; es: string;
    okZh: string; okJyut: string; okEn: string; okEs: string;
  }> = [
    {
      zh: '呢間珍珠奶茶好唔好飲？', jyut: 'ni1 gaan1 zan1 zyu1 naai5 caa4 hou2 m4 hou2 jam2?', en: 'Is this bubble milk tea good?', es: '¿Está bueno este té con burbujas?',
      okZh: '超好飲！少甜就最啱。', okJyut: 'ciu1 hou2 jam2! siu2 tim4 zau6 zeoi3 ngaam1.', okEn: 'So good! Less sweet is perfect.', okEs: '¡Buenísimo! Con menos azúcar está perfecto.',
    },
    {
      zh: '可以幫我哋影張相嗎？', jyut: 'ho2 ji5 bong1 ngo5 dei6 jing2 zoeng1 soeng2 maa3?', en: 'Could you take a photo for us?', es: '¿Nos puedes sacar una foto?',
      okZh: '好呀，一二三笑啦！', okJyut: 'hou2 aa3, jat1 ji6 saam1 siu3 laa1!', okEn: 'Sure, 1-2-3 smile!', okEs: '¡Claro, uno, dos, tres, sonríe!',
    },
    {
      zh: '呢件外套襯唔襯我呀？', jyut: 'ni1 gin6 ngoi6 tou3 can3 m4 can3 ngo5 aa3?', en: 'Does this jacket suit me?', es: '¿Me queda bien esta chaqueta?',
      okZh: '好靚呀，好襯你！', okJyut: 'hou2 leng3 aa3, hou2 can3 nei5!', okEn: 'So pretty, it suits you well!', okEs: '¡Muy bonita, te queda genial!',
    },
    {
      zh: '週末你會唔會去睇戲？', jyut: 'zau1 mut6 nei5 wui5 m4 wui5 heoi3 tai2 hei3?', en: 'Are you going to the cinema this weekend?', es: '¿Vas al cine este fin de semana?',
      okZh: '會呀，一齊買飛睇！', okJyut: 'wui5 aa3, jat1 cai4 maai5 fei1 tai2!', okEn: 'Yes, let us buy tickets together!', okEs: '¡Sí, compremos entradas juntos!',
    },
    {
      zh: '呢度邊度有好食甜品？', jyut: 'ni1 dou6 bin1 dou6 jau5 hou2 sik6 tim4 ban2?', en: 'Where can we find good desserts here?', es: '¿Dónde hay buenos postres por aquí?',
      okZh: '轉角有間楊枝甘露好正！', okJyut: 'zyun3 gok3 jau5 gaan1 joeng4 zi1 gam1 lou6 hou2 zeng3!', okEn: 'Around the corner there is amazing mango sago!', okEs: '¡A la vuelta hay un sago de mango increíble!',
    },
    {
      zh: '你鍾意聽邊首廣東歌？', jyut: 'nei5 zung1 ji3 teng1 bin1 sau2 gwong2 dung1 go1?', en: 'Which Cantopop song do you like?', es: '¿Qué canción de cantopop te gusta?',
      okZh: '我好鍾意經典廣東歌！', okJyut: 'ngo5 hou2 zung1 ji3 ging1 din2 gwong2 dung1 go1!', okEn: 'I love classic Cantopop!', okEs: '¡Me encanta el cantopop clásico!',
    },
    {
      zh: '你覺得香港夜景靚唔靚？', jyut: 'nei5 gok3 dak1 hoeng1 gong2 je6 ging2 leng3 m4 leng3?', en: 'Do you think Hong Kong at night is pretty?', es: '¿Te parece bonita la vista nocturna de Hong Kong?',
      okZh: '好震撼，燈光好迷人！', okJyut: 'hou2 zan3 ham6, dang1 gwong1 hou2 mai4 jan4!', okEn: 'Stunning, the lights are mesmerizing!', okEs: '¡Impresionante, las luces son fascinantes!',
    },
    {
      zh: '今次行街你想買乜嘢？', jyut: 'gam1 ci3 haang4 gaai1 nei5 soeng2 maai5 mat1 je5?', en: 'What do you want to shop for today?', es: '¿Qué quieres comprar hoy de paseo?',
      okZh: '我想買護膚品同手信。', okJyut: 'ngo5 soeng2 maai5 wu6 fu1 ban2 tung4 sau2 seon3.', okEn: 'I want skincare and souvenirs.', okEs: 'Quiero cosmética y recuerdos.',
    },
    {
      zh: '你平時飲凍檸茶定凍奶茶？', jyut: 'nei5 ping4 si4 jam2 dung3 ning4 caa4 ding6 dung3 naai5 caa4?', en: 'Do you usually drink iced lemon tea or iced milk tea?', es: '¿Sueles pedir té de limón helado o té con leche helado?',
      okZh: '我鍾意凍檸茶走甜。', okJyut: 'ngo5 zung1 ji3 dung3 ning4 caa4 zau2 tim4.', okEn: 'I like iced lemon tea with no sugar.', okEs: 'Me gusta el té de limón helado sin azúcar.',
    },
    {
      zh: '下次再一齊去維港行下啦！', jyut: 'haa6 ci3 zoi3 jat1 cai4 heoi3 wai4 gong2 haang4 haa5 laa1!', en: 'Let us stroll along Victoria Harbour again next time!', es: '¡Volvamos a pasear por Victoria Harbour la próxima vez!',
      okZh: '好呀，約實你啦！', okJyut: 'hou2 aa3, joek3 sat6 nei5 laa1!', okEn: 'Sure, it is a deal!', okEs: '¡Hecho, quedamos entonces!',
    },
  ];

  girlPersonas.forEach((gp, pIdx) => {
    girlTopics.forEach((tp, tIdx) => {
      const w1 = girlTopics[(tIdx + 1) % girlTopics.length];
      const w2 = girlTopics[(tIdx + 3) % girlTopics.length];
      const w3 = girlTopics[(tIdx + 6) % girlTopics.length];
      out.push({
        id: `youth_girl_${gp.id}_${tIdx}`,
        kind: 'street_npc',
        speakerRole: gp.role,
        questionZh: `${gp.ctxZh}${tp.zh}`,
        questionJyutping: `${gp.ctxJyut}${tp.jyut}`,
        questionEn: `${gp.ctxEn}${tp.en}`,
        questionEs: `${gp.ctxEs}${tp.es}`,
        correct: { zh: tp.okZh, jyutping: tp.okJyut, en: tp.okEn, es: tp.okEs },
        wrong: [
          { zh: w1.okZh, jyutping: w1.okJyut, en: w1.okEn, es: w1.okEs },
          { zh: w2.okZh, jyutping: w2.okJyut, en: w2.okEn, es: w2.okEs },
          { zh: w3.okZh, jyutping: w3.okJyut, en: w3.okEn, es: w3.okEs },
        ],
      });
      void pIdx;
    });
  }); // 7 * 10 = 70 questions

  // 2. 70 Questions from HK Boys (Chicos · 香港男生): 10 topics x 7 variations
  const boyPersonas: Array<{ id: string; role: string; ctxZh: string; ctxJyut: string; ctxEn: string; ctxEs: string }> = [
    { id: 'b1', role: 'Chico en cancha TST (香港男生)', ctxZh: '啱啱打完波，', ctxJyut: 'ngaam1 ngaam1 daa2 jyun4 bo1, ', ctxEn: 'Just finished playing ball, ', ctxEs: 'Acabo de jugar al baloncesto, ' },
    { id: 'b2', role: 'Estudiante en Mong Kok (男學生)', ctxZh: '我喺旺角睇波鞋，', ctxJyut: 'ngo5 hai2 wong6 gok3 tai2 bo1 haai4, ', ctxEn: 'Checking sneakers in Mong Kok, ', ctxEs: 'Mirando zapatillas en Mong Kok, ' },
    { id: 'b3', role: 'Chico en Star Ferry (男生)', ctxZh: '坐緊天星小輪過海，', ctxJyut: 'co5 gan2 tin1 sing1 siu2 leon4 gwo3 hoi2, ', ctxEn: 'Crossing on the Star Ferry, ', ctxEs: 'Cruzando en el Star Ferry, ' },
    { id: 'b4', role: 'Chico gamer en Sham Shui Po (男生)', ctxZh: '啱啱買咗新手掣，', ctxJyut: 'ngaam1 ngaam1 maai5 zo2 san1 sau2 zai3, ', ctxEn: 'Just bought a new controller, ', ctxEs: 'Acabo de comprar un mando nuevo, ' },
    { id: 'b5', role: 'Chico en ruta The Peak (行山男生)', ctxZh: '我準備行上太平山，', ctxJyut: 'ngo5 zeon2 bei6 haang4 soeng5 taai3 ping4 saan1, ', ctxEn: 'Preparing to hike up The Peak, ', ctxEs: 'Preparándome para subir a The Peak, ' },
    { id: 'b6', role: 'Chico en puesto street food (男生)', ctxZh: '肚餓去買魚蛋，', ctxJyut: 'tou5 ngo6 heoi3 maai5 jyu4 daan2, ', ctxEn: 'Hungry and grabbing fishballs, ', ctxEs: 'Con hambre comprando fishballs, ' },
    { id: 'b7', role: 'Chico repartidor GoGoVan (速遞員)', ctxZh: '剛送完件休息陣，', ctxJyut: 'gong1 sung3 jyun4 gin6 jau1 sik1 zan6, ', ctxEn: 'Taking a break after delivery, ', ctxEs: 'Descansando tras entregar un paquete, ' },
  ];

  const boyTopics: Array<{
    zh: string; jyut: string; en: string; es: string;
    okZh: string; okJyut: string; okEn: string; okEs: string;
  }> = [
    {
      zh: '你平時鍾意打籃球定踢足球？', jyut: 'nei5 ping4 si4 zung1 ji3 daa2 laam4 kau4 ding6 tek3 zuk1 kau4?', en: 'Do you like basketball or soccer?', es: '¿Prefieres baloncesto o fútbol?',
      okZh: '我鍾意打籃球多啲！', okJyut: 'ngo5 zung1 ji3 daa2 laam4 kau4 do1 di1!', okEn: 'I like playing basketball more!', okEs: '¡Me gusta más el baloncesto!',
    },
    {
      zh: '去尖沙咀搭地鐵快定巴士快？', jyut: 'heoi3 zim1 saa1 zeoi2 daap3 dei6 tit3 faai3 ding6 baa1 si2 faai3?', en: 'Is the MTR or bus faster to TST?', es: '¿Es más rápido el MTR o el autobús a TST?',
      okZh: '地鐵唔會塞車，最快！', okJyut: 'dei6 tit3 m4 wui5 sak1 ce1, zeoi3 faai3!', okEn: 'MTR avoids traffic, fastest!', okEs: '¡El MTR evita atascos, es lo más rápido!',
    },
    {
      zh: '呢串咖喱魚蛋辣唔辣呀？', jyut: 'ni1 cyun3 gaa3 lei1 jyu4 daan2 laat6 m4 laat6 aa3?', en: 'Are these curry fishballs spicy?', es: '¿Pican estas fishballs al curry?',
      okZh: '小辣啱啱好，好好食！', okJyut: 'siu2 laat6 ngaam1 ngaam1 hou2, hou2 hou2 sik6!', okEn: 'Mildly spicy is just right, delicious!', okEs: '¡Poco picantes están perfectas, buenísimas!',
    },
    {
      zh: '你識唔識睇呢隻遊戲點玩？', jyut: 'nei5 sik1 m4 sik1 tai2 ni1 zek3 jau4 hei3 dim2 waan2?', en: 'Do you know how to play this game?', es: '¿Sabes cómo se juega a este juego?',
      okZh: '識呀，我教你一齊玩！', okJyut: 'sik1 aa3, ngo5 gaau3 nei5 jat1 cai4 waan2!', okEn: 'Yes, let me teach you so we can play!', okEs: '¡Sí, te enseño y jugamos juntos!',
    },
    {
      zh: '上山頂要行幾耐左右？', jyut: 'soeng5 saan1 deng2 jiu3 haang4 gei2 noi6 zo2 jau6?', en: 'About how long is the hike to The Peak?', es: '¿Cuánto se tarda más o menos en subir a The Peak?',
      okZh: '慢慢行大約四十五分鐘。', okJyut: 'maan6 maan6 haang4 daai6 joek3 sei3 sap6 ng5 fan1 zung1.', okEn: 'At a relaxed pace, about 45 minutes.', okEs: 'Caminando tranquilo, unos 45 minutos.',
    },
    {
      zh: '呢條橋過去中環好近喎！', jyut: 'ni1 tiu4 kiu4 gwo3 heoi3 zung1 waan4 hou2 gan6 wo3!', en: 'This bridge makes Central so close!', es: '¡Por este puente se llega muy rápido a Central!',
      okZh: '係呀，風景仲好開揚！', okJyut: 'hai6 aa3, fung1 ging2 zung6 hou2 hoi1 joeng4!', okEn: 'Yes, and the view is super open!', okEs: '¡Sí, y además las vistas son despejadas!',
    },
    {
      zh: '你有冇帶夠水同風褸呀？', jyut: 'nei5 jau5 mou5 daai3 gau3 seoi2 tung4 fung1 lau1 aa3?', en: 'Did you bring enough water and a windbreaker?', es: '¿Trajiste suficiente agua y un cortavientos?',
      okZh: '帶齊晒喇，唔該關心！', okJyut: 'daai3 cai4 saai3 laa3, m4 goi1 gwaan1 sam1!', okEn: 'Brought it all, thanks for caring!', okEs: '¡Lo traje todo, gracias por preguntar!',
    },
    {
      zh: '呢架紅色小巴去唔去旺角？', jyut: 'ni1 gaa3 hung4 sik1 siu2 baa1 heoi3 m4 heoi3 wong6 gok3?', en: 'Does this red minibus go to Mong Kok?', es: '¿Este minibús rojo va a Mong Kok?',
      okZh: '去呀，落車記得叫有落！', okJyut: 'heoi3 aa3, lok6 ce1 gei3 dak1 giu3 jau5 lok6!', okEn: 'Yes, remember to shout "jau5 lok6" to get off!', okEs: '¡Sí, recuerda decir "jau5 lok6" para bajar!',
    },
    {
      zh: '得閒一齊踩單車好唔好？', jyut: 'dak1 haan4 jat1 cai4 caai2 daan1 ce1 hou2 m4 hou2?', en: 'Want to go cycling together when free?', es: '¿Salimos en bici juntos cuando estés libre?',
      okZh: '好主意呀，叫埋朋友啦！', okJyut: 'hou2 zyu2 ji3 aa3, giu3 maai4 pang4 jau5 laa1!', okEn: 'Great idea, invite friends too!', okEs: '¡Buena idea, avisemos también a los amigos!',
    },
    {
      zh: '你覺得我哋學校附近點樣？', jyut: 'nei5 gok3 dak1 ngo5 dei6 hok6 haau6 fu6 gan6 dim2 joeng2?', en: 'What do you think about our school neighborhood?', es: '¿Qué te parece la zona de nuestro colegio?',
      okZh: '好方便，又多嘢食！', okJyut: 'hou2 fong1 bin6, jau6 do1 je5 sik6!', okEn: 'Super convenient and lots of food!', okEs: '¡Muy práctico y con mucha comida!',
    },
  ];

  boyPersonas.forEach((bp) => {
    boyTopics.forEach((tp, tIdx) => {
      const w1 = boyTopics[(tIdx + 2) % boyTopics.length];
      const w2 = boyTopics[(tIdx + 4) % boyTopics.length];
      const w3 = boyTopics[(tIdx + 7) % boyTopics.length];
      out.push({
        id: `youth_boy_${bp.id}_${tIdx}`,
        kind: 'street_npc',
        speakerRole: bp.role,
        questionZh: `${bp.ctxZh}${tp.zh}`,
        questionJyutping: `${bp.ctxJyut}${tp.jyut}`,
        questionEn: `${bp.ctxEn}${tp.en}`,
        questionEs: `${bp.ctxEs}${tp.es}`,
        correct: { zh: tp.okZh, jyutping: tp.okJyut, en: tp.okEn, es: tp.okEs },
        wrong: [
          { zh: w1.okZh, jyutping: w1.okJyut, en: w1.okEn, es: w1.okEs },
          { zh: w2.okZh, jyutping: w2.okJyut, en: w2.okEn, es: w2.okEs },
          { zh: w3.okZh, jyutping: w3.okJyut, en: w3.okEn, es: w3.okEs },
        ],
      });
    });
  }); // 7 * 10 = 70 questions

  // 3. 60 Questions from HK Children (Niños y Niñas · 小朋友): 10 topics x 6 variations
  const kidPersonas: Array<{ id: string; role: string; ctxZh: string; ctxJyut: string; ctxEn: string; ctxEs: string }> = [
    { id: 'k1', role: 'Niña en el carrusel (小朋友)', ctxZh: '我好開心呀，', ctxJyut: 'ngo5 hou2 hoi1 sam1 aa3, ', ctxEn: 'I am so happy, ', ctxEs: '¡Estoy muy contenta! ' },
    { id: 'k2', role: 'Niño junto a la noria (小男孩)', ctxZh: '爸爸媽媽帶我嚟玩，', ctxJyut: 'baa4 baa1 maa4 maa1 daai3 ngo5 lai4 waan2, ', ctxEn: 'Mom and Dad brought me to play, ', ctxEs: 'Papá y mamá me trajeron a jugar, ' },
    { id: 'k3', role: 'Niña con helado (小女孩)', ctxZh: '喺公園散步嗰陣，', ctxJyut: 'hai2 gung1 jyun2 saan3 bou6 go2 zan6, ', ctxEn: 'While strolling in the park, ', ctxEs: 'Paseando por el parque, ' },
    { id: 'k4', role: 'Niño de paseo en familia (小朋友)', ctxZh: '哥哥姐姐你睇呀，', ctxJyut: 'go4 go1 ze4 ze2 nei5 tai2 aa3, ', ctxEn: 'Look big brother/sister, ', ctxEs: '¡Mira amigo/a! ' },
    { id: 'k5', role: 'Niña en el autobús (小女孩)', ctxZh: '我哋坐雙層巴士，', ctxJyut: 'ngo5 dei6 co5 soeng1 cang4 baa1 si2, ', ctxEn: 'Riding the double-decker bus, ', ctxEs: 'Yendo en el autobús de dos pisos, ' },
    { id: 'k6', role: 'Niño viendo barcos (小男孩)', ctxZh: '維港好多大船呀，', ctxJyut: 'wai4 gong2 hou2 do1 daai6 syun4 aa3, ', ctxEn: 'So many big ships in the harbour, ', ctxEs: '¡Hay muchos barcos grandes en la bahía! ' },
  ];

  const kidTopics: Array<{
    zh: string; jyut: string; en: string; es: string;
    okZh: string; okJyut: string; okEn: string; okEs: string;
  }> = [
    {
      zh: '呢隻旋轉木馬係乜嘢顏色呀？', jyut: 'ni1 zek3 syun4 zyun2 muk6 maa5 hai6 mat1 je5 ngaan4 sik1 aa3?', en: 'What color is this carousel horse?', es: '¿De qué color es este caballito del carrusel?',
      okZh: '係金色同紅色，好靚呀！', okJyut: 'hai6 gam1 sik1 tung4 hung4 sik1, hou2 leng3 aa3!', okEn: 'It is gold and red, so pretty!', okEs: '¡Es dorado y rojo, qué bonito!',
    },
    {
      zh: '摩天輪轉到最高驚唔驚呀？', jyut: 'mo1 tin1 leon4 zyun3 dou3 zeoi3 gou1 geng1 m4 geng1 aa3?', en: 'Are you scared at the top of the Ferris wheel?', es: '¿Te da miedo arriba en la noria?',
      okZh: '唔驚呀，可以睇晒成個海！', okJyut: 'm4 geng1 aa3, ho2 ji5 tai2 saai3 sing4 go3 hoi2!', okEn: 'Not scared, you can see the whole harbour!', okEs: '¡No, desde arriba se ve todo el mar!',
    },
    {
      zh: '你鍾意食朱古力定士多啤梨雪糕？', jyut: 'nei5 zung1 ji3 sik6 zyu1 gu1 lik1 ding6 si6 do1 be1 lei2 syut3 gou1?', en: 'Do you like chocolate or strawberry ice cream?', es: '¿Te gusta el helado de chocolate o de fresa?',
      okZh: '我最鍾意士多啤梨味！', okJyut: 'ngo5 zeoi3 zung1 ji3 si6 do1 be1 lei2 mei6!', okEn: 'I love strawberry flavor the most!', okEs: '¡Mi favorito es el de fresa!',
    },
    {
      zh: '數下嗰邊有幾隻大熊貓？', jyut: 'sou2 haa5 go2 bin1 jau5 gei2 zek3 daai6 hung4 maau1?', en: 'Count how many pandas are over there!', es: '¡Cuenta cuántos pandas hay allí!',
      okZh: '一、二、三，總共有三隻！', okJyut: 'jat1, ji6, saam1, zung2 gung6 jau5 saam1 zek3!', okEn: 'One, two, three — three in total!', okEs: '¡Uno, dos, tres, hay tres en total!',
    },
    {
      zh: '落雨記住帶遮同著雨褸呀！', jyut: 'lok6 jyu5 gei3 zyu6 daai3 ze1 tung4 zoek3 jyu5 lau1 aa3!', en: 'Remember an umbrella and raincoat when it rains!', es: '¡Recuerda llevar paraguas y chubasquero si llueve!',
      okZh: '知道喇，唔該你！', okJyut: 'zi1 dou3 laa3, m4 goi1 nei5!', okEn: 'Got it, thank you!', okEs: '¡Entendido, muchas gracias!',
    },
    {
      zh: '過馬路要拖實爸爸媽媽隻手！', jyut: 'gwo3 maa5 lou6 jiu3 to1 sat6 baa4 baa1 maa4 maa1 zek3 sau2!', en: 'Hold Mom and Dad’s hand when crossing the road!', es: '¡Hay que dar la mano a papá y mamá al cruzar!',
      okZh: '好呀，我會睇綠燈！', okJyut: 'hou2 aa3, ngo5 wui5 tai2 luk6 dang1!', okEn: 'Okay, I will watch for the green light!', okEs: '¡Vale, miraré la luz verde!',
    },
    {
      zh: '今晚會唔會有煙花睇呀？', jyut: 'gam1 maan5 wui5 m4 wui5 jau5 jin1 faa1 tai2 aa3?', en: 'Will there be fireworks to watch tonight?', es: '¿Habrá fuegos artificiales esta noche?',
      okZh: '希望有啦，一定好閃！', okJyut: 'hei1 mong6 jau5 laa1, jat1 ding6 hou2 sim2!', okEn: 'I hope so, they will sparkle so brightly!', okEs: '¡Ojalá sí, seguro brillan muchísimo!',
    },
    {
      zh: '你可以講聲早晨同唔該嗎？', jyut: 'nei5 ho2 ji5 gong2 seng1 zou2 san4 tung4 m4 goi1 maa3?', en: 'Can you say good morning and thank you?', es: '¿Sabes decir buenos días y gracias?',
      okZh: '早晨！唔該晒你呀！', okJyut: 'zou2 san4! m4 goi1 saai3 nei5 aa3!', okEn: 'Good morning! Thank you very much!', okEs: '¡Buenos días! ¡Muchas gracias!',
    },
    {
      zh: '呢架大船係唔係天星小輪呀？', jyut: 'ni1 gaa3 daai6 syun4 hai6 m4 hai6 tin1 sing1 siu2 leon4 aa3?', en: 'Is that big boat the Star Ferry?', es: '¿Ese barco grande es el Star Ferry?',
      okZh: '係呀，係綠白色嗰架！', okJyut: 'hai6 aa3, hai6 luk6 baak6 sik1 go2 gaa3!', okEn: 'Yes, the green and white one!', okEs: '¡Sí, el verde y blanco!',
    },
    {
      zh: '聽日我想再嚟呢個公園玩！', jyut: 'ting1 jat6 ngo5 soeng2 zoi3 lai4 ni1 go3 gung1 jyun2 waan2!', en: 'Tomorrow I want to come play at this park again!', es: '¡Mañana quiero volver a jugar a este parque!',
      okZh: '拜拜啦，下次見！', okJyut: 'baai1 baai3 laa1, haa6 ci3 gin3!', okEn: 'Bye bye, see you next time!', okEs: '¡Adiós, hasta la próxima!',
    },
  ];

  kidPersonas.forEach((kp) => {
    kidTopics.forEach((tp, tIdx) => {
      const w1 = kidTopics[(tIdx + 1) % kidTopics.length];
      const w2 = kidTopics[(tIdx + 4) % kidTopics.length];
      const w3 = kidTopics[(tIdx + 7) % kidTopics.length];
      out.push({
        id: `youth_kid_${kp.id}_${tIdx}`,
        kind: 'street_npc',
        speakerRole: kp.role,
        questionZh: `${kp.ctxZh}${tp.zh}`,
        questionJyutping: `${kp.ctxJyut}${tp.jyut}`,
        questionEn: `${kp.ctxEn}${tp.en}`,
        questionEs: `${kp.ctxEs}${tp.es}`,
        correct: { zh: tp.okZh, jyutping: tp.okJyut, en: tp.okEn, es: tp.okEs },
        wrong: [
          { zh: w1.okZh, jyutping: w1.okJyut, en: w1.okEn, es: w1.okEs },
          { zh: w2.okZh, jyutping: w2.okJyut, en: w2.okEn, es: w2.okEs },
          { zh: w3.okZh, jyutping: w3.okJyut, en: w3.okEn, es: w3.okEs },
        ],
      });
    });
  }); // 6 * 10 = 60 questions

  return out; // 70 + 70 + 60 = 200 items
}

export const CANTONESE_QUIZ_500: CantoneseQuizQuestion[] = [
  ...buildRestaurantSeatingQuestions(), // 60
  ...build7ElevenQuestions(),           // 120
  ...buildMallShopQuestions(),          // 120
  ...buildTransitQuestions(),           // 100
  ...buildStreetNpcQuestions(),         // 100
  ...buildYouthAndKidsQuestions(),      // 200 (70 girls, 70 boys, 60 kids)
]; // Total: exact 700 questions!

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function buildShuffledQuizRound(
  kind: QuizTriggerKind,
  excludeIds: Set<string>,
  overrideSpeakerName?: string,
  overrideVenueName?: string
): ShuffledQuizRound {
  const kindPool = CANTONESE_QUIZ_500.filter((q) => q.kind === kind);
  const candidates = kindPool.filter((q) => !excludeIds.has(q.id));
  const pool = candidates.length > 0 ? candidates : kindPool;
  const picked = pool[Math.floor(Math.random() * pool.length)] || CANTONESE_QUIZ_500[0];

  // For restaurants: strictly 5 options (1 correct + 4 wrong). For shops/NPC/transit: strictly 4 options (1 correct + 3 wrong).
  const wrongLimit = kind === 'restaurant_seating' ? 4 : 3;
  const rawOptions: ShuffledQuizOption[] = [
    { ...picked.correct, isCorrect: true },
    ...picked.wrong.slice(0, wrongLimit).map((w) => ({ ...w, isCorrect: false })),
  ];

  // Always randomize the position of the correct answer on every visit
  const shuffledOptions = shuffleArray(rawOptions);

  return {
    id: picked.id,
    kind: picked.kind,
    speakerName: overrideSpeakerName || picked.speakerRole,
    venueName: overrideVenueName || 'Hong Kong',
    questionZh: picked.questionZh,
    questionJyutping: picked.questionJyutping,
    questionEn: picked.questionEn,
    questionEs: picked.questionEs,
    options: shuffledOptions,
  };
}

export interface FourChoiceOption {
  id: string;
  labelEs: string;
  labelEn: string;
  replyEs: string;
  replyEn: string;
  cantonese?: string;
  jyutping?: string;
  xpBonus: number;
  hkdBonus: number;
  isFunny?: boolean;
}

export interface FourChoiceMissionDialogue {
  id: string;
  npcMatch: string;
  titleEs: string;
  promptEs: string;
  promptEn: string;
  options: [FourChoiceOption, FourChoiceOption, FourChoiceOption, FourChoiceOption];
}

export const FILIPINA_FUNNY_ENGLISH_LINES: string[] = [
  'Haha! If my boss asks where I am, tell him I am inspecting the sea breeze for science!',
  'OMG, your Cantonese accent is so cute! Say "m4 goi1" one more time and I will give you extra adobo!',
  'Wait—did that Tesla just fly over the Star Ferry? Only in Hong Kong, haha!',
  'My friend says Victoria Harbour looks brighter when we laugh—so we are basically power plants today!',
  'Careful with the spicy milk tea, last time I woke up speaking fluent Dim Sum!',
];

export const FOUR_CHOICE_MISSIONS: FourChoiceMissionDialogue[] = [
  {
    id: 'm4_filipina_bay_laugh',
    npcMatch: 'filipina',
    titleEs: 'Risas en la Bahía con las Amigas Filipinas',
    promptEs: 'Las chicas filipinas sonríen y te bromean en inglés junto al mar.',
    promptEn: 'Hey friend! Come sit with us—why did the seagull refuse to pay the Star Ferry fare?',
    options: [
      {
        id: 'opt_1',
        labelEs: 'Because it already had a "wing-pass"! 😂',
        labelEn: 'Because it already had a wing-pass!',
        replyEs: '¡Hahaha! ¡Buenísimo! Toma una foto con nosotras frente a la bahía.',
        replyEn: 'Hahaha! You made us laugh so hard! Sit with us anytime!',
        cantonese: '好好笑呀！一齊坐低影相啦！',
        jyutping: 'hou2 hou2 siu3 aa3! jat1 cai4 co5 dai1 jing2 soeng2 laa1!',
        xpBonus: 80,
        hkdBonus: 25,
        isFunny: true,
      },
      {
        id: 'opt_2',
        labelEs: 'Because it lost its Octopus Card in the water!',
        labelEn: 'Because it lost its Octopus Card in the water!',
        replyEs: '¡JAJAJA! Un pulpo real se llevó la tarjeta Octopus!',
        replyEn: 'OMG haha! An actual octopus stole the Octopus card!',
        cantonese: '八達通跌落海俾八爪魚拎咗呀！',
        jyutping: 'baat3 daat6 tung1 dit3 lok6 hoi2 bei2 baat3 zaau2 jyu4 ling1 zo2 aa3!',
        xpBonus: 90,
        hkdBonus: 30,
        isFunny: true,
      },
      {
        id: 'opt_3',
        labelEs: '¿Me enseñáis a decir "gracias" en cantonés?',
        labelEn: 'Can you teach me thank you in Cantonese?',
        replyEs: 'Claro! Se dice "m4 goi1" (唔該) para favores y "do1 ze6" (多謝) para regalos.',
        replyEn: 'Sure! Say m4 goi1 for service and do1 ze6 for gifts!',
        cantonese: '唔該晒你！多謝！',
        jyutping: 'm4 goi1 saai3 nei5! do1 ze6!',
        xpBonus: 70,
        hkdBonus: 15,
      },
      {
        id: 'opt_4',
        labelEs: '¿Queréis subir a dar una vuelta en el BYD volador?',
        labelEn: 'Want to ride in my flying BYD car?',
        replyEs: '¡SIII! ¡Nos encanta! Invítanos al coche y volemos sobre TST!',
        replyEn: 'YESSS haha! Invite us into the car and let us fly over Victoria Harbour!',
        cantonese: '好呀！一齊上飛天電動車啦！',
        jyutping: 'hou2 aa3! jat1 cai4 soeng5 fei1 tin1 din6 dung6 ce1 laa1!',
        xpBonus: 110,
        hkdBonus: 40,
        isFunny: true,
      },
    ],
  },
  {
    id: 'm4_byd_dealership',
    npcMatch: 'byd',
    titleEs: 'Entrega VIP en el Concesionario BYD',
    promptEs: 'La asesora elegante del concesionario BYD te da la bienvenida.',
    promptEn: 'Welcome to BYD Flagship Hong Kong! Which experience would you like to unlock?',
    options: [
      {
        id: 'byd_1',
        labelEs: 'Sacar el superdeportivo Yangwang U9',
        labelEn: 'Take out Yangwang U9 Hypercar',
        replyEs: 'Excelente elección: 1300 CV, suspensión Disus-X y modo vuelo activado.',
        replyEn: 'Excellent choice—1300HP with hover mode ready at the pickup bay.',
        cantonese: '仰望 U9 已經準備好，喺取車區等緊你！',
        jyutping: 'joeng5 mong6 U9 ji5 ging1 zeon2 bei6 hou2!',
        xpBonus: 140,
        hkdBonus: 50,
      },
      {
        id: 'byd_2',
        labelEs: 'Probar el Yangwang U8 Anfibio en el mar',
        labelEn: 'Test Yangwang U8 Amphibious on water',
        replyEs: 'Modo flotación activado: puedes entrar directo al agua en Victoria Harbour.',
        replyEn: 'Floating mode armed—drive straight into Victoria Harbour!',
        cantonese: '仰望 U8 可以落水航行呀！',
        jyutping: 'joeng5 mong6 U8 ho2 ji5 lok6 seoi2 hong4 haang4 aa3!',
        xpBonus: 150,
        hkdBonus: 60,
      },
      {
        id: 'byd_3',
        labelEs: 'Consultar el horario del barco BYD Explorer No.1',
        labelEn: 'Check BYD Explorer No.1 ship schedule',
        replyEs: 'Zarpa a las 17:00 (5 PM) desde el muelle lejano oeste y regresa a las 18:00 (6 PM).',
        replyEn: 'It departs daily at 5:00 PM from the far west pier and returns at 6:00 PM.',
        cantonese: '運輸船下午五點開船，六點返到碼頭。',
        jyutping: 'wan6 syu1 syun4 haa6 ng5 ng5 dim2 hoi1 syun4!',
        xpBonus: 100,
        hkdBonus: 30,
      },
      {
        id: 'byd_4',
        labelEs: 'Reservar plaza para 4 amigos en el BYD Tang',
        labelEn: 'Book 4 passenger seats in BYD Tang',
        replyEs: 'Perfecto, puedes invitar a cualquiera desde el botón de acompañante.',
        replyEn: 'Done—invite friends and they will ride right beside you!',
        cantonese: '歡迎叫埋朋友一齊坐車兜風！',
        jyutping: 'fun1 jing4 giu3 maai4 pang4 jau5 jat1 cai4 co5 ce1!',
        xpBonus: 95,
        hkdBonus: 25,
      },
    ],
  },
  {
    id: 'm4_harbour_captain',
    npcMatch: 'captain',
    titleEs: 'Capitán de Victoria Harbour e Islas',
    promptEs: 'Un capitán te invita a explorar el océano expandido y las nuevas islas.',
    promptEn: 'Ahoy! Any vessel in the harbour has a realistic cockpit now. Where to?',
    options: [
      {
        id: 'cap_1',
        labelEs: 'Navegar hacia Lamma Island (南丫島)',
        labelEn: 'Sail to Lamma Island',
        replyEs: 'Pon rumbo suroeste hacia el faro de Lamma Island.',
        replyEn: 'Steer southwest toward the Lamma lighthouse!',
        cantonese: '向西南駛去南丫島燈塔！',
        jyutping: 'hoeng3 sai1 naam4 sai2 heoi3 naam4 aa1 dou2 dang1 taap3!',
        xpBonus: 120,
        hkdBonus: 45,
      },
      {
        id: 'cap_2',
        labelEs: 'Rodear la isla de Cheung Chau (長洲)',
        labelEn: 'Circle Cheung Chau island',
        replyEs: 'Cuidado con la corriente al oeste de Cheung Chau; ¡buen viento!',
        replyEn: 'Mind the breeze west of Cheung Chau—fair winds!',
        cantonese: '去長洲記住睇清楚海流呀！',
        jyutping: 'heoi3 coeng4 zau1 gei3 zyu6 tai2 cing1 co2 hoi2 lau4!',
        xpBonus: 120,
        hkdBonus: 40,
      },
      {
        id: 'cap_3',
        labelEs: 'Inspeccionar las Islas Ninepin del Este',
        labelEn: 'Inspect East Ninepin Islands',
        replyEs: 'Sigue hacia el este siguiendo el radar del cockpit.',
        replyEn: 'Keep an east heading on your cockpit radar.',
        cantonese: '睇住雷達向東行去果洲群島。',
        jyutping: 'tai2 zyu6 leoi4 daat6 hoeng3 dung1 haang4!',
        xpBonus: 130,
        hkdBonus: 50,
      },
      {
        id: 'cap_4',
        labelEs: 'Escoltar el buque BYD Ro-Ro a las 17:00',
        labelEn: 'Escort the BYD Ro-Ro ship at 5 PM',
        replyEs: '¡Gran misión! A las 5 PM suelta amarras en el muelle oeste.',
        replyEn: 'Great mission! At 5 PM sharp it casts off from the west pier!',
        cantonese: '五點準時喺西碼頭護航 BYD 運輸船！',
        jyutping: 'ng5 dim2 zeon2 si4 hai2 sai1 maa5 tau4!',
        xpBonus: 160,
        hkdBonus: 70,
      },
    ],
  },
];

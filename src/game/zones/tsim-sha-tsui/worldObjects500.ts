import * as THREE from 'three';
import { StarPlaqueInfo, WorldObjectInfo } from '../../types';

export const STAR_PLAQUES: StarPlaqueInfo[] = [
  {
    id: 'star_bruce_lee',
    celebrityZh: '李小龍 · BRUCE LEE',
    celebrityEn: 'Bruce Lee (1940–1973)',
    titleEs: 'Estrella del Paseo de las Estrellas · Leyenda de las Artes Marciales',
    year: '1971 · Furia Oriental',
    bioEs: 'Ícono mundial del cine y del Kung Fu criado en Hong Kong. Su estatua y placa dominan el paseo marítimo de Tsim Sha Tsui.',
    x: 88,
    z: 36.5,
  },
  {
    id: 'star_jackie_chan',
    celebrityZh: '成龍 · JACKIE CHAN',
    celebrityEn: 'Jackie Chan',
    titleEs: 'Estrella de Acción y Comedia de Hong Kong',
    year: '1978 · El Mono Borracho',
    bioEs: 'Maestro de las acrobacias urbanas de Kowloon y embajador cultural del cine cantonés.',
    x: 72,
    z: 36.5,
  },
  {
    id: 'star_anita_mui',
    celebrityZh: '梅艷芳 · ANITA MUI',
    celebrityEn: 'Anita Mui (1963–2003)',
    titleEs: 'Reina del Cantopop y Cine Clásico HK',
    year: '1987 · Rouge',
    bioEs: 'Conocida como la "Hija de Hong Kong", su voz marcó la época dorada de la música en Kowloon y Central.',
    x: 78,
    z: 36.5,
  },
  {
    id: 'star_wong_kar_wai',
    celebrityZh: '王家衛 · WONG KAR-WAI',
    celebrityEn: 'Wong Kar-wai',
    titleEs: 'Director de Cine Poético de Hong Kong',
    year: '2000 · In the Mood for Love',
    bioEs: 'Retrató la luz nocturna, los letreros de neón y las calles lluviosas de Tsim Sha Tsui y North Point.',
    x: 96,
    z: 36.5,
  },
  {
    id: 'star_chow_yun_fat',
    celebrityZh: '周潤發 · CHOW YUN-FAT',
    celebrityEn: 'Chow Yun-fat',
    titleEs: 'Leyenda del Cine Dramático de Hong Kong',
    year: '1986 · A Better Tomorrow',
    bioEs: 'Famoso por su cercanía con los vecinos viajando en MTR y paseando por Victoria Harbour.',
    x: 103,
    z: 36.5,
  },
  {
    id: 'star_leslie_cheung',
    celebrityZh: '張國榮 · LESLIE CHEUNG',
    celebrityEn: 'Leslie Cheung (1956–2003)',
    titleEs: 'Estrella Inmortal del Cantopop y Cine',
    year: '1993 · Farewell My Concubine',
    bioEs: 'Adorado por su elegancia artística frente al horizonte nocturno de Victoria Harbour.',
    x: 110,
    z: 36.5,
  },
];

interface ObjectTemplate {
  category: string;
  nameZh: string;
  jyutping: string;
  nameEs: string;
  nameEn: string;
  descriptionEs: string;
  color: string;
  sx: number;
  sy: number;
  sz: number;
}

const TEMPLATES: ObjectTemplate[] = [
  {
    category: 'postbox',
    nameZh: '香港郵筒',
    jyutping: 'hoeng1 gong2 jau4 tung2',
    nameEs: 'Buzón Verde de Hongkong Post',
    nameEn: 'Hongkong Post Mailbox',
    descriptionEs: 'Icónico buzón verde metálico de correos de Hong Kong con ranuras para correo local e internacional.',
    color: '#15803d',
    sx: 0.48,
    sy: 1.18,
    sz: 0.48,
  },
  {
    category: 'hydrant',
    nameZh: '紅色消防栓',
    jyutping: 'hung4 sik1 siu1 fong4 saan1',
    nameEs: 'Boca de Incendios Roja HK',
    nameEn: 'HK Red Fire Hydrant',
    descriptionEs: 'Hidrante rojo de agua salada y dulce instalado en todas las aceras de Kowloon y la isla.',
    color: '#dc2626',
    sx: 0.36,
    sy: 0.85,
    sz: 0.36,
  },
  {
    category: 'trash_bin',
    nameZh: '橙色垃圾桶',
    jyutping: 'caang2 sik1 laap6 saap3 tung2',
    nameEs: 'Papelera Naranja Urbana',
    nameEn: 'Orange HK Street Litter Bin',
    descriptionEs: 'Clásica papelera cilíndrica naranja con cenicero superior para mantener limpias las calles de TST.',
    color: '#ea580c',
    sx: 0.44,
    sy: 0.96,
    sz: 0.44,
  },
  {
    category: 'bollard',
    nameZh: '行人路護柱',
    jyutping: 'hang4 jan4 lou6 wu6 cyu5',
    nameEs: 'Bolardo Reflectante de Acera',
    nameEn: 'Reflective Pedestrian Bollard',
    descriptionEs: 'Poste protector amarillo y negro que delimita el paso peatonal junto a Salisbury Road.',
    color: '#eab308',
    sx: 0.22,
    sy: 0.88,
    sz: 0.22,
  },
  {
    category: 'bench',
    nameZh: '海濱長椅',
    jyutping: 'hoi2 ban1 coeng4 ji2',
    nameEs: 'Banco de Madera del Paseo Marítimo',
    nameEn: 'Promenade Wooden Bench',
    descriptionEs: 'Banco para contemplar el paso del Star Ferry y el skyline de Hong Kong Island.',
    color: '#92400e',
    sx: 1.85,
    sy: 0.62,
    sz: 0.68,
  },
  {
    category: 'parking_meter',
    nameZh: '八達通咪錶',
    jyutping: 'baat3 daat6 tung1 mai1 biu1',
    nameEs: 'Parquímetro con Lector Octopus',
    nameEn: 'Octopus Parking Meter',
    descriptionEs: 'Parquímetro inteligente de Hong Kong que acepta pago rápido mediante tarjeta Octopus.',
    color: '#0284c7',
    sx: 0.28,
    sy: 1.35,
    sz: 0.28,
  },
  {
    category: 'newspaper_stand',
    nameZh: '報紙檔小攤',
    jyutping: 'bou3 zi2 dong3 siu2 taan1',
    nameEs: 'Quiosco de Prensa de Kowloon',
    nameEn: 'Kowloon Newsstand Display',
    descriptionEs: 'Expositor tradicional de diarios cantoneses, revistas semanales y botellines de agua.',
    color: '#334155',
    sx: 1.15,
    sy: 1.1,
    sz: 0.72,
  },
  {
    category: 'flower_planter',
    nameZh: '市區花槽',
    jyutping: 'si5 keoi1 faa1 cou4',
    nameEs: 'Jardinera Municipal Bauhinia',
    nameEn: 'Bauhinia Street Planter',
    descriptionEs: 'Macetero urbano con arbustos tropicales típico de las avenidas de Tsim Sha Tsui.',
    color: '#166534',
    sx: 1.25,
    sy: 0.7,
    sz: 0.85,
  },
  {
    category: 'ac_unit',
    nameZh: '外牆冷氣機',
    jyutping: 'ngoi6 coeng4 laang5 hei3 gei1',
    nameEs: 'Caja de Aire Acondicionado',
    nameEn: 'HK Street AC Condenser Box',
    descriptionEs: 'Elemento arquitectónico inseparable de los edificios comerciales de Hong Kong.',
    color: '#cbd5e1',
    sx: 0.85,
    sy: 0.58,
    sz: 0.55,
  },
  {
    category: 'umbrella_rack',
    nameZh: '遮架 / 雨傘架',
    jyutping: 'ze1 gaa3',
    nameEs: 'Soporte Urbano para Paraguas',
    nameEn: 'Public Umbrella Stand',
    descriptionEs: 'Soporte ubicado frente a comercios y entradas de metro para días de lluvia subtropical.',
    color: '#0f172a',
    sx: 0.55,
    sy: 0.78,
    sz: 0.42,
  },
  {
    category: 'milk_crate',
    nameZh: '街市膠箱',
    jyutping: 'gaai1 si5 gaau1 soeng1',
    nameEs: 'Cajón Logístico de Reparto',
    nameEn: 'HK Delivery Plastic Crate',
    descriptionEs: 'Caja apilable usada por repartidores y tiendas 7-Eleven en callejones y aceras.',
    color: '#2563eb',
    sx: 0.62,
    sy: 0.48,
    sz: 0.5,
  },
  {
    category: 'traffic_cone',
    nameZh: '工程雪糕筒',
    jyutping: 'gung1 cing4 syut3 gou1 tung2',
    nameEs: 'Cono Vial de Obra Urbana',
    nameEn: 'Traffic Safety Cone',
    descriptionEs: 'Cono naranja reflectante junto a las zonas de obra y grúas de construcción.',
    color: '#f97316',
    sx: 0.42,
    sy: 0.76,
    sz: 0.42,
  },
];

function isRoadOrInteriorArea(x: number, z: number): boolean {
  // TST East-West streets (Salisbury, Peking, Mody, Haiphong, Austin)
  if (z >= 3.3 && z <= 17.7) return true;
  if (z >= -51.8 && z <= -39.2) return true;
  if (z >= -94.2 && z <= -81.8) return true;
  if (z >= -132.2 && z <= -119.8) return true;
  if (z >= -170.2 && z <= -157.8) return true;

  // TST North-South avenues (Nathan, Canton, Chatham, West Loop)
  if (x >= -8.8 && x <= 8.8 && z >= -170 && z <= 18) return true;
  if (x >= -98.5 && x <= -85.5 && z >= -170 && z <= 18) return true;
  if (x >= 81.5 && x <= 94.5 && z >= -170 && z <= 18) return true;
  if (x >= -150.5 && x <= -137.5 && z >= -170 && z <= 35) return true;

  // U-shaped Star Ferry Bus Terminus & Cross-Harbour Bridge deck/approaches
  if (x >= -150 && x <= -108 && z >= 12.5 && z <= 34.5) return true;
  if (x >= 126.5 && x <= 145.5 && z >= 8 && z <= 302) return true;

  // TST Mall, MTR stairwells & Walk-In Restaurants / 7-Eleven footprints
  if (x >= 13 && x <= 49 && z >= -41 && z <= -3) return true;
  if (x >= -32 && x <= -20 && z >= -22 && z <= -6) return true;
  if (x >= -126 && x <= -116 && z >= -22 && z <= -6) return true;
  if (x >= -77 && x <= -55 && z >= -34 && z <= -14) return true; // b_hotel_peninsula restaurant
  if (x >= 56 && x <= 76 && z >= -35 && z <= -9) return true; // b_harbour_cafe restaurant
  if (x >= -19.5 && x <= -10.5 && z >= -32 && z <= -24) return true; // street 7-Eleven

  // Hong Kong Island streets & MTR stairwell (Z > 152)
  if (z > 152) {
    if (z >= 172.5 && z <= 184.0 && x >= 52 && x <= 142) return true; // King's Rd
    if (z >= 191.5 && z <= 204.5) return true; // Des Voeux Rd Central
    if (z >= 221.5 && z <= 234.5) return true; // Queen's Rd Central
    if (z >= 287.5 && z <= 300.5) return true; // Mid-Levels Circular Blvd
    if (x >= -13.5 && x <= -2.5 && z >= 158 && z <= 298) return true; // Ice House St
    if (x >= 42.5 && x <= 53.5 && z >= 158 && z <= 298) return true; // Pedder St
    if (x >= -98.5 && x <= -85.5 && z >= 158 && z <= 300) return true; // West Circular Ave
    if (x >= 129.5 && x <= 142.5 && z >= 158 && z <= 300) return true; // East Circular Ave
    if (x >= 79 && x <= 89 && z >= 182 && z <= 198) return true; // North Point MTR Exit B1
    if (x >= -71 && x <= -49 && z >= 204 && z <= 222) return true; // HK Central Roast Bistro
    if (x >= 58 && x <= 70 && z >= 207 && z <= 219) return true; // HK Island 7-Eleven
  }
  return false;
}

export function build500HongKongObjects(root: THREE.Group): WorldObjectInfo[] {
  const worldObjects: WorldObjectInfo[] = [];

  // Deterministic sidewalk-only placement across TST Promenade, Kowloon sidewalks, HK Island Waterfront & Circular Blvds
  const placements: Array<{ x: number; y: number; z: number; tplIdx: number }> = [];

  // 1) Expanded Promenade & Avenue of Stars strip (Z: 18.6..42.4, X: -158..124)
  for (let x = -158; x <= 124; x += 3.2) {
    if (
      (x > -150 && x < -108) || // Star Ferry Pier & U-Terminus
      Math.abs(x + 94) < 5 ||   // Clock Tower
      Math.abs(x + 78) < 5 ||   // Cultural Games Pavilion
      (x > -66 && x < -46) ||   // HK Cultural Centre & West Yacht Pier
      (x > -28 && x < -16) ||   // HK Museum of Art (HKMoA)
      Math.abs(x - 48.5) < 4 || // East Yacht Pier
      Math.abs(x - 60) < 4 ||   // Film Awards Statue
      (x > 80 && x < 96)        // Starbucks Terrace & Bruce Lee Statue
    ) {
      continue;
    }
    if (!isRoadOrInteriorArea(x, 42.2)) {
      placements.push({ x, y: 0, z: 42.2, tplIdx: Math.abs(Math.round(x)) % 2 === 0 ? 4 : 3 });
    }
    if (!isRoadOrInteriorArea(x + 1.1, 18.8)) {
      placements.push({ x: x + 1.1, y: 0, z: 18.8, tplIdx: Math.abs(Math.round(x * 3)) % 5 });
    }
    if (Math.abs(Math.round(x)) % 4 === 0 && !isRoadOrInteriorArea(x + 0.5, 27.5)) {
      placements.push({ x: x + 0.5, y: 0, z: 27.5, tplIdx: 7 });
    }
  }

  // 2) Salisbury, Peking & Mody Sidewalks (strictly on sidewalks, never on roadways)
  for (let x = -134; x <= 118; x += 3.6) {
    if (!isRoadOrInteriorArea(x, 2.6)) {
      placements.push({ x, y: 0, z: 2.6, tplIdx: Math.abs(Math.round(x)) % 6 });
    }
    if (!isRoadOrInteriorArea(x + 1.3, -2.4)) {
      placements.push({ x: x + 1.3, y: 0, z: -2.4, tplIdx: 5 + (Math.abs(Math.round(x)) % 5) });
    }
    if (!isRoadOrInteriorArea(x, -53.2)) {
      placements.push({ x, y: 0, z: -53.2, tplIdx: (Math.abs(Math.round(x)) + 2) % TEMPLATES.length });
    }
  }

  // 3) Nathan, Canton & Chatham Sidewalks
  for (let z = -80; z <= 0; z += 3.4) {
    if (!isRoadOrInteriorArea(-11.4, z)) {
      placements.push({ x: -11.4, y: 0, z, tplIdx: Math.abs(Math.round(z)) % TEMPLATES.length });
    }
    if (!isRoadOrInteriorArea(11.4, z + 1.2)) {
      placements.push({ x: 11.4, y: 0, z: z + 1.2, tplIdx: (Math.abs(Math.round(z)) + 3) % TEMPLATES.length });
    }
    if (Math.abs(Math.round(z)) % 6 === 0) {
      if (!isRoadOrInteriorArea(-82.5, z)) placements.push({ x: -82.5, y: 0, z, tplIdx: 8 });
      if (!isRoadOrInteriorArea(78.5, z)) placements.push({ x: 78.5, y: 0, z, tplIdx: 10 });
    }
  }

  // 4) Construction Site props (West block X: -56..-40, Z: -18..-8)
  for (let x = -56; x <= -40; x += 2.6) {
    for (let z = -18; z <= -8; z += 3.2) {
      if (!isRoadOrInteriorArea(x, z)) {
        placements.push({ x, y: 0, z, tplIdx: Math.abs(x + z) % 2 === 0 ? 11 : 10 });
      }
    }
  }

  // 5) Hong Kong Island Central Pier, Queen's Rd & Mid-Levels Sidewalks (strictly off streets!)
  for (let x = -78; x <= 74; x += 3.4) {
    if (!isRoadOrInteriorArea(x, 163.5)) {
      placements.push({ x, y: 0.2, z: 163.5, tplIdx: Math.abs(Math.round(x)) % 2 === 0 ? 3 : 4 });
    }
    if (!isRoadOrInteriorArea(x + 1.0, 189.2)) {
      placements.push({ x: x + 1.0, y: 0.2, z: 189.2, tplIdx: Math.abs(Math.round(x)) % 8 });
    }
    if (!isRoadOrInteriorArea(x, 236.2)) {
      placements.push({ x, y: 0.2, z: 236.2, tplIdx: (Math.abs(Math.round(x)) + 1) % 8 });
    }
    if (!isRoadOrInteriorArea(x, 285.2)) {
      placements.push({ x, y: 0.2, z: 285.2, tplIdx: (Math.abs(Math.round(x)) + 3) % 8 });
    }
  }

  // Ensure at least 540 distinct sidewalk-safe placed Hong Kong objects
  let extraIdx = 0;
  while (placements.length < 540 && extraIdx < 4000) {
    const x = -134 + ((extraIdx * 7) % 256);
    const z = -152 + ((extraIdx * 11) % 150);
    if (!isRoadOrInteriorArea(x, z)) {
      placements.push({ x, y: 0, z, tplIdx: extraIdx % TEMPLATES.length });
    }
    extraIdx++;
  }

  // Single batched InstancedMesh for ultra-fast GPU draw of all 500+ HK street objects
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.18 });
  const inst = new THREE.InstancedMesh(geo, mat, placements.length);
  inst.castShadow = false;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  placements.forEach((p, idx) => {
    const tpl = TEMPLATES[p.tplIdx];
    dummy.position.set(p.x, p.y + tpl.sy / 2, p.z);
    dummy.scale.set(tpl.sx, tpl.sy, tpl.sz);
    dummy.rotation.set(0, (idx % 4) * (Math.PI / 2), 0);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);

    color.set(tpl.color);
    inst.setColorAt(idx, color);

    worldObjects.push({
      id: `hk_obj_${idx}`,
      category: tpl.category,
      nameZh: tpl.nameZh,
      jyutping: tpl.jyutping,
      nameEs: `${tpl.nameEs} #${idx + 1}`,
      nameEn: tpl.nameEn,
      descriptionEs: tpl.descriptionEs,
      x: p.x,
      y: p.y + tpl.sy + 0.35,
      z: p.z,
    });
  });

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  root.add(inst);

  return worldObjects;
}

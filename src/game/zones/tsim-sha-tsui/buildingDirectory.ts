export type BuildingZone =
  | 'TST / Kowloon'
  | 'HK Island Central'
  | 'Wan Chai / CWB'
  | 'North Point / Peak'
  | 'MTR / Ferry';

export type BuildingCategory =
  | 'office'
  | 'mall'
  | 'restaurant'
  | 'transit'
  | 'landmark'
  | 'shop';

export interface BuildingDirectoryEntry {
  code: string;
  name: string;
  nameZh: string;
  zone: BuildingZone;
  category: BuildingCategory;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const BUILDING_ZONES: BuildingZone[] = [
  'TST / Kowloon',
  'HK Island Central',
  'Wan Chai / CWB',
  'North Point / Peak',
  'MTR / Ferry',
];

export const BUILDING_DIRECTORY: BuildingDirectoryEntry[] = [
  // A — Star Ferry & Clock Tower Quarter
  { code: 'A1', name: 'Star Ferry Pier & Bus Terminus', nameZh: '天星碼頭', zone: 'MTR / Ferry', category: 'transit', x: -118, y: 0, z: 42, yaw: 0 },
  { code: 'A2', name: 'TST Clock Tower', nameZh: '尖沙咀鐘樓', zone: 'TST / Kowloon', category: 'landmark', x: -94, y: 0, z: 32, yaw: Math.PI },
  { code: 'A3', name: 'Salón Cultural TST (Billar / Ajedrez)', nameZh: '文化桌球館', zone: 'TST / Kowloon', category: 'landmark', x: -78, y: 0, z: 35, yaw: 0 },
  // B — Cultural Centre & HKMoA
  { code: 'B1', name: 'HK Cultural Centre', nameZh: '香港文化中心', zone: 'TST / Kowloon', category: 'landmark', x: -46, y: 0, z: 31, yaw: Math.PI },
  { code: 'B2', name: 'HK Museum of Art (HKMoA)', nameZh: '香港藝術館', zone: 'TST / Kowloon', category: 'landmark', x: -24, y: 0, z: 31, yaw: Math.PI },
  { code: 'B3', name: 'HK Space Museum', nameZh: '香港太空館', zone: 'TST / Kowloon', category: 'landmark', x: 8, y: 0, z: 22, yaw: Math.PI },
  // C — Canton Rd & Kowloon Restaurants
  { code: 'C1', name: 'Restaurante Dim Sum 九龍茶樓', nameZh: '九龍茶樓', zone: 'TST / Kowloon', category: 'restaurant', x: -66, y: 0, z: -24, yaw: 0 },
  { code: 'C2', name: 'Obra & Grúa West Kowloon', nameZh: '西九地盤', zone: 'TST / Kowloon', category: 'office', x: -52, y: 0, z: -12, yaw: -Math.PI / 2 },
  { code: 'C3', name: 'Harbour City South Office', nameZh: '海港城南座', zone: 'TST / Kowloon', category: 'office', x: -84, y: 0, z: -50, yaw: 0 },
  // D — TST Commercial Core & Mall
  { code: 'D1', name: 'Centre Mall TST (Escaleras & Tiendas)', nameZh: '尖沙咀商場', zone: 'TST / Kowloon', category: 'mall', x: 30, y: 0, z: 4, yaw: Math.PI },
  { code: 'D2', name: 'TST Tower / K11 Artus (44m)', nameZh: '尖沙咀大廈', zone: 'TST / Kowloon', category: 'office', x: 26, y: 0, z: -51, yaw: Math.PI },
  { code: 'D3', name: 'K11 MUSEA & Starbucks', nameZh: 'K11 人文購物', zone: 'TST / Kowloon', category: 'mall', x: 84, y: 0, z: 24, yaw: Math.PI },
  // E — Chatham Rd & Salisbury East
  { code: 'E1', name: 'Cha Chaan Teng 維港冰室', nameZh: '維港冰室', zone: 'TST / Kowloon', category: 'restaurant', x: 66, y: 0, z: -22, yaw: 0 },
  { code: 'E2', name: 'Tesla Showroom & Salisbury Rd', nameZh: '梳士巴利道', zone: 'TST / Kowloon', category: 'shop', x: 22, y: 0, z: 10, yaw: Math.PI / 2 },
  // F — Avenue of Stars & Piers
  { code: 'F1', name: 'Monumento Bruce Lee', nameZh: '李小龍銅像', zone: 'TST / Kowloon', category: 'landmark', x: 92, y: 0, z: 35, yaw: -1.2 },
  { code: 'F2', name: 'Muelle de Yates Victoria', nameZh: '遊艇碼頭', zone: 'MTR / Ferry', category: 'transit', x: 112, y: 0, z: 50, yaw: 0 },
  // G — Nathan Rd North Block
  { code: 'G1', name: 'Nathan Tower (Oficinas 1F-5F)', nameZh: '彌敦大廈', zone: 'TST / Kowloon', category: 'office', x: -16, y: 0, z: -60, yaw: 0 },
  { code: 'G2', name: 'The Peninsula Plaza', nameZh: '半島廣場', zone: 'TST / Kowloon', category: 'mall', x: -2, y: 0, z: -22, yaw: 0 },
  // H — TST MTR Hub
  { code: 'H1', name: 'Estación MTR TST (Salida A1)', nameZh: '尖沙咀地鐵站', zone: 'MTR / Ferry', category: 'transit', x: -26, y: -5.5, z: -24, yaw: Math.PI },
  { code: 'H2', name: 'Granville Circuit Shops', nameZh: '加連威老道', zone: 'TST / Kowloon', category: 'shop', x: 68, y: 0, z: -80, yaw: Math.PI },
  // I — Cameron & Austin Block
  { code: 'I1', name: 'Cameron Road Corner Plaza', nameZh: '金馬倫道', zone: 'TST / Kowloon', category: 'shop', x: 8, y: 0, z: -92, yaw: 0 },
  { code: 'I2', name: 'Mody Lane East Arcade', nameZh: '麼地道東', zone: 'TST / Kowloon', category: 'mall', x: 46, y: 0, z: -30, yaw: 0 },
  // J — Hung Hom Approach
  { code: 'J1', name: 'Hung Hom Bay Towers', nameZh: '紅磡灣中心', zone: 'TST / Kowloon', category: 'office', x: 114, y: 0, z: -30, yaw: Math.PI },
  { code: 'J2', name: '7-Eleven TST Salisbury', nameZh: '七仔便利店', zone: 'TST / Kowloon', category: 'shop', x: -6, y: 0, z: 6, yaw: 0 },
  // K — Cross-Harbour Bridge
  { code: 'K1', name: 'Puente Victoria Harbour Norte', nameZh: '過海大橋北', zone: 'MTR / Ferry', category: 'transit', x: 136, y: 12.2, z: 54, yaw: 0 },
  { code: 'K2', name: 'Puente Victoria Harbour Centro', nameZh: '過海大橋中', zone: 'MTR / Ferry', category: 'transit', x: 136, y: 15.5, z: 100, yaw: 0 },
  // L — Central Pier & Amusement Park
  { code: 'L1', name: 'Central Pier 7 (Star Ferry HK)', nameZh: '中環七號碼頭', zone: 'MTR / Ferry', category: 'transit', x: -48, y: 0.2, z: 154, yaw: 0 },
  { code: 'L2', name: 'HK Observation Wheel (Noria VIP)', nameZh: '香港摩天輪', zone: 'HK Island Central', category: 'landmark', x: -4, y: 0.2, z: 166, yaw: 0 },
  { code: 'L3', name: 'Carrusel Infantil 3D Central', nameZh: '中環旋轉木馬', zone: 'HK Island Central', category: 'landmark', x: 14, y: 0.2, z: 168, yaw: Math.PI },
  // M — Central Financial Towers
  { code: 'M1', name: 'IFC Two Tower (Central)', nameZh: '國際金融中心', zone: 'HK Island Central', category: 'office', x: -16, y: 0.2, z: 214, yaw: Math.PI },
  { code: 'M2', name: 'Bank of China Tower', nameZh: '中銀大廈', zone: 'HK Island Central', category: 'office', x: 32, y: 0.2, z: 214, yaw: Math.PI },
  // N — Central Shopping & Dining
  { code: 'N1', name: 'Bistro Asados & Circular Blvd', nameZh: '中環燒烤餐廳', zone: 'HK Island Central', category: 'restaurant', x: -60, y: 0.2, z: 204, yaw: Math.PI },
  { code: 'N2', name: 'Landmark Atrium Mall', nameZh: '置地廣場', zone: 'HK Island Central', category: 'mall', x: 8, y: 0.2, z: 236, yaw: 0 },
  // O — Admiralty Corridor
  { code: 'O1', name: 'Pacific Place Admiralty', nameZh: '太古廣場', zone: 'HK Island Central', category: 'mall', x: 56, y: 0.2, z: 242, yaw: 0 },
  { code: 'O2', name: 'Cotton Tree Drive Terraces', nameZh: '紅棉路', zone: 'HK Island Central', category: 'office', x: 14, y: 0.2, z: 274, yaw: 0 },
  // P — Wan Chai Promenade & HKCEC
  { code: 'P1', name: 'HKCEC Convention Centre', nameZh: '會展中心', zone: 'Wan Chai / CWB', category: 'landmark', x: 112, y: 0.2, z: 166, yaw: Math.PI },
  { code: 'P2', name: 'Wan Chai Pier & Sun Ferry', nameZh: '灣仔碼頭', zone: 'MTR / Ferry', category: 'transit', x: 119, y: 0.2, z: 152, yaw: 0 },
  // Q — Lockhart & Gloucester
  { code: 'Q1', name: 'Lockhart Road Plaza', nameZh: '駱克道商場', zone: 'Wan Chai / CWB', category: 'mall', x: 122, y: 0.2, z: 212, yaw: Math.PI },
  { code: 'Q2', name: 'Gloucester Harbour Tower', nameZh: '告士打道大廈', zone: 'Wan Chai / CWB', category: 'office', x: 156, y: 0.2, z: 192, yaw: Math.PI },
  // R — Causeway Bay
  { code: 'R1', name: 'Times Square CWB', nameZh: '時代廣場', zone: 'Wan Chai / CWB', category: 'mall', x: 176, y: 0.2, z: 236, yaw: 0 },
  { code: 'R2', name: 'SOGO Causeway Bay', nameZh: '崇光百貨', zone: 'Wan Chai / CWB', category: 'shop', x: 196, y: 0.2, z: 204, yaw: Math.PI },
  // S — Fortress Hill
  { code: 'S1', name: 'Fortress Hill Towers', nameZh: '炮台山廣場', zone: 'North Point / Peak', category: 'office', x: 224, y: 0.2, z: 214, yaw: Math.PI },
  // T — North Point MTR
  { code: 'T1', name: 'Estación MTR North Point (Sub)', nameZh: '北角地鐵站', zone: 'MTR / Ferry', category: 'transit', x: 84, y: -5.5, z: 212, yaw: Math.PI },
  { code: 'T2', name: 'MTR North Point Exit B1', nameZh: '北角站B1出口', zone: 'MTR / Ferry', category: 'transit', x: 84, y: 0.2, z: 182, yaw: 0 },
  // U — North Point Pier & East
  { code: 'U1', name: 'North Point Ferry Pier', nameZh: '北角碼頭', zone: 'North Point / Peak', category: 'transit', x: 252, y: 0.2, z: 154, yaw: 0 },
  { code: 'U2', name: 'Harbour North Mall (北角匯)', nameZh: '北角匯商場', zone: 'North Point / Peak', category: 'mall', x: 258, y: 0.2, z: 194, yaw: Math.PI },
  // V — Mid-Levels Escalator
  { code: 'V1', name: 'Mid-Levels Soho Plaza', nameZh: '半山蘇豪區', zone: 'North Point / Peak', category: 'restaurant', x: -34, y: 0.2, z: 286, yaw: 0 },
  // W — Wan Chai South Residential
  { code: 'W1', name: 'Hopewell Centre Terrace', nameZh: '合和中心', zone: 'Wan Chai / CWB', category: 'office', x: 96, y: 0.2, z: 286, yaw: 0 },
  // X — Causeway Bay Typhoon Shelter
  { code: 'X1', name: 'CWB Yacht Shelter Promenade', nameZh: '銅鑼灣避風塘', zone: 'Wan Chai / CWB', category: 'landmark', x: 176, y: 0.2, z: 156, yaw: Math.PI },
  // Y — Victoria Peak Foot
  { code: 'Y1', name: 'Peak Tram Lower Terminus', nameZh: '山頂纜車總站', zone: 'North Point / Peak', category: 'transit', x: 14, y: 0.2, z: 298, yaw: 0 },
  // Z — Victoria Peak Summit
  { code: 'Z1', name: 'Victoria Peak Sky Terrace', nameZh: '太平山頂凌霄閣', zone: 'North Point / Peak', category: 'landmark', x: 24, y: 24, z: 344, yaw: Math.PI },
  // BYD Dealership, Ro-Ro Pier & Outer Islands
  { code: 'BYD', name: 'Concesionario Gigante BYD Flagship', nameZh: '比亞迪旗艦展廳', zone: 'TST / Kowloon', category: 'shop', x: 166, y: 0.2, z: 16, yaw: Math.PI },
  { code: 'RORO', name: 'Muelle Oeste · Barco BYD Explorer No.1 (17:00↺18:00)', nameZh: '比亞迪運輸船碼頭', zone: 'MTR / Ferry', category: 'transit', x: -192, y: 0.2, z: 48, yaw: 0 },
  { code: 'IL1', name: 'Lamma Island (南丫島 · Faro)', nameZh: '南丫島', zone: 'MTR / Ferry', category: 'landmark', x: -340, y: 0.2, z: 240, yaw: 0 },
  { code: 'IL2', name: 'Cheung Chau (長洲 · Isla)', nameZh: '長洲', zone: 'MTR / Ferry', category: 'landmark', x: -410, y: 0.2, z: 65, yaw: 0 },
  { code: 'IL3', name: 'Ninepin East Islands (果洲群島)', nameZh: '果洲群島', zone: 'MTR / Ferry', category: 'landmark', x: 480, y: 0.2, z: 120, yaw: 0 },
];

export const MAP_WORLD_BOUNDS = {
  minX: -480,
  maxX: 540,
  minZ: -160,
  maxZ: 420,
};

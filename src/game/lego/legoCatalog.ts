import * as THREE from 'three';
import { LegoPlacedItem } from '../types';

export interface LegoBuildingSpec {
  id: string;
  elevatorId: string;
  name: string;
  district: string;
  baseX: number;
  baseZ: number;
  width: number;
  depth: number;
  height: number;
  elevatorX: number;
  elevatorZ: number;
  maxFloors: number;
  bayViewYaw: number; // Direction looking toward Victoria Harbour
}

export const LEGO_BUILDINGS: LegoBuildingSpec[] = [
  {
    id: 'b_hotel_peninsula',
    elevatorId: 'elev_b_hotel_peninsula',
    name: 'Torre Hotel Península (半島豪庭)',
    district: 'Salisbury Rd West',
    baseX: -66,
    baseZ: -24,
    width: 20,
    depth: 18,
    height: 32,
    elevatorX: -53.8,
    elevatorZ: -24,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_dimsum_kowloon',
    elevatorId: 'elev_b_dimsum_kowloon',
    name: 'Torre Kowloon Dim Sum (九龍茶樓)',
    district: 'Peking & Canton Rd',
    baseX: -66,
    baseZ: -66,
    width: 22,
    depth: 20,
    height: 40,
    elevatorX: -52.8,
    elevatorZ: -66,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_tst_west_block',
    elevatorId: 'elev_b_tst_west_block',
    name: 'Dragon Plaza TST (龍城商業大廈)',
    district: 'Nathan Rd West',
    baseX: -24,
    baseZ: -66,
    width: 22,
    depth: 18,
    height: 36,
    elevatorX: -24,
    elevatorZ: -54.8,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_tst_center',
    elevatorId: 'elev_b_tst_center',
    name: 'Rascacielos TST Tower (尖沙咀中心)',
    district: 'Peking & Nathan Rd',
    baseX: 26,
    baseZ: -66,
    width: 24,
    depth: 18,
    height: 44,
    elevatorX: 26,
    elevatorZ: -54.8,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_harbour_cafe',
    elevatorId: 'elev_b_harbour_cafe',
    name: 'Torre Café del Puerto (維港餐廳)',
    district: 'Avenue of Stars East',
    baseX: 66,
    baseZ: -22,
    width: 18,
    depth: 24,
    height: 34,
    elevatorX: 54.8,
    elevatorZ: -22,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_chatham_east',
    elevatorId: 'elev_b_chatham_east',
    name: 'Chatham Harbour Plaza (海防廣場)',
    district: 'Chatham Rd South',
    baseX: 66,
    baseZ: -66,
    width: 20,
    depth: 20,
    height: 38,
    elevatorX: 66,
    elevatorZ: -53.8,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_canton_west',
    elevatorId: 'elev_b_canton_west',
    name: 'Canton Pier Suites (廣東道匯)',
    district: 'West Kowloon Waterfront',
    baseX: -116,
    baseZ: -26,
    width: 16,
    depth: 16,
    height: 36,
    elevatorX: -105.8,
    elevatorZ: -26,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_hk_central_tower',
    elevatorId: 'elev_b_hk_central_tower',
    name: 'Central Bay Tower (中環海濱大廈)',
    district: 'Hong Kong Island · Central',
    baseX: -44,
    baseZ: 188,
    width: 18,
    depth: 14,
    height: 46,
    elevatorX: -44,
    elevatorZ: 178.2,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_haiphong_plaza',
    elevatorId: 'elev_b_haiphong_plaza',
    name: 'Haiphong Mansion (海防商業中心)',
    district: 'Haiphong Rd · TST North',
    baseX: -46,
    baseZ: -108,
    width: 22,
    depth: 18,
    height: 38,
    elevatorX: -32.8,
    elevatorZ: -108,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_miramar_austin',
    elevatorId: 'elev_b_miramar_austin',
    name: 'Mira Place Austin (美麗華柯士甸)',
    district: 'Austin Rd · TST North',
    baseX: 46,
    baseZ: -146,
    width: 22,
    depth: 18,
    height: 44,
    elevatorX: 32.8,
    elevatorZ: -146,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_desvoeux_arcades',
    elevatorId: 'elev_b_desvoeux_arcades',
    name: 'Des Voeux Harbour Arcade (德輔廣場)',
    district: "Des Voeux Rd Central · HK Island",
    baseX: -28,
    baseZ: 213,
    width: 20,
    depth: 14,
    height: 42,
    elevatorX: -15.8,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_queens_central',
    elevatorId: 'elev_b_queens_central',
    name: "Queen's Galleria (皇后大道中大廈)",
    district: "Queen's Rd Central · HK Island",
    baseX: 22,
    baseZ: 213,
    width: 20,
    depth: 14,
    height: 48,
    elevatorX: 34.2,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_hk_roast_bistro',
    elevatorId: 'elev_b_hk_roast_bistro',
    name: 'Central Roast Bistro Tower (中環燒味冰室)',
    district: "Des Voeux Rd Central · HK Island",
    baseX: -60,
    baseZ: 213,
    width: 20,
    depth: 16,
    height: 36,
    elevatorX: -47.8,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_harbour_city_gw',
    elevatorId: 'elev_b_harbour_city_gw',
    name: 'Gateway Harbour City (港威大廈)',
    district: 'Canton Rd · TST West',
    baseX: -115,
    baseZ: -66,
    width: 20,
    depth: 20,
    height: 48,
    elevatorX: -102.6,
    elevatorZ: -66,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_marco_polo_hk',
    elevatorId: 'elev_b_marco_polo_hk',
    name: 'Marco Polo Hong Kong Hotel (馬哥孛羅酒店)',
    district: 'Canton Rd · TST West',
    baseX: -115,
    baseZ: -108,
    width: 18,
    depth: 18,
    height: 42,
    elevatorX: -103.6,
    elevatorZ: -108,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_chungking_mansions',
    elevatorId: 'elev_b_chungking_mansions',
    name: 'Chungking Mansions (重慶大廈)',
    district: 'Nathan Rd · TST',
    baseX: 47,
    baseZ: -66,
    width: 14,
    depth: 18,
    height: 34,
    elevatorX: 37.6,
    elevatorZ: -66,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_isquare_nathan',
    elevatorId: 'elev_b_isquare_nathan',
    name: 'iSQUARE Mall & Tower (國際廣場)',
    district: 'Nathan Rd · TST',
    baseX: 22,
    baseZ: -108,
    width: 22,
    depth: 18,
    height: 52,
    elevatorX: 22,
    elevatorZ: -96.6,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_the_mira_hk',
    elevatorId: 'elev_b_the_mira_hk',
    name: 'The Mira Hong Kong (美麗華酒店)',
    district: 'Nathan Rd · TST North',
    baseX: 21,
    baseZ: -146,
    width: 18,
    depth: 18,
    height: 40,
    elevatorX: 9.6,
    elevatorZ: -146,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_kowloon_shangrila',
    elevatorId: 'elev_b_kowloon_shangrila',
    name: 'Kowloon Shangri-La (九龍香格里拉)',
    district: 'TST East Promenade',
    baseX: 114,
    baseZ: -22,
    width: 22,
    depth: 22,
    height: 44,
    elevatorX: 100.6,
    elevatorZ: -22,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_tst_east_regal',
    elevatorId: 'elev_b_tst_east_regal',
    name: 'Regal Kowloon Plaza (富豪九龍廣場)',
    district: 'Mody Rd · TST East',
    baseX: 176,
    baseZ: -22,
    width: 22,
    depth: 22,
    height: 40,
    elevatorX: 162.6,
    elevatorZ: -22,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_hunghom_coliseum',
    elevatorId: 'elev_b_hunghom_coliseum',
    name: 'Hung Hom Metropolis Tower (都會大廈)',
    district: 'Hung Hom South Rd',
    baseX: 176,
    baseZ: -66,
    width: 24,
    depth: 20,
    height: 28,
    elevatorX: 161.6,
    elevatorZ: -66,
    maxFloors: 6,
    bayViewYaw: 0,
  },
  {
    id: 'b_sun_hung_kai_wc',
    elevatorId: 'elev_b_sun_hung_kai_wc',
    name: 'Sun Hung Kai Centre (新鴻基中心)',
    district: 'Wan Chai · HK Island',
    baseX: 112,
    baseZ: 213,
    width: 22,
    depth: 14,
    height: 58,
    elevatorX: 98.6,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_sogo_cwb',
    elevatorId: 'elev_b_sogo_cwb',
    name: 'SOGO & Hysan Tower (銅鑼灣崇光)',
    district: 'Causeway Bay · HK Island',
    baseX: 194,
    baseZ: 213,
    width: 24,
    depth: 16,
    height: 44,
    elevatorX: 179.6,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_times_square_cwb',
    elevatorId: 'elev_b_times_square_cwb',
    name: 'Times Square Tower (銅鑼灣時代廣場)',
    district: 'Causeway Bay · HK Island',
    baseX: 194,
    baseZ: 244,
    width: 22,
    depth: 16,
    height: 54,
    elevatorX: 180.6,
    elevatorZ: 244,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_aia_fortress_hill',
    elevatorId: 'elev_b_aia_fortress_hill',
    name: 'AIA Tower Fortress Hill (友邦廣場)',
    district: 'Fortress Hill · HK Island',
    baseX: 234,
    baseZ: 213,
    width: 20,
    depth: 14,
    height: 50,
    elevatorX: 221.6,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_kwah_north_point',
    elevatorId: 'elev_b_kwah_north_point',
    name: 'K.Wah Centre (嘉華國際中心)',
    district: 'North Point · HK Island',
    baseX: 234,
    baseZ: 246,
    width: 20,
    depth: 14,
    height: 46,
    elevatorX: 221.6,
    elevatorZ: 246,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_harbour_north_hyatt',
    elevatorId: 'elev_b_harbour_north_hyatt',
    name: 'Hyatt Centric Harbour North (北角匯酒店)',
    district: 'North Point Waterfront · HK Island',
    baseX: 258,
    baseZ: 183,
    width: 22,
    depth: 14,
    height: 48,
    elevatorX: 244.6,
    elevatorZ: 183,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_java_road_olympia',
    elevatorId: 'elev_b_java_road_olympia',
    name: 'Olympia Plaza (渣華道港運城)',
    district: 'Java Rd · North Point',
    baseX: 274,
    baseZ: 213,
    width: 22,
    depth: 14,
    height: 38,
    elevatorX: 260.6,
    elevatorZ: 213,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_island_place_np',
    elevatorId: 'elev_b_island_place_np',
    name: 'Island Place Tower (港運城大廈)',
    district: "King's Rd · North Point",
    baseX: 274,
    baseZ: 276,
    width: 22,
    depth: 14,
    height: 52,
    elevatorX: 260.6,
    elevatorZ: 276,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
  {
    id: 'b_braemar_hill_np',
    elevatorId: 'elev_b_braemar_hill_np',
    name: 'Braemar Hill Residences (寶馬山花園)',
    district: 'Braemar Hill · North Point',
    baseX: 252,
    baseZ: 322,
    width: 24,
    depth: 16,
    height: 58,
    elevatorX: 237.6,
    elevatorZ: 322,
    maxFloors: 6,
    bayViewYaw: Math.PI,
  },
];

export type LegoCategory = 'living' | 'bedroom' | 'office' | 'kitchen' | 'tech' | 'decor';

export interface LegoCatalogDef {
  id: string;
  name: string;
  zhName: string;
  category: LegoCategory;
  defaultColor: string;
  icon: string;
}

export const LEGO_CATALOG: LegoCatalogDef[] = [
  // Living (6)
  { id: 'sofa', name: 'Sofá Modular Lujo', zhName: '豪華梳化', category: 'living', defaultColor: '#2563eb', icon: '🛋️' },
  { id: 'armchair', name: 'Sillón Lounge', zhName: '單人扶手椅', category: 'living', defaultColor: '#d97706', icon: '🪑' },
  { id: 'coffee_table', name: 'Mesa de Centro Cristal', zhName: '玻璃茶几', category: 'living', defaultColor: '#94a3b8', icon: '🪟' },
  { id: 'rug', name: 'Alfombra Persa HK', zhName: '波斯地毯', category: 'living', defaultColor: '#be123c', icon: '🧶' },
  { id: 'tv', name: 'Smart TV OLED 85"', zhName: '巨幕電視', category: 'living', defaultColor: '#0f172a', icon: '📺' },
  { id: 'bookshelf', name: 'Estantería Modular', zhName: '書櫃', category: 'living', defaultColor: '#78350f', icon: '📚' },
  // Bedroom (6)
  { id: 'bed', name: 'Cama King Vista Bahía', zhName: '海景雙人床', category: 'bedroom', defaultColor: '#e2e8f0', icon: '🛏️' },
  { id: 'wardrobe', name: 'Armario Cristal', zhName: '衣櫃', category: 'bedroom', defaultColor: '#475569', icon: '🚪' },
  { id: 'nightstand', name: 'Mesita con Lámpara', zhName: '床頭櫃', category: 'bedroom', defaultColor: '#92400e', icon: '🛋️' },
  { id: 'mirror', name: 'Espejo Cuerpo Entero', zhName: '全身鏡', category: 'bedroom', defaultColor: '#38bdf8', icon: '🪞' },
  { id: 'lamp', name: 'Lámpara Pie Diseño', zhName: '落地燈', category: 'bedroom', defaultColor: '#fbbf24', icon: '💡' },
  { id: 'cat_tree', name: 'Torre para Gato', zhName: '貓爬架', category: 'bedroom', defaultColor: '#f59e0b', icon: '🐱' },
  // Office (6)
  { id: 'desk', name: 'Escritorio Ejecutivo HK', zhName: '行政辦公桌', category: 'office', defaultColor: '#1e293b', icon: '🖥️' },
  { id: 'office_chair', name: 'Silla Ergonómica Pro', zhName: '人體工學椅', category: 'office', defaultColor: '#0f172a', icon: '💺' },
  { id: 'monitor', name: 'Doble Monitor Curvo', zhName: '雙曲面顯示器', category: 'office', defaultColor: '#38bdf8', icon: '🖵' },
  { id: 'whiteboard', name: 'Pizarra Cantonés', zhName: '粵語白板', category: 'office', defaultColor: '#f8fafc', icon: '📝' },
  { id: 'books_stack', name: 'Archivo y Libros', zhName: '文件書疊', category: 'office', defaultColor: '#0284c7', icon: '📖' },
  { id: 'globe', name: 'Globo Terráqueo', zhName: '地球儀', category: 'office', defaultColor: '#0ea5e9', icon: '🌍' },
  // Kitchen & Dining (6)
  { id: 'dining_table', name: 'Mesa Comedor 4 Plazas', zhName: '四人餐桌', category: 'kitchen', defaultColor: '#78350f', icon: '🍽️' },
  { id: 'dimsum_table', name: 'Mesa Redonda Dim Sum', zhName: '點心圓檯', category: 'kitchen', defaultColor: '#b91c1c', icon: '🥟' },
  { id: 'bar_counter', name: 'Barra Café & Cóctel', zhName: '吧檯', category: 'kitchen', defaultColor: '#0f172a', icon: '🍸' },
  { id: 'fridge', name: 'Nevera Doble Inox', zhName: '雙門雪櫃', category: 'kitchen', defaultColor: '#cbd5e1', icon: '🧊' },
  { id: 'espresso', name: 'Cafetera Espresso', zhName: '咖啡機', category: 'kitchen', defaultColor: '#dc2626', icon: '☕' },
  { id: 'tea_set', name: 'Juego Té Kung Fu', zhName: '功夫茶具', category: 'kitchen', defaultColor: '#d97706', icon: '🍵' },
  // Tech & Games (6)
  { id: 'arcade', name: 'Máquina Arcade Retro', zhName: '街機遊戲機', category: 'tech', defaultColor: '#7c3aed', icon: '🕹️' },
  { id: 'pool_mini', name: 'Mesa Billar Privada', zhName: '私人桌球檯', category: 'tech', defaultColor: '#15803d', icon: '🎱' },
  { id: 'dj_booth', name: 'Mesa DJ Iluminada', zhName: 'DJ打碟機', category: 'tech', defaultColor: '#ec4899', icon: '🎧' },
  { id: 'piano', name: 'Piano Digital Cola', zhName: '數碼鋼琴', category: 'tech', defaultColor: '#0f172a', icon: '🎹' },
  { id: 'speaker', name: 'Altavoces Hi-Fi', zhName: '高保真音響', category: 'tech', defaultColor: '#334155', icon: '🔊' },
  { id: 'treadmill', name: 'Cinta Correr Vista Mar', zhName: '海景跑步機', category: 'tech', defaultColor: '#475569', icon: '🏃' },
  // Decor & Lifestyle (6)
  { id: 'plant', name: 'Planta Monstera XL', zhName: '大型盆栽', category: 'decor', defaultColor: '#16a34a', icon: '🪴' },
  { id: 'aquarium', name: 'Acuario Arrecife LED', zhName: 'LED魚缸', category: 'decor', defaultColor: '#06b6d4', icon: '🐠' },
  { id: 'neon_sign', name: 'Cartel Neón Hong Kong', zhName: '香港霓虹燈', category: 'decor', defaultColor: '#f43f5e', icon: '✨' },
  { id: 'painting', name: 'Cuadro Victoria Harbour', zhName: '維港油畫', category: 'decor', defaultColor: '#f59e0b', icon: '🖼️' },
  { id: 'telescope', name: 'Telescopio Bahía', zhName: '觀景望遠鏡', category: 'decor', defaultColor: '#e2e8f0', icon: '🔭' },
  { id: 'lego_bricks', name: 'Escultura Bloques Lego', zhName: '積木雕塑', category: 'decor', defaultColor: '#ef4444', icon: '🧱' },
];

export function buildLegoItemMesh(item: LegoPlacedItem): THREE.Group {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: item.color || '#3b82f6', roughness: 0.45, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.08,
    transparent: true,
    opacity: 0.5,
  });

  switch (item.catalogId) {
    case 'sofa': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.9), mainMat);
      base.position.y = 0.25;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.22), mainMat);
      back.position.set(0, 0.65, -0.34);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.9), mainMat);
      armL.position.set(-0.95, 0.5, 0);
      const armR = armL.clone();
      armR.position.x = 0.95;
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.14), whiteMat);
      pillow.position.set(-0.55, 0.56, -0.15);
      g.add(base, back, armL, armR, pillow);
      break;
    }
    case 'armchair': {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.85), mainMat);
      seat.position.y = 0.26;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.54, 0.2), mainMat);
      back.position.set(0, 0.65, -0.32);
      g.add(seat, back);
      break;
    }
    case 'coffee_table': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.75), glassMat);
      top.position.y = 0.44;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.05, 0.7), chromeMat);
      frame.position.y = 0.4;
      for (const lx of [-0.55, 0.55]) {
        for (const lz of [-0.3, 0.3]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), chromeMat);
          leg.position.set(lx, 0.2, lz);
          g.add(leg);
        }
      }
      g.add(top, frame);
      break;
    }
    case 'rug': {
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 1.8), mainMat);
      carpet.position.y = 0.02;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.035, 1.4), new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.9 }));
      trim.position.y = 0.022;
      g.add(carpet, trim);
      break;
    }
    case 'tv': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.45), woodMat);
      stand.position.y = 0.22;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.98, 0.06), darkMat);
      screen.position.set(0, 1.05, 0);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.64, 0.88),
        new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#38bdf8', emissiveIntensity: 0.75 })
      );
      glow.position.set(0, 1.05, 0.035);
      g.add(stand, screen, glow);
      break;
    }
    case 'bookshelf': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.9, 0.4), mainMat);
      frame.position.y = 0.95;
      g.add(frame);
      const bookColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b'];
      for (let row = 0; row < 3; row++) {
        for (let b = 0; b < 5; b++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.28, 0.28),
            new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length] })
          );
          book.position.set(-0.42 + b * 0.2, 0.48 + row * 0.5, 0.08);
          g.add(book);
        }
      }
      break;
    }
    case 'bed': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 2.2), woodMat);
      base.position.y = 0.2;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 2.08), whiteMat);
      mattress.position.y = 0.46;
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 1.35), mainMat);
      blanket.position.set(0, 0.56, 0.35);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.95, 0.14), mainMat);
      head.position.set(0, 0.65, -1.04);
      const pilL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.4), whiteMat);
      pilL.position.set(-0.45, 0.62, -0.74);
      const pilR = pilL.clone();
      pilR.position.x = 0.45;
      g.add(base, mattress, blanket, head, pilL, pilR);
      break;
    }
    case 'wardrobe': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 0.6), mainMat);
      body.position.y = 1.0;
      const doorLine = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.9, 0.62), chromeMat);
      doorLine.position.y = 1.0;
      g.add(body, doorLine);
      break;
    }
    case 'nightstand': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.48), mainMat);
      box.position.y = 0.26;
      const lamp = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 0.9 })
      );
      lamp.position.y = 0.72;
      g.add(box, lamp);
      break;
    }
    case 'mirror': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.75, 0.08), woodMat);
      frame.position.y = 0.9;
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 1.62),
        new THREE.MeshStandardMaterial({ color: '#e0f2fe', metalness: 0.95, roughness: 0.05 })
      );
      glass.position.set(0, 0.9, 0.045);
      g.add(frame, glass);
      break;
    }
    case 'lamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 12), chromeMat);
      base.position.y = 0.03;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 8), chromeMat);
      pole.position.y = 0.85;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.34, 0.34, 14),
        new THREE.MeshStandardMaterial({ color: item.color || '#fbbf24', emissive: item.color || '#fbbf24', emissiveIntensity: 0.7 })
      );
      shade.position.y = 1.68;
      g.add(base, pole, shade);
      break;
    }
    case 'cat_tree': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.7), mainMat);
      base.position.y = 0.05;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), woodMat);
      post.position.y = 0.65;
      const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), mainMat);
      perch.position.y = 1.25;
      g.add(base, post, perch);
      break;
    }
    case 'desk': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.82), mainMat);
      top.position.y = 0.76;
      for (const lx of [-0.78, 0.78]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.72), darkMat);
        leg.position.set(lx, 0.37, 0);
        g.add(leg);
      }
      g.add(top);
      break;
    }
    case 'office_chair': {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.54), mainMat);
      seat.position.y = 0.48;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.09), mainMat);
      back.position.set(0, 0.84, -0.24);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), chromeMat);
      stem.position.y = 0.24;
      const star = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 5), darkMat);
      star.position.y = 0.04;
      g.add(seat, back, stem, star);
      break;
    }
    case 'monitor': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.14), chromeMat);
      stand.position.y = 0.13;
      const scr = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.46, 0.05),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.65 })
      );
      scr.position.set(0, 0.38, 0);
      g.add(stand, scr);
      break;
    }
    case 'whiteboard': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.06), chromeMat);
      frame.position.y = 1.25;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), whiteMat);
      board.position.set(0, 1.25, 0.035);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.08), darkMat);
      stand.position.y = 0.42;
      g.add(frame, board, stand);
      break;
    }
    case 'books_stack': {
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(0.36 - i * 0.03, 0.08, 0.28),
          i % 2 === 0 ? mainMat : whiteMat
        );
        b.position.y = 0.04 + i * 0.085;
        b.rotation.y = i * 0.25;
        g.add(b);
      }
      break;
    }
    case 'globe': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 10), chromeMat);
      stand.position.y = 0.14;
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 14),
        new THREE.MeshStandardMaterial({ color: item.color || '#0284c7', roughness: 0.3 })
      );
      sphere.position.y = 0.45;
      g.add(stand, sphere);
      break;
    }
    case 'dining_table':
    case 'dimsum_table': {
      if (item.catalogId === 'dimsum_table') {
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 20), whiteMat);
        top.position.y = 0.76;
        const lazySusan = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 18), glassMat);
        lazySusan.position.y = 0.82;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.72, 12), mainMat);
        base.position.y = 0.38;
        g.add(top, lazySusan, base);
      } else {
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.0), mainMat);
        top.position.y = 0.76;
        for (const lx of [-0.75, 0.75]) {
          for (const lz of [-0.4, 0.4]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), darkMat);
            leg.position.set(lx, 0.36, lz);
            g.add(leg);
          }
        }
        g.add(top);
      }
      break;
    }
    case 'bar_counter': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 0.68), mainMat);
      body.position.y = 0.52;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.76), whiteMat);
      top.position.y = 1.08;
      g.add(body, top);
      break;
    }
    case 'fridge': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.92, 0.75), mainMat);
      body.position.y = 0.96;
      const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.8, 0.06), darkMat);
      handleL.position.set(-0.08, 1.15, 0.4);
      const handleR = handleL.clone();
      handleR.position.x = 0.08;
      g.add(body, handleL, handleR);
      break;
    }
    case 'espresso':
    case 'tea_set': {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), woodMat);
      tray.position.y = 0.03;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.32), mainMat);
      body.position.y = 0.24;
      g.add(tray, body);
      break;
    }
    case 'arcade': {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.75, 0.72), mainMat);
      cab.position.y = 0.88;
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.52),
        new THREE.MeshStandardMaterial({ color: '#090d16', emissive: '#22d3ee', emissiveIntensity: 0.95 })
      );
      scr.position.set(0, 1.25, 0.365);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.32), darkMat);
      deck.position.set(0, 0.92, 0.42);
      g.add(cab, scr, deck);
      break;
    }
    case 'pool_mini': {
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.2), woodMat);
      table.position.y = 0.78;
      const felt = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.0), mainMat);
      felt.position.y = 0.9;
      for (const lx of [-0.9, 0.9]) {
        for (const lz of [-0.48, 0.48]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.1), darkMat);
          leg.position.set(lx, 0.37, lz);
          g.add(leg);
        }
      }
      g.add(table, felt);
      break;
    }
    case 'dj_booth': {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.65), mainMat);
      table.position.y = 0.48;
      for (const px of [-0.42, 0.42]) {
        const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), darkMat);
        platter.position.set(px, 0.98, 0);
        g.add(platter);
      }
      g.add(table);
      break;
    }
    case 'piano': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.78, 0.55), mainMat);
      body.position.y = 0.48;
      const keys = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.24), whiteMat);
      keys.position.set(0, 0.78, 0.22);
      g.add(body, keys);
      break;
    }
    case 'speaker': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.38), mainMat);
      box.position.y = 0.55;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14), darkMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(0, 0.72, 0.19);
      g.add(box, cone);
      break;
    }
    case 'treadmill': {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 1.75), darkMat);
      belt.position.y = 0.08;
      const consolePost = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.12), mainMat);
      consolePost.position.set(0, 0.62, 0.75);
      g.add(belt, consolePost);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 12), whiteMat);
      pot.position.y = 0.19;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), mainMat);
      crown.position.y = 0.72;
      g.add(pot, crown);
      break;
    }
    case 'aquarium': {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.52), darkMat);
      cab.position.y = 0.36;
      const tank = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.68, 0.48),
        new THREE.MeshStandardMaterial({ color: '#06b6d4', emissive: '#0284c7', emissiveIntensity: 0.75, transparent: true, opacity: 0.75 })
      );
      tank.position.y = 1.06;
      g.add(cab, tank);
      break;
    }
    case 'neon_sign': {
      const backing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.08), darkMat);
      backing.position.y = 1.45;
      const tube = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.36, 0.06),
        new THREE.MeshStandardMaterial({ color: item.color || '#f43f5e', emissive: item.color || '#f43f5e', emissiveIntensity: 1.8 })
      );
      tube.position.set(0, 1.45, 0.05);
      g.add(backing, tube);
      break;
    }
    case 'painting': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 0.07), woodMat);
      frame.position.y = 1.45;
      const canvas = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.08), mainMat);
      canvas.position.y = 1.45;
      g.add(frame, canvas);
      break;
    }
    case 'telescope': {
      const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.36, 1.15, 6), darkMat);
      tripod.position.y = 0.58;
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 10), chromeMat);
      scope.rotation.x = Math.PI / 2.4;
      scope.position.y = 1.25;
      g.add(tripod, scope);
      break;
    }
    case 'lego_bricks':
    default: {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.45), mainMat);
      c1.position.y = 0.18;
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: '#f59e0b' }));
      c2.position.set(0, 0.53, 0);
      const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.25), new THREE.MeshStandardMaterial({ color: '#3b82f6' }));
      c3.position.set(0, 0.85, 0);
      g.add(c1, c2, c3);
      break;
    }
  }

  g.position.set(item.x, 0, item.z);
  g.rotation.y = item.rotY;
  return g;
}

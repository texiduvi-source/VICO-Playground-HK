export type QuizCategory =
  | 'Todas'
  | 'Saludos'
  | 'Comida HK'
  | 'Transporte MTR/Bus'
  | 'Compras/Octopus'
  | 'Lugares TST'
  | 'Cultura HK';

export interface CantoneseQuizOption {
  text: string;
  zhHk: string;
  jyutping: string;
}

export interface CantoneseQuizQuestion {
  id: string;
  category: Exclude<QuizCategory, 'Todas'>;
  questionEs: string;
  questionEn: string;
  questionZh: string;
  jyutping: string;
  options: CantoneseQuizOption[];
  correctIdx: number;
}

export interface JyutpingPairEntry {
  id: string;
  trad: string;
  jyutping: string;
  en: string;
  es: string;
}

type RawPair = [string, string, string, string, Exclude<QuizCategory, 'Todas'>];

const RAW_CANTONESE_BANK: RawPair[] = [
  // Saludos (35)
  ['你好', 'nei5 hou2', 'Hello', 'Hola', 'Saludos'],
  ['早晨', 'zou2 san4', 'Good morning', 'Buenos días', 'Saludos'],
  ['早唞', 'zou2 tau2', 'Good night', 'Buenas noches', 'Saludos'],
  ['拜拜', 'baai1 baai3', 'Bye bye', 'Adiós / Chao', 'Saludos'],
  ['唔該', 'm4 goi1', 'Thank you (for service) / Excuse me', 'Gracias (servicio) / Disculpa', 'Saludos'],
  ['多謝', 'do1 ze6', 'Thank you (for a gift)', 'Muchas gracias (regalo)', 'Saludos'],
  ['對唔住', 'deoi3 m4 zyu6', 'Sorry', 'Lo siento / Perdón', 'Saludos'],
  ['唔緊要', 'm4 gan2 jiu3', 'No problem / It does not matter', 'No pasa nada / No importa', 'Saludos'],
  ['你叫咩名？', 'nei5 giu3 me1 meng2?', 'What is your name?', '¿Cómo te llamas?', 'Saludos'],
  ['我叫...', 'ngo5 giu3...', 'My name is...', 'Me llamo...', 'Saludos'],
  ['你好嗎？', 'nei5 hou2 maa3?', 'How are you?', '¿Cómo estás?', 'Saludos'],
  ['我好好', 'ngo5 hou2 hou2', 'I am very good', 'Estoy muy bien', 'Saludos'],
  ['幾好呀', 'gei2 hou2 aa3', 'Pretty good', 'Bastante bien', 'Saludos'],
  ['好耐冇見', 'hou2 noi6 mou5 gin3', 'Long time no see', 'Cuánto tiempo sin verte', 'Saludos'],
  ['歡迎', 'fun1 jing4', 'Welcome', 'Bienvenido', 'Saludos'],
  ['請問', 'ceng2 man6', 'Excuse me, may I ask...', 'Disculpa, ¿puedo preguntar...?', 'Saludos'],
  ['唔好意思', 'm4 hou2 ji3 si1', 'Excuse me / Embarrassed', 'Disculpe / Con permiso', 'Saludos'],
  ['冇問題', 'mou5 man6 tai4', 'No problem', 'Sin problema', 'Saludos'],
  ['聽日見', 'ting1 jat6 gin3', 'See you tomorrow', 'Hasta mañana', 'Saludos'],
  ['一陣見', 'jat1 zan6 gin3', 'See you soon', 'Nos vemos luego', 'Saludos'],
  ['小心啲', 'siu2 sam1 di1', 'Be careful', 'Ten cuidado', 'Saludos'],
  ['加油', 'gaa1 jau2', 'Keep it up! / Add oil!', '¡Ánimo! / ¡Tú puedes!', 'Saludos'],
  ['好開心認識你', 'hou2 hoi1 sam1 jing6 sik1 nei5', 'Nice to meet you', 'Mucho gusto en conocerte', 'Saludos'],
  ['你係邊度人？', 'nei5 hai6 bin1 dou6 jan4?', 'Where are you from?', '¿De dónde eres?', 'Saludos'],
  ['我識講少少廣東話', 'ngo5 sik1 gong2 siu2 siu2 gwong2 dung1 waa2', 'I speak a little Cantonese', 'Hablo un poco de cantonés', 'Saludos'],
  ['可唔可以講慢啲？', 'ho2 m4 ho2 ji5 gong2 maan6 di1?', 'Can you speak slower?', '¿Puedes hablar más despacio?', 'Saludos'],
  ['唔明', 'm4 ming4', 'I do not understand', 'No entiendo', 'Saludos'],
  ['明喇', 'ming4 laa3', 'I understand now', 'Ya entiendo', 'Saludos'],
  ['真係？', 'zan1 hai6?', 'Really?', '¿De verdad?', 'Saludos'],
  ['太好喇', 'taai3 hou2 laa3', 'That is great!', '¡Qué genial!', 'Saludos'],
  ['恭喜發財', 'gung1 hei2 faat3 coi4', 'Wishing you prosperity', '¡Feliz año y prosperidad!', 'Saludos'],
  ['身體健康', 'san1 tai2 gin6 hong1', 'Wish you good health', 'Mucha salud', 'Saludos'],
  ['生日快樂', 'saang1 jat6 faai3 lok6', 'Happy Birthday', 'Feliz cumpleaños', 'Saludos'],
  ['得閒飲茶', 'dak1 haan4 jam2 caa4', 'Let us have tea when free', 'Tomemos té cuando tengas tiempo', 'Saludos'],
  ['幫手', 'bong1 sau2', 'Help / Assist', 'Ayudar / Echar una mano', 'Saludos'],

  // Comida HK (42)
  ['飲茶', 'jam2 caa4', 'Dim Sum brunch', 'Ir a comer Dim Sum', 'Comida HK'],
  ['點心', 'dim2 sam1', 'Dim Sum dumplings', 'Dim Sum', 'Comida HK'],
  ['蝦餃', 'haa1 gaau2', 'Shrimp dumplings (Har Gow)', 'Empanadillas de gamba', 'Comida HK'],
  ['燒賣', 'siu1 maai2', 'Pork & shrimp Siu Mai', 'Siu Mai', 'Comida HK'],
  ['叉燒包', 'caa1 siu1 baau1', 'BBQ Pork Bun', 'Bollo de cerdo BBQ', 'Comida HK'],
  ['蛋撻', 'daan6 taat1', 'Hong Kong Egg Tart', 'Tartaleta de huevo HK', 'Comida HK'],
  ['菠蘿包', 'bo1 lo4 baau1', 'Pineapple Bun', 'Bollo piña', 'Comida HK'],
  ['奶茶', 'naai5 caa4', 'HK Milk Tea', 'Té con leche estilo HK', 'Comida HK'],
  ['凍奶茶', 'dung3 naai5 caa4', 'Iced Milk Tea', 'Té con leche helado', 'Comida HK'],
  ['熱奶茶', 'jit6 naai5 caa4', 'Hot Milk Tea', 'Té con leche caliente', 'Comida HK'],
  ['鴛鴦', 'jin1 joeng1', 'Coffee + Tea mix', 'Mezcla de café y té (Yuenyeung)', 'Comida HK'],
  ['檸檬茶', 'ning4 mung1 caa4', 'Lemon Tea', 'Té con limón', 'Comida HK'],
  ['凍檸茶', 'dung3 ning4 caa4', 'Iced Lemon Tea', 'Té helado con limón', 'Comida HK'],
  ['少甜', 'siu2 tim4', 'Less sugar / Less sweet', 'Menos dulce', 'Comida HK'],
  ['少冰', 'siu2 bing1', 'Less ice', 'Poco hielo', 'Comida HK'],
  ['走冰', 'zau2 bing1', 'No ice', 'Sin hielo', 'Comida HK'],
  ['雲吞麵', 'wan4 tan1 min6', 'Wonton Noodle Soup', 'Sopa de fideos con wonton', 'Comida HK'],
  ['魚蛋', 'jyu4 daan2', 'Curry Fish Balls', 'Bolas de pescado al curry', 'Comida HK'],
  ['雞蛋仔', 'gai1 daan6 zai2', 'Egg Waffle', 'Gofre de burbujas (Egg Waffle)', 'Comida HK'],
  ['西多士', 'sai1 do1 si2', 'HK French Toast', 'Tostada francesa HK', 'Comida HK'],
  ['叉燒飯', 'caa1 siu1 faan6', 'Char Siu BBQ Pork Rice', 'Arroz con cerdo asado', 'Comida HK'],
  ['燒鵝', 'siu1 ngo4', 'Roast Goose', 'Ganso asado', 'Comida HK'],
  ['煲仔飯', 'bou1 zai2 faan6', 'Claypot Rice', 'Arroz en olla de barro', 'Comida HK'],
  ['茶餐廳', 'caa4 caan1 teng1', 'HK Diner Cafe', 'Cafetería típica HK', 'Comida HK'],
  ['好食', 'hou2 sik6', 'Delicious!', '¡Delicioso!', 'Comida HK'],
  ['好飲', 'hou2 jam2', 'Tasty drink', '¡Muy rico (bebida)!', 'Comida HK'],
  ['食飯', 'sik6 faan6', 'Eat a meal', 'Comer', 'Comida HK'],
  ['食早餐', 'sik6 zou2 caan1', 'Eat breakfast', 'Desayunar', 'Comida HK'],
  ['食午餐', 'sik6 ng5 caan1', 'Eat lunch', 'Almorzar', 'Comida HK'],
  ['食晚餐', 'sik6 maan5 caan1', 'Eat dinner', 'Cenar', 'Comida HK'],
  ['肚餓', 'tou5 ngo6', 'Hungry', 'Tengo hambre', 'Comida HK'],
  ['口渴', 'hau2 hot3', 'Thirsty', 'Tengo sed', 'Comida HK'],
  ['飽喇', 'baau2 laa3', 'Full / Satisfied', 'Estoy lleno', 'Comida HK'],
  ['唔該埋單', 'm4 goi1 maai4 daan1', 'Check / Bill please', 'La cuenta, por favor', 'Comida HK'],
  ['外賣', 'ngoi6 maai6', 'Takeaway', 'Para llevar', 'Comida HK'],
  ['堂食', 'tong4 sik6', 'Dine in', 'Para comer aquí', 'Comida HK'],
  ['餐牌', 'caan1 paai2', 'Menu', 'Menú / Carta', 'Comida HK'],
  ['筷子', 'faai3 zi2', 'Chopsticks', 'Palillos chinos', 'Comida HK'],
  ['水', 'seoi2', 'Water', 'Agua', 'Comida HK'],
  ['咖啡', 'gaa3 fe1', 'Coffee', 'Café', 'Comida HK'],
  ['啤酒', 'be1 zau2', 'Beer', 'Cerveza', 'Comida HK'],
  ['雪糕', 'syut3 gou1', 'Ice cream', 'Helado', 'Comida HK'],

  // Transporte MTR/Bus (36)
  ['地鐵', 'dei6 tit3', 'MTR / Subway', 'Metro (MTR)', 'Transporte MTR/Bus'],
  ['港鐵站', 'gong2 tit3 zaam6', 'MTR Station', 'Estación de MTR', 'Transporte MTR/Bus'],
  ['尖沙咀站', 'zim1 saa1 zeoi2 zaam6', 'Tsim Sha Tsui Station', 'Estación Tsim Sha Tsui', 'Transporte MTR/Bus'],
  ['北角站', 'bak1 gok3 zaam6', 'North Point Station', 'Estación North Point', 'Transporte MTR/Bus'],
  ['中環', 'zung1 waan4', 'Central HK', 'Central (HK Island)', 'Transporte MTR/Bus'],
  ['巴士', 'baa1 si2', 'Bus', 'Autobús (KMB)', 'Transporte MTR/Bus'],
  ['雙層巴士', 'soeng1 cang4 baa1 si2', 'Double-decker Bus', 'Autobús de dos pisos', 'Transporte MTR/Bus'],
  ['小巴', 'siu2 baa1', 'Minibus', 'Minibús rojo/verde', 'Transporte MTR/Bus'],
  ['的士', 'dik1 si2', 'Taxi', 'Taxi', 'Transporte MTR/Bus'],
  ['天星小輪', 'tin1 sing1 siu2 leon4', 'Star Ferry', 'Ferry Star Ferry', 'Transporte MTR/Bus'],
  ['電車', 'din6 ce1', 'Tram (Ding Ding)', 'Tranvía de HK', 'Transporte MTR/Bus'],
  ['單車', 'daan1 ce1', 'Bicycle', 'Bicicleta', 'Transporte MTR/Bus'],
  ['機場', 'gei1 coeng4', 'Airport', 'Aeropuerto', 'Transporte MTR/Bus'],
  ['月台', 'jyut6 toi4', 'Train Platform', 'Andén del metro', 'Transporte MTR/Bus'],
  ['出口', 'ceot1 hau2', 'Exit', 'Salida', 'Transporte MTR/Bus'],
  ['入口', 'jap6 hau2', 'Entrance', 'Entrada', 'Transporte MTR/Bus'],
  ['轉車', 'zyun3 ce1', 'Transfer trains', 'Hacer transbordo', 'Transporte MTR/Bus'],
  ['下個站', 'haa6 go3 zaam6', 'Next station', 'Próxima estación', 'Transporte MTR/Bus'],
  ['有落', 'jau5 lok6', 'Stop here please (minibus)', '¡Bajada aquí! (minibús)', 'Transporte MTR/Bus'],
  ['左邊', 'zo2 bin1', 'Left side', 'Izquierda', 'Transporte MTR/Bus'],
  ['右邊', 'jau6 bin1', 'Right side', 'Derecha', 'Transporte MTR/Bus'],
  ['直行', 'zik6 haang4', 'Go straight ahead', 'Sigue recto', 'Transporte MTR/Bus'],
  ['轉左', 'zyun3 zo2', 'Turn left', 'Gira a la izquierda', 'Transporte MTR/Bus'],
  ['轉右', 'zyun3 jau6', 'Turn right', 'Gira a la derecha', 'Transporte MTR/Bus'],
  ['對面', 'deoi3 min6', 'Opposite / Across the street', 'Enfrente / Al otro lado', 'Transporte MTR/Bus'],
  ['遠唔遠？', 'jyun5 m4 jyun5?', 'Is it far?', '¿Está lejos?', 'Transporte MTR/Bus'],
  ['好近', 'hou2 gan6', 'Very close', 'Muy cerca', 'Transporte MTR/Bus'],
  ['去邊度？', 'heoi3 bin1 dou6?', 'Where are you going?', '¿A dónde vas?', 'Transporte MTR/Bus'],
  ['喺邊度？', 'hai2 bin1 dou6?', 'Where is it?', '¿Dónde está?', 'Transporte MTR/Bus'],
  ['幾時開船？', 'gei2 si4 hoi1 syun4?', 'When does the ferry depart?', '¿Cuándo sale el barco?', 'Transporte MTR/Bus'],
  ['有冇位？', 'jau5 mou5 wai2?', 'Is there a seat available?', '¿Hay sitio libre?', 'Transporte MTR/Bus'],
  ['車費', 'ce1 fai3', 'Transport fare', 'Tarifa del viaje', 'Transporte MTR/Bus'],
  ['紅綠燈', 'hung4 luk6 dang1', 'Traffic light', 'Semáforo', 'Transporte MTR/Bus'],
  ['過馬路', 'gwo3 maa5 lou6', 'Cross the street', 'Cruzar la calle', 'Transporte MTR/Bus'],
  ['碼頭', 'maa5 tau4', 'Pier / Dock', 'Muelle / Embarcadero', 'Transporte MTR/Bus'],
  ['飛的', 'fei1 dik1', 'Take a fast taxi', 'Coger un taxi rápido', 'Transporte MTR/Bus'],

  // Compras/Octopus (34)
  ['八達通', 'baat3 daat6 tung1', 'Octopus Card', 'Tarjeta Octopus', 'Compras/Octopus'],
  ['幾多錢？', 'gei2 do1 cin2?', 'How much is it?', '¿Cuánto cuesta?', 'Compras/Octopus'],
  ['太貴喇', 'taai3 gwai3 laa3', 'Too expensive', 'Es demasiado caro', 'Compras/Octopus'],
  ['平啲得唔得？', 'peng4 di1 dak1 m4 dak1?', 'Can you make it cheaper?', '¿Puede ser más barato?', 'Compras/Octopus'],
  ['好平', 'hou2 peng4', 'Very cheap', 'Muy barato', 'Compras/Octopus'],
  ['買嘢', 'maai5 je5', 'Go shopping', 'Ir de compras', 'Compras/Octopus'],
  ['增值', 'zang1 zik6', 'Top up (Octopus card)', 'Recargar la tarjeta Octopus', 'Compras/Octopus'],
  ['嘟八達通', 'dut1 baat3 daat6 tung1', 'Tap Octopus card', 'Pasar la tarjeta Octopus', 'Compras/Octopus'],
  ['收現金', 'sau1 jin6 gam1', 'Accept cash', 'Aceptar efectivo', 'Compras/Octopus'],
  ['收信用卡', 'sau1 seon3 jung6 kaat1', 'Accept credit card', 'Aceptar tarjeta de crédito', 'Compras/Octopus'],
  ['港幣', 'gong2 bai6', 'Hong Kong Dollar (HKD)', 'Dólar de Hong Kong', 'Compras/Octopus'],
  ['找錢', 'zaau2 cin2', 'Give change', 'Dar el cambio', 'Compras/Octopus'],
  ['單據', 'daan1 geoi3', 'Receipt', 'Recibo / Ticket', 'Compras/Octopus'],
  ['七仔', 'cat1 zai2', '7-Eleven (nicknamed 7-Jai)', '7-Eleven (apodo local)', 'Compras/Octopus'],
  ['便利店', 'bin6 lei6 dim3', 'Convenience store', 'Tienda de conveniencia', 'Compras/Octopus'],
  ['商場', 'soeng1 coeng4', 'Shopping Mall', 'Centro comercial', 'Compras/Octopus'],
  ['打折', 'daa2 zit3', 'Discount', 'Descuento', 'Compras/Octopus'],
  ['半價', 'bun3 gaa3', 'Half price', 'Mitad de precio', 'Compras/Octopus'],
  ['免費', 'min5 fai3', 'Free of charge', 'Gratis', 'Compras/Octopus'],
  ['想要呢個', 'soeng2 jiu3 ni1 go3', 'I want this one', 'Quiero este', 'Compras/Octopus'],
  ['試身室', 'si3 san1 sat1', 'Fitting room', 'Probador', 'Compras/Octopus'],
  ['大碼', 'daai6 maa5', 'Large size', 'Talla grande', 'Compras/Octopus'],
  ['細碼', 'sai3 maa5', 'Small size', 'Talla pequeña', 'Compras/Octopus'],
  ['顏色', 'ngaan4 sik1', 'Color', 'Color', 'Compras/Octopus'],
  ['新款式', 'san1 fun2 sik1', 'New style / New arrival', 'Nuevo modelo', 'Compras/Octopus'],
  ['手信', 'sau2 seon3', 'Souvenirs / Gifts', 'Recuerdos / Souvenirs', 'Compras/Octopus'],
  ['銀包', 'ngan4 baau1', 'Wallet', 'Cartera', 'Compras/Octopus'],
  ['膠袋', 'gaau1 doi2', 'Plastic bag', 'Bolsa', 'Compras/Octopus'],
  ['開門', 'hoi1 mun4', 'Open for business', 'Abierto', 'Compras/Octopus'],
  ['關門', 'gwaan1 mun4', 'Closed', 'Cerrado', 'Compras/Octopus'],
  ['廿蚊', 'jaa6 man1', 'Twenty HKD', 'Veinte dólares HK', 'Compras/Octopus'],
  ['一百蚊', 'jat1 baak3 man1', 'One hundred HKD', 'Cien dólares HK', 'Compras/Octopus'],
  ['一千蚊', 'jat1 cin1 man1', 'One thousand HKD', 'Mil dólares HK', 'Compras/Octopus'],
  ['好抵買', 'hou2 dai2 maai5', 'Great value / Worth buying', 'Vale mucho la pena', 'Compras/Octopus'],

  // Lugares TST (30)
  ['維多利亞港', 'wai4 do1 lei6 aa3 gong2', 'Victoria Harbour', 'Bahía de Victoria', 'Lugares TST'],
  ['星光大道', 'sing1 gwong1 daai6 dou6', 'Avenue of Stars', 'Avenida de las Estrellas', 'Lugares TST'],
  ['尖沙咀鐘樓', 'zim1 saa1 zeoi2 zung1 lau4', 'TST Clock Tower', 'Torre del Reloj TST', 'Lugares TST'],
  ['李小龍像', 'lei5 siu2 lung4 zoeng6', 'Bruce Lee Statue', 'Estatua de Bruce Lee', 'Lugares TST'],
  ['彌敦道', 'nei4 deon1 dou6', 'Nathan Road', 'Nathan Road', 'Lugares TST'],
  ['廣東道', 'gwong2 dung1 dou6', 'Canton Road', 'Canton Road', 'Lugares TST'],
  ['梳士巴利道', 'so1 si6 baa1 lei6 dou6', 'Salisbury Road', 'Salisbury Road', 'Lugares TST'],
  ['北京道', 'bak1 ging1 dou6', 'Peking Road', 'Peking Road', 'Lugares TST'],
  ['香港摩天輪', 'hoeng1 gong2 mo1 tin1 leon4', 'HK Observation Wheel', 'Noria de Hong Kong', 'Lugares TST'],
  ['中銀大廈', 'zung1 ngan2 daai6 haa6', 'Bank of China Tower', 'Torre Banco de China', 'Lugares TST'],
  ['香港島', 'hoeng1 gong2 dou2', 'Hong Kong Island', 'Isla de Hong Kong', 'Lugares TST'],
  ['九龍', 'gau2 lung4', 'Kowloon', 'Kowloon', 'Lugares TST'],
  ['海旁', 'hoi2 pong4', 'Waterfront Promenade', 'Paseo marítimo', 'Lugares TST'],
  ['太空館', 'taai3 hung1 gun2', 'Space Museum', 'Museo del Espacio', 'Lugares TST'],
  ['藝術館', 'ngai6 seot6 gun2', 'Museum of Art', 'Museo de Arte de HK', 'Lugares TST'],
  ['重慶大廈', 'cung4 hing3 daai6 haa6', 'Chungking Mansions', 'Chungking Mansions', 'Lugares TST'],
  ['半島酒店', 'bun3 dou2 zau2 dim3', 'The Peninsula Hotel', 'Hotel The Peninsula', 'Lugares TST'],
  ['太平山頂', 'taai3 ping4 saan1 deng2', 'Victoria Peak', 'Pico Victoria', 'Lugares TST'],
  ['旺角', 'wong6 gok3', 'Mong Kok', 'Mong Kok', 'Lugares TST'],
  ['銅鑼灣', 'tung4 lo4 waan1', 'Causeway Bay', 'Causeway Bay', 'Lugares TST'],
  ['北角', 'bak1 gok3', 'North Point', 'North Point', 'Lugares TST'],
  ['遊艇碼頭', 'jau4 teng5 maa5 tau4', 'Yacht Pier', 'Muelle de Yates', 'Lugares TST'],
  ['天台', 'tin1 toi2', 'Rooftop', 'Azotea / Mirador', 'Lugares TST'],
  ['電梯', 'din6 tai1', 'Elevator / Lift', 'Ascensor', 'Lugares TST'],
  ['樓梯', 'lau4 tai1', 'Stairs', 'Escaleras', 'Lugares TST'],
  ['房間', 'fong4 gaan1', 'Room / Suite', 'Habitación / Suite', 'Lugares TST'],
  ['海景', 'hoi2 ging2', 'Sea / Harbour view', 'Vista al mar / bahía', 'Lugares TST'],
  ['夜景', 'je6 ging2', 'Night skyline view', 'Vista nocturna', 'Lugares TST'],
  ['摩天大廈', 'mo1 tin1 daai6 haa6', 'Skyscraper', 'Rascacielos', 'Lugares TST'],
  ['公園', 'gung1 jyun2', 'Park', 'Parque', 'Lugares TST'],

  // Cultura HK (33)
  ['廣東話', 'gwong2 dung1 waa2', 'Cantonese language', 'Idioma cantonés', 'Cultura HK'],
  ['幻彩詠香江', 'waan6 coi2 wing6 hoeng1 gong2', 'A Symphony of Lights', 'Sinfonía de Luces', 'Cultura HK'],
  ['煙花', 'jin1 faa1', 'Fireworks', 'Fuegos artificiales', 'Cultura HK'],
  ['影相', 'jing2 soeng2', 'Take a photo', 'Sacar una foto', 'Cultura HK'],
  ['自拍', 'zi6 paak3', 'Selfie', 'Selfie', 'Cultura HK'],
  ['朋友', 'pang4 jau5', 'Friend', 'Amigo / Amiga', 'Cultura HK'],
  ['開心', 'hoi1 sam1', 'Happy', 'Feliz', 'Cultura HK'],
  ['好正', 'hou2 zeng3', 'Awesome / Cool', 'Genial / Brutal', 'Cultura HK'],
  ['好靚', 'hou2 leng3', 'Very beautiful', 'Muy bonito', 'Cultura HK'],
  ['靚仔', 'leng3 zai2', 'Handsome guy', 'Guapo / Chico', 'Cultura HK'],
  ['靚女', 'leng3 neoi5', 'Pretty lady', 'Guapa / Chica', 'Cultura HK'],
  ['落雨', 'lok6 jyu5', 'Raining', 'Está lloviendo', 'Cultura HK'],
  ['遮', 'ze1', 'Umbrella', 'Paraguas', 'Cultura HK'],
  ['好熱', 'hou2 jit6', 'Very hot weather', 'Hace mucho calor', 'Cultura HK'],
  ['好涼', 'hou2 loeng4', 'Cool breeze', 'Fresco agradable', 'Cultura HK'],
  ['太陽', 'taai3 joeng4', 'Sun', 'Sol', 'Cultura HK'],
  ['夜晚', 'je6 maan5', 'Nighttime', 'Noche', 'Cultura HK'],
  ['今日', 'gam1 jat6', 'Today', 'Hoy', 'Cultura HK'],
  ['手機', 'sau2 gei1', 'Mobile phone', 'Teléfono móvil', 'Cultura HK'],
  ['音樂', 'jam1 ngok6', 'Music', 'Música', 'Cultura HK'],
  ['電影', 'din6 jing2', 'Movie / Cinema', 'Cine / Película', 'Cultura HK'],
  ['功夫', 'gung1 fu1', 'Kung Fu', 'Kung Fu', 'Cultura HK'],
  ['龍', 'lung4', 'Dragon', 'Dragón', 'Cultura HK'],
  ['獅子山', 'si1 zi2 saan1', 'Lion Rock', 'Montaña Lion Rock', 'Cultura HK'],
  ['假日', 'gaa3 jat6', 'Holiday / Day off', 'Día festivo / Libre', 'Cultura HK'],
  ['野餐', 'je5 caan1', 'Picnic', 'Picnic', 'Cultura HK'],
  ['散步', 'saan3 bou6', 'Go for a walk', 'Pasear', 'Cultura HK'],
  ['跑步', 'paau2 bou6', 'Jogging / Running', 'Correr / Footing', 'Cultura HK'],
  ['桌球', 'coek3 kau4', 'Billiards / Pool', 'Billar', 'Cultura HK'],
  ['象棋', 'zoeng6 kei2', 'Chess', 'Ajedrez', 'Cultura HK'],
  ['乒乓球', 'bing1 bam1 kau4', 'Table Tennis / Ping Pong', 'Ping Pong', 'Cultura HK'],
  ['波', 'bo1', 'Ball', 'Pelota', 'Cultura HK'],
  ['贏咗', 'jeng4 zo2', 'Won!', '¡Gané!', 'Cultura HK'],
];

// Generate 210 Jyutping Pairs
export const JYUTPING_PAIRS_BANK: JyutpingPairEntry[] = RAW_CANTONESE_BANK.map(([trad, jyutping, en, es], i) => ({
  id: `jp_${i + 1}`,
  trad,
  jyutping,
  en,
  es,
}));

// Generate 120+ rich categorized quiz questions with 4 playable zh-HK options each
export const QUIZ_QUESTIONS_BANK: CantoneseQuizQuestion[] = RAW_CANTONESE_BANK.slice(0, 140).map(([trad, jyutping, en, es, cat], idx) => {
  const pool = RAW_CANTONESE_BANK.filter((_, j) => j !== idx);
  // Deterministic 3 distinct distractors (prefer same category first)
  const sameCat = pool.filter((p) => p[4] === cat);
  const pickPool = sameCat.length >= 6 ? sameCat : pool;
  const d1 = pickPool[(idx * 7 + 1) % pickPool.length];
  const d2 = pickPool[(idx * 11 + 3) % pickPool.length] === d1 ? pickPool[(idx * 11 + 4) % pickPool.length] : pickPool[(idx * 11 + 3) % pickPool.length];
  const d3 = pool[(idx * 17 + 5) % pool.length];

  const distractors = [d1, d2, d3].map((item) => ({
    text: `${item[3]} (${item[1]})`,
    zhHk: item[0],
    jyutping: item[1],
  }));

  const correctOption: CantoneseQuizOption = {
    text: `${es} (${jyutping})`,
    zhHk: trad,
    jyutping,
  };

  const correctIdx = idx % 4;
  const options = [...distractors];
  options.splice(correctIdx, 0, correctOption);

  const askByMeaning = idx % 2 === 0;
  if (!askByMeaning) {
    // Question asks: Which Cantonese phrase means "{es}"? Options show Trad + Jyutping!
    const altOptions = [d1, d2, d3].map((item) => ({
      text: `${item[0]} · ${item[1]}`,
      zhHk: item[0],
      jyutping: item[1],
    }));
    const rightAlt: CantoneseQuizOption = {
      text: `${trad} · ${jyutping}`,
      zhHk: trad,
      jyutping,
    };
    const finalAlt = [...altOptions];
    finalAlt.splice(correctIdx, 0, rightAlt);
    return {
      id: `q_${idx + 1}`,
      category: cat,
      questionEs: `¿Cómo se dice "${es}" en cantonés?`,
      questionEn: `How do you say "${en}" in Cantonese?`,
      questionZh: trad,
      jyutping,
      options: finalAlt,
      correctIdx,
    };
  }

  return {
    id: `q_${idx + 1}`,
    category: cat,
    questionEs: `¿Qué significa la expresión cantonesa "${trad}" (${jyutping})?`,
    questionEn: `What does "${trad}" (${jyutping}) mean?`,
    questionZh: trad,
    jyutping,
    options,
    correctIdx,
  };
});

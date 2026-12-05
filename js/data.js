// ゲーム内のデータ定義
const COATS = {
  red:    { name: '赤柴',   price: 0,   tan: [0.70,0.46,0.28], dark: [0.45,0.28,0.17], cream: [0.93,0.89,0.82] },
  black:  { name: '黒柴',   price: 300, tan: [0.13,0.11,0.10], dark: [0.06,0.05,0.05], cream: [0.90,0.84,0.74], brow: [0.75,0.52,0.30] },
  white:  { name: '白柴',   price: 300, tan: [0.93,0.88,0.79], dark: [0.85,0.75,0.60], cream: [0.97,0.95,0.91] },
  sesame: { name: '胡麻柴', price: 450, tan: [0.60,0.40,0.26], dark: [0.19,0.15,0.13], cream: [0.91,0.86,0.77] },
  choco:  { name: 'チョコ', price: 600, tan: [0.36,0.22,0.15], dark: [0.22,0.13,0.09], cream: [0.88,0.79,0.67] },
};
const FOODS = {
  kibble:  { name: 'ドライフード', icon: '🥣', price: 0,  food: 28, mood: 3,  xp: 6,  color: [0.50,0.29,0.13] },
  chicken: { name: 'ささみ',       icon: '🍗', price: 15, food: 36, mood: 10, xp: 11, color: [0.93,0.78,0.62] },
  potato:  { name: 'さつまいも',   icon: '🍠', price: 20, food: 40, mood: 14, xp: 13, color: [0.95,0.72,0.22] },
  cake:    { name: '犬用ケーキ',   icon: '🍰', price: 45, food: 30, mood: 35, xp: 22, color: [0.98,0.86,0.86] },
  steak:   { name: 'ステーキ',     icon: '🥩', price: 70, food: 70, mood: 30, xp: 36, color: [0.52,0.20,0.14] },
};
const WEAR = {
  c_red:    { slot: 'collar', name: '赤い首輪',   icon: '🔴', price: 0,   color: [0.50,0.09,0.09] },
  c_blue:   { slot: 'collar', name: '青い首輪',   icon: '🔵', price: 60,  color: [0.10,0.24,0.55] },
  c_green:  { slot: 'collar', name: '緑の首輪',   icon: '🟢', price: 60,  color: [0.12,0.40,0.24] },
  c_gold:   { slot: 'collar', name: '金の首輪',   icon: '🟡', price: 400, color: [0.88,0.66,0.20] },
  straw:    { slot: 'hat',  name: '麦わら帽子',   icon: '👒', price: 120 },
  party:    { slot: 'hat',  name: 'とんがり帽子', icon: '🥳', price: 90 },
  crown:    { slot: 'hat',  name: '王冠',         icon: '👑', price: 800 },
  ribbon:   { slot: 'hat',  name: 'リボン',       icon: '🎀', price: 80 },
  flower:   { slot: 'hat',  name: 'お花',         icon: '🌼', price: 70 },
  glasses:  { slot: 'face', name: '丸メガネ',     icon: '👓', price: 150 },
  shades:   { slot: 'face', name: 'サングラス',   icon: '🕶️', price: 200 },
  bandana:  { slot: 'neck', name: 'バンダナ',     icon: '🧣', price: 100 },
};
const BALLS = {
  blue:   { name: '青いボール',   price: 0,   a: [0.12,0.45,0.82], b: [0.97,0.95,0.90] },
  tennis: { name: 'テニスボール', price: 50,  a: [0.72,0.86,0.16], b: [0.96,0.96,0.90] },
  melon:  { name: 'すいかボール', price: 90,  a: [0.12,0.46,0.16], b: [0.05,0.16,0.07] },
  candy:  { name: 'いちごボール', price: 90,  a: [0.90,0.22,0.34], b: [1.00,0.82,0.84] },
};
const PLACES = {
  garden: { name: 'おうちの庭', icon: '🏡', lv: 1, g1: [0.045,0.11,0.018], g2: [0.14,0.25,0.045], b1: [0.05,0.12,0.015], b2: [0.29,0.41,0.08], h: 1,    tree: [0.06,0.13,0.045], sky: [1,1,1],        fog: [0.52,0.66,0.56], fall: null },
  sakura: { name: 'さくら公園', icon: '🌸', lv: 2, g1: [0.07,0.15,0.03],  g2: [0.20,0.32,0.07],  b1: [0.07,0.15,0.03],  b2: [0.40,0.50,0.14], h: 0.8,  tree: [0.62,0.26,0.36],  sky: [1.15,1.02,1.0], fog: [0.74,0.68,0.70], fall: [0.98,0.70,0.78] },
  beach:  { name: '海辺',       icon: '🏖️', lv: 3, g1: [0.50,0.37,0.19],  g2: [0.72,0.57,0.33],  b1: [0.3,0.25,0.1],    b2: [0.6,0.55,0.25],  h: 0,    tree: [0.02,0.19,0.33],  sky: [0.9,1.08,1.2],  fog: [0.62,0.76,0.82], fall: null },
  autumn: { name: '紅葉の森',   icon: '🍁', lv: 5, g1: [0.11,0.07,0.018], g2: [0.27,0.17,0.04],  b1: [0.13,0.09,0.02],  b2: [0.52,0.33,0.07], h: 0.65, tree: [0.36,0.09,0.015],  sky: [1.1,0.98,0.88], fog: [0.67,0.55,0.40], fall: [0.86,0.30,0.05] },
  snow:   { name: '雪の原っぱ', icon: '⛄', lv: 7, g1: [0.62,0.68,0.76],  g2: [0.84,0.86,0.90],  b1: [0.3,0.3,0.25],    b2: [0.8,0.8,0.75],   h: 0,    tree: [0.07,0.13,0.12],  sky: [0.9,0.94,1.05], fog: [0.70,0.74,0.80], fall: [1,1,1] },
};
const STAT_NAMES = { eat: 'ごはん', play: 'ボール遊び', bath: 'おふろ', pet: 'なでる', trick: '芸', walk: 'おさんぽ', game: 'ミニゲーム', dig: '宝物発見', photo: '写真' };
const ACHIEVEMENTS = [];
for (const [key, icon, titles] of [
  ['eat','🍖',['はじめてのごはん','食いしんぼう','グルメ犬']], ['play','🎾',['ボールだいすき','キャッチ名人','ボールの王者']],
  ['bath','🛁',['はじめてのおふろ','きれい好き','毛並み自慢']], ['pet','🤚',['なでなで','なかよし','かたい絆']],
  ['trick','⭐',['芸の見習い','芸達者','天才犬']], ['walk','🐾',['はじめてのおさんぽ','散歩好き','町の人気者']],
  ['game','🎮',['挑戦者','ゲーム好き','ゲームの達人']], ['dig','🦴',['ここほれワンワン','宝探し上手','伝説の鼻']],
  ['photo','📷',['記念の一枚','アルバム係','写真家']]]) {
  const goals = key === 'pet' ? [5,50,300] : key === 'photo' ? [1,5,20] : [1,15,60];
  goals.forEach((goal, i) => ACHIEVEMENTS.push({ id: key+i, key, icon, title: titles[i], goal, reward: [30,100,300][i] }));
}
const MISSIONS = [
  ['eat',2,'ごはんを2回あげる',40], ['play',2,'ボールで2回遊ぶ',50], ['bath',1,'おふろに入れる',40], ['pet',8,'8回なでる',30],
  ['trick',3,'芸を3回する',50], ['walk',1,'おさんぽに行く',60], ['game',2,'ミニゲームを2回遊ぶ',70], ['photo',1,'写真を撮る',30],
];
const WALK_EVENTS = [
  ['道ばたでコインを見つけた', { coins: 15 }], ['ちょうちょを追いかけた', { mood: 8 }], ['ご近所さんになでてもらった', { mood: 10, xp: 3 }],
  ['お友だちの犬とあいさつした', { mood: 12, xp: 4 }], ['落ち葉の山に飛びこんだ', { mood: 9, clean: -8 }], ['きれいな石を拾った', { coins: 25 }],
  ['水たまりを踏んでしまった', { clean: -14, mood: 4 }], ['おやつをおすそわけされた', { item: 'chicken' }], ['坂道をいっしょに駆けのぼった', { xp: 8, energy: -4 }],
  ['草むらでお宝を掘り当てた', { coins: 40, dig: 1 }], ['ひなたでひと休みした', { energy: 8 }], ['さつまいも屋さんの前で立ち止まった', { item: 'potato' }],
];

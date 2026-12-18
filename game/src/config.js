// ARUS REMPAH — static data: suits, the 44 named cards, ports, rivals, boons, feats.
// One job: data only. Rules live in rules.js, decisions in ai.js, drawing in render.js.

export const SUITS = {
  cengkih:    { id: 'cengkih',    name: 'Cengkih',    en: 'Clove',    shape: '▲', color: '#e5484d', dark: '#7a1f24', trait: 'Serangan +1 saat combo suit' },
  pala:       { id: 'pala',       name: 'Pala',       en: 'Nutmeg',   shape: '●', color: '#f0b429', dark: '#8a6108', trait: 'Perisai +1 saat combo suit' },
  lada:       { id: 'lada',       name: 'Lada',       en: 'Pepper',   shape: '◆', color: '#3fb970', dark: '#1d5c38', trait: 'Angin ekstra dari layar' },
  kayumanis:  { id: 'kayumanis',  name: 'Kayu Manis', en: 'Cinnamon', shape: '■', color: '#9b6dd6', dark: '#4e2f78', trait: 'Penyembuhan awak +1' },
};
export const SUIT_IDS = Object.keys(SUITS);

// Card rows per suit: [name, type, windCost, value]. Types: attack, shield, sail, crew, pusaka.
// 11 per suit x 4 suits = 44 unique named cards. Value is the big readable number on the card.
const ROWS = {
  cengkih: [
    ['Meriam Cengkih', 'attack', 2, 8], ['Salvo Bara Api', 'attack', 3, 11], ['Tusuk Keris Laut', 'attack', 1, 5],
    ['Hujan Panah Bara', 'attack', 2, 7], ['Dentum Gunung Api', 'pusaka', 3, 13], ['Pagar Bambu Runcing', 'shield', 1, 6],
    ['Layar Merah Fajar', 'sail', 0, 2], ['Awak Pendayung Bara', 'crew', 1, 4], ['Jangkar Besi Panas', 'attack', 2, 9],
    ['Perisai Kulit Cengkih', 'shield', 2, 9], ['Sumpah Kapten Rara', 'pusaka', 2, 10],
  ],
  pala: [
    ['Benteng Pala Emas', 'shield', 2, 11], ['Kubah Kuningan', 'shield', 3, 14], ['Tembok Karang Banda', 'shield', 1, 7],
    ['Meriam Kuningan', 'attack', 2, 8], ['Pusaka Biji Pala', 'pusaka', 2, 9], ['Layar Kain Emas', 'sail', 1, 3],
    ['Tabib Kapal Pala', 'crew', 1, 6], ['Rantai Pelabuhan', 'shield', 1, 5], ['Hantam Lambung Kapal', 'attack', 3, 12],
    ['Awak Penjaga Muatan', 'crew', 2, 7], ['Mahkota Pala Banda', 'pusaka', 3, 12],
  ],
  lada: [
    ['Angin Monsun Hijau', 'sail', 0, 3], ['Layar Daun Lada', 'sail', 1, 4], ['Badai Lada Hitam', 'attack', 2, 9],
    ['Sengat Lada Rawit', 'attack', 1, 6], ['Arus Selat Sempit', 'sail', 2, 5], ['Perisai Anyaman Rotan', 'shield', 1, 6],
    ['Navigator Bintang Selatan', 'crew', 1, 5], ['Pusaka Kompas Lada', 'pusaka', 2, 10], ['Tombak Ikan Terbang', 'attack', 2, 8],
    ['Awak Pemanjat Tiang', 'crew', 0, 3], ['Pusaran Arus Balik', 'pusaka', 3, 13],
  ],
  kayumanis: [
    ['Ramuan Kayu Manis', 'crew', 1, 8], ['Dupa Penenang Ombak', 'crew', 2, 10], ['Kabut Ungu Senja', 'shield', 2, 10],
    ['Panah Beracun Manis', 'attack', 2, 9], ['Pusaka Tongkat Nakhoda', 'pusaka', 3, 14], ['Layar Sutra Ungu', 'sail', 1, 3],
    ['Perisai Kulit Kayu', 'shield', 1, 7], ['Mantra Arus Tenang', 'crew', 0, 4], ['Badai Kelopak Ungu', 'attack', 3, 12],
    ['Awak Peramu Rempah', 'crew', 2, 8], ['Segel Syahbandar Malaka', 'pusaka', 2, 11],
  ],
};

const TYPE_LABEL = { attack: 'SERANG', shield: 'PERISAI', sail: 'LAYAR · ANGIN', crew: 'AWAK', pusaka: 'PUSAKA' };

function effectText(type, value) {
  if (type === 'attack') return `Serang ${value} ke lambung rival`;
  if (type === 'shield') return `+${value} perisai kapalmu`;
  if (type === 'sail') return `+${value} angin, tarik 1 kartu`;
  if (type === 'crew') return `Pulihkan ${value} nyawa kapal`;
  return `Pusaka: serang ${value}, +4 perisai`;
}

export const CARDS = [];
for (const suit of SUIT_IDS) {
  ROWS[suit].forEach(([name, type, cost, value], i) => {
    CARDS.push({
      id: `${suit}-${i + 1}`, name, suit, type, cost, value,
      typeLabel: TYPE_LABEL[type], text: effectText(type, value),
    });
  });
}
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const PORTS = [
  { id: 'banda', name: 'Banda Neira', rival: 0, rivalHp: 26, weather: 'Laut Tenang', weatherIcon: '☀',
    modifier: 'Perisai +2 untuk kedua kapal tiap giliran', cargo: 40 },
  { id: 'ternate', name: 'Ternate', rival: 0, rivalHp: 30, weather: 'Abu Gunung Api', weatherIcon: '▲',
    modifier: 'Kartu Cengkih ▲ menyerang +2', cargo: 55 },
  { id: 'makassar', name: 'Makassar', rival: 1, rivalHp: 34, weather: 'Angin Silang', weatherIcon: '≋',
    modifier: 'Tarik +1 kartu tiap giliran', cargo: 70 },
  { id: 'batavia', name: 'Batavia', rival: 1, rivalHp: 38, weather: 'Monsun Barat', weatherIcon: '☂',
    modifier: '+1 angin tiap giliran, serangan ±2 liar', cargo: 90 },
  { id: 'malaka', name: 'Malaka', rival: 2, rivalHp: 44, weather: 'Selat Berkabut', weatherIcon: '☁',
    modifier: 'Suit unggulan berganti tiap giliran: +3 nilai', cargo: 130 },
];

export const RIVALS = [
  { id: 'rara', name: 'Kapten Rara Api', title: 'Pemburu Cengkih Ternate', style: 'aggressive', face: '🔥',
    blurb: 'Menyerang dulu, bertanya kemudian. Hampir tak pernah memasang perisai.' },
  { id: 'bimo', name: 'Nakhoda Bimo Karang', title: 'Tembok Hidup Makassar', style: 'defensive', face: '🛡',
    blurb: 'Membangun perisai berlapis lalu membalas dengan combo suit yang rapi.' },
  { id: 'laras', name: 'Syahbandar Laras', title: 'Pembaca Arus Malaka', style: 'reader', face: '👁',
    blurb: 'Membaca suit yang paling sering kamu mainkan, lalu memasang counter-nya.' },
];

export const BOONS = [
  { id: 'lambung', name: 'Lambung Kayu Jati', icon: '⚓', text: '+8 nyawa maksimum, pulih 8' },
  { id: 'angin', name: 'Janji Angin Timur', icon: '≋', text: '+1 angin tiap giliran, selamanya' },
  { id: 'combo', name: 'Gendang Perang Pinisi', icon: '♪', text: 'Bonus combo +2 di semua sumbu' },
  { id: 'perisai', name: 'Perisai Tembaga Batavia', icon: '🛡', text: 'Mulai tiap duel dengan 10 perisai' },
  { id: 'muatan', name: 'Gudang Rempah Rahasia', icon: '🧺', text: '+120 peti rempah sekarang' },
  { id: 'tangan', name: 'Peta Bintang Kuno', icon: '✦', text: 'Tangan +1 kartu tiap giliran' },
];

export const FEATS = [
  { id: 'first-blood', name: 'Darah Pertama', text: 'Serang rival untuk pertama kali' },
  { id: 'suit-chain', name: 'Rantai Suit', text: 'Combo suit sama 3 beruntun' },
  { id: 'rising-tide', name: 'Pasang Naik', text: 'Combo nilai naik 3 beruntun' },
  { id: 'gale-pair', name: 'Pasangan Badai', text: 'Layar lalu serangan dalam satu giliran' },
  { id: 'big-hit', name: 'Hantaman 15+', text: 'Satu serangan sebesar 15 atau lebih' },
  { id: 'untouched', name: 'Tanpa Gores', text: 'Menang duel dengan nyawa penuh' },
  { id: 'comeback', name: 'Bangkit dari Karam', text: 'Menang duel dengan nyawa ≤ 6' },
  { id: 'pusaka', name: 'Pusaka Terangkat', text: 'Mainkan 3 kartu pusaka' },
  { id: 'sailor', name: 'Anak Angin', text: 'Mainkan 8 kartu layar' },
  { id: 'reader-read', name: 'Membaca Sang Pembaca', text: 'Kalahkan Syahbandar Laras' },
  { id: 'rich', name: 'Juragan Rempah', text: 'Kumpulkan 300 peti rempah' },
  { id: 'endless-3', name: 'Penunggang Monsun', text: 'Capai gelombang Endless 3' },
];

export const PLAYER = { name: 'Kamu — Nakhoda Pinisi', maxHp: 32, handSize: 5, windPerTurn: 3 };

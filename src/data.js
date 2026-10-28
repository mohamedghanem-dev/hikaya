// بيانات ثابتة مشتركة (مصدر واحد للقوالب الافتراضية والإعدادات) — من غير أي اعتماد على المتصفح
export const CATEGORIES = [
  { key: 'love', label: 'حب' },
  { key: 'birthday', label: 'عيد ميلاد' },
  { key: 'friends', label: 'صحاب' },
  { key: 'wedding', label: 'دعوات' },
];

export const SECTION_TYPES = {
  hero: 'الغلاف',
  counter: 'عداد من أول يوم',
  timeline: 'تواريخ مميزة',
  photos: 'صور',
  message: 'رسالة',
  game: 'لعبة "بتحبيني؟"',
  details: 'تفاصيل المناسبة',
  countdown: 'عد تنازلي',
  scratch: 'كارت كشط',
  reasons: 'كروت بتتقلب (أسباب)',
  chat: 'شات',
  candles: 'شموع التورتة',
  closing: 'ختام',
};

// شكل مختلف لنفس القسم (اختياري لكل قسم)
export const VARIANTS = {
  photos: { polaroid: 'بولارويد', string: 'على حبل', film: 'شريط فيلم', hearts: 'قلوب', grid: 'شبكة' },
  message: { typed: 'بتتكتب', letter: 'ظرف بيتفتح' },
};

export const THEME_FONTS = ['Cairo', 'Lalezar', 'Aref Ruqaa', 'Amiri', 'El Messiri', 'Reem Kufi', 'Marhey', 'Rakkas', 'Lemonada'];
export const DECOS = { hearts: 'قلوب', butterflies: 'فراشات', flowers: 'ورد', petals: 'ورد أحمر', stars: 'نجوم', confetti: 'كونفيتي', balloons: 'بالونات', none: 'من غير' };
export const THEME_STYLES = { soft: 'ناعم', paper: 'ورقي', notebook: 'دفتر', brutal: 'سميك', glass: 'زجاجي (للخلفيات الغامقة)', editorial: 'مجلة', scrap: 'كولاج' };

// أغاني جاهزة (ملفاتها في public/music) — بتتضاف للوحة من تبويب الأغاني
export const DEFAULT_SONGS = [
  { key: 'love', title: 'حب', file: '/music/love.mp3', size: 333938 },
  { key: 'love-2', title: 'حب 2', file: '/music/love-2.mp3', size: 676817 },
  { key: 'couple', title: 'حب مرتبطين', file: '/music/couple.mp3', size: 647063 },
  { key: 'wedding', title: 'دعوة زفاف', file: '/music/wedding.mp3', size: 499311 },
  { key: 'friends', title: 'صحاب', file: '/music/friends.mp3', size: 902011 },
];

export const DEFAULT_SETTINGS = {
  whatsapp: '',
  instagram: 'hikaya_lovely',
  tiktok: 'hikaya_story',
  price: '150',
  custom_price: '200',
};

export function socialLink(kind, value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, '');
  if (kind === 'instagram') return `https://www.instagram.com/${handle}`;
  if (kind === 'tiktok') return `https://www.tiktok.com/@${handle}`;
  return '';
}

// الواتساب: رقم بكود الدولة (مثال 201012345678) أو لينك واتساب كامل
export function whatsappLink(value, text = '') {
  const v = String(value || '').trim();
  if (!v) return '';
  const q = text ? encodeURIComponent(text) : '';
  if (/^https?:\/\//i.test(v)) {
    if (!q) return v;
    return v + (v.includes('?') ? '&' : '?') + 'text=' + q;
  }
  const digits = v.replace(/[\s+\-()]/g, '');
  if (/^\d{8,15}$/.test(digits)) return `https://wa.me/${digits}` + (q ? `?text=${q}` : '');
  return '';
}

export function orderLink(settings, text) {
  return whatsappLink(settings.whatsapp, text) || socialLink('instagram', settings.instagram) || socialLink('tiktok', settings.tiktok) || '#';
}

// ===== القوالب الجاهزة =====
// 'type|عنوان|شكل' → قسم. مثال: 'photos|صورنا|string'
const sec = (s) => {
  const [type, title, variant] = s.split('|');
  return { type, enabled: true, ...(title ? { title } : {}), ...(variant ? { variant } : {}) };
};
let order = 0;
const tpl = (key, name, category, badge, description, theme, sections, sample, song) => ({
  key, name, category, badge, description, sort: ++order,
  theme: { fontBody: 'Cairo', deco: 'none', style: 'soft', radius: 22, ...theme },
  sections: sections.map(sec),
  sample: { ...sample, song },
});

const PHOTOS = [
  { emoji: '🌅', caption: 'أول غروب سوا' }, { emoji: '🌷', caption: 'يوم ما ضحكنا كتير' }, { emoji: '🎈', caption: 'ذكرى مش هتتنسي' },
  { emoji: '☕', caption: 'قهوتنا' }, { emoji: '🌙', caption: 'سهرة حلوة' }, { emoji: '📸', caption: 'سيلفي' },
];
const EVENTS = [
  { title: 'أول مرة اتقابلنا', date: '2023-06-12' }, { title: 'أول رحلة سوا', date: '2024-02-20' }, { title: 'اليوم اللي قولتلك فيه بحبك', date: '2025-08-27' },
];
const LOVE = {
  names: 'الهدية دي ليكي وبس', kicker: 'من القلب', subtitle: 'سوا من 21 يوليو 2025', avatarEmoji: '💗',
  since: '2025-07-21', counterCaption: 'كل ثانية بتعدي وأنا بفكر فيكي', events: EVENTS, photos: PHOTOS,
  message: 'أنا عملت الهدية دي علشان أقولك إني بحبك. بحب كلامنا وضحكنا وكل حاجة بينا، وبحب أكتر إنك جنبي.',
  closing: 'بحبك ♥', scratchText: 'أنا بحبك أكتر مما تتخيلي 💗',
  reasons: ['ضحكتك بتنور يومي', 'عشان بتسمعيني من غير ما أتكلم', 'عشان إنتي بيتي', 'عشان بتفتكري أصغر التفاصيل', 'عشان معاكي بقيت أحسن'],
  chatName: 'حبيبي', chat: [{ text: 'صحيتي؟ ☀️' }, { me: true, text: 'أيوه وأول حاجة فكرت فيها إنت 💗' }, { text: 'وأنا كمان! نتقابل النهارده؟' }, { me: true, text: 'أكيد، وحشتني 🥹' }],
  askQuestion: 'بتحبيني؟', askYes: 'أكيد 💜', askNo: 'لأ', askAfter: 'عارف! وأنا كمان بحبك أكتر 💜',
};
const FRIENDS = {
  names: 'أصدقاء العمر', kicker: 'دعوة خاصة', subtitle: 'للقاء مليان ضحك وذكريات', avatarEmoji: '👭',
  eventDate: 'auto+45', eventPlace: 'حديقة الأسرة', eventPlaceNote: 'القاهرة', audience: 'الشلة كلها', photos: PHOTOS,
  since: '2022-03-10', counterCaption: 'كل يوم بيعدي بنبسط إننا عرفنا بعض', events: EVENTS.slice(0, 2), closing: 'مستنينكم نكمل الحكاية',
  message: 'مفيش حد يعوض الضحك اللي بنضحكه سوا. شكراً إنكم في حياتي.',
  reasons: ['بتضحكوني في أسوأ الأيام', 'بتقولوا الحقيقة بحب', 'أكل وسهر وفضايح', 'دايماً موجودين'],
  chatName: 'الشلة 💬', chat: [{ text: 'مين جاي الخميس؟' }, { me: true, text: 'أنا طبعاً 🙋' }, { text: 'وأنا هجيب الشيبسي 😂' }, { me: true, text: 'خلاص ميعادنا' }],
};
const BDAY = {
  names: 'كل سنة وإنت طيب', kicker: 'النهارده يومك', subtitle: 'عملتلك الهدية دي مخصوص', avatarEmoji: '🎂',
  eventDate: 'auto+30', photos: PHOTOS, closing: 'سنة جديدة حلوة عليك 🎉', wishAfter: 'يارب كل أمنياتك تتحقق 🎉',
  message: 'يارب تفضل مبسوط وكل سنة تكون أحلى من اللي قبلها، وأفضل جنبك في كل سنة.', scratchText: 'هدية العيد ميلاد عندي ليك 🎁',
  reasons: ['ضحكتك', 'قلبك الطيب', 'جدعنتك', 'روحك الحلوة'],
};
const WED = {
  names: 'أحمد & سارة', kicker: 'بكل حب وامتنان.. نتشرف بدعوتكم لحضور حفل زفافنا', subtitle: 'ونتشرف بمشاركتكم أجمل لحظات حياتنا',
  avatarEmoji: '💍', eventDate: 'auto+120', eventPlace: 'قاعة رويال', eventPlaceNote: 'الشيخ زايد - القاهرة', photos: PHOTOS.slice(0, 4),
  message: 'فرحتنا مش هتكمل من غير وجودكم. ننتظركم بقلوب مليانة محبة.', closing: 'نراكم في يومنا الأجمل',
};

export const DEFAULT_TEMPLATES = [
  // ---- حب ----
  tpl('love-pink', 'Pink', 'love', 'best seller', 'عداد من أول يوم وتواريخكم وصوركم ورسالة بتتكتب قدامها.',
    { bg: '#ffe8ef', bg2: '#fff7fa', ink: '#7a1d48', accent: '#ec4c8a', accent2: '#ffb3cd', card: '#ffffff', fontHead: 'Lalezar', deco: 'hearts' },
    ['hero', 'counter|بدايتنا', 'timeline|لحظات مش بتتنسي', 'photos|صورنا|polaroid', 'message|كلمتين من قلبي', 'closing'], LOVE, 'love'),
  tpl('love-lavender', 'Lavender', 'love', 'جديد', 'لعبة "بتحبيني؟" وفراشات وصور معلقة على حبل.',
    { bg: '#efe4fb', bg2: '#f8f3ff', ink: '#46286f', accent: '#9b6ddb', accent2: '#d3b8f5', card: '#ffffff', fontHead: 'Lalezar', deco: 'butterflies', radius: 24 },
    ['hero', 'game', 'counter|بدايتنا', 'timeline|فاكرة يوم؟', 'photos|ذكرياتنا|string', 'message|يروح قلبي', 'closing'],
    { ...LOVE, names: 'يروح قلبي', kicker: 'هدية صغيرة', subtitle: 'قبل ما تكملي.. جاوبي الأول', avatarEmoji: '🦋', closing: 'حبي ليكي مش بيخلص 💜' }, 'love-2'),
  tpl('love-night', 'Midnight', 'love', 'فخم', 'ليلي بنجوم وذهبي: كروت بتتقلب وكارت كشط وظرف رسالة.',
    { bg: '#0f1330', bg2: '#1b1f4d', ink: '#f4efe4', accent: '#e8c26a', accent2: '#5b63c9', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'counter|معاك من', 'reasons|ليه بحبك', 'scratch|مفاجأة', 'photos|ليالينا|film', 'message|ورقة صغيرة|letter', 'closing'],
    { ...LOVE, names: 'ليلى', kicker: 'تحت نفس السما', subtitle: 'ومكملين للآخر', avatarEmoji: '🌙', closing: 'ليلتي ما تحلاش إلا بيكي ✨' }, 'couple'),
  tpl('love-letter', 'Letter', 'love', '', 'ظرف جواب بيتفتح ورق قديم وورد أحمر. رومانسي كلاسيك.',
    { bg: '#f6ecdf', bg2: '#fbf5ec', ink: '#3b2a2a', accent: '#9c2f3f', accent2: '#e3b9b3', card: '#fffaf2', fontHead: 'Amiri', fontBody: 'Amiri', deco: 'petals', style: 'editorial', radius: 6 },
    ['hero', 'message|جواب ليكي|letter', 'timeline|محطاتنا', 'photos|صور|polaroid', 'closing'],
    { ...LOVE, names: 'إلى من أحب', kicker: 'جواب مكتوب بالحب', subtitle: 'افتحيه لوحدك', avatarEmoji: '💌', closing: 'دايماً ليكي' }, 'love'),
  tpl('love-sunset', 'Sunset', 'love', '', 'ألوان الغروب وشريط صور وعداد وكروت.',
    { bg: '#ffe0cc', bg2: '#ffc2b5', ink: '#5a1e2d', accent: '#e8543f', accent2: '#ffb347', card: '#fff8f2', fontHead: 'Aref Ruqaa', deco: 'hearts', radius: 26 },
    ['hero', 'counter|بدايتنا', 'photos|غروبنا|film', 'reasons|أسبابي', 'message', 'closing'],
    { ...LOVE, names: 'غروبي الحلو', avatarEmoji: '🌅', closing: 'كل غروب معاكي أحلى' }, 'love-2'),
  tpl('love-diary', 'Diary', 'love', 'مرح', 'يوميات بخط ملون وشات بينكم وكارت كشط وصور بدبوس.',
    { bg: '#efe3cf', bg2: '#f7efe3', ink: '#3a2a22', accent: '#c9604a', accent2: '#e8b84b', card: '#fbf7ef', fontHead: 'Marhey', style: 'scrap', radius: 12 },
    ['hero', 'chat', 'counter|يوم ما عرفتك', 'photos|بين الصفحات|string', 'scratch|سر صغير', 'closing'],
    { ...LOVE, names: 'يومياتنا', avatarEmoji: '📖', subtitle: 'صفحة من الدفتر' }, 'couple'),
  tpl('love-mint', 'Mint', 'love', '', 'أخضر منعش وصور على شكل قلوب وكروت أسباب.',
    { bg: '#e0f3e8', bg2: '#f3fbf6', ink: '#1f4a3a', accent: '#2f9e75', accent2: '#a8e0c5', card: '#ffffff', fontHead: 'El Messiri', deco: 'flowers' },
    ['hero', 'counter|بدايتنا', 'reasons|ليه إنتي', 'photos|قلوبنا|hearts', 'message', 'closing'],
    { ...LOVE, names: 'نسمة قلبي', avatarEmoji: '🌿' }, 'love'),
  tpl('love-cherry', 'Cherry', 'love', 'جريء', 'خطوط سميكة وألوان صريحة، لعبة وشبكة صور.',
    { bg: '#ffe9d6', bg2: '#fff3e6', ink: '#1c1c1c', accent: '#e63946', accent2: '#ffd166', card: '#ffffff', fontHead: 'Lalezar', deco: 'hearts', style: 'brutal', radius: 14 },
    ['hero', 'game', 'counter|بدايتنا', 'photos|لقطات|grid', 'message', 'closing'],
    { ...LOVE, names: 'يا كرزتي 🍒', avatarEmoji: '🍒', askQuestion: 'بتحبيني؟', closing: 'بحبك بالعافية 🍒' }, 'love-2'),

  // ---- صحاب ----
  tpl('friends-lavender', 'Friends', 'friends', '', 'دعوة للشلة بالمكان والوقت وعد تنازلي وصور.',
    { bg: '#f7f1ea', bg2: '#fffaf5', ink: '#43286b', accent: '#6b4aa8', accent2: '#cdbbea', card: '#f1eafb', fontHead: 'Lalezar', deco: 'stars' },
    ['hero', 'details', 'countdown|متبقي على لقائنا', 'photos|نفس الروح|grid', 'closing'], FRIENDS, 'friends'),
  tpl('friends-notebook', 'Notebook', 'friends', 'هادي', 'صفحة دفتر بشات وعداد من يوم ما اتعرفتوا وصور على حبل.',
    { bg: '#efe4d3', bg2: '#f7efe3', ink: '#3a2a22', accent: '#d9785f', accent2: '#e0a82e', card: '#fbf7ef', fontHead: 'Lalezar', style: 'notebook', radius: 14 },
    ['hero', 'chat', 'counter|يوم ما عرفتك', 'photos|دوسي على الصورة|string', 'message|بصي بقا', 'closing'],
    { ...FRIENDS, names: 'أنا وأحلى صاحبة', avatarEmoji: '🫶', kicker: 'بحبككك', subtitle: 'بقالنا سنتين سوا' }, 'friends'),
  tpl('friends-pop', 'Pop', 'friends', 'مجنون', 'ألوان فاقعة وكونفيتي وكروت "ليه إحنا صحاب".',
    { bg: '#fff3b0', bg2: '#ffe66d', ink: '#14213d', accent: '#3a86ff', accent2: '#ff6b9d', card: '#ffffff', fontHead: 'Lalezar', deco: 'confetti', style: 'brutal', radius: 16 },
    ['hero', 'countdown|هنتقابل بعد', 'details', 'reasons|ليه إحنا صحاب', 'photos|لقطات|polaroid', 'closing'],
    { ...FRIENDS, names: 'يلا نخرج!', avatarEmoji: '🎉' }, 'friends'),
  tpl('friends-night', 'Night Out', 'friends', '', 'سهرة بنيون بنفسجي وشريط صور وشات الشلة.',
    { bg: '#1a0b2e', bg2: '#2d1450', ink: '#fdf2ff', accent: '#ff4fd8', accent2: '#7c3aed', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'details', 'countdown|العد التنازلي', 'photos|من السهرات اللي فاتت|film', 'chat', 'closing'],
    { ...FRIENDS, names: 'سهرة الشلة', avatarEmoji: '🪩' }, 'friends'),

  // ---- عيد ميلاد ----
  tpl('birthday-confetti', 'Birthday', 'birthday', '', 'عيد ميلاد بكونفيتي وعد تنازلي وكروت أمنيات.',
    { bg: '#fff4d6', bg2: '#fffaea', ink: '#3d1a5b', accent: '#ff4f8b', accent2: '#29b6f6', card: '#ffffff', fontHead: 'Lalezar', deco: 'confetti', radius: 24 },
    ['hero', 'countdown|باقي على الاحتفال', 'photos|لحظاتك|string', 'message|أمنية', 'closing'], BDAY, 'friends'),
  tpl('birthday-candles', 'Candles', 'birthday', 'تفاعلي', 'شموع تنفخها بصباعك وكونفيتي وظرف رسالة.',
    { bg: '#24103d', bg2: '#3d1d63', ink: '#fff3d6', accent: '#ffc247', accent2: '#c77dff', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'candles|اتمنى أمنية', 'photos|سنة كاملة|film', 'message|ورقة صغيرة|letter', 'closing'], BDAY, 'love-2'),
  tpl('birthday-balloons', 'Balloons', 'birthday', '', 'بالونات طايرة وصور على شكل قلوب وهدية بتتكشط.',
    { bg: '#dff3ff', bg2: '#fff0f6', ink: '#2a3a6b', accent: '#ff6fa5', accent2: '#7ad1ff', card: '#ffffff', fontHead: 'Marhey', deco: 'balloons', radius: 28 },
    ['hero', 'countdown|باقي كام', 'reasons|أحلى حاجة فيك', 'photos|صور|hearts', 'scratch|هدية مفاجأة', 'closing'], BDAY, 'friends'),

  // ---- دعوات زفاف ----
  tpl('wedding-cream', 'Wedding', 'wedding', '', 'دعوة فرح بالمكان والموعد وعد تنازلي لليوم.',
    { bg: '#fdf3e7', bg2: '#fffaf3', ink: '#5c2036', accent: '#c0587a', accent2: '#f2c4d0', card: '#fffdf9', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'flowers', style: 'editorial', radius: 14 },
    ['hero', 'details', 'countdown|متبقي على موعدنا', 'photos|من حكايتنا|polaroid', 'closing'], WED, 'wedding'),
  tpl('wedding-sage', 'Sage', 'wedding', '', 'أخضر زيتوني وورق وصور على حبل. هادي وطبيعي.',
    { bg: '#f1ede1', bg2: '#f8f5ec', ink: '#2f3d2a', accent: '#5b6b4f', accent2: '#c9d2bd', card: '#fffdf6', fontHead: 'Amiri', fontBody: 'Amiri', deco: 'flowers', style: 'paper', radius: 10 },
    ['hero', 'countdown|العد التنازلي للفرح', 'details|تفاصيل الفرح', 'photos|ذكرياتنا الجميلة|string', 'message|كلمة منا', 'closing'], WED, 'wedding'),
  tpl('wedding-blush', 'Blush', 'wedding', 'جديد', 'وردي ناعم وورد وتصميم مجلة.',
    { bg: '#fbefec', bg2: '#fff8f6', ink: '#4a2a2f', accent: '#c9837f', accent2: '#f3cfc9', card: '#fffbfa', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'petals', style: 'editorial', radius: 24 },
    ['hero', 'details', 'photos|حكايتنا|grid', 'countdown|بعد', 'closing'], { ...WED, names: 'محمد & سارة' }, 'wedding'),
  tpl('wedding-royal', 'Royal', 'wedding', 'فخم', 'أسود وذهبي ونجوم وشريط صور. ليلة فرح ملكية.',
    { bg: '#12100e', bg2: '#26211a', ink: '#f5ead2', accent: '#d4af37', accent2: '#8a6d1f', card: '#ffffff12', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'stars', style: 'glass' },
    ['hero', 'details', 'countdown|متبقي على الليلة', 'photos|لحظاتنا|film', 'closing'], WED, 'wedding'),
];

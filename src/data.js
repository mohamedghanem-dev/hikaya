// بيانات ثابتة مشتركة (مصدر واحد للقوالب الافتراضية والإعدادات) — من غير أي اعتماد على المتصفح
export const CATEGORIES = [
  { key: 'love', label: 'حب' },
  { key: 'birthday', label: 'عيد ميلاد' },
  { key: 'friends', label: 'صحاب' },
  { key: 'wedding', label: 'دعوات' },
  { key: 'holiday', label: 'أعياد' },
];

export const SECTION_TYPES = {
  hero: 'الغلاف',
  counter: 'عداد من أول يوم',
  timeline: 'تواريخ مميزة',
  photos: 'صور',
  message: 'رسالة',
  envelope: 'ظرف بيتفتح (قالب الرسالة)',
  game: 'لعبة "بتحبيني؟"',
  details: 'تفاصيل المناسبة',
  countdown: 'عد تنازلي',
  scratch: 'كارت كشط',
  reasons: 'كروت بتتقلب (أسباب)',
  chat: 'شات',
  candles: 'شموع التورتة',
  closing: 'ختام',
  cover: 'غلاف بيتفتح بدوسة',
  rsvp: 'تأكيد الحضور',
  poll: 'تصويت الشلة',
  lights: 'زينة منورة',
  giftbox: 'علبة هدية بتتفتح',
};

// شكل مختلف لنفس القسم (اختياري لكل قسم)
export const VARIANTS = {
  photos: { polaroid: 'بولارويد', string: 'على حبل', film: 'شريط فيلم', hearts: 'قلوب', grid: 'شبكة', stack: 'كروت بتتسحب' },
  timeline: { line: 'خط', rose: 'ورد' },
  closing: { plain: 'عادي', replay: 'زرار اقرأها تاني' },
  message: { typed: 'بتتكتب', letter: 'ظرف بيتفتح', words: 'كلمة كلمة' },
};

export const THEME_FONTS = ['Cairo', 'Lalezar', 'Aref Ruqaa', 'Amiri', 'El Messiri', 'Reem Kufi', 'Marhey', 'Rakkas', 'Lemonada'];
export const DECOS = { snow: 'تلج', hearts: 'قلوب', butterflies: 'فراشات', flowers: 'ورد', petals: 'ورد أحمر', stars: 'نجوم', confetti: 'كونفيتي', balloons: 'بالونات', none: 'من غير' };
export const THEME_STYLES = { soft: 'ناعم', paper: 'ورقي', notebook: 'دفتر', brutal: 'سميك', glass: 'زجاجي (للخلفيات الغامقة)', editorial: 'مجلة', scrap: 'كولاج' };

// أغاني جاهزة (ملفاتها في public/music) — بتتضاف للوحة من تبويب الأغاني
export const DEFAULT_SONGS = [
  { key: 'love', title: 'حب', file: '/music/love.mp3', size: 333938 },
  { key: 'love-2', title: 'حب 2', file: '/music/love-2.mp3', size: 676817 },
  { key: 'couple', title: 'حب مرتبطين', file: '/music/couple.mp3', size: 647063 },
  { key: 'wedding', title: 'دعوة زفاف', file: '/music/wedding.mp3', size: 499311 },
  { key: 'friends', title: 'صحاب', file: '/music/friends.mp3', size: 902011 },
  // موسيقى كريسماس: Kevin MacLeod (incompetech.com), CC BY 4.0، لازم يتذكر اسمه (موجود في /credits.txt وتحت الموقع)
  { key: 'xmas-jingle', title: 'Jingle Bells', file: '/music/xmas-jingle.mp3', size: 1705318, credit: 'Kevin MacLeod' },
  { key: 'xmas-silent', title: 'Silent Night', file: '/music/xmas-silent.mp3', size: 1575228, credit: 'Kevin MacLeod' },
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
// أقسام إضافية بتتضاف لحد ما القالب يوصل ٩ أقسام على الأقل (بتطول الهدية وتنوّعها)
const EXTRAS = {
  love: ['timeline|محطاتنا', 'reasons|ليه بحبك', 'chat', 'scratch|مفاجأة صغيرة', 'photos|لقطات|grid', 'message|كلمة أخيرة|letter', 'photos|ذكريات|hearts'],
  friends: ['chat', 'reasons|ليه إحنا صحاب', 'timeline|حكاياتنا', 'scratch|سر الشلة', 'photos|لقطات|film', 'message|كلمتين'],
  birthday: ['reasons|بحبك عشان', 'chat', 'scratch|هديتك', 'photos|لقطات|grid', 'timeline|سنين حلوة', 'message|أمنية|letter'],
  holiday: ['timeline|محطات السنة', 'reasons|ليه بحب الكريسماس', 'chat', 'scratch|هدية تحت الشجرة', 'photos|لقطات|grid', 'message|كلمة|letter'],
  wedding: ['timeline|قصتنا', 'message|كلمة من القلب', 'photos|لحظات|hearts', 'reasons|ليه اخترنا بعض', 'scratch|مفاجأة للحضور'],
};
const lengthen = (list, category) => {
  const out = [...list];
  const has = (x) => out.some((y) => y.split('|').slice(0, 3).join('|') === x.split('|').slice(0, 3).join('|') || (!x.includes('photos') && y.split('|')[0] === x.split('|')[0]));
  const closing = out.pop();
  for (const x of EXTRAS[category] || []) { if (out.length >= 8) break; if (!has(x)) out.push(x); }
  out.push(closing);
  return out;
};
const tpl = (key, name, category, badge, description, theme, sections, sample, song, exact) => ({
  key, name, category, badge, description, sort: ++order,
  theme: { fontBody: 'Cairo', deco: 'none', style: 'soft', radius: 22, ...theme },
  sections: (exact ? sections : lengthen(sections, category)).map(sec),
  sample: { ...EXTRA, ...sample, song },
});

const P = (n, caption) => ({ path: `/tpl/p${n}.webp`, caption });
const PHOTOS = [P(1, 'أول غروب سوا'), P(2, 'مشوار هادي'), P(5, 'يوم ما ضحكنا كتير'), P(6, 'ذكرى مش هتتنسي'), P(7, 'سهرة حلوة'), P(10, 'لقطة حلوة')];
const EVENTS = [
  { title: 'أول مرة اتقابلنا', date: '2023-06-12' }, { title: 'أول رحلة سوا', date: '2024-02-20' }, { title: 'اليوم اللي قولتلك فيه بحبك', date: '2025-08-27' },
];
const LOVE = {
  avatarPhoto: '/tpl/p9.webp', names: 'الهدية دي ليكي وبس', kicker: 'من القلب', subtitle: 'سوا من 21 يوليو 2025', avatarEmoji: '💗',
  since: '2025-07-21', counterCaption: 'كل ثانية بتعدي وأنا بفكر فيكي', events: EVENTS, photos: PHOTOS,
  message: 'أنا عملت الهدية دي علشان أقولك إني بحبك. بحب كلامنا وضحكنا وكل حاجة بينا، وبحب أكتر إنك جنبي.',
  closing: 'بحبك ♥', scratchText: 'أنا بحبك أكتر مما تتخيلي 💗',
  reasons: ['ضحكتك بتنور يومي', 'عشان بتسمعيني من غير ما أتكلم', 'عشان إنتي بيتي', 'عشان بتفتكري أصغر التفاصيل', 'عشان معاكي بقيت أحسن'],
  chatName: 'حبيبي', chat: [{ text: 'صحيتي؟ ☀️' }, { me: true, text: 'أيوه وأول حاجة فكرت فيها إنت 💗' }, { text: 'وأنا كمان! نتقابل النهارده؟' }, { me: true, text: 'أكيد، وحشتني 🥹' }],
  askQuestion: 'بتحبيني؟', askYes: 'أكيد 💜', askNo: 'لأ', askAfter: 'عارف! وأنا كمان بحبك أكتر 💜',
};
const FRIENDS = {
  avatarPhoto: '/tpl/p7.webp',
  scratchText: 'الشلة دي مفيش منها 🤍',
  names: 'أصدقاء العمر', kicker: 'دعوة خاصة', subtitle: 'للقاء مليان ضحك وذكريات', avatarEmoji: '👭',
  eventDate: 'auto+45', eventPlace: 'حديقة الأسرة', eventPlaceNote: 'القاهرة', audience: 'الشلة كلها', photos: PHOTOS,
  since: '2022-03-10', counterCaption: 'كل يوم بيعدي بنبسط إننا عرفنا بعض', events: EVENTS.slice(0, 2), closing: 'مستنينكم نكمل الحكاية',
  message: 'مفيش حد يعوض الضحك اللي بنضحكه سوا. شكراً إنكم في حياتي.',
  reasons: ['بتضحكوني في أسوأ الأيام', 'بتقولوا الحقيقة بحب', 'أكل وسهر وفضايح', 'دايماً موجودين'],
  chatName: 'الشلة 💬', chat: [{ text: 'مين جاي الخميس؟' }, { me: true, text: 'أنا طبعاً 🙋' }, { text: 'وأنا هجيب الشيبسي 😂' }, { me: true, text: 'خلاص ميعادنا' }],
};
const BDAYP = {
  names: 'كل سنة وإنتي طيبة', kicker: 'النهارده يومك', subtitle: 'عملتلك الهدية دي مخصوص', avatarEmoji: '🎂', avatarPhoto: '/tpl/p3.webp',
  coverText: 'فيه مفاجأة مستنياكي', since: '2020-05-01', counterCaption: 'من يوم ما عرفتك وأنا محظوظ',
  eventDate: 'auto+30', photos: [P(3, 'يوم الاحتفال'), P(8, 'مكالمة العيد ميلاد'), P(1, 'أحلى غروب'), P(10, 'يوم حلو')],
  events: [{ title: 'أول عيد ميلاد سوا', date: '2023-05-01' }, { title: 'عيد ميلاد المفاجأة', date: '2024-05-01' }],
  message: 'يارب تفضلي مبسوطة وكل سنة تكون أحلى من اللي قبلها، وأفضل جنبك في كل سنة.', closing: 'سنة جديدة حلوة عليكي 🎂', wishAfter: 'يارب كل أمنياتك تتحقق 🎉',
  scratchText: 'هديتك عندي 🎁', reasons: ['ضحكتك', 'قلبك الطيب', 'جدعنتك', 'روحك الحلوة'],
  chatName: 'يوم ميلادك 🎂', chat: [{ text: 'كل سنة وإنتي طيبة! 🎉' }, { me: true, text: 'ميرسي ❤️ فاكرني!' }, { text: 'طبعاً، عندي مفاجأة 😍' }],
};
const BDAY = {
  avatarPhoto: '/tpl/p3.webp',
  since: '2020-05-01', counterCaption: 'من يوم ما عرفتك وأنا محظوظ', events: EVENTS.slice(0, 2),
  chatName: 'يوم ميلادك 🎂', chat: [{ text: 'كل سنة وإنت طيب! 🎉' }, { me: true, text: 'ميرسي ❤️ فاكرني!' }, { text: 'طبعاً، عندي مفاجأة 😍' }],
  names: 'كل سنة وإنت طيب', kicker: 'النهارده يومك', subtitle: 'عملتلك الهدية دي مخصوص', avatarEmoji: '🎂',
  eventDate: 'auto+30', photos: PHOTOS, closing: 'سنة جديدة حلوة عليك 🎉', wishAfter: 'يارب كل أمنياتك تتحقق 🎉',
  message: 'يارب تفضل مبسوط وكل سنة تكون أحلى من اللي قبلها، وأفضل جنبك في كل سنة.', scratchText: 'هدية العيد ميلاد عندي ليك 🎁',
  reasons: ['ضحكتك', 'قلبك الطيب', 'جدعنتك', 'روحك الحلوة'],
};
const EXTRA = {
  pollQuestion: 'نخرج فين المرة دي؟', pollOptions: ['كافيه ☕', 'سينما 🎬', 'بحر 🌊', 'بيتنا 🏠'],
  rsvpQuestion: 'هتشرفونا؟', rsvpYes: 'هحضر 🎉', rsvpNo: 'للأسف مش هقدر', rsvpThanks: 'شكراً! هنكون مبسوطين بوجودك ♥',
  giftText: 'هديتك مستنياكي: كوبون عشاء على حسابي 🍽️', giftHint: 'دوس على العلبة',
};
const PETALS = {
  names: 'لأحلى حاجة في حياتي', kicker: 'هدية من القلب', subtitle: 'كل صورة هنا ليها حكاية', avatarEmoji: '🌹', avatarPhoto: '/tpl/p9.webp',
  since: '2024-02-14', counterCaption: 'وكل يوم بنحبك أكتر', coverText: 'في حاجة مستنياكي جوه',
  photos: [P(1, 'غروبنا'), P(2, 'مشوار هادي'), P(5, 'رقصة في الشارع'), P(6, 'ضحكتك'), P(7, 'جري في الورد'), P(10, 'ايدي في ايدك')],
  events: [{ title: 'أول مرة شفتك', date: '2024-02-14' }, { title: 'أول مشوار سوا', date: '2024-05-03' }, { title: 'يوم قلتلك بحبك', date: '2024-09-21' }, { title: 'سنتنا الأولى', date: '2025-02-14' }],
  message: 'مش عارف أقولك إيه غير إنك أجمل حاجة حصلتلي. الهدية دي صغيرة، بس كل حاجة فيها بتقول بحبك.',
  closing: 'وهفضل أحبك كل يوم أكتر 🌹', scratchText: 'إنتي كل حاجة حلوة في حياتي 🌹',
  reasons: ['ضحكتك', 'حضنك', 'صوتك', 'إنك إنتي'],
  chatName: 'قلبي 🌹', chat: [{ text: 'صباح الورد 🌹' }, { me: true, text: 'صباح القمر ☀️' }, { text: 'وحشتيني' }, { me: true, text: 'وإنت أكتر 💗' }],
};
const XMAS = {
  names: 'كريسماس سعيد', kicker: 'ليلة الكريسماس', subtitle: 'هدية صغيرة تحت الشجرة', avatarEmoji: '🎄',
  since: '2020-12-24', counterCaption: 'كل كريسماس معاكم أحلى من اللي قبله',
  eventDate: '2026-12-24T20:00', eventPlace: 'بيتنا', eventPlaceNote: 'سهرة الكريسماس', audience: 'العيلة والصحاب',
  events: [{ title: 'أول شجرة زينّاها سوا', date: '2021-12-20' }, { title: 'سهرة الكريسماس الأولى', date: '2022-12-24' }, { title: 'هدايا السنة اللي فاتت', date: '2025-12-25' }],
  photos: [{ emoji: '🎄', caption: 'شجرتنا' }, { emoji: '🎁', caption: 'هدايا' }, { emoji: '☃️', caption: 'رجل التلج' }, { emoji: '🍪', caption: 'كوكيز' }, { emoji: '🧦', caption: 'شرابات' }, { emoji: '⭐', caption: 'نجمة' }],
  message: 'كل سنة وإنتم طيبين. الكريسماس بالنسبة لي هو قعدة العيلة والضحك والدفا. أتمنى لكم سنة جديدة مليانة صحة وفرحة.',
  closing: 'ميري كريسماس وسنة سعيدة 🎄', scratchText: 'هديتك مستنياكي تحت الشجرة 🎁',
  reasons: ['الأضواء والزينة', 'قعدة العيلة', 'الكوكيز والشوكولاتة الساخنة', 'الأغاني الحلوة', 'الهدايا والمفاجآت', 'الدفا في عز البرد'],
  chatName: 'بابا نويل 🎅', chat: [{ text: 'هو ho ho ho! جهزتوا الشجرة؟ 🎄' }, { me: true, text: 'أيوه والكوكيز كمان 🍪' }, { text: 'تمام، هعدي عليكم الليلة 🎁' }, { me: true, text: 'هنسيب لك اللبن 🥛' }],
};
const WED = {
  avatarPhoto: '/tpl/p1.webp',
  since: '2022-09-15', counterCaption: 'من أول يوم وإحنا فاكرين كل لحظة', events: [{ title: 'أول لقاء', date: '2022-09-15' }, { title: 'الخطوبة', date: '2025-01-10' }, { title: 'الفرح', date: '2027-03-12' }],
  reasons: ['عشان بيتي', 'عشان ضحكتك', 'عشان إنت إنت', 'عشان رجعتلي دايماً'], scratchText: 'ميعادنا مستنيكم ♥',
  names: 'أحمد & سارة', kicker: 'بكل حب وامتنان.. نتشرف بدعوتكم لحضور حفل زفافنا', subtitle: 'ونتشرف بمشاركتكم أجمل لحظات حياتنا',
  avatarEmoji: '💍', eventDate: 'auto+120', eventPlace: 'قاعة رويال', eventPlaceNote: 'الشيخ زايد - القاهرة', photos: PHOTOS.slice(0, 4),
  message: 'فرحتنا مش هتكمل من غير وجودكم. ننتظركم بقلوب مليانة محبة.', closing: 'نراكم في يومنا الأجمل',
};

export const ALL_TEMPLATES = [
  tpl('message-envelope', 'رسالة', 'love', 'جديد', 'هدية تفتح كظرف، وجوّاها رسالتك بس: من غير صور ولا تواريخ ولا عداد.',
    { bg: '#2a1016', bg2: '#3d1a24', ink: '#3a2a2e', accent: '#b8436a', accent2: '#c3a06a', card: '#fffaf0', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'none', style: 'soft', radius: 16 },
    ['envelope', 'message|رسالة|words'],
    { message: 'حبيت أكتبلك حاجة مش عشان مناسبة، عشان أنا حابب أقولك إنك من الناس اللي بتفرق معايا بجد.\nكل مرة نتكلم فيها بحس إن الدنيا بتهدى شوية، واليوم اللي فيه كلام معاك بيبقى أحلى من اللي قبله.\nولو الأيام شغلتك أو بعدتك، أنا هنا زي ما أنا، في نفس المكان اللي بتلاقيني فيه.\nخد بالك من نفسك، وكل ما تحس إنك محتاج حد يسمعك ابعتلي. وكفاية إنك تعرف إن فيه حد شايفك أحسن مما إنت شايف نفسك.' }, '', true),
  // ---- حب ----
  tpl('love-pink', 'Pink', 'love', 'best seller', 'عداد من أول يوم وتواريخكم وصوركم ورسالة بتتكتب قدامها.',
    { bg: '#ffe8ef', bg2: '#fff7fa', ink: '#7a1d48', accent: '#ec4c8a', accent2: '#ffb3cd', card: '#ffffff', fontHead: 'Lalezar', deco: 'hearts' },
    ['hero', 'counter|بدايتنا', 'timeline|لحظات مش بتتنسي|rose', 'photos|صورنا|polaroid', 'message|كلمتين من قلبي', 'closing||replay'], LOVE, 'love'),
  tpl('love-petals', 'Petals', 'love', 'جديد', 'غلاف بيتفتح بدوسة، بتلات طايرة، صور بتتسحب كروت، ورد على الخط الزمني وزرار "اقرأها تاني".',
    { bg: '#ffe1ea', bg2: '#fff3f7', ink: '#6b1d3f', accent: '#e8457c', accent2: '#ffb6cc', card: '#ffffffd9', fontHead: 'Aref Ruqaa', deco: 'flowers', radius: 26 },
    ['hero', 'photos|صورنا|stack', 'counter|بدايتنا', 'timeline|رحلتنا|rose', 'message|كلمتين من قلبي', 'closing||replay'], PETALS, 'love'),
  tpl('birthday-pink', 'Birthday Pink', 'birthday', 'جديد', 'غلاف بيتفتح، بالونات وكونفيتي، صور بتتسحب، شموع بتنفخها وأمنية.',
    { bg: '#ff9bb5', bg2: '#ffd3e0', ink: '#5a0f35', accent: '#d81b60', accent2: '#ffe08a', card: '#fffffff0', fontHead: 'Lalezar', deco: 'balloons', radius: 26 },
    ['hero', 'photos|لحظاتك|stack', 'candles', 'countdown|باقي على الاحتفال', 'message|أمنية|letter', 'giftbox', 'closing||replay'], BDAYP, 'friends'),
  tpl('love-lavender', 'Lavender', 'love', 'جديد', 'لعبة "بتحبيني؟" وفراشات وصور معلقة على حبل.',
    { bg: '#efe4fb', bg2: '#f8f3ff', ink: '#46286f', accent: '#9b6ddb', accent2: '#d3b8f5', card: '#ffffff', fontHead: 'Lalezar', deco: 'butterflies', radius: 24 },
    ['hero', 'game', 'counter|بدايتنا', 'timeline|فاكرة يوم؟', 'photos|ذكرياتنا|string', 'message|يروح قلبي', 'closing||replay'],
    { ...LOVE, names: 'يروح قلبي', kicker: 'هدية صغيرة', subtitle: 'قبل ما تكملي.. جاوبي الأول', avatarEmoji: '🦋', closing: 'حبي ليكي مش بيخلص 💜' }, 'love-2'),
  tpl('love-night', 'Midnight', 'love', 'فخم', 'ليلي بنجوم وذهبي: كروت بتتقلب وكارت كشط وظرف رسالة.',
    { bg: '#0f1330', bg2: '#1b1f4d', ink: '#f4efe4', accent: '#e8c26a', accent2: '#5b63c9', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'counter|معاك من', 'reasons|ليه بحبك', 'scratch|مفاجأة', 'photos|ليالينا|film', 'message|ورقة صغيرة|letter', 'giftbox', 'closing||replay'],
    { ...LOVE, names: 'ليلى', kicker: 'تحت نفس السما', subtitle: 'ومكملين للآخر', avatarEmoji: '🌙', closing: 'ليلتي ما تحلاش إلا بيكي ✨' }, 'couple'),
  tpl('love-letter', 'Letter', 'love', '', 'ظرف جواب بيتفتح ورق قديم وورد أحمر. رومانسي كلاسيك.',
    { bg: '#f6ecdf', bg2: '#fbf5ec', ink: '#3b2a2a', accent: '#9c2f3f', accent2: '#e3b9b3', card: '#fffaf2', fontHead: 'Amiri', fontBody: 'Amiri', deco: 'petals', style: 'editorial', radius: 6 },
    ['hero', 'message|جواب ليكي|letter', 'timeline|محطاتنا|rose', 'photos|صور|stack', 'closing||replay'],
    { ...LOVE, names: 'إلى من أحب', kicker: 'جواب مكتوب بالحب', subtitle: 'افتحيه لوحدك', avatarEmoji: '💌', closing: 'دايماً ليكي' }, 'love'),
  tpl('love-sunset', 'Sunset', 'love', '', 'ألوان الغروب وشريط صور وعداد وكروت.',
    { bg: '#ffe0cc', bg2: '#ffc2b5', ink: '#5a1e2d', accent: '#e8543f', accent2: '#ffb347', card: '#fff8f2', fontHead: 'Aref Ruqaa', deco: 'hearts', radius: 26 },
    ['hero', 'counter|بدايتنا', 'photos|غروبنا|film', 'reasons|أسبابي', 'message', 'closing'],
    { ...LOVE, names: 'غروبي الحلو', avatarEmoji: '🌅', closing: 'كل غروب معاكي أحلى' }, 'love-2'),
  tpl('love-diary', 'Diary', 'love', 'مرح', 'يوميات بخط ملون وشات بينكم وكارت كشط وصور بدبوس.',
    { bg: '#efe3cf', bg2: '#f7efe3', ink: '#3a2a22', accent: '#c9604a', accent2: '#e8b84b', card: '#fbf7ef', fontHead: 'Marhey', style: 'scrap', radius: 12 },
    ['hero', 'chat', 'counter|يوم ما عرفتك', 'photos|بين الصفحات|stack', 'scratch|سر صغير', 'giftbox', 'closing||replay'],
    { ...LOVE, names: 'يومياتنا', avatarEmoji: '📖', subtitle: 'صفحة من الدفتر' }, 'couple'),
  tpl('love-mint', 'Mint', 'love', '', 'أخضر منعش وصور على شكل قلوب وكروت أسباب.',
    { bg: '#e0f3e8', bg2: '#f3fbf6', ink: '#1f4a3a', accent: '#2f9e75', accent2: '#a8e0c5', card: '#ffffff', fontHead: 'El Messiri', deco: 'flowers' },
    ['hero', 'counter|بدايتنا', 'reasons|ليه إنتي', 'photos|قلوبنا|hearts', 'message', 'closing'],
    { ...LOVE, names: 'نسمة قلبي', avatarEmoji: '🌿' }, 'love'),
  tpl('love-cherry', 'Cherry', 'love', 'جريء', 'خطوط سميكة وألوان صريحة، لعبة وشبكة صور.',
    { bg: '#ffe9d6', bg2: '#fff3e6', ink: '#1c1c1c', accent: '#e63946', accent2: '#ffd166', card: '#ffffff', fontHead: 'Lalezar', deco: 'hearts', style: 'brutal', radius: 14 },
    ['hero', 'game', 'counter|بدايتنا', 'photos|لقطات|grid', 'message', 'closing'],
    { ...LOVE, names: 'يا كرزتي 🍒', avatarEmoji: '🍒', askQuestion: 'بتحبيني؟', closing: 'بحبك بالعافية 🍒' }, 'love-2'),
  tpl('love-ocean', 'Ocean', 'love', 'جديد', 'أزرق بحري وفراشات، صور على حبل وعداد وكروت أسباب.',
    { bg: '#dff1fb', bg2: '#f2fafe', ink: '#12385a', accent: '#1e88e5', accent2: '#9fd3f5', card: '#ffffff', fontHead: 'El Messiri', deco: 'butterflies', radius: 26 },
    ['hero', 'counter|بدايتنا', 'reasons|ليه إنتي', 'photos|موجنا|string', 'message', 'closing'],
    { ...LOVE, names: 'بحري وهدوئي', avatarEmoji: '🌊', closing: 'معاكي كل حاجة أهدى' }, 'love-2'),

  // ---- صحاب ----
  tpl('friends-lavender', 'Friends', 'friends', '', 'دعوة للشلة بالمكان والوقت وعد تنازلي وصور.',
    { bg: '#f7f1ea', bg2: '#fffaf5', ink: '#43286b', accent: '#6b4aa8', accent2: '#cdbbea', card: '#f1eafb', fontHead: 'Lalezar', deco: 'stars' },
    ['hero', 'details', 'countdown|متبقي على لقائنا', 'photos|نفس الروح|grid', 'closing'], FRIENDS, 'friends'),
  tpl('friends-notebook', 'Notebook', 'friends', 'هادي', 'صفحة دفتر بشات وعداد من يوم ما اتعرفتوا وصور على حبل.',
    { bg: '#efe4d3', bg2: '#f7efe3', ink: '#3a2a22', accent: '#d9785f', accent2: '#e0a82e', card: '#fbf7ef', fontHead: 'Lalezar', style: 'notebook', radius: 14 },
    ['hero', 'chat', 'counter|يوم ما عرفتك', 'photos|دوسي على الصورة|string', 'message|بصي بقا', 'poll', 'closing||replay'],
    { ...FRIENDS, names: 'أنا وأحلى صاحبة', avatarEmoji: '🫶', kicker: 'بحبككك', subtitle: 'بقالنا سنتين سوا' }, 'friends'),
  tpl('friends-pop', 'Pop', 'friends', 'مجنون', 'ألوان فاقعة وكونفيتي وكروت "ليه إحنا صحاب".',
    { bg: '#fff3b0', bg2: '#ffe66d', ink: '#14213d', accent: '#3a86ff', accent2: '#ff6b9d', card: '#ffffff', fontHead: 'Lalezar', deco: 'confetti', style: 'brutal', radius: 16 },
    ['hero', 'countdown|هنتقابل بعد', 'details', 'reasons|ليه إحنا صحاب', 'photos|لقطات|stack', 'poll', 'closing||replay'],
    { ...FRIENDS, names: 'يلا نخرج!', avatarEmoji: '🎉' }, 'friends'),
  tpl('friends-night', 'Night Out', 'friends', '', 'سهرة بنيون بنفسجي وشريط صور وشات الشلة.',
    { bg: '#1a0b2e', bg2: '#2d1450', ink: '#fdf2ff', accent: '#ff4fd8', accent2: '#7c3aed', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'details', 'countdown|العد التنازلي', 'photos|من السهرات اللي فاتت|film', 'chat', 'poll', 'closing||replay'],
    { ...FRIENDS, names: 'سهرة الشلة', avatarEmoji: '🪩' }, 'friends'),

  // ---- جديد (موسم الأعياد) ----
  tpl('friends-newyear', 'New Year', 'friends', 'رأس السنة', 'عد تنازلي لليلة رأس السنة بذهبي ونجوم وشات الشلة.',
    { bg: '#0b1020', bg2: '#17203d', ink: '#fff7e0', accent: '#f5c451', accent2: '#4cc9f0', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'countdown|باقي على السنة الجديدة', 'details', 'photos|سنة فاتت|film', 'chat', 'closing'],
    { ...FRIENDS, names: 'سنة جديدة سوا', kicker: 'ليلة رأس السنة', subtitle: 'يلا نودع السنة مع بعض', avatarEmoji: '🎆', eventDate: '2026-12-31T21:00', eventPlace: 'عندنا', eventPlaceNote: 'مفاجأة', closing: 'كل سنة وإنتم طيبين' }, 'friends'),

  // ---- عيد ميلاد ----
  tpl('birthday-confetti', 'Birthday', 'birthday', '', 'عيد ميلاد بكونفيتي وعد تنازلي وكروت أمنيات.',
    { bg: '#fff4d6', bg2: '#fffaea', ink: '#3d1a5b', accent: '#ff4f8b', accent2: '#29b6f6', card: '#ffffff', fontHead: 'Lalezar', deco: 'confetti', radius: 24 },
    ['hero', 'countdown|باقي على الاحتفال', 'photos|لحظاتك|string', 'message|أمنية', 'closing'], BDAY, 'friends'),
  tpl('birthday-candles', 'Candles', 'birthday', 'تفاعلي', 'شموع تنفخها بصباعك وكونفيتي وظرف رسالة.',
    { bg: '#24103d', bg2: '#3d1d63', ink: '#fff3d6', accent: '#ffc247', accent2: '#c77dff', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'candles|اتمنى أمنية', 'photos|سنة كاملة|stack', 'message|ورقة صغيرة|letter', 'giftbox', 'closing||replay'], BDAY, 'love-2'),
  tpl('birthday-balloons', 'Balloons', 'birthday', '', 'بالونات طايرة وصور على شكل قلوب وهدية بتتكشط.',
    { bg: '#dff3ff', bg2: '#fff0f6', ink: '#2a3a6b', accent: '#ff6fa5', accent2: '#7ad1ff', card: '#ffffff', fontHead: 'Marhey', deco: 'balloons', radius: 28 },
    ['hero', 'countdown|باقي كام', 'reasons|أحلى حاجة فيك', 'photos|صور|hearts', 'scratch|هدية مفاجأة', 'closing'], BDAY, 'friends'),

  // ---- دعوات زفاف ----
  tpl('wedding-cream', 'Wedding', 'wedding', '', 'دعوة فرح بالمكان والموعد وعد تنازلي لليوم.',
    { bg: '#fdf3e7', bg2: '#fffaf3', ink: '#5c2036', accent: '#c0587a', accent2: '#f2c4d0', card: '#fffdf9', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'flowers', style: 'editorial', radius: 14 },
    ['hero', 'details', 'countdown|متبقي على موعدنا', 'photos|من حكايتنا|stack', 'rsvp', 'closing||replay'], WED, 'wedding'),
  tpl('wedding-sage', 'Sage', 'wedding', '', 'أخضر زيتوني وورق وصور على حبل. هادي وطبيعي.',
    { bg: '#f1ede1', bg2: '#f8f5ec', ink: '#2f3d2a', accent: '#5b6b4f', accent2: '#c9d2bd', card: '#fffdf6', fontHead: 'Amiri', fontBody: 'Amiri', deco: 'flowers', style: 'paper', radius: 10 },
    ['hero', 'countdown|العد التنازلي للفرح', 'details|تفاصيل الفرح', 'photos|ذكرياتنا الجميلة|string', 'message|كلمة منا', 'closing'], WED, 'wedding'),
  tpl('wedding-blush', 'Blush', 'wedding', 'جديد', 'وردي ناعم وورد وتصميم مجلة.',
    { bg: '#fbefec', bg2: '#fff8f6', ink: '#4a2a2f', accent: '#c9837f', accent2: '#f3cfc9', card: '#fffbfa', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'petals', style: 'editorial', radius: 24 },
    ['hero', 'details', 'photos|حكايتنا|grid', 'countdown|بعد', 'closing'], { ...WED, names: 'محمد & سارة' }, 'wedding'),
  tpl('wedding-royal', 'Royal', 'wedding', 'فخم', 'أسود وذهبي ونجوم وشريط صور. ليلة فرح ملكية.',
    { bg: '#12100e', bg2: '#26211a', ink: '#f5ead2', accent: '#d4af37', accent2: '#8a6d1f', card: '#ffffff12', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'stars', style: 'glass' },
    ['hero', 'details', 'countdown|متبقي على الليلة', 'photos|لحظاتنا|film', 'rsvp', 'closing||replay'], WED, 'wedding'),

  // ---- حب (إضافات) ----
  tpl('love-rosegold', 'Rose Gold', 'love', 'جديد', 'وردي ذهبي هادئ بخط مجلة وصور بولارويد وعداد.',
    { bg: '#f8e1da', bg2: '#fdf1ed', ink: '#5a2f2a', accent: '#b76e79', accent2: '#f1c7be', card: '#fffaf8', fontHead: 'El Messiri', deco: 'petals', style: 'editorial', radius: 18 },
    ['hero', 'counter|بدايتنا', 'message|جواب|letter', 'photos|ذكرياتنا|polaroid', 'closing'], { ...LOVE, names: 'يا قلبي', avatarEmoji: '🌹' }, 'love'),
  tpl('love-galaxy', 'Galaxy', 'love', 'فخم', 'مجرة بنفسجي ونجوم، كروت أسباب وكارت كشط وشات.',
    { bg: '#120a2e', bg2: '#251552', ink: '#f0e9ff', accent: '#b794f6', accent2: '#4cc9f0', card: '#ffffff14', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'counter|معاك من', 'reasons|نجومي', 'chat', 'photos|لقطات|film', 'scratch', 'closing'], { ...LOVE, names: 'نجمتي', avatarEmoji: '✨', closing: 'إنتي كوني كله' }, 'couple'),
  tpl('love-vintage', 'Vintage', 'love', '', 'ورق قديم وخط أميري وصور على حبل، جو كلاسيك.',
    { bg: '#efe0c8', bg2: '#f7ecd9', ink: '#4a3322', accent: '#8c5a2b', accent2: '#d9b98a', card: '#fbf3e2', fontHead: 'Amiri', fontBody: 'Amiri', deco: 'none', style: 'paper', radius: 8 },
    ['hero', 'timeline|حكايتنا', 'photos|ألبومنا|string', 'message|رسالة قديمة|letter', 'closing'], { ...LOVE, names: 'حكاية قديمة', avatarEmoji: '📜' }, 'love'),
  tpl('love-spring', 'Spring', 'love', '', 'ربيعي بالورد والفراشات وشبكة صور.',
    { bg: '#e9f7dc', bg2: '#f6fdee', ink: '#32502a', accent: '#e86a92', accent2: '#b9e49a', card: '#ffffff', fontHead: 'Marhey', deco: 'flowers', radius: 28 },
    ['hero', 'game', 'counter|بدايتنا', 'photos|ربيعنا|grid', 'reasons', 'message', 'closing'], { ...LOVE, names: 'ربيعي', avatarEmoji: '🌸' }, 'love-2'),
  tpl('love-noir', 'Noir', 'love', 'جريء', 'أبيض وأسود وأحمر. خطوط سميكة وكروت.',
    { bg: '#f2f2f2', bg2: '#ffffff', ink: '#111111', accent: '#d90429', accent2: '#2b2d42', card: '#ffffff', fontHead: 'Lalezar', style: 'brutal', radius: 6 },
    ['hero', 'counter|بدايتنا', 'reasons|أسبابي', 'photos|لقطات|grid', 'message', 'closing'], { ...LOVE, names: 'بحبك', avatarEmoji: '🖤' }, 'couple'),
  // ---- صحاب (إضافات) ----
  tpl('friends-beach', 'Beach Day', 'friends', 'صيفي', 'يوم بحر: ألوان صيف، عد تنازلي وصور وشات.',
    { bg: '#fff1c9', bg2: '#d9f3ff', ink: '#14425e', accent: '#ff8a3d', accent2: '#2ec4b6', card: '#ffffff', fontHead: 'Lalezar', deco: 'balloons', radius: 24 },
    ['hero', 'details', 'countdown|باقي على البحر', 'photos|صيف|polaroid', 'chat', 'closing'], { ...FRIENDS, names: 'يوم بحر', avatarEmoji: '🏖️', eventPlace: 'الساحل', eventPlaceNote: 'الجمعة الجاية' }, 'friends'),
  tpl('friends-game', 'Game Night', 'friends', 'جيمرز', 'نيون أخضر وأسود، لليلة بلايستيشن مع الشلة.',
    { bg: '#0a0f0a', bg2: '#102016', ink: '#e9ffe9', accent: '#39ff14', accent2: '#00b4d8', card: '#ffffff12', fontHead: 'Reem Kufi', deco: 'stars', style: 'glass' },
    ['hero', 'details', 'countdown|بداية الجيم', 'reasons|مين هيكسب', 'chat', 'photos|لقطات|grid', 'closing'], { ...FRIENDS, names: 'ليلة الجيمرز', avatarEmoji: '🎮', eventPlace: 'عندي', eventPlaceNote: 'هات الدراع' }, 'friends'),
  tpl('friends-grad', 'Graduation', 'friends', 'تخرج', 'احتفال تخرج بذهبي وكحلي وشريط صور.',
    { bg: '#0f1b3d', bg2: '#1e2f63', ink: '#fff6dc', accent: '#ffc83d', accent2: '#7aa2ff', card: '#ffffff14', fontHead: 'Aref Ruqaa', deco: 'confetti', style: 'glass' },
    ['hero', 'countdown|باقي على الحفلة', 'details', 'timeline|رحلتنا', 'photos|ذكريات الدفعة|film', 'message', 'closing'], { ...FRIENDS, names: 'مبروك التخرج', avatarEmoji: '🎓', closing: 'مبروك لينا كلنا' }, 'friends'),
  tpl('friends-retro', 'Retro', 'friends', '', 'ألوان ريترو دافية وخط كرتوني.',
    { bg: '#ffe8c2', bg2: '#ffd6a5', ink: '#4a2c13', accent: '#e76f51', accent2: '#2a9d8f', card: '#fff6e5', fontHead: 'Marhey', style: 'scrap', radius: 12 },
    ['hero', 'counter|من يوم ما عرفتكم', 'photos|ريترو|string', 'reasons', 'chat', 'closing'], { ...FRIENDS, names: 'شلة ريترو', avatarEmoji: '📻' }, 'friends'),
  // ---- عيد ميلاد (إضافات) ----
  tpl('birthday-kids', 'Kids', 'birthday', 'أطفال', 'ألوان فاقعة وبالونات لعيد ميلاد طفل.',
    { bg: '#fff0f5', bg2: '#e0f7ff', ink: '#3b2a8a', accent: '#ff5da2', accent2: '#ffd23f', card: '#ffffff', fontHead: 'Marhey', deco: 'balloons', radius: 32 },
    ['hero', 'countdown|باقي على الحفلة', 'photos|ذكرياتي|polaroid', 'reasons|أحلى حاجة فيا', 'scratch', 'closing'], { ...BDAY, names: 'عيد ميلادي!', avatarEmoji: '🧸' }, 'friends'),
  tpl('birthday-neon', 'Neon', 'birthday', 'تفاعلي', 'سهرة نيون: شموع وكونفيتي وكروت.',
    { bg: '#12062b', bg2: '#2b0f5c', ink: '#fff0ff', accent: '#ff3cac', accent2: '#2bd2ff', card: '#ffffff14', fontHead: 'Lalezar', deco: 'confetti', style: 'glass' },
    ['hero', 'candles|اتمنى أمنية', 'reasons|ليه إنت مميز', 'photos|لقطات|film', 'chat', 'closing'], BDAY, 'love-2'),
  tpl('birthday-gold', 'Gold', 'birthday', 'فخم', 'أسود وذهبي لعيد ميلاد أنيق.',
    { bg: '#14110c', bg2: '#2a2217', ink: '#f7ecd0', accent: '#d4af37', accent2: '#8a6d1f', card: '#ffffff12', fontHead: 'Aref Ruqaa', deco: 'stars', style: 'glass' },
    ['hero', 'countdown|باقي على الحفلة', 'message|أمنية|letter', 'photos|سنة كاملة|stack', 'giftbox', 'closing||replay'], BDAY, 'wedding'),
  // ---- دعوات (إضافات) ----
  tpl('wedding-boho', 'Boho', 'wedding', 'جديد', 'بوهو ترابي بالورد الناشف وصور على حبل.',
    { bg: '#f3e6d6', bg2: '#faf1e4', ink: '#4a3426', accent: '#b5651d', accent2: '#e6c9a8', card: '#fffaf1', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'flowers', style: 'paper', radius: 16 },
    ['hero', 'details', 'countdown|باقي على الفرح', 'photos|حكايتنا|string', 'message|كلمة منا', 'closing'], WED, 'wedding'),
  tpl('wedding-navy', 'Navy', 'wedding', 'فخم', 'كحلي وذهبي بنجوم وتصميم مجلة.',
    { bg: '#0c1a3a', bg2: '#16295c', ink: '#f7ecd0', accent: '#d9b44a', accent2: '#6c8cd5', card: '#ffffff12', fontHead: 'Aref Ruqaa', fontBody: 'Amiri', deco: 'stars', style: 'glass' },
    ['hero', 'details', 'countdown|ليلة العمر', 'photos|لحظاتنا|film', 'message', 'closing'], { ...WED, names: 'كريم & نور' }, 'wedding'),
  tpl('wedding-henna', 'Henna', 'wedding', 'ليلة الحنة', 'ألوان حنة وبرتقالي وأخضر لدعوة ليلة الحنة.',
    { bg: '#fde8cf', bg2: '#fff4e3', ink: '#4b2a10', accent: '#c1440e', accent2: '#2f7d4f', card: '#fffaf1', fontHead: 'Marhey', fontBody: 'Amiri', deco: 'confetti', radius: 20 },
    ['hero', 'details', 'countdown|باقي على ليلة الحنة', 'photos|لقطات|polaroid', 'rsvp', 'closing||replay'], { ...WED, names: 'ليلة الحنة', kicker: 'ندعوكم لمشاركتنا فرحتنا', avatarEmoji: '🪔' }, 'wedding'),

  // ---- أعياد ----
  tpl('holiday-christmas', 'Christmas', 'holiday', 'كريسماس', 'كريسماس كامل: تلج بيتساقط وشجرة وعد تنازلي وسهرة وشات بابا نويل وكارت كشط وجواب.',
    { bg: '#0f3b2e', bg2: '#1d5a43', ink: '#fff4dc', accent: '#e63946', accent2: '#f4c95d', card: '#ffffff14', fontHead: 'Aref Ruqaa', fontBody: 'Cairo', deco: 'snow', style: 'glass', radius: 22 },
    ['hero', 'countdown|باقي على الكريسماس', 'details|سهرة الكريسماس', 'counter|بنحتفل سوا من', 'timeline|ذكريات الكريسماس', 'reasons|ليه بحب الكريسماس', 'chat', 'photos|ألبوم الكريسماس|stack', 'scratch|هدية تحت الشجرة', 'photos|لحظات دافية|string', 'message|جواب لبابا نويل|letter', 'lights', 'giftbox', 'closing||replay'],
    XMAS, 'xmas-jingle'),
  tpl('holiday-silentnight', 'Silent Night', 'holiday', 'هادي', 'ليلة هادية بنجوم وتلج وذهبي، جواب ورسائل وصور بشريط فيلم.',
    { bg: '#0b1530', bg2: '#16264f', ink: '#f4efe4', accent: '#f4c95d', accent2: '#8ecae6', card: '#ffffff12', fontHead: 'Amiri', fontBody: 'Amiri', deco: 'snow', style: 'glass', radius: 20 },
    ['hero', 'countdown|باقي على الليلة', 'message|ليلة هادية|letter', 'timeline|محطاتنا', 'photos|لحظات|film', 'reasons|اللي بحبه في الشتا', 'scratch', 'closing'],
    { ...XMAS, names: 'ليلة هادية', kicker: 'ليلة سلام', subtitle: 'تحت نفس السما', avatarEmoji: '⭐', closing: 'ليلة سعيدة وسنة طيبة' }, 'xmas-silent'),
];

// الـ 16 قالب المعروضين. الباقي (38 قالب قديم) محفوظ في ALL_TEMPLATES وبيتخبى بعلامة is_active=false (ممكن يرجعوا)
export const KEEP_KEYS = [
  'message-envelope',
  'love-pink', 'love-lavender', 'love-night', 'love-letter', 'love-diary', 'love-petals',
  'friends-notebook', 'friends-pop', 'friends-night',
  'birthday-pink', 'birthday-candles', 'birthday-gold',
  'wedding-cream', 'wedding-royal', 'wedding-henna',
  'holiday-christmas',
];
export const DEFAULT_TEMPLATES = KEEP_KEYS.map((k, i) => ({ ...ALL_TEMPLATES.find((t) => t.key === k), sort: i + 1 }));

// ===== الأسئلة الشائعة =====
// كل إجابة مبنية على اللي الموقع بيعمله فعلاً (السعر من الإعدادات، كود التعديل، حدود الرفع، الباسورد).
// سؤال زي طريقة الدفع أو مدة بقاء الهدية مش موجود في الكود، فمتضافش هنا لحد ما المالك يحدد الإجابة.
export const faqItems = (s = DEFAULT_SETTINGS) => [
  { q: 'إيه هي حكاية بالظبط؟', a: 'موقع هدية صغير بنعمله على مقاسك: صوركم وأغنيتكم ورسالة منك، ومعاهم حاجات بتتفاعل زي عداد من أول يوم وتواريخكم المميزة. اللي بتعمله هدية بيوصله لينك يفتحه ويشوفها.' },
  { q: 'بكام الهدية؟', a: `الديزاينات الجاهزة بتبدأ من ${s.price} جنيه، ولو عايز ديزاين مخصوص يتعمل من الأول بيبدأ من ${s.custom_price} جنيه.` },
  { q: 'إيه اللي ممكن يبقى جوه الهدية؟', a: 'صور بتتصغر لوحدها عشان تفتح بسرعة، أغنية بتشتغل أول ما تفتح الهدية، رسالة بتتكتب، عداد من أول يوم، تواريخكم المميزة، وتفاعلات زي لعبة أو شموع تورتة أو علبة هدية بتتفتح — على حسب الديزاين.' },
  { q: 'إزاي أطلب؟', a: 'اختار الديزاين اللي عجبك واضغط «اطلب»، وابعتلنا على واتساب صوركم وحكايتكم، وإحنا نجهز الهدية ونبعتلك اللينك وكود التعديل جاهزين.' },
  { q: 'الهدية بتوصلني في قد إيه؟', a: 'اللينك بيوصلك في دقايق بعد ما تحول وتبعتلنا سكرين شوت التحويل على واتساب.' },
  { q: 'أدفع إزاي؟', a: 'الدفع بفودافون كاش. تحول المبلغ وتبعتلنا سكرين شوت التحويل على واتساب، وفي دقايق بنبعتلك لينك الهدية ولينك لوحة التعديل وكود التعديل.' },
  { q: 'الهدية بتفضل شغالة لحد إمتى؟', a: 'لينك الهدية شغال على طول، مالوش تاريخ انتهاء.' },
  { q: 'اللي بعتله الهدية بيستلمها إزاي؟', a: 'بيوصله لينك، يفتحه من أي متصفح، يدوس «افتح الهدية 🎁» فالأغنية تشتغل والصور والرسالة تظهر.' },
  { q: 'ينفع أعدل الهدية بعد ما أبعتها؟', a: 'ينفع ومن غير مصاريف. كل هدية ليها كود تعديل: تفتح لينك هديتك وتضيف كلمة admin في آخره، تكتب الكود، وتغير النصوص والصور والأغاني والألوان براحتك، من غير ما تعمل حساب. ولو عايز كود تعديل دايم، بـ 50 جنيه زيادة تضيف صور بعدد ما تحب وتفضل تعدل في الهدية في أي وقت.' },
  { q: 'ينفع أرفع أغنية بتاعتي؟', a: 'ينفع، MP3 لحد 6 ميجا، وأقصى 3 أغاني للهدية. أو تختار من الأغاني الجاهزة في المكتبة.' },
  { q: 'الهدية بتفتح على أي موبايل؟', a: 'أيوه، الهدية موقع على النت، بتفتح من المتصفح على أي موبايل أو لاب، من غير تطبيق ولا تحميل.' },
  { q: 'ينفع أحط باسورد على الهدية؟', a: 'ينفع، وده اختياري: بنحط باسورد، واللي معاهوش الباسورد مش هيقدر يفتحها.' },
  { q: 'اللينك ضاع مني، أعمل إيه؟', a: 'كلمنا على واتساب أو انستجرام وهنبعتلك اللينك تاني. كل اللي عليك تقولنا الاسم أو اللقب اللي طلبت بيه.' },
  { q: 'إيه الفرق بين الديزاين الجاهز والمخصوص؟', a: 'الجاهز تختار من 16 ديزاين في 5 أقسام (حب، عيد ميلاد، صحاب، دعوات، أعياد) وتغير فيه نصوصك وصورك وأغانيك وألوانه. المخصوص ديزاين احترافي بيتعمل من الأول على مقاسك وبياخد 4 ساعات. وكل ديزاين جاهز ليه ديمو تجربه قبل ما تطلب.' },
];

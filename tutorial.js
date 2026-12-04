/* tutorial.js: "how to play" cards with a short moving demo for each game.
   Loaded by core.js gamePage. Shows once per game (mh_tut:<g>), and the ؟ button in the header shows it again.
   A demo's resting state is its end state, so phones with reduced motion still see the result. */
(() => { // kept inside a function, so its short names can't clash with a page's own (ships.html has sea)
const TUT_V = 1;
const tu = {
  // d = when the piece shows up, in seconds; cls adds a game class or an effect
  t: (txt, d, cls = '') => `<span class="tu-in ${cls}" style="--d:${d}s">${txt}</span>`,
  tap: (txt, d, cls = '') => `<span class="tu-tap ${cls}" style="--d:${d}s">${txt}</span>`,
  row: (cells, cls = '') => `<div class="tu-row ${cls}">${cells.join('')}</div>`,
  cap: txt => `<p class="tu-cap">${txt}</p>`
};
const W = (l, s, d) => `<span class="tile ${s} tu-col" style="--d:${d}s">${l}</span>`; // a word tile that takes its colour at d
const chip = (s, l) => `<span class="tile ${s} tu-chip">${l}</span>`;
const cell = (v, d, cls = '') => `<span class="tu-c ${cls}"${d != null ? ` style="--d:${d}s"` : ''}>${v}</span>`;
const grid = (n, cells, cls = '') => `<div class="tu-g ${cls}" style="--n:${n}">${cells.join('')}</div>`;
const sea = marks => `<div class="sea tu-sea">${[...Array(36)].map((_, i) => marks[i] || '<button tabindex="-1"></button>').join('')}</div>`;

const TUT = {
  word: [
    ['خمّن الكلمة', 'كل يوم كلمة وحدة من 5 حروف، نفس الكلمة للكل. عندك 6 محاولات، واكتب أي كلمة من 5 حروف.',
      tu.row(['د', 'ر', 'ي', 'ش', 'ة'].map((l, i) => `<span class="tile f">${tu.t(l, .3 + i * .35)}</span>`), 'tu-word')],
    ['شنو تقول الألوان؟', `${chip('s2', 'ة')} الحرف صح وفي مكانه.<br>${chip('s1', 'ش')} الحرف في الكلمة بس مكانه غلط.<br>${chip('s0', 'م')} الحرف مو في الكلمة.`,
      tu.row([W('ش', 's1', .3), W('م', 's0', .7), W('س', 's0', 1.1), W('ي', 's1', 1.5), W('ة', 's2', 1.9)], 'tu-word')],
    ['قرّب خطوة خطوة', 'استفيد من الألوان في المحاولة الجاية، لين تطلع الكلمة كلها.',
      tu.row([chip('s1', 'ش'), chip('s0', 'م'), chip('s0', 'س'), chip('s1', 'ي'), chip('s2', 'ة')], 'tu-word') +
      tu.row(['د', 'ر', 'ي', 'ش', 'ة'].map((l, i) => W(l, 's2', .5 + i * .3)), 'tu-word')],
    ['النقاط', 'كل ما لقيتها بمحاولات أقل، أخذت نقاط أكثر: 6 نقاط من أول محاولة، لين نقطة وحدة في السادسة. والكلمة ممكن تكون كويتية 😉',
      tu.row([1, 2, 3, 4, 5, 6].map((n, i) => tu.t(`<b>${7 - n}</b><small>المحاولة ${n}</small>`, .2 + i * .25, 'tu-pill')))]
  ],
  sudoku: [
    ['كل رقم مرة وحدة', 'في كل صف لازم تكون الأرقام كلها، وكل رقم مرة وحدة بس.',
      grid(6, [1, 2, '', 4, 5, 6].map(v => cell(v === '' ? tu.t('3', .8, 'tu-new') : v)))],
    ['والعمود والمربع بعد', 'نفس الشي في كل عمود، وفي كل مربع صغير من المربعات المحددة بخط عريض.',
      grid(3, [5, 3, '', 6, '', 1, '', 9, 8].map((v, i) => cell(v || tu.t([, , 4, , 7, , 2][i], .4 + i * .15, 'tu-new'))), 'tu-box')],
    ['كيف تكتب رقم', 'اضغط مربع فاضي، بعدين اضغط الرقم من تحت. زر ⌫ يمسح الرقم.',
      grid(3, [cell(1), cell(tu.tap(tu.t('2', 1.6, 'tu-new'), .3)), cell(3)]) +
      tu.row([1, 2, 3, 4, 5, 6].map(n => n === 2 ? tu.tap(n, 1, 'tu-key') : `<span class="tu-key">${n}</span>`).concat('<span class="tu-key">⌫</span>'))],
    ['علقت؟', 'زر «تلميح» يحط الرقم الصح في المربع اللي اخترته، بس يزيد وقتك 30 ثانية.',
      tu.row([tu.tap('تلميح', .3, 'tu-btn'), tu.t('⏱ +30', 1, 'tu-pill')])],
    ['الصعوبة والنقاط', 'الكل يحل نفس اللغز اليوم، وأسرع حل يتصدر. أول حل لك في اليوم بس يدخل الدوري.',
      tu.row([['صغير 6×6', 2], ['سهل', 3], ['متوسط', 4], ['صعب', 6]].map(([n, p], i) => tu.t(`<b>${p}</b><small>${n}</small>`, .2 + i * .3, 'tu-pill')))]
  ],
  quiz: [
    ['6 أسئلة', 'اختار موضوع، وجاوب 6 أسئلة من السهل للصعب. كل جواب صح بنقطة.',
      `<div class="tu-q">كم لاعب في فريق كرة القدم داخل الملعب؟</div>` + tu.row(['9', '10', '11', '12'].map(o => o === '11' ? tu.tap(o, .6, 'tu-opt tu-ok') : `<span class="tu-opt">${o}</span>`), 'tu-opts')],
    ['تبي تحدي؟', 'إذا جاوبت صح 80% أو أكثر في آخر 3 جولات، تصير أغلب أسئلتك صعبة 💪',
      tu.row(['✓', '✓', '✓'].map((v, i) => tu.t(v, .3 + i * .3, 'tu-pill tu-okb')).concat(tu.t('صعب', 1.4, 'tu-pill')))]
  ],
  race: [
    ['بسرعة!', 'نفس 5 أسئلة للعائلة كلها، وكل سؤال له 15 ثانية.',
      '<div class="tu-bar"><i></i></div>' + tu.row(['أ', 'ب', 'ج', 'د'].map(o => `<span class="tu-opt">${o}</span>`), 'tu-opts')],
    ['منو يفوز؟', 'اللي يجاوب صح أكثر يفوز، وإذا تعادلتوا يفوز الأسرع.',
      tu.row([tu.t('<b>5</b><small>⏱ 0:41</small>', .3, 'tu-pill tu-okb'), tu.t('<b>5</b><small>⏱ 0:52</small>', .6, 'tu-pill'), tu.t('<b>4</b><small>⏱ 0:30</small>', .9, 'tu-pill')])]
  ],
  search: [
    ['الكلمات مخبّاة', 'كل كلمة في الموضوع مخبّاة بين الحروف: من اليمين لليسار، أو من فوق لتحت، أو بالمايل.',
      grid(5, [...'قهوةلبيتمسجبحرنخلصدرنمعكم'].map((c, i) => cell(c, i < 4 ? .3 + i * .25 : null, i < 4 ? 'tu-hit' : '')), 'tu-rtl')],
    ['اضغط أول وآخر حرف', 'اضغط أول حرف في الكلمة، بعدين آخر حرف فيها. إذا صحت تتلوّن.',
      grid(5, [...'جملزرمكتبةيحليبسمسكدحهدفر'].map((c, i) => cell(i === 5 || i === 9 ? tu.tap(c, i === 5 ? .3 : 1) : c, [5, 6, 7, 8, 9].includes(i) ? 1.7 : null, [5, 6, 7, 8, 9].includes(i) ? 'tu-hit' : '')), 'tu-rtl')],
    ['خلّصها كلها', 'الوقت يمشي لين تلقى كل الكلمات. كل يوم موضوع جديد.', tu.row([tu.t('⏱ 2:15', .3, 'tu-pill'), tu.t('✓ 8 من 8', .8, 'tu-pill tu-okb')])]
  ],
  memory: [
    ['16 كرت', 'الكروت مقلوبة، ولكل صورة كرت ثاني يشبهها.', `<div class="mem tu-mem">${[...Array(16)].map((_, i) => `<button tabindex="-1"></button>`).join('')}</div>`],
    ['اقلب كرتين', 'اضغط كرتين. إذا كانوا نفس الصورة يبقون مفتوحين، وإذا لا يرجعون مقلوبين.',
      `<div class="mem tu-mem">${[...Array(8)].map((_, i) => i === 1 || i === 6 ? `<button tabindex="-1" class="got">${tu.t('🐪', i === 1 ? .4 : 1)}</button>` : '<button tabindex="-1"></button>').join('')}</div>`],
    ['بأقل حركات', 'كل كرتين تقلبهم حركة. حاول تخلّصها بأقل عدد حركات. كل يوم كروت جديدة.', tu.row([tu.t('🔁 14 حركة', .3, 'tu-pill')])]
  ],
  scramble: [
    ['الحروف مخربطة', 'رتّب الحروف عشان تطلع كلمة.', `<div class="scr tu-scr">${['ة', 'ا', 'س', 'ر', 'ي'].map(c => `<button tabindex="-1">${c}</button>`).join('')}</div>`],
    ['اضغط بالترتيب', 'اضغط الحروف بالترتيب، وتطلع الكلمة فوقها. «رجّع حرف» يشيل آخر حرف.',
      '<p class="tu-ans"><span class="tu-type">سيارة</span></p>' + `<div class="scr tu-scr">${['ة', 'ا', 'س', 'ر', 'ي'].map((c, i) => `<button tabindex="-1">${tu.tap(c, .4 + [4, 2, 0, 3, 1][i] * .4)}</button>`).join('')}</div>`],
    ['ما عرفتها؟', 'زر «ما عرفتها» يوريك الكلمة، وتروح للي بعدها.', tu.row([tu.tap('ما عرفتها', .3, 'tu-btn'), tu.t('سيارة', 1, 'tu-pill')])]
  ],
  merge: [
    ['حرّك كل المربعات', 'اسحب على اللوحة بإصبعك، أو اضغط الأسهم. كل المربعات تتحرك مع بعض لنفس الجهة.',
      grid(4, [...Array(16)].map((_, i) => cell(i === 0 ? tu.t('2', .3, 'tu-slide') : i === 4 ? tu.t('4', .3, 'tu-slide') : '', null, i === 0 || i === 4 ? 'tu-n' : '')), 'tu-ltr') + tu.row([tu.tap('⬅', .1, 'tu-key')])],
    ['رقمين نفس بعض', 'إذا تلاقى رقمين نفس بعض يصيرون رقم واحد: 2 و 2 تصير 4، و 4 و 4 تصير 8.',
      tu.row([cell('2', null, 'tu-n'), tu.t('+', .3), cell('2', null, 'tu-n'), tu.t('=', .6), cell(tu.t('4', .9, 'tu-new'), null, 'tu-n')], 'tu-ltr')],
    ['رقم جديد', 'بعد كل حركة يطلع رقم جديد في مكان فاضي. إذا ترست اللوحة وما في حركة، تخلص اللعبة.',
      grid(4, [...Array(16)].map((_, i) => cell(i === 0 ? '4' : i === 11 ? tu.t('2', .6, 'tu-new') : '', null, i === 0 || i === 11 ? 'tu-n' : '')), 'tu-ltr')],
    ['النقاط', 'حاول توصل لأكبر رقم: 256 بنقطتين، 512 بثلاث، 1024 بأربع.',
      tu.row([[256, 2], [512, 3], [1024, 4]].map(([n, p], i) => tu.t(`<b>${p}</b><small>${n}</small>`, .2 + i * .3, 'tu-pill')))]
  ],
  groups: [
    ['16 كلمة', 'فيها 4 مجموعات، كل مجموعة 4 كلمات يجمعها شي واحد.',
      `<div class="grp tu-grp">${['موز', 'أحمر', 'قطة', 'مجبوس', 'أزرق', 'تفاح', 'جمل', 'هريس', 'عنب', 'حصان', 'أخضر', 'جريش', 'مرقوق', 'أسد', 'أصفر', 'برتقال'].map(w => `<button tabindex="-1">${w}</button>`).join('')}</div>`],
    ['اختار 4', 'اختار 4 كلمات تحس إنها مع بعض، واضغط «تأكيد».',
      `<div class="grp tu-grp">${['موز', 'أحمر', 'قطة', 'مجبوس', 'أزرق', 'تفاح', 'جمل', 'هريس'].map((w, i) => [0, 5].includes(i) ? `<button tabindex="-1" class="tu-selb" style="--d:${.3 + i * .1}s">${w}</button>` : `<button tabindex="-1">${w}</button>`).join('')}</div>` + tu.row([tu.tap('تأكيد', 1.2, 'tu-btn')])],
    ['صح؟', 'إذا صح، تطلع المجموعة فوق مع الشي اللي يجمعها.', tu.t('<b>فواكه</b><br>موز، تفاح، عنب، برتقال', .3, 'tu-done')],
    ['4 غلطات بس', 'عندك 4 غلطات. «لخبطها» تخلط الكلمات، و«مسح الاختيار» يشيل اللي اخترته. لقيت الأربع؟ تاخذ 4 نقاط ناقص غلطاتك، وأقل شي نقطة.',
      tu.row(['●', '○', '○', '○'].map((c, i) => tu.t(c, .2 + i * .2, 'tu-dot')))]
  ],
  emoji: [
    ['شنو يقصد الإيموجي؟', '6 ألغاز. كل لغز إيموجي، واختار الجواب الصح.', `<div class="tu-q tu-big">🍚🐔🌶️</div>` + tu.row(['هريس', 'مجبوس', 'جريش'].map(o => o === 'مجبوس' ? tu.tap(o, .6, 'tu-opt tu-ok') : `<span class="tu-opt">${o}</span>`), 'tu-opts')],
    ['النقاط', 'كل جواب صح بنقطة.', tu.row([1, 2, 3, 4, 5, 6].map((n, i) => tu.t(n < 6 ? '✓' : '✗', .2 + i * .2, n < 6 ? 'tu-pill tu-okb' : 'tu-pill')))]
  ],
  flags: [
    ['علم أي دولة؟', '6 أعلام. اختار اسم الدولة، وكل جواب صح بنقطة.', `<div class="tu-q tu-big">🇰🇼</div>` + tu.row(['الكويت', 'الإمارات', 'السودان'].map(o => o === 'الكويت' ? tu.tap(o, .6, 'tu-opt tu-ok') : `<span class="tu-opt">${o}</span>`), 'tu-opts')]
  ],
  estimate: [
    ['جوابها رقم', '5 أسئلة جوابها رقم. اكتب تخمينك واضغط «ثبّت».', `<div class="tu-q">كم دقيقة في اليوم كله؟</div>` + tu.row([`<span class="tu-in tu-input" style="--d:.3s">1400</span>`, tu.tap('ثبّت', 1, 'tu-btn')])],
    ['قريب يكفي', 'إذا كان تخمينك قريب تاخذ نقطة: فرق 20% أو أقل، وفي السنوات 5 سنين أو أقل.',
      tu.row([tu.t('<b>1000</b><small>الجواب</small>', .2, 'tu-pill'), tu.t('<b>1150</b><small>✓ قريب</small>', .6, 'tu-pill tu-okb'), tu.t('<b>1400</b><small>✗ بعيد</small>', 1, 'tu-pill')])]
  ],
  target: [
    ['اوصل للرقم', 'فوق الرقم المطلوب، وتحت الأرقام اللي عندك.', `<div class="tu-q tu-big">24</div>` + tu.row(['3', '8', '5', '2'].map(n => `<span class="tu-key">${n}</span>`), 'tu-ltr')],
    ['رقم، عملية، رقم', 'اختار رقم، بعدين عملية، بعدين رقم ثاني.', tu.row([tu.tap('3', .2, 'tu-key'), tu.tap('×', .8, 'tu-key tu-op'), tu.tap('8', 1.4, 'tu-key'), tu.t('= 24', 2, 'tu-pill tu-okb')], 'tu-ltr')],
    ['كمّل بالنتيجة', 'النتيجة تصير رقم جديد تقدر تستخدمه. كل رقم تستخدمه مرة وحدة بس.', tu.row([`<span class="tu-key">3</span>`, `<span class="tu-key">8</span>`, tu.t('<span class="tu-key">10</span>', .4, 'tu-new')], 'tu-ltr') + tu.cap('5 × 2 = 10')],
    ['غلطت؟', '«رجوع خطوة» يرجّع آخر حركة، و«من جديد» يرجّع الأرقام كلها.', tu.row([tu.tap('رجوع خطوة', .3, 'tu-btn'), tu.tap('من جديد', 1, 'tu-btn')])],
    ['النقاط', 'ما وصلت بالضبط؟ اضغط «خلصت» ونحسب أقرب رقم وصلت له: بالضبط 3 نقاط، فرق 5 أو أقل نقطتين، فرق 10 أو أقل نقطة.',
      tu.row([['بالضبط', 3], ['فرق 5', 2], ['فرق 10', 1]].map(([n, p], i) => tu.t(`<b>${p}</b><small>${n}</small>`, .2 + i * .3, 'tu-pill')))]
  ],
  vote: [
    ['منو أكثر واحد…؟', 'كل يوم سؤال، واختار واحد من العائلة. تصويتك سري، ما أحد يعرف منو صوّت لمنو.', `<div class="tu-q">منو أكثر واحد يضحك؟</div>` + tu.row(['😄', '😎', '🤓'].map((e, i) => i === 1 ? tu.tap(e, .6, 'tu-opt tu-ok') : `<span class="tu-opt">${e}</span>`), 'tu-opts')],
    ['النتيجة', 'تشوف النتيجة بعد ما تصوّت، وتتغير لين آخر اليوم. التصويت بنقطة.', '<div class="tu-bars">' + [80, 45, 20].map((w, i) => `<i class="tu-grow" style="--w:${w}%;--d:${.2 + i * .3}s"></i>`).join('') + '</div>']
  ],
  whosaid: [
    ['جاوب على سؤال اليوم', 'اكتب جوابك واضغط «أرسل جوابي».', `<div class="tu-q">شنو أكثر أكلة تحبها؟</div>` + tu.row([`<span class="tu-in tu-input" style="--d:.3s">مجبوس دياي</span>`, tu.tap('أرسل جوابي', 1.1, 'tu-btn')])],
    ['منو كتبها؟', 'لما يكتب الباقين، خمّن منو كتب كل جواب.', `<div class="tu-q">«مجبوس دياي»</div>` + tu.row(['😄', '😎', '🤓'].map((e, i) => i === 2 ? tu.tap(e, .6, 'tu-opt tu-ok') : `<span class="tu-opt">${e}</span>`), 'tu-opts')],
    ['النقاط', 'الكتابة بنقطة، وكل تخمين صح بنقطة، لين 3.', tu.row([tu.t('<b>1</b><small>كتبت</small>', .2, 'tu-pill'), tu.t('<b>+3</b><small>خمّنت صح</small>', .6, 'tu-pill tu-okb')])]
  ],
  predict: [
    ['توقّع النتيجة', 'توقّع نتيجة المباراة قبل لا تبدأ. التوقعات تبين للكل لما تبدأ.', tu.row([`<span class="tu-pill">🇰🇼</span>`, tu.t('2', .3, 'tu-key'), '<b>-</b>', tu.t('1', .6, 'tu-key'), `<span class="tu-pill">🇸🇦</span>`], 'tu-ltr')],
    ['النقاط', 'النتيجة بالضبط 3 نقاط، والفايز الصح أو التعادل نقطة. كل مباراة تحسب بروحها.', tu.row([tu.t('<b>3</b><small>2-1 بالضبط</small>', .2, 'tu-pill tu-okb'), tu.t('<b>1</b><small>3-1 فايز صح</small>', .6, 'tu-pill')])],
    ['ضيف مباراة', 'أي أحد يقدر يضيف مباراة، ويكتب النتيجة النهائية بعد ما تخلص.', tu.row([tu.tap('+ مباراة', .3, 'tu-btn')])]
  ],
  c4: [
    ['تحدّى أحد', 'اختار أحد من العائلة. كل واحد يلعب من تلفونه، وفي أي وقت.', tu.row(['😄', '😎', '🤓'].map((e, i) => i === 1 ? tu.tap(e, .4, 'tu-opt') : `<span class="tu-opt">${e}</span>`), 'tu-opts')],
    ['نزّل قطعة', 'اضغط أي عمود، والقطعة تنزل لآخر مكان فاضي فيه.', `<div class="c4 tu-c4">${[...Array(28)].map((_, i) => `<button tabindex="-1" class="${i === 24 ? 'pb' : i === 25 ? 'pa tu-drop' : ''}" ${i === 25 ? 'style="--d:.4s"' : ''}></button>`).join('')}</div>`],
    ['4 ورا بعض', 'أول واحد يصف 4 قطع ورا بعض بالطول أو بالعرض أو بالميل يفوز.', `<div class="c4 tu-c4">${[...Array(28)].map((_, i) => { const k = [21, 15, 9, 3].indexOf(i); return `<button tabindex="-1" class="${k >= 0 ? 'pa tu-drop' : [22, 23, 16, 24, 10].includes(i) ? 'pb' : [17].includes(i) ? 'pa' : ''}" ${k >= 0 ? `style="--d:${.3 + k * .4}s"` : ''}></button>` }).join('')}</div>`],
    ['دورك؟', 'يوصلك تنبيه لما يجي دورك إذا شغّلت التنبيهات. الفوز 4 نقاط، التعادل 2، والخسارة نقطة.', tu.row([tu.t('<b>4</b><small>فوز</small>', .2, 'tu-pill tu-okb'), tu.t('<b>2</b><small>تعادل</small>', .5, 'tu-pill'), tu.t('<b>1</b><small>خسارة</small>', .8, 'tu-pill')])]
  ],
  ships: [
    ['سفنك', 'كل واحد عنده 4 سفن مخبّاة في بحر 6×6. اللعبة توزّع سفنك بنفسها، وتشوفها تحت في «بحرك».',
      sea(Object.fromEntries([1, 2, 3, 8, 14, 20, 26, 33, 34].map(i => [i, '<button tabindex="-1" class="ship"></button>'])))],
    ['اضرب', 'اضغط مربع في بحر خصمك. إذا طلعت نقطة يعني ما في شي.', sea({ 14: `<button tabindex="-1" class="miss">${tu.tap('·', .4)}</button>` })],
    ['صبت!', 'إذا صبت سفينة يطلع 💥، وتضرب مرة ثانية.', sea({ 14: '<button tabindex="-1" class="miss">·</button>', 21: `<button tabindex="-1" class="hit tu-in" style="--d:.4s">💥</button>`, 22: `<button tabindex="-1" class="hit tu-in" style="--d:1.2s">💥</button>` })],
    ['غرّقتها', 'إذا ضربت كل مربعات السفينة، تغرق ويصير لونها غامق.', sea({ 21: '<button tabindex="-1" class="down">💥</button>', 22: '<button tabindex="-1" class="down">💥</button>', 23: `<button tabindex="-1" class="down tu-in" style="--d:.5s">💥</button>` })],
    ['منو يفوز؟', 'اللي يغرّق كل سفن الثاني أول يفوز. الفوز 4 نقاط، والخسارة نقطة.', tu.row(['🚢', '🚢', '🚢', '🚢'].map((s, i) => tu.t(s, .2 + i * .3, 'tu-pill tu-sunk')))]
  ],
  duel: [
    ['صف خط', 'اللوحة نقاط. في دورك صف خط بين نقطتين ورا بعض.', duelSvg([['h00', .3]], [])],
    ['سكّر مربع', 'اللي يحط الضلع الرابع لمربع ياخذه، ويلعب مرة ثانية.', duelSvg([['h00'], ['v00'], ['v01'], ['h10', .4]], [['00', 1]])],
    ['انتبه!', 'لا تحط الضلع الثالث لمربع، لأن خصمك بيسكّره وياخذه.', duelSvg([['h00'], ['v00'], ['v01', .3]], [], 'tu-warn')],
    ['حجم اللوحة', 'لما تتحدى أحد اختار الحجم: سريعة 3×3، عادية 4×4، أو طويلة 5×5.', tu.row(['سريعة 3×3', 'عادية 4×4', 'طويلة 5×5'].map((t, i) => i === 1 ? tu.tap(t, .4, 'tu-btn') : `<span class="tu-btn">${t}</span>`))],
    ['منو يفوز؟', 'لما تخلص الخطوط، اللي عنده مربعات أكثر يفوز. الفوز 4 نقاط، التعادل 2، والخسارة نقطة.', tu.row([tu.t('<b>9</b><small>😎</small>', .2, 'tu-pill tu-okb'), tu.t('<b>7</b><small>😄</small>', .5, 'tu-pill')])]
  ],
  rps: [
    ['اختار', 'كل جولة اختار حجر ✊ أو ورقة ✋ أو مقص ✌️.', tu.row(['✊', '✋', '✌️'].map((e, i) => i === 0 ? tu.tap(e, .4, 'tu-opt tu-big') : `<span class="tu-opt tu-big">${e}</span>`), 'tu-opts')],
    ['منو يغلب منو؟', 'الحجر يكسر المقص، والمقص يقص الورقة، والورقة تغطي الحجر.', ['✊ ‹ ✌️', '✌️ ‹ ✋', '✋ ‹ ✊'].map((t, i) => tu.t(t, .2 + i * .4, 'tu-q tu-big')).join('')],
    ['3 جولات', 'اختيارك ما يبين لين يختار خصمك. أول واحد يفوز بـ 3 جولات يفوز.', tu.row([1, 2, 3].map((_, i) => tu.t('🏆', .3 + i * .4, 'tu-pill')))]
  ]
};

// dots-and-boxes demo: lines [key, delay?], boxes [key, delay?] on a 2×2 board
function duelSvg(lines, boxes, cls = '') {
  const sp = 60, o = 20, xy = l => { const r = +l[1], c = +l[2]; return l[0] === 'h' ? [o + sp * c, o + sp * r, o + sp * (c + 1), o + sp * r] : [o + sp * c, o + sp * r, o + sp * c, o + sp * (r + 1)] };
  let s = boxes.map(([k, d]) => `<rect class="box-a tu-in" style="--d:${d || 0}s" x="${o + sp * k[1] + 4}" y="${o + sp * k[0] + 4}" width="${sp - 8}" height="${sp - 8}" rx="3"/>`).join('');
  for (const [l, d] of lines) { const [a, b, c, e] = xy(l); s += `<line class="ln on${d != null ? ' tu-in' : ''}${d != null ? ' ' + cls : ''}" ${d != null ? `style="--d:${d}s"` : ''} x1="${a}" y1="${b}" x2="${c}" y2="${e}"/>` }
  for (let r = 0; r <= 2; r++) for (let c = 0; c <= 2; c++) s += `<circle class="dot" cx="${o + sp * c}" cy="${o + sp * r}" r="6"/>`;
  return `<svg class="dbx tu-dbx" viewBox="0 0 ${2 * o + 2 * sp} ${2 * o + 2 * sp}">${s}</svg>`;
}

function tutorial(g, i = 0, back) {
  const steps = TUT[g]; if (!steps) return;
  document.querySelector('.tour')?.remove(); clearInterval(tutorial.loop);
  const done = () => { clearInterval(tutorial.loop); LSset('mh_tut:' + g, TUT_V); document.querySelector('.tour')?.remove(); (back || $('#tut'))?.focus() };
  const [title, text, demo] = steps[i], last = i === steps.length - 1, many = steps.length > 1;
  document.body.insertAdjacentHTML('beforeend', `<div class="tour"><div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tt" aria-describedby="td">
    <div class="tu-stage" aria-hidden="true">${demo}</div><h2 id="tt">${title}</h2><p id="td">${text}</p>
    ${many ? `<div class="dots" aria-label="${AR(i + 1)} من ${AR(steps.length)}">${steps.map((_, k) => `<i class="${k < i ? 'ok' : k === i ? 'now' : ''}"></i>`).join('')}</div>` : ''}
    <p class="row"><button class="btn main" id="tn">${last ? 'يلا نلعب' : 'التالي'}</button>${i ? '<button class="btn" id="tb">رجوع</button>' : ''}${last ? '' : '<button class="btn" id="ts">تخطّي</button>'}</p></div></div>`);
  const stage = $('.tu-stage');
  tutorial.loop = setInterval(() => { stage.classList.remove('play'); void stage.offsetWidth; stage.classList.add('play') }, 4500); // replay the demo
  stage.classList.add('play');
  $('#tn').focus();
  $('#tn').onclick = () => last ? done() : tutorial(g, i + 1, back);
  $('#tb')?.addEventListener('click', () => tutorial(g, i - 1, back));
  $('#ts')?.addEventListener('click', done);
  document.querySelector('.tour').onkeydown = e => {
    if (e.key === 'Escape') return done();
    if (e.key !== 'Tab') return; // keep focus inside the card
    const b = [...document.querySelectorAll('.tour button')], k = b.indexOf(document.activeElement);
    if (e.shiftKey ? k <= 0 : k === b.length - 1) { e.preventDefault(); b[e.shiftKey ? b.length - 1 : 0].focus() }
  };
}
window.tutorial = tutorial;
})();

// PROGRESS AI — сабақ мазмұны (кезеңдер мен тапсырмалар).
// Жауаптар (answer) тек серверде қолданылады, клиентке жіберілмейді.
// Формулалар $...$ ішінде KaTeX арқылы көрсетіледі.

export const LESSON = {
  title: 'PROGRESS — математикалық турнир',
  grade: '9-сынып',
  topic: 'Арифметикалық және геометриялық прогрессиялар',
  date: '01.12.2026',
  objectiveCode: '9.2.3.7',
  objectiveText: 'арифметикалық немесе/және геометриялық прогрессияларға байланысты есептер шығару',
  goals: [
    'Арифметикалық прогрессияның айырымын, n-ші мүшесін және алғашқы n мүшесінің қосындысын табады',
    'Геометриялық прогрессияның еселігін, n-ші мүшесін және қарапайым қосындысын есептейді',
    'Өмірлік жағдаятты прогрессия арқылы модельдеп, шешімін есеппен негіздейді',
  ],
  value: 'Әділдік және жауапкершілік',
  valueText: 'Әркімге тең мүмкіндік, әр жауаптың командаға қосатын үлесі және есеппен негізделген шешім.',
};

export const SKILLS = [
  { key: 'diff', title: 'Айырымды табу' },
  { key: 'an', title: 'Арифметикалық прогрессияның n-ші мүшесін табу' },
  { key: 'asum', title: 'Арифметикалық прогрессияның қосындысын есептеу' },
  { key: 'q', title: 'Геометриялық прогрессияның еселігін табу' },
  { key: 'bn', title: 'Геометриялық прогрессияның n-ші мүшесін табу' },
  { key: 'gsum', title: 'Геометриялық прогрессияның қосындысын есептеу' },
];

export const DIFFICULTIES = [
  { key: 'formula', title: 'Формула таңдау' },
  { key: 'dq', title: 'd немесе q табу' },
  { key: 'n1', title: 'n − 1 қадамын есептеу' },
  { key: 'power', title: 'Дәрежені есептеу' },
  { key: 'sum', title: 'Қосындыны табу' },
  { key: 'calc', title: 'Есептеу қатесі' },
  { key: 'none', title: 'Қиындық болған жоқ', exclusive: true },
];

export const SELF_LEVELS = [
  { key: 'can', title: 'Өзім орындай аламын' },
  { key: 'help', title: 'Көмек қажет' },
  { key: 'repeat', title: 'Қайталау керек' },
];

// Хронометраж: 3+4+4+7+7+5+6+2+3+2 = 43 мин (2 мин қор)
export const STAGES = [
  {
    key: 'lobby', idx: 0, title: 'Кіру және командалар', minutes: 3, mode: 'info', study_max: 0,
    robot: 'Қош келдіңіздер! QR-кодты сканерлеп, тізімнен атыңды таңда.',
    descriptor: ['Тізімнен өз атын таңдайды', 'Командасын біледі және дайын болады'],
    assessment: ['Бұл кезең бағаланбайды'],
  },
  {
    key: 'hw', idx: 1, title: 'Үй тапсырмасын тексеру', minutes: 4, mode: 'individual', study_max: 1,
    robot: 'Үй жұмысынан бастайық. Жауабыңды телефонға енгіз.',
    descriptor: ['Прогрессия мүшелерінің санын анықтайды', 'Қосынды формуласын қолданады', 'Қосындыны есептейді'],
    assessment: ['n дұрыс — 0,5 балл', 'Sₙ дұрыс — 0,5 балл', 'Бірінші жауап есептеледі; түзетілген жауап бөлек сақталады'],
  },
  {
    key: 'formula', idx: 2, title: 'Formula Lab', minutes: 4, mode: 'individual', study_max: 1,
    robot: 'Формулаларды еске түсірейік. Бос ұяшыққа дұрыс бөлікті қой.',
    descriptor: ['Арифметикалық прогрессияның формулаларын анықтайды', 'Геометриялық прогрессияның формулаларын анықтайды', 'Формулалардың белгісіз бөліктерін толықтырады'],
    assessment: ['7 формула; әр дұрыс бірінші жауап — 1/7 балл', 'Барлығы — 1 балл'],
  },
  {
    key: 'arena', idx: 3, title: 'Math Arena', minutes: 7, mode: 'individual', study_max: 2,
    robot: 'Әр жауап команда үшін маңызды. Әркім өзі шешеді.',
    descriptor: ['Арифметикалық прогрессияның n-ші мүшесін табады', 'Бірінші мүшесін анықтайды', 'Айырымын есептейді', 'Геометриялық прогрессияның еселігін табады'],
    assessment: ['4 есеп; әр дұрыс бірінші жауап — 0,5 балл', 'Көмек сұрау бағаны төмендетпейді', 'Қайта жауап — оқу үшін, XP қайта берілмейді'],
  },
  {
    key: 'strategy', idx: 4, title: 'Math Strategy — қала құрылысы', minutes: 7, mode: 'team', study_max: 1,
    robot: 'Шешімдеріңді негіздеңдер. Өкіл жауапты жібереді, бір оқушы тақтада түсіндіреді.',
    descriptor: ['Бірінші және соңғы мүшелерін анықтайды', 'Мүшелер санын анықтайды', 'Қосынды формуласын қолданады', 'Қосындыны есептейді'],
    assessment: ['Әр оқушының жеке үлесін мұғалім растайды: 0 / 0,5 / 1 балл', 'Команданың дұрыс жауабы автоматты түрде бәріне балл бермейді'],
  },
  {
    key: 'life', idx: 5, title: 'Өмірлік жағдаят — Жауапты шешім', minutes: 5, mode: 'individual', study_max: 2,
    robot: 'Есеп — шешімнің негізі. Әділ бөлуді есеппен дәлелде.',
    descriptor: ['Математикалық модель құрады', 'n-ші мүшесін табады', 'Қосындысын есептейді', 'Бюджетке сәйкес жауапты шешім ұсынады'],
    assessment: ['4 сұрақ; әр дұрыс бірінші жауап — 0,5 балл', 'Негіздемені мұғалім оқиды'],
  },
  {
    key: 'quiz', idx: 6, title: 'Progression Quiz', minutes: 6, mode: 'individual', study_max: 3,
    robot: 'Енді әркім өз бетімен. Асықпа — дәлдік маңызды.',
    descriptor: ['Арифметикалық прогрессияның айырымы мен n-ші мүшесін табады', 'Арифметикалық прогрессияның қосындысын есептейді', 'Геометриялық прогрессияның n-ші мүшесі мен қарапайым қосындысын табады'],
    assessment: ['5 сұрақ; әр дұрыс бірінші жауап — 0,6 балл', 'Жылдамдық тек ойын XP-іне әсер етеді, оқу балына әсер етпейді'],
  },
  {
    key: 'homework', idx: 7, title: 'Үй тапсырмасы', minutes: 2, mode: 'info', study_max: 0,
    robot: 'Үйге екі есеп. Шартын дәптерге жазып алыңдар.',
    descriptor: ['n-ші мүшесінің формуласын қолданады', 'Соңғы мүшесін есептейді', 'Алғашқы n мүшесінің қосындысын табады'],
    assessment: ['Келесі сабақта тексеріледі'],
  },
  {
    key: 'reflection', idx: 8, title: 'Рефлексия және кері байланыс', minutes: 3, mode: 'individual', study_max: 0,
    robot: 'Өзіңді шынайы бағала. Бұл келесі сабаққа көмектеседі.',
    descriptor: ['Әр дағды бойынша өзін бағалайды', 'Қиындықтарын атайды'],
    assessment: ['Бағаланбайды'],
  },
  {
    key: 'summary', idx: 9, title: 'Сабақтың қорытындысы', minutes: 2, mode: 'info', study_max: 0,
    robot: 'Нәтижелерді талдайық.',
    descriptor: ['Сабақ нәтижесін талдайды'],
    assessment: ['Қорытынды нақты жауаптардан есептеледі'],
  },
];

const choice = (pairs) => pairs.map(([id, text]) => ({ id, text }));

export const QUESTIONS = [
  // ---------- 1. Үй тапсырмасын тексеру ----------
  {
    id: 'hw-n', stage: 'hw', ord: 1, kind: 'numeric', source: '№16.1(2), 140-бет', skill: 'bn',
    prompt: '$(b_n)$ — геометриялық прогрессия: $b_1=80,\\; b_n=5,\\; q=0{,}5$. Мүшелер санын $n$ табыңдар.',
    data: { group: 'hw', label: 'n =' },
    hint: '$b_n=b_1q^{n-1}$. Мүшелерін жазып шық: 80; 40; 20; …',
    solution: '$5=80\\cdot0{,}5^{\\,n-1}\\Rightarrow 0{,}5^{\\,n-1}=\\tfrac1{16}=0{,}5^4\\Rightarrow n-1=4,\\; n=5$. Мүшелері: 80; 40; 20; 10; 5.',
    answer: { value: 5 },
  },
  {
    id: 'hw-s', stage: 'hw', ord: 2, kind: 'numeric', source: '№16.1(2), 140-бет', skill: 'gsum',
    prompt: 'Осы прогрессияның $S_n$ қосындысын табыңдар.',
    data: { group: 'hw', label: '$S_n$ =' },
    hint: '$S_n=\\dfrac{b_1(1-q^n)}{1-q}$ немесе мүшелерін қос.',
    solution: '$S_5=\\dfrac{80(1-0{,}5^5)}{1-0{,}5}=\\dfrac{80\\cdot\\frac{31}{32}}{0{,}5}=155$. Тексеру: $80+40+20+10+5=155$.',
    answer: { value: 155 },
  },

  // ---------- 2. Formula Lab ----------
  {
    id: 'f-d', stage: 'formula', ord: 1, kind: 'slot', skill: 'diff', source: 'Formula Lab',
    prompt: 'Арифметикалық прогрессияның айырымы',
    data: { template: 'd = a_{n+1} - \\boxed{\\;?\\;}', options: choice([['a', 'a_n'], ['b', 'a_1'], ['c', 'a_{n+2}'], ['d', 'd']]) },
    hint: 'Арифметикалық — айырма: келесі мүшеден алдыңғысын азайт.',
    solution: '$d=a_{n+1}-a_n$ — кез келген көрші екі мүшенің айырымы.',
    answer: { id: 'a' }, reveal: 'd = a_{n+1} - a_n',
  },
  {
    id: 'f-q', stage: 'formula', ord: 2, kind: 'slot', skill: 'q', source: 'Formula Lab',
    prompt: 'Геометриялық прогрессияның еселігі',
    data: { template: 'q = \\dfrac{b_{n+1}}{\\boxed{\\;?\\;}},\\; b_n\\ne0', options: choice([['a', 'b_1'], ['b', 'b_n'], ['c', 'q'], ['d', 'b_{n+2}']]) },
    hint: 'Геометриялық — еселік: келесі мүшені алдыңғысына бөл.',
    solution: '$q=\\dfrac{b_{n+1}}{b_n}$, мұндағы $b_n\\ne0$.',
    answer: { id: 'b' }, reveal: 'q = \\dfrac{b_{n+1}}{b_n}',
  },
  {
    id: 'f-an', stage: 'formula', ord: 3, kind: 'slot', skill: 'an', source: 'Formula Lab',
    prompt: 'Арифметикалық прогрессияның n-ші мүшесі',
    data: { template: 'a_n = a_1 + \\boxed{\\;?\\;}\\cdot d', options: choice([['a', 'n'], ['b', '(n+1)'], ['c', '(n-1)'], ['d', '2n']]) },
    hint: 'Бірінші мүшеден n-ші мүшеге дейін n − 1 қадам.',
    solution: '$a_n=a_1+(n-1)d$: бірінші мүшеден n-ші мүшеге дейін $n-1$ қадам.',
    answer: { id: 'c' }, reveal: 'a_n = a_1 + (n-1)d',
  },
  {
    id: 'f-bn', stage: 'formula', ord: 4, kind: 'slot', skill: 'bn', source: 'Formula Lab',
    prompt: 'Геометриялық прогрессияның n-ші мүшесі',
    data: { template: 'b_n = b_1\\cdot q^{\\boxed{\\,?\\,}}', options: choice([['a', 'n'], ['b', 'n-1'], ['c', 'n+1'], ['d', '2']]) },
    hint: 'Мұнда да n − 1 қадам, бірақ әр қадамда q-ға көбейтеміз.',
    solution: '$b_n=b_1q^{n-1}$.',
    answer: { id: 'b' }, reveal: 'b_n = b_1 q^{n-1}',
  },
  {
    id: 'f-s1', stage: 'formula', ord: 5, kind: 'slot', skill: 'asum', source: 'Formula Lab',
    prompt: 'Арифметикалық прогрессияның алғашқы n мүшесінің қосындысы (1)',
    data: { template: 'S_n = \\dfrac{a_1 + \\boxed{\\;?\\;}}{2}\\cdot n', options: choice([['a', 'd'], ['b', 'a_{n-1}'], ['c', 'a_n'], ['d', 'q']]) },
    hint: 'Бірінші және соңғы мүшелердің орта мәні n есе алынады.',
    solution: '$S_n=\\dfrac{a_1+a_n}{2}\\cdot n$.',
    answer: { id: 'c' }, reveal: 'S_n = \\dfrac{a_1 + a_n}{2}\\cdot n',
  },
  {
    id: 'f-s2', stage: 'formula', ord: 6, kind: 'slot', skill: 'asum', source: 'Formula Lab',
    prompt: 'Арифметикалық прогрессияның алғашқы n мүшесінің қосындысы (2)',
    data: { template: 'S_n = \\dfrac{2a_1 + \\boxed{\\;?\\;}}{2}\\cdot n', options: choice([['a', 'nd'], ['b', '(n-1)d'], ['c', '(n+1)d'], ['d', 'd']]) },
    hint: '$a_n$ орнына $a_1+(n-1)d$ қойып көр.',
    solution: '$a_n=a_1+(n-1)d$ болғандықтан $S_n=\\dfrac{2a_1+(n-1)d}{2}\\cdot n$.',
    answer: { id: 'b' }, reveal: 'S_n = \\dfrac{2a_1 + (n-1)d}{2}\\cdot n',
  },
  {
    id: 'f-gs', stage: 'formula', ord: 7, kind: 'slot', skill: 'gsum', source: 'Formula Lab',
    prompt: 'Геометриялық прогрессияның алғашқы n мүшесінің қосындысы',
    data: { template: 'S_n = \\dfrac{b_1\\left(\\boxed{\\;?\\;}\\right)}{q-1},\\; q\\ne1', options: choice([['a', 'q^n-1'], ['b', 'q^{n-1}'], ['c', 'q-1'], ['d', 'nq']]) },
    hint: 'Алымында да, бөлімінде де «−1» бар.',
    solution: '$S_n=\\dfrac{b_1(q^n-1)}{q-1}$, $q\\ne1$. Егер $q=1$ болса, $S_n=nb_1$.',
    answer: { id: 'a' }, reveal: 'S_n = \\dfrac{b_1(q^n-1)}{q-1}',
  },

  // ---------- 3. Math Arena ----------
  {
    id: 'ar-1', stage: 'arena', ord: 1, kind: 'choice', skill: 'an', source: '№13.3(1), 114-бет',
    prompt: '$(a_n)$ — арифметикалық прогрессия: $a_1=-3,\\; d=2$. $a_7$-ні табыңдар.',
    data: { options: choice([['a', '9'], ['b', '11'], ['c', '7'], ['d', '−15']]) },
    hint: '$a_7=a_1+6d$',
    solution: '$a_7=-3+6\\cdot2=9$',
    answer: { id: 'a' },
  },
  {
    id: 'ar-2', stage: 'arena', ord: 2, kind: 'choice', skill: 'an', source: '№13.6(1), 114-бет',
    prompt: '$(a_n)$ — арифметикалық прогрессия: $a_7=-8,\\; d=3$. $a_1$-ді табыңдар.',
    data: { options: choice([['a', '−26'], ['b', '−29'], ['c', '10'], ['d', '−11']]) },
    hint: '$a_1=a_7-6d$',
    solution: '$a_1=-8-6\\cdot3=-26$',
    answer: { id: 'a' },
  },
  {
    id: 'ar-3', stage: 'arena', ord: 3, kind: 'choice', skill: 'diff', source: '№13.12(1), 115-бет',
    prompt: '$(c_n)$ — арифметикалық прогрессия: $c_{10}=8,\\; c_{21}=63$. Айырымын $d$ және бірінші мүшесін $c_1$ табыңдар.',
    data: { options: choice([['a', 'd = 5; c₁ = −37'], ['b', 'd = 5; c₁ = −42'], ['c', 'd = −5; c₁ = 53'], ['d', 'd = 11; c₁ = −91']]) },
    hint: '$d=\\dfrac{63-8}{21-10}$, сосын $c_1=c_{10}-9d$',
    solution: '$d=\\dfrac{55}{11}=5$; $c_1=8-9\\cdot5=-37$',
    answer: { id: 'a' },
  },
  {
    id: 'ar-4', stage: 'arena', ord: 4, kind: 'choice', skill: 'q', source: '№15.4(1), 132-бет',
    prompt: '$(b_n)$ — геометриялық прогрессия: $b_1=18,\\; b_2=54$. Еселігі $q$-ды табыңдар.',
    data: { options: choice([['a', '3'], ['b', '36'], ['c', '1/3'], ['d', '72']]) },
    hint: '$q=\\dfrac{b_2}{b_1}$',
    solution: '$q=\\dfrac{54}{18}=3$',
    answer: { id: 'a' },
  },

  // ---------- 4. Math Strategy (командалық) ----------
  {
    id: 'st-A-an', stage: 'strategy', ord: 1, kind: 'numeric', team_key: 'A', skill: 'an', source: '№14.2(1), 122-бет',
    prompt: '$a_1=5,\\; d=3,\\; n=14$. $a_{14}$-ті табыңдар.',
    data: { group: 'A', label: '$a_{14}$ =', build: 'road' },
    hint: '$a_{14}=a_1+13d$',
    solution: '$a_{14}=5+13\\cdot3=44$',
    answer: { value: 44 },
  },
  {
    id: 'st-A-sn', stage: 'strategy', ord: 2, kind: 'numeric', team_key: 'A', skill: 'asum', source: '№14.2(1), 122-бет',
    prompt: 'Алғашқы 14 мүшесінің қосындысы $S_{14}$-ті табыңдар.',
    data: { group: 'A', label: '$S_{14}$ =', build: 'buildings' },
    hint: '$S_{14}=\\dfrac{a_1+a_{14}}{2}\\cdot14$',
    solution: '$S_{14}=\\dfrac{5+44}{2}\\cdot14=49\\cdot7=343$',
    answer: { value: 343 },
  },
  {
    id: 'st-B-an', stage: 'strategy', ord: 3, kind: 'numeric', team_key: 'B', skill: 'an', source: '№14.2(1) негізінде (тең күрделі)',
    prompt: '$a_1=7,\\; d=3,\\; n=14$. $a_{14}$-ті табыңдар.',
    data: { group: 'B', label: '$a_{14}$ =', build: 'road' },
    hint: '$a_{14}=a_1+13d$',
    solution: '$a_{14}=7+13\\cdot3=46$',
    answer: { value: 46 },
  },
  {
    id: 'st-B-sn', stage: 'strategy', ord: 4, kind: 'numeric', team_key: 'B', skill: 'asum', source: '№14.2(1) негізінде (тең күрделі)',
    prompt: 'Алғашқы 14 мүшесінің қосындысы $S_{14}$-ті табыңдар.',
    data: { group: 'B', label: '$S_{14}$ =', build: 'buildings' },
    hint: '$S_{14}=\\dfrac{a_1+a_{14}}{2}\\cdot14$',
    solution: '$S_{14}=\\dfrac{7+46}{2}\\cdot14=53\\cdot7=371$',
    answer: { value: 371 },
  },

  // ---------- 5. Өмірлік жағдаят ----------
  {
    id: 'life-a6', stage: 'life', ord: 1, kind: 'numeric', skill: 'an', source: 'Авторлық есеп',
    prompt: 'Соңғы (6-шы) қатарда неше көшет болады?',
    data: { group: 'life', label: '$a_6$ =' },
    hint: '$a_1=3,\\; d=2$. $a_6=a_1+5d$',
    solution: '$a_6=3+5\\cdot2=13$ көшет',
    answer: { value: 13 },
  },
  {
    id: 'life-s6', stage: 'life', ord: 2, kind: 'numeric', skill: 'asum', source: 'Авторлық есеп',
    prompt: 'Барлығы неше көшет қажет?',
    data: { group: 'life', label: '$S_6$ =' },
    hint: '$S_6=\\dfrac{a_1+a_6}{2}\\cdot6$',
    solution: '$S_6=\\dfrac{3+13}{2}\\cdot6=48$ көшет',
    answer: { value: 48 },
  },
  {
    id: 'life-budget', stage: 'life', ord: 3, kind: 'choice', skill: 'asum', source: 'Авторлық есеп',
    prompt: 'Бір көшет 1000 теңге. Бюджет — 50 000 теңге. Бюджет жеткілікті ме?',
    data: { group: 'life', options: choice([['a', 'Иә, 2 000 теңге қалады'], ['b', 'Иә, 12 000 теңге қалады'], ['c', 'Жоқ, 2 000 теңге жетпейді'], ['d', 'Жоқ, 4 000 теңге жетпейді']]) },
    hint: 'Құны = көшет саны × 1000. Бюджетпен салыстыр.',
    solution: '$48\\cdot1000=48\\,000$ теңге; $50\\,000-48\\,000=2\\,000$ теңге қалады.',
    answer: { id: 'a' },
  },
  {
    id: 'life-split', stage: 'life', ord: 4, kind: 'choice', skill: 'asum', source: 'Авторлық есеп',
    prompt: 'Екі топқа жұмысты қалай әділ бөлуге болады? (Әр топ бүтін қатарларға жауап береді.)',
    data: { group: 'life', options: choice([
      ['a', '1–3 қатар — 1-топ, 4–6 қатар — 2-топ'],
      ['b', '1–4 қатар — 1-топ, 5–6 қатар — 2-топ'],
      ['c', 'Тақ қатарлар — 1-топ, жұп қатарлар — 2-топ'],
      ['d', 'Бір топ барлық қатарды отырғызады'],
    ]) },
    hint: 'Әр нұсқа үшін екі топтың көшет санын есепте. Әділ — тең үлес.',
    solution: '1–4 қатар: $3+5+7+9=24$; 5–6 қатар: $11+13=24$. Үлестер тең: 24 = 24.',
    answer: { id: 'b' },
  },
  {
    id: 'life-why', stage: 'life', ord: 5, kind: 'text', skill: 'none', source: 'Авторлық есеп',
    prompt: 'Шешіміңді бір сөйлеммен негізде (есеп арқылы).',
    data: { group: 'life', label: 'Негіздеме' },
    hint: null, solution: null,
    answer: { open: true },
  },

  // ---------- 6. Progression Quiz ----------
  {
    id: 'qz-1', stage: 'quiz', ord: 1, kind: 'choice', skill: 'an', source: '№13.3(2), 114-бет',
    prompt: '$a_1=2{,}3,\\; d=-1{,}2$. $a_5$-ті табыңдар.',
    data: { options: choice([['a', '−2,5'], ['b', '−3,7'], ['c', '7,1'], ['d', '1,1']]) },
    hint: '$a_5=a_1+4d$',
    solution: '$a_5=2{,}3+4\\cdot(-1{,}2)=2{,}3-4{,}8=-2{,}5$',
    answer: { id: 'a' },
  },
  {
    id: 'qz-2', stage: 'quiz', ord: 2, kind: 'choice', skill: 'diff', source: '№13.4(2), 114-бет',
    prompt: '$13;\\; 7;\\; 1;\\; \\ldots$ арифметикалық прогрессиясының айырымын табыңдар.',
    data: { options: choice([['a', '−6'], ['b', '6'], ['c', '7'], ['d', '−7']]) },
    hint: '$d=a_2-a_1$',
    solution: '$d=7-13=-6$',
    answer: { id: 'a' },
  },
  {
    id: 'qz-3', stage: 'quiz', ord: 3, kind: 'choice', skill: 'asum', source: '§14 негізінде',
    prompt: '$a_1=2,\\; d=3$. Алғашқы 10 мүшесінің қосындысы $S_{10}$-ды табыңдар.',
    data: { options: choice([['a', '155'], ['b', '145'], ['c', '310'], ['d', '165']]) },
    hint: '$a_{10}=a_1+9d$, сосын $S_{10}=\\dfrac{a_1+a_{10}}{2}\\cdot10$',
    solution: '$a_{10}=2+27=29$; $S_{10}=\\dfrac{2+29}{2}\\cdot10=155$',
    answer: { id: 'a' },
  },
  {
    id: 'qz-4', stage: 'quiz', ord: 4, kind: 'choice', skill: 'bn', source: '№15.2(2), 132-бет',
    prompt: '$b_1=64,\\; q=\\tfrac14$. $b_5$-ті табыңдар.',
    data: { options: choice([['a', '1/4'], ['b', '1'], ['c', '4'], ['d', '1/16']]) },
    hint: '$b_5=b_1q^4$',
    solution: '$b_5=64\\cdot\\left(\\tfrac14\\right)^4=\\dfrac{64}{256}=\\tfrac14$',
    answer: { id: 'a' },
  },
  {
    id: 'qz-5', stage: 'quiz', ord: 5, kind: 'choice', skill: 'gsum', source: 'Авторлық есеп',
    prompt: '$b_1=2,\\; q=2,\\; n=4$. $S_4$-ті табыңдар.',
    data: { options: choice([['a', '30'], ['b', '16'], ['c', '32'], ['d', '14']]) },
    hint: '$2+4+8+16$ немесе $S_4=\\dfrac{2(2^4-1)}{2-1}$',
    solution: '$S_4=2+4+8+16=30$',
    answer: { id: 'a' },
  },
];

export const LIFE_STORY = {
  title: 'Мектеп ауласын көгалдандыру',
  text: 'Мектеп ауласына 6 қатар көшет отырғызу жоспарланды. Бірінші қатарда 3 көшет, әр келесі қатарда алдыңғысынан 2 көшет артық. Бір көшет 1000 теңге, бюджет — 50 000 теңге. Жұмысты екі топ атқарады.',
  rows: [3, 5, 7, 9, 11, 13],
  price: 1000,
  budget: 50000,
};

export const STRATEGY_STORY = {
  A: { title: 'Прогрессия қаласы — Шығыс аудан', text: 'Аудан көшесі 14 кварталдан тұрады. Бірінші кварталда 5 үй, әр келесі кварталда 3 үйден артық. Соңғы кварталдағы үй санын және барлық үй санын табыңдар.' },
  B: { title: 'Прогрессия қаласы — Батыс аудан', text: 'Аудан көшесі 14 кварталдан тұрады. Бірінші кварталда 7 үй, әр келесі кварталда 3 үйден артық. Соңғы кварталдағы үй санын және барлық үй санын табыңдар.' },
};

export const HOMEWORK = [
  {
    no: '№14.2(3), 122-бет',
    text: '$(a_n)$ — арифметикалық прогрессия: $a_1=-55,\\; d=8,\\; n=32$. $a_n$ мен $S_n$-ді табыңдар.',
    descriptor: ['n-ші мүшесінің формуласын қолданады', 'Соңғы мүшесін есептейді', 'Алғашқы n мүшесінің қосындысын табады'],
    solution: '$a_{32}=-55+31\\cdot8=193$; $S_{32}=\\dfrac{-55+193}{2}\\cdot32=69\\cdot32=2208$',
  },
  {
    no: '№16.1(3), 140-бет',
    text: '$(b_n)$ — геометриялық прогрессия: $b_1=3,\\; b_n=243,\\; q=3$. $n$ мен $S_n$-ді табыңдар.',
    descriptor: ['Мүшелер санын анықтайды', 'Геометриялық прогрессияның қосындысын есептейді'],
    solution: '$243=3\\cdot3^{n-1}\\Rightarrow 3^{n-1}=81=3^4,\\; n=5$; $S_5=\\dfrac{3(3^5-1)}{3-1}=363$',
  },
];

export const faults = [
  {
    id: 'engine-tappet', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'طقطقة معدنية سريعة', tech: 'Tappets / Poussoirs',
    acoustic_description: 'نقر معدني منتظم وسريع، غالبًا أوضح عند التشغيل البارد أو مع زيادة دورات المحرك.',
    likely_fault: 'قد يكون السبب نقص زيت المحرك أو تآكل التاكيهات/خلل في الصبابات. يلزم فحص مستوى الزيت ومصدر الصوت قبل شراء قطعة.', danger_level: 'caution',
    estimated_part_cost_min: 1000, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'مرجع قطعة محددة فقط: 1,000 دج لتاكيه لمحركات 1.4/1.6 HDi بحسب إعلان محلي؛ توجد عروض لمحركات أخرى بأسعار مختلفة. لا يشمل اليد العاملة ولا يعمم على سيارتك.',
    prices: [
      {label: 'تاكيه هيدروليكي 1.4/1.6 HDi', amount: 1000, unit: 'القطعة', condition: 'جديد بحسب وصف البائع', fitment: '1.4/1.6 HDi', date: '2026-09-03', url: 'https://www.ouedkniss.com/moteur-transmission-poussoir-14-16-hdi-rouiba-alger-algerie-d56618432'},
      {label: 'AJUSA 85003600 — تطبيقات متعددة', amount: 1100, unit: 'القطعة، شامل الضريبة', condition: 'جديد بحسب المتجر', fitment: 'تطبيقات مذكورة في صفحة المنتج؛ تحقق من رقم المحرك', date: 'تم التحقق 2026-12-21', url: 'https://dorigine.dz/poussoir-de-soupape/1849650-ajusa-85003600-poussoir-de-soupape.html'},
      {label: 'تاكيهات لمحرك 1.6 VTi', amount: 2000, unit: 'السعر المنشور للإعلان', condition: 'جديد بحسب وصف البائع', fitment: '1.6 VTi 115', date: '2026-09-03', url: 'https://www.ouedkniss.com/moteur-transmission-poussoirs-16-vti-115-pour-301citroen2077doblo-djendel-ain-defla-algerie-d55324045'}
    ],
    mechanic_script: 'أرجو فحص مستوى الزيت وضغطه ومصدر الطقطقة أولًا، ثم أعطني رقم التاكيه المناسب لرقم محرك سيارتي وسعر القطعة وأجرة اليد كلًّا على حدة.', keywords: ['طقطقة', 'تاكيهات', 'تكايات', 'صبابات', 'نقر', 'tappet', 'poussoir', 'claquement']
  },
  {
    id: 'engine-belt', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'صرير حاد عند التشغيل', tech: 'Courroie / Belt',
    acoustic_description: 'صفير أو صرير مرتفع يظهر عند تشغيل المحرك أو عند زيادة الحمل، وقد يخف بعد دقائق.',
    likely_fault: 'قد يكون السير مرتخيًا أو متآكلًا أو توجد مشكلة في إحدى البكرات. يحتاج فحص مسار السير قبل الاستبدال.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر محلي موثوق لسير مناسب أو أجرة تغيير السير. لا نستخدم أجرة سلسلة التوقيت بديلًا عن أجرة السير.', prices: [],
    mechanic_script: 'أرجو فحص السير والبكرات وتحديد أيّ سير متضرر برقم القطعة قبل تغييره، مع فصل ثمن القطعة عن أجرة التركيب.', keywords: ['صرير', 'سير', 'سير الدينامو', 'سير التوقيت', 'courroie', 'sifflement']
  },
  {
    id: 'engine-knock', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'خبط مكتوم أو قوي من المحرك', tech: 'Bielle / Coussinet de bielle',
    acoustic_description: 'طرق معدني أعمق وأبطأ من طقطقة التاكيهات، يزداد مع دعسة الوقود أو دوران المحرك.',
    likely_fault: 'قد يشير إلى تلف داخلي في المحرك مثل سبائك ذراع التوصيل أو الكرنك. لا تواصل القيادة إذا كان الصوت قويًا أو ظهر معه ضعف/لمبة زيت.', danger_level: 'stop',
    estimated_part_cost_min: 16250, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'مرجع محدود جدًا: 16,250 دج لزوج كوسينيت MAHLE لتطبيقات محددة، وليس طقم إصلاح محرك أو سعرًا مناسبًا لكل سيارة.',
    prices: [{label: 'MAHLE 001 PL 21831 000 — زوج', amount: 16250, unit: 'الزوج', condition: 'جديد بحسب صفحة المتجر', fitment: 'تطبيقات محددة Jeep/Mercedes؛ قد تحتاج بعض التطبيقات أربع قطع', date: 'تم التحقق 2026-12-21', url: 'https://dorigine.dz/coussinet-de-bielle/1314901-mahle-001-pl-21831-000-coussinet-de-bielle.html'}],
    mechanic_script: 'الصوت خبط داخلي محتمل؛ أرجو قياس ضغط الزيت وفحص السبائك قبل التشغيل، ثم تزويدي بتقرير ورقم القطعة وتكلفة الفك والتركيب منفصلة.', keywords: ['خبط', 'بساتم', 'كرنك', 'سبائك', 'بيال', 'bielle', 'coussinet', 'cognement']
  },
  {
    id: 'engine-air-leak', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'فحيح أو تسريب هواء', tech: 'Turbo / Durite d’air',
    acoustic_description: 'فحيح مستمر أو صفير هواء قرب المحرك، وقد يزداد مع التسارع أو يرافقه ضعف عزم.',
    likely_fault: 'قد يوجد تسرب في خرطوم سحب الهواء أو دائرة التيربو. اطلب اختبار تسريب بدل تبديل التيربو مباشرة.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر محلي صالح لخرطوم أو إصلاح تيربو؛ أُهمل إعلان خدمة بسعر رمزي 1 دج لأنه لا يثبت السعر الفعلي.', prices: [],
    mechanic_script: 'أرجو إجراء اختبار تسريب لدائرة الهواء والتيربو وتحديد الخرطوم/الوصلة المتضررة قبل اقتراح تغيير التيربو كاملًا.', keywords: ['فحيح', 'هواء', 'تيربو', 'خرطوم', 'تسريب', 'turbo', 'durite', 'sifflement d air']
  },
  {
    id: 'engine-misfire', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'فرقعة في العادم أو تقطيع', tech: 'Ratés d’allumage / Bougies',
    acoustic_description: 'فرقعات متقطعة من جهة العادم أو اهتزاز/تقطيع عند التسارع.',
    likely_fault: 'قد ينتج عن بواجي أو ملف إشعال أو خليط وقود غير مضبوط. يلزم فحص كمبيوتر وإشعال قبل تبديل القطع.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يظهر سعر منشور للبواجي في الإعلان المتحقق، ولا توجد أجرة تشخيص/تركيب موثقة لهذا التطبيق.', prices: [],
    mechanic_script: 'أرجو فحص أخطاء الإشعال والبواجي والملفات أولًا، وإعطائي رقم القطعة المتوافق ونتيجة الفحص قبل استبدال مجموعة كاملة.', keywords: ['فرقعة', 'عادم', 'تقطيع', 'بواجي', 'اشعال', 'ratés', 'bougie', 'allumage']
  },
  {
    id: 'brake-squeal', category: 'brakes', categoryLabel: 'الفرامل', sound_name_ar: 'صفير حاد عند الكبح', tech: 'Plaquettes de frein',
    acoustic_description: 'صفير يظهر غالبًا عند ضغط دواسة الفرامل، وقد يقل بعد توقف السيارة.',
    likely_fault: 'قد تكون الفحمات مستهلكة أو تحتاج تنظيفًا/فحصًا. راقب ضعف الكبح أو اهتزاز الدواسة.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر موثوق للفحمات مع تحديد السيارة أو أجرة العمل. اطلب السعر برقم الهيكل/القطعة.', prices: [],
    mechanic_script: 'أرجو قياس سماكة الفحمات وفحص الأقراص، ثم تحديد القطعة المتوافقة وسعرها وأجرة التركيب منفصلين.', keywords: ['صفير', 'كبح', 'فرامل', 'فحمات', 'plaquettes', 'frein', 'sifflement']
  },
  {
    id: 'brake-grinding', category: 'brakes', categoryLabel: 'الفرامل', sound_name_ar: 'احتكاك حديد بحديد عند الكبح', tech: 'Disques / Plaquettes',
    acoustic_description: 'حك معدني خشن عند الفرملة، وقد يصاحبه ضعف في التوقف أو اهتزاز.',
    likely_fault: 'قد تكون الفحمات انتهت وتلامس الأقراص. هذا قد يقلل كفاءة الفرامل؛ أوقف السيارة في مكان آمن وافحصها قبل مواصلة القيادة.', danger_level: 'stop',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر سوقي متحقق للأقراص أو طقم فحمات وأقراص لهذا العطل؛ لا يوجد رقم تقديري موثق.', prices: [],
    mechanic_script: 'أرجو فحص سماكة الأقراص والفحمات وقياسها، وإخباري إن كان القرص قابلًا للاستخدام أو يحتاج تغييرًا مع عرض القطع المستبدلة.', keywords: ['حديد', 'احتكاك', 'حك', 'قرص', 'اقراص', 'فرامل', 'disque', 'grincement']
  },
  {
    id: 'cv-joint', category: 'suspension', categoryLabel: 'التعليق والعجلات', sound_name_ar: 'طقطقة عند الانعطاف الكامل', tech: 'Cardan / Joint homocinétique',
    acoustic_description: 'نقرات متتابعة قرب إحدى العجلات عند الانعطاف الحاد، خاصة أثناء الحركة.',
    likely_fault: 'قد يكون رأس الكاردان أو جلدة المفصل. لا تُغيّر العمود كاملًا قبل فحص الجلدة والمفصل.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر موثوق لرأس كاردان مطابق لموديل محدد أو أجرة العمل.', prices: [],
    mechanic_script: 'أرجو تحديد الجهة وفحص جلدة الكاردان ورأس المفصل، مع عرض سعر الرأس وحده ومقارنته بالعمود الكامل قبل الاستبدال.', keywords: ['انعطاف', 'دوران', 'كاردان', 'طقطقة', 'cardan', 'joint homocinetique', 'virage']
  },
  {
    id: 'wheel-bearing', category: 'suspension', categoryLabel: 'التعليق والعجلات', sound_name_ar: 'ونين أو طنين يزداد مع السرعة', tech: 'Roulement de roue',
    acoustic_description: 'همهمة/طنين دوري يعلو مع سرعة السيارة وقد يتغير عند تغيير اتجاه الانعطاف.',
    likely_fault: 'قد يكون رومان العجلة، لكن صوت الإطار أو أجزاء أخرى قد يشبهه. افحص العجلة قبل السفر أو السرعات العالية.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر لرومان عجلة ملائم لموديل محدد أو أجرة تركيب موثقة.', prices: [],
    mechanic_script: 'أرجو رفع السيارة وفحص خلوص رومان العجلتين الأماميتين/الخلفيتين قبل الطلب، وتحديد جهة العطل ورقم القطعة والأجرة.', keywords: ['ونين', 'طنين', 'سرعة', 'رومان', 'بلي', 'roulement', 'bourdonnement']
  },
  {
    id: 'suspension-knock', category: 'suspension', categoryLabel: 'التعليق والعجلات', sound_name_ar: 'دقدقة في المطبات', tech: 'Silent-bloc / Rotule / Amortisseur',
    acoustic_description: 'دق أو خبط خفيف عند اجتياز الحفر والمطبات، وقد يظهر في جهة واحدة.',
    likely_fault: 'قد يكون من الجلب أو المفاصل أو ممتص الصدمات. يجب تحديد الجزء والجهة لأن هذه القطع ليست بدائل عن بعضها.', danger_level: 'caution',
    estimated_part_cost_min: 1100, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'مرجعان لتطبيقين مختلفين: silent-bloc خلفي Peugeot 206 بسعر 1,100 دج (حالته غير مذكورة)، وطقم ممتصات أمامية جديد لطراز 4008/C4 Aircross بـ50,000 دج لقطعتين. لا يشكلان مدى عامًا.',
    prices: [
      {label: 'Silent-bloc خلفي FEBI لبيجو 206', amount: 1100, unit: 'قطعة واحدة', condition: 'الحالة غير مذكورة', fitment: 'Peugeot 206، رقم القطعة المنشور FEBI 18315 / Peugeot 513194', date: '2025-12-07', url: 'https://www.ouedkniss.com/silent-bloc-ar-206-alger-bab-ezzouar-algerie-pieces-detachees-d10909533?lang=fr'},
      {label: 'SACHS ممتصا صدمات أماميان', amount: 50000, unit: 'طقم قطعتين', condition: 'جديدان بحسب الإعلان', fitment: 'Peugeot 4008 / Citroën C4 Aircross', date: '2024-10-16', url: 'https://www.ouedkniss.com/store/5581/b-pieces-auto/annonce/11107898?lang=fr'}
    ],
    mechanic_script: 'أرجو فحص الجلب والمفاصل وممتص الصدمات وتحديد الجزء المتضرر برقم القطعة؛ لا أوافق على استبدال مجموعة كاملة قبل رؤية سبب الدقدقة.', keywords: ['دقدقة', 'مطبات', 'مطب', 'تعليق', 'ممتص', 'amortisseur', 'silent bloc', 'rotule']
  },
  {
    id: 'gear-syncro', category: 'transmission', categoryLabel: 'ناقل الحركة', sound_name_ar: 'قرقشة عند تغيير السرعة', tech: 'Synchroniseur / Synchro',
    acoustic_description: 'صوت طحن قصير أثناء إدخال غيار محدد، وقد يختفي عند تغيير أسلوب الضغط على القابض.',
    likely_fault: 'قد يكون تآكل مزامن الغيار أو مشكلة في القابض/زيت علبة السرعات. يحتاج فحصًا قبل فك العلبة.', danger_level: 'caution',
    estimated_part_cost_min: 1000, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'سعر مرجعي 1,000 دج لحلقة مزامن بديلة للغيارين 1/2 لسيارات DFM بحسب متجر محلي؛ لا يشمل أجرة الفك، ولا يعمم على سيارات أخرى.',
    prices: [{label: 'حلقة مزامن 1/2 DFM — بديل', amount: 1000, unit: 'القطعة', condition: 'Adaptable / بديلة', fitment: 'DFM DFM حسب المتجر', date: 'تم التحقق 2026-12-21', url: 'https://aminosautoparts.com/fr/produit/21885'}],
    mechanic_script: 'أرجو تحديد الغيار المتضرر وفحص القابض وزيت العلبة قبل فكها، وتزويدي برقم المزامن وسعر القطعة وأجرة الفك والتركيب.', keywords: ['قرقشة', 'غيار', 'سرعة', 'علبة', 'مزامن', 'synchro', 'synchroniseur', 'boite']
  },
  {
    id: 'clutch-bearing', category: 'transmission', categoryLabel: 'القابض', sound_name_ar: 'خشخشة تتغير عند ضغط دواسة القابض', tech: 'Butée d’embrayage',
    acoustic_description: 'خشخشة قرب علبة السرعات قد تتغير أو تختفي عند الضغط على دواسة الدبرياج.',
    likely_fault: 'قد تكون بُتّة القابض أو رومانًا آخر. يلزم اختبار الصوت أثناء ضغط/رفع الدواسة قبل تغيير الطقم كله.', danger_level: 'caution',
    estimated_part_cost_min: 750, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'سعر مرجعي 750 دج لبُتّة بديلة متوافقة مع تطبيقات محددة تشمل DFM/Hafei/Gonow/Chana؛ لا يشمل أجرة فك القابض ولا يعمم على كل السيارات.',
    prices: [{label: 'Butée d’embrayage DFSKPARTNER بديلة', amount: 750, unit: 'القطعة', condition: 'Adaptable / بديلة', fitment: 'DFM وHafei وGonow وChana حسب المتجر', date: 'تم التحقق 2026-12-21', url: 'https://aminosautoparts.com/fr/produit/22013'}],
    mechanic_script: 'أرجو فحص صوت البُتّة واختباره مع ضغط الدواسة قبل فك القابض، وتحديد توافق القطعة والأجرة منفصلين عن سعرها.', keywords: ['خشخشة', 'دبرياج', 'دواسة', 'قابض', 'رومان', 'butée', 'embrayage', 'clutch']
  },
  {
    id: 'starter-click', category: 'starting', categoryLabel: 'التشغيل', sound_name_ar: 'تك تك متكرر دون دوران المحرك', tech: 'Batterie / Démarreur',
    acoustic_description: 'نقرات كهربائية متكررة عند محاولة التشغيل، لكن المحرك لا يدور أو يدور ببطء.',
    likely_fault: 'قد تكون البطارية ضعيفة أو الأقطاب متآكلة أو الديمارور لا يعمل. ابدأ بقياس جهد البطارية وفحص التوصيلات.', danger_level: 'caution',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر بطارية/ديمارور مطابق لطراز محدد. يوجد جدول خدمة لإصلاح الديمارور 2,000–3,000 دج، لكنه لا يوضح شمول القطع ولا يمثل ثمن الاستبدال.',
    prices: [{label: 'خدمة إصلاح démarreur', min: 2000, max: 3000, unit: 'تعرفة الخدمة المنشورة', condition: 'لا يوضح المصدر شمول القطع', fitment: 'خدمة عامة؛ ليست سعر قطعة أو أجرة استبدال مؤكدة', date: 'تم التحقق 2026-12-21', url: 'https://bricoram.com/service/mecanique-auto'}],
    mechanic_script: 'أرجو قياس جهد البطارية وفحص الأقطاب والتوصيل والأرضي قبل الحكم على الديمارور، ثم فصل ثمن القطعة عن أجرة الإصلاح.', keywords: ['تك تك', 'تكتكة', 'بطارية', 'ديمارور', 'تشغيل', 'demarreur', 'batterie', 'starter']
  },
  {
    id: 'water-pump', category: 'cooling', categoryLabel: 'التبريد', sound_name_ar: 'غليان أو خربشة مع ارتفاع الحرارة', tech: 'Pompe à eau / Surchauffe',
    acoustic_description: 'صوت غليان أو خشونة قرب المحرك مع ارتفاع مؤشر الحرارة أو خروج بخار.',
    likely_fault: 'قد تكون مضخة الماء أو نقص سائل التبريد أو تسربًا آخر. عند ارتفاع الحرارة، توقف في مكان آمن وأطفئ المحرك؛ لا تفتح غطاء الرديتر وهو ساخن.', danger_level: 'stop',
    estimated_part_cost_min: null, estimated_part_cost_max: null, labor_cost_estimate: null,
    priceNote: 'لم يتوفر سعر مضخة ماء متوافقة مع طراز محدد أو أجرة تغيير منفصلة. لم نستخدم إعلانًا عامًا لا يوضح الموديل أو حالة القطعة.', prices: [],
    mechanic_script: 'أرجو اختبار ضغط منظومة التبريد وفحص المضخة والتسرب والثرموستات قبل استبدال المضخة، مع عرض رقم القطعة وأجرة اليد.', keywords: ['غليان', 'حرارة', 'مضخة ماء', 'تبريد', 'رديتر', 'pompe à eau', 'surchauffe', 'chauffe']
  }
];

export const dashboardWarnings = [
  {id: 'oil', label: 'ضغط الزيت', symbol: '◉', danger_level: 'stop', text: 'أوقف المحرك في مكان آمن عند ظهور لمبة الزيت الحمراء، ولا تواصل القيادة؛ اطلب المساعدة أو نقل السيارة.'},
  {id: 'temperature', label: 'حرارة المحرك', symbol: '♨', danger_level: 'stop', text: 'توقف بأمان وأطفئ المحرك. لا تفتح غطاء التبريد وهو ساخن؛ اطلب المساعدة أو نقل السيارة إلى ورشة.'},
  {id: 'brake', label: 'الفرامل', symbol: '(!)', danger_level: 'stop', text: 'إذا كانت لمبة الفرامل حمراء أو دواسة الفرامل ضعيفة، لا تواصل القيادة؛ توقف بأمان واطلب المساعدة.'},
  {id: 'engine', label: 'فحص المحرك', symbol: '▰', danger_level: 'caution', text: 'لمبة ثابتة: افحص قريبًا. إذا كانت تومض أو ترافقها رجفة شديدة، خفف السرعة وتوقف بأمان.'},
  {id: 'battery', label: 'البطارية / الشحن', symbol: '▣', danger_level: 'caution', text: 'قد يكون هناك خلل في الشحن. تجنب إطفاء السيارة في مكان قد يصعب فيه تشغيلها واذهب للفحص.'},
  {id: 'tire', label: 'ضغط الإطارات', symbol: '◉', danger_level: 'caution', text: 'افحص ضغط الإطارات وهي باردة وتحقق من عدم وجود تلف واضح.'}
];

export function normalizeText(value = '') {
  return String(value).toLowerCase().normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function matchFaults({description = '', category = 'all'} = {}) {
  const query = normalizeText(description);
  const tokens = new Set(query.split(' ').filter((word) => word.length > 1));
  const scored = faults.filter((fault) => category === 'all' || fault.category === category)
    .map((fault) => {
      const terms = [...fault.keywords, fault.sound_name_ar, fault.tech, fault.likely_fault].map(normalizeText).join(' ').split(' ');
      const score = terms.reduce((sum, term) => sum + (term.length > 1 && tokens.has(term) ? 1 : 0), 0);
      return {fault, score};
    }).sort((a, b) => b.score - a.score);
  return scored.filter((entry) => entry.score > 0).slice(0, 3).map((entry) => entry.fault);
}

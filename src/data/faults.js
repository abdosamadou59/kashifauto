// Public catalog only: detailed diagnosis, prices, source notes and mechanic guidance stay server-side.
export const faults = Object.freeze([
  { id: 'engine-tappet', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'طقطقة معدنية سريعة', tech: 'Tappets / Poussoirs', danger_level: 'caution' },
  { id: 'engine-belt', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'صرير حاد عند التشغيل', tech: 'Courroie / Belt', danger_level: 'caution' },
  { id: 'engine-knock', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'خبط مكتوم أو قوي من المحرك', tech: 'Bielle / Coussinet de bielle', danger_level: 'stop' },
  { id: 'engine-air-leak', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'فحيح أو تسريب هواء', tech: 'Turbo / Durite d’air', danger_level: 'caution' },
  { id: 'engine-misfire', category: 'engine', categoryLabel: 'المحرك', sound_name_ar: 'فرقعة في العادم أو تقطيع', tech: 'Ratés d’allumage / Bougies', danger_level: 'caution' },
  { id: 'brake-squeal', category: 'brakes', categoryLabel: 'الفرامل', sound_name_ar: 'صفير حاد عند الكبح', tech: 'Plaquettes de frein', danger_level: 'caution' },
  { id: 'brake-grinding', category: 'brakes', categoryLabel: 'الفرامل', sound_name_ar: 'احتكاك حديد بحديد عند الكبح', tech: 'Disques / Plaquettes', danger_level: 'stop' },
  { id: 'cv-joint', category: 'suspension', categoryLabel: 'التعليق والعجلات', sound_name_ar: 'طقطقة عند الانعطاف الكامل', tech: 'Cardan / Joint homocinétique', danger_level: 'caution' },
  { id: 'wheel-bearing', category: 'suspension', categoryLabel: 'التعليق والعجلات', sound_name_ar: 'ونين أو طنين يزداد مع السرعة', tech: 'Roulement de roue', danger_level: 'caution' },
  { id: 'suspension-knock', category: 'suspension', categoryLabel: 'التعليق والعجلات', sound_name_ar: 'دقدقة في المطبات', tech: 'Silent-bloc / Rotule / Amortisseur', danger_level: 'caution' },
  { id: 'gear-syncro', category: 'transmission', categoryLabel: 'ناقل الحركة', sound_name_ar: 'قرقشة عند تغيير السرعة', tech: 'Synchroniseur / Synchro', danger_level: 'caution' },
  { id: 'clutch-bearing', category: 'transmission', categoryLabel: 'القابض', sound_name_ar: 'خشخشة تتغير عند ضغط دواسة القابض', tech: 'Butée d’embrayage', danger_level: 'caution' },
  { id: 'starter-click', category: 'starting', categoryLabel: 'التشغيل', sound_name_ar: 'تك تك متكرر دون دوران المحرك', tech: 'Batterie / Démarreur', danger_level: 'caution' },
  { id: 'water-pump', category: 'cooling', categoryLabel: 'التبريد', sound_name_ar: 'غليان أو خربشة مع ارتفاع الحرارة', tech: 'Pompe à eau / Surchauffe', danger_level: 'stop' }
]);

export const dashboardWarnings = Object.freeze([
  { id: 'oil', label: 'ضغط الزيت', symbol: '◉', danger_level: 'stop', text: 'أوقف المحرك في مكان آمن عند ظهور لمبة الزيت الحمراء، ولا تواصل القيادة؛ اطلب المساعدة أو نقل السيارة.' },
  { id: 'temperature', label: 'حرارة المحرك', symbol: '♨', danger_level: 'stop', text: 'توقف بأمان وأطفئ المحرك. لا تفتح غطاء التبريد وهو ساخن؛ اطلب المساعدة أو نقل السيارة إلى ورشة.' },
  { id: 'brake', label: 'الفرامل', symbol: '(!)', danger_level: 'stop', text: 'إذا كانت لمبة الفرامل حمراء أو دواسة الفرامل ضعيفة، لا تواصل القيادة؛ توقف بأمان واطلب المساعدة.' },
  { id: 'engine', label: 'فحص المحرك', symbol: '▰', danger_level: 'caution', text: 'لمبة ثابتة: افحص قريبًا. إذا كانت تومض أو ترافقها رجفة شديدة، خفف السرعة وتوقف بأمان.' },
  { id: 'battery', label: 'البطارية / الشحن', symbol: '▣', danger_level: 'caution', text: 'قد يكون هناك خلل في الشحن. تجنب إطفاء السيارة في مكان قد يصعب فيه تشغيلها واذهب للفحص.' },
  { id: 'tire', label: 'ضغط الإطارات', symbol: '◉', danger_level: 'caution', text: 'افحص ضغط الإطارات وهي باردة وتحقق من عدم وجود تلف واضح.' }
]);

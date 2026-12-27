export interface QuickChipOption {
  id: string;
  ar: string;
  en: string;
}

export const QUICK_DUA_CHIPS: QuickChipOption[] = [
  {
    id: 'inna_lillah',
    ar: 'إنا لله وإنا إليه راجعون',
    en: 'Indeed we belong to Allah, and indeed to Him we shall return.',
  },
  {
    id: 'rahimahu_allah',
    ar: 'رحمه الله وأسكنه فسيح جناته',
    en: 'May Allah have mercy on them and grant them spacious Paradise.',
  },
  {
    id: 'allahumma_ighfir',
    ar: 'اللهم اغفر له وارحمه',
    en: 'O Allah, forgive them and have mercy upon them.',
  },
  {
    id: 'thabbit_inda_sual',
    ar: 'اللهم ثبته عند السؤال واجعل قبره روضة من رياض الجنة',
    en: 'O Allah, keep them steadfast at the questioning and make their grave a garden of Paradise.',
  },
];

export const INFO_SOURCE_CHIPS: QuickChipOption[] = [
  { id: 'family', ar: 'العائلة', en: 'Immediate Family' },
  { id: 'relative', ar: 'أحد الأقارب', en: 'Relative' },
  { id: 'neighbors', ar: 'الجيران', en: 'Neighbors' },
  { id: 'imam', ar: 'إمام المسجد', en: 'Mosque Imam' },
  { id: 'cemetery', ar: 'إدارة المقبرة', en: 'Cemetery Administration' },
];

export const REPORT_REASON_OPTIONS: QuickChipOption[] = [
  { id: 'fake', ar: 'إعلان غير صحيح / كاذب', en: 'Fake or inaccurate notice' },
  { id: 'duplicate', ar: 'إعلان مكرر لنفس المتوفى', en: 'Duplicate notice for same deceased' },
  { id: 'wrong_time', ar: 'توقيت أو مسجد خاطئ', en: 'Incorrect prayer time or mosque' },
  { id: 'inappropriate', ar: 'محتوى غير لائق أو مسيء', en: 'Inappropriate or disrespectful content' },
];

export const JANAZA_EDUCATION = {
  virtueAr:
    'صلاة الجنازة فرض كفاية، وفيها أجر عظيم للمصلي ورحمة وشفاعة للمتوفى، وهي من أعظم حقوق المسلم على أخيه المسلم.',
  virtueEn:
    'Salat al-Janaza (funeral prayer) is a communal obligation (Fard Kifayah) carrying immense reward for attendees and mercy and intercession for the deceased.',
  hadiths: [
    {
      id: 'qirat',
      textAr:
        'قال رسول الله ﷺ: «مَن شَهِدَ الجِنازَةَ حتّى يُصَلِّيَ، فله قِيراطٌ، ومَن شَهِدَ حتّى تُدْفَنَ كانَ له قِيراطانِ». قيلَ: وما القِيراطانِ؟ قالَ: «مِثْلُ الجَبَلَيْنِ العَظِيمَيْنِ».',
      sourceAr: 'متفق عليه (البخاري ومسلم)',
      textEn:
        'The Messenger of Allah ﷺ said: "Whoever attends the funeral until he offers the prayer will have one Qirat (of reward), and whoever attends until the burial is completed will have two Qirats." It was asked: "What are the two Qirats?" He said: "Like two huge mountains."',
      sourceEn: 'Sahih al-Bukhari & Sahih Muslim',
    },
    {
      id: 'forty',
      textAr:
        'قال رسول الله ﷺ: «ما مِن رَجُلٍ مُسْلِمٍ يَمُوتُ، فَيَقُومُ على جَنازَتِهِ أرْبَعُونَ رَجُلًا، لا يُشْرِكُونَ باللَّهِ شيئًا، إلّا شَفَّعَهُمُ اللَّهُ فِيهِ».',
      sourceAr: 'صحيح مسلم',
      textEn:
        'The Messenger of Allah ﷺ said: "If any Muslim dies and forty men who associate nothing with Allah stand for his funeral prayer, Allah will accept their intercession for him."',
      sourceEn: 'Sahih Muslim',
    },
  ],
  steps: [
    {
      number: 1,
      titleAr: 'التكبيرة الأولى: قراءة الفاتحة',
      titleEn: '1st Takbir: Recite Surah Al-Fatihah',
      bodyAr:
        'استقبل القبلة بنية صلاة الجنازة، كبّر «الله أكبر»، ثم اقرأ سورة الفاتحة سرًا بعد الاستعاذة والبسملة.',
      bodyEn:
        'Face the Qiblah with the intention of Salat al-Janaza, say "Allahu Akbar", and silently recite Surah Al-Fatihah.',
    },
    {
      number: 2,
      titleAr: 'التكبيرة الثانية: الصلاة الإبراهيمية',
      titleEn: '2nd Takbir: Salawat on the Prophet ﷺ',
      bodyAr: 'كبّر الثانية، ثم صلِّ على النبي ﷺ بالصلاة الإبراهيمية كما في التشهد.',
      bodyEn: 'Say "Allahu Akbar", then recite the Abrahamic Salawat upon Prophet Muhammad ﷺ.',
      duaAr:
        'اللهم صلِّ على محمد وعلى آل محمد كما صليت على إبراهيم وعلى آل إبراهيم إنك حميد مجيد، وبارك على محمد وعلى آل محمد كما باركت على إبراهيم وعلى آل إبراهيم إنك حميد مجيد.',
      duaEn:
        'O Allah, send prayers upon Muhammad and the family of Muhammad as You sent prayers upon Ibrahim and the family of Ibrahim; indeed You are Praiseworthy and Glorious.',
    },
    {
      number: 3,
      titleAr: 'التكبيرة الثالثة: الدعاء للمتوفى',
      titleEn: '3rd Takbir: Sincere Dua for the Deceased',
      bodyAr: 'كبّر الثالثة، ثم ادعُ للمتوفى بإخلاص بالمغفرة والرحمة والثبات.',
      bodyEn: 'Say "Allahu Akbar", then supplicate sincerely for forgiveness and mercy for the deceased.',
      duaAr:
        'اللهم اغفر له وارحمه وعافه واعفُ عنه، وأكرم نزله ووسع مدخله، واغسله بالماء والثلج والبرد، ونقِّه من الخطايا كما ينقى الثوب الأبيض من الدنس.',
      duaEn:
        'O Allah, forgive them and have mercy on them, grant them safety and pardon them, honor their resting place and widen their entrance.',
    },
    {
      number: 4,
      titleAr: 'التكبيرة الرابعة: الدعاء ثم التسليم',
      titleEn: '4th Takbir: Brief Dua & Taslim',
      bodyAr:
        'كبّر الرابعة، ثم ادعُ لنفسك وللمسلمين بدعاء موجز، ثم سلِّم عن يمينك (أو عن يمينك وشمالك): «السلام عليكم ورحمة الله».',
      bodyEn:
        'Say "Allahu Akbar", make a brief supplication for all Muslims, then conclude with Taslim ("As-salamu alaykum wa rahmatullah").',
      duaAr: 'اللهم لا تحرمنا أجره ولا تفتنا بعده واغفر لنا وله.',
      duaEn: 'O Allah, do not deprive us of their reward, do not test us after them, and forgive us and them.',
    },
  ],
};

export type DhikrCategory = 'Morning' | 'Evening' | 'After prayer' | 'Any time';

export type Dhikr = {
  id: string;
  category: DhikrCategory;
  title: string;
  arabic?: string;
  transliteration?: string;
  meaning?: string;
  target: number;
  source?: string;
  url?: string;
};

// A small, sourced starter collection. The post-prayer 33/33/34 count follows
// Sunan an-Nasa'i 1349; users can continue beyond the suggested target.
export const adhkar: Dhikr[] = [
  {
    id: 'morning-ikhlas', category: 'Morning', title: 'Surah Al-Ikhlas',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    transliteration: 'Qul huwa Allahu ahad. Allahu-s-samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.',
    meaning: 'Say: He is Allah, the One; Allah, the Eternal Refuge. He neither begets nor is born, and there is none comparable to Him.', target: 3,
    source: 'Sunan Abi Dawud 5082', url: 'https://sunnah.com/abudawud:5082',
  },
  {
    id: 'morning-falaq', category: 'Morning', title: 'Surah Al-Falaq',
    arabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    transliteration: 'Qul a‘udhu bi-rabbi-l-falaq. Min sharri ma khalaq. Wa min sharri ghasiqin idha waqab. Wa min sharri-n-naffathati fi-l-‘uqad. Wa min sharri hasidin idha hasad.',
    meaning: 'A prayer seeking Allah’s protection, the Lord of daybreak, from harm.', target: 3,
    source: 'Sunan Abi Dawud 5082 · Quran 113', url: 'https://sunnah.com/abudawud:5082',
  },
  {
    id: 'morning-nas', category: 'Morning', title: 'Surah An-Nas',
    arabic: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration: 'Qul a‘udhu bi-rabbi-n-nas. Maliki-n-nas. Ilahi-n-nas. Min sharri-l-waswasi-l-khannas. Alladhi yuwaswisu fi suduri-n-nas. Mina-l-jinnati wa-n-nas.',
    meaning: 'A prayer seeking Allah’s protection, the Lord and King of humanity, from whispering harm.', target: 3,
    source: 'Sunan Abi Dawud 5082 · Quran 114', url: 'https://sunnah.com/abudawud:5082',
  },
  {
    id: 'evening-ikhlas', category: 'Evening', title: 'Surah Al-Ikhlas',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    transliteration: 'Qul huwa Allahu ahad. Allahu-s-samad. Lam yalid wa lam yulad. Wa lam yakun lahu kufuwan ahad.',
    meaning: 'Say: He is Allah, the One; Allah, the Eternal Refuge. He neither begets nor is born, and there is none comparable to Him.', target: 3,
    source: 'Sunan Abi Dawud 5082', url: 'https://sunnah.com/abudawud:5082',
  },
  {
    id: 'evening-falaq', category: 'Evening', title: 'Surah Al-Falaq',
    arabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    transliteration: 'Qul a‘udhu bi-rabbi-l-falaq. Min sharri ma khalaq. Wa min sharri ghasiqin idha waqab. Wa min sharri-n-naffathati fi-l-‘uqad. Wa min sharri hasidin idha hasad.',
    meaning: 'A prayer seeking Allah’s protection, the Lord of daybreak, from harm.', target: 3,
    source: 'Sunan Abi Dawud 5082 · Quran 113', url: 'https://sunnah.com/abudawud:5082',
  },
  {
    id: 'evening-nas', category: 'Evening', title: 'Surah An-Nas',
    arabic: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration: 'Qul a‘udhu bi-rabbi-n-nas. Maliki-n-nas. Ilahi-n-nas. Min sharri-l-waswasi-l-khannas. Alladhi yuwaswisu fi suduri-n-nas. Mina-l-jinnati wa-n-nas.',
    meaning: 'A prayer seeking Allah’s protection, the Lord and King of humanity, from whispering harm.', target: 3,
    source: 'Sunan Abi Dawud 5082 · Quran 114', url: 'https://sunnah.com/abudawud:5082',
  },
  {
    id: 'subhanallah', category: 'After prayer', title: 'SubhanAllah',
    arabic: 'سُبْحَانَ اللَّهِ', transliteration: 'SubhanAllah',
    meaning: 'Glory be to Allah.', target: 33,
    source: 'Sunan an-Nasa’i 1349', url: 'https://sunnah.com/nasai:1349',
  },
  {
    id: 'alhamdulillah', category: 'After prayer', title: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ', transliteration: 'Alhamdulillah',
    meaning: 'All praise is for Allah.', target: 33,
    source: 'Sunan an-Nasa’i 1349', url: 'https://sunnah.com/nasai:1349',
  },
  {
    id: 'allahu-akbar', category: 'After prayer', title: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu Akbar',
    meaning: 'Allah is the Greatest.', target: 34,
    source: 'Sunan an-Nasa’i 1349', url: 'https://sunnah.com/nasai:1349',
  },
  {
    id: 'free-tasbih', category: 'Any time', title: 'Open Tasbih',
    target: 100,
  },
  {
    id: 'astaghfirullah', category: 'Any time', title: 'Astaghfirullah',
    arabic: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah',
    meaning: 'I ask Allah for forgiveness.', target: 100,
    source: 'Sahih Muslim 2702b', url: 'https://sunnah.com/muslim:2702b',
  },
  {
    id: 'la-ilaha-illa-allah', category: 'Any time', title: 'Tahlil',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ', transliteration: 'La ilaha illa Allah',
    meaning: 'There is no deity worthy of worship except Allah.', target: 100,
    source: 'Quran 33:41 · remember Allah often', url: 'https://quran.com/33/41',
  },
];

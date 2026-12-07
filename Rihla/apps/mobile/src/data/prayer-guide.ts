export type PrayerStep = {
  title: string;
  description: string;
  arabic?: string;
  transliteration?: string;
  meaning?: string;
  detail?: string;
  source: { label: string; url: string };
  action?: 'qibla' | 'fatihah';
};

// An introductory two-unit practice. This does not replace learning with a teacher.
export const prayerSteps: PrayerStep[] = [
  {
    title: 'Prepare',
    description: 'Check that the prayer time has begun. Make wudu, find a clean place and face the qibla. Form the intention in your heart for the prayer.',
    detail: 'If standing or a movement is difficult for you, seek guidance about praying according to your ability.',
    source: { label: 'Sahih al-Bukhari 757 · Preparing and praying', url: 'https://sunnah.com/bukhari:757' }, action: 'qibla',
  },
  {
    title: 'Begin standing',
    description: 'Stand if you are able. Begin the prayer by saying the opening takbir.',
    arabic: 'اللَّهُ أَكْبَرُ', transliteration: 'Allahu akbar', meaning: 'Allah is the Greatest.',
    source: { label: 'Sahih al-Bukhari 757 · Beginning prayer', url: 'https://sunnah.com/bukhari:757' },
  },
  {
    title: 'Recite Al-Fatihah',
    description: 'While standing, recite the opening chapter of the Quran. You can open it in Rihla to read, listen and learn it gradually.',
    detail: 'A teacher can help you learn the recitation and guide you while you are learning.',
    source: { label: 'Quran 1 · Al-Fatihah', url: 'https://quran.com/1' }, action: 'fatihah',
  },
  {
    title: 'Bow · ruku',
    description: 'Say Allahu akbar and bow, placing your hands on your knees. Pause in the position. One remembrance reported for this position is:',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ', transliteration: 'Subhana rabbiyal-‘azim', meaning: 'Glory be to my Lord, the Magnificent.',
    source: { label: 'Jami‘ at-Tirmidhi 262 · Remembrance in bowing', url: 'https://sunnah.com/tirmidhi:262' },
  },
  {
    title: 'Rise to standing',
    description: 'Rise from the bow and stand upright. One reported remembrance is shown below. Take a moment to settle before moving on.',
    arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ، رَبَّنَا وَلَكَ الْحَمْدُ',
    transliteration: 'Sami‘a Allahu liman hamidah, rabbana wa lakal-hamd',
    meaning: 'Allah hears those who praise Him. Our Lord, to You belongs all praise.',
    source: { label: 'Sahih al-Bukhari 795 · Rising after bowing', url: 'https://sunnah.com/bukhari:795' },
  },
  {
    title: 'First prostration · sujud',
    description: 'Say Allahu akbar and prostrate, placing your forehead and nose, hands, knees and toes on the ground as you are able. Pause. One remembrance reported for this position is:',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى', transliteration: 'Subhana rabbiyal-a‘la', meaning: 'Glory be to my Lord, the Most High.',
    source: { label: 'Jami‘ at-Tirmidhi 262 · Remembrance in prostration', url: 'https://sunnah.com/tirmidhi:262' },
  },
  {
    title: 'Sit, then prostrate again',
    description: 'Say Allahu akbar and sit briefly. Say Allahu akbar again and make a second prostration. This completes the first unit (rak‘ah).',
    source: { label: 'Sahih al-Bukhari 757 · Sitting and prostrating', url: 'https://sunnah.com/bukhari:757' },
  },
  {
    title: 'The second unit',
    description: 'Rise to stand for the second unit. Recite Al-Fatihah, bow, rise, and make two prostrations with a sitting between them, as you did in the first unit.',
    detail: 'The five daily prayers have different numbers of units. This practice shows the shape of a two-unit prayer.',
    source: { label: 'Sahih al-Bukhari 757 · Repeating the movements', url: 'https://sunnah.com/bukhari:757' },
  },
  {
    title: 'The final sitting',
    description: 'After the second prostration, sit for the tashahhud. Follow the source to learn its words in Arabic and their meaning. You can learn it gradually with a teacher.',
    detail: 'Additional blessings and supplications may be recited in the final sitting; details differ between traditions.',
    source: { label: 'Sahih al-Bukhari 831 · The tashahhud', url: 'https://sunnah.com/bukhari:831' },
  },
  {
    title: 'Complete the prayer',
    description: 'End with the salam, turning to the right and then to the left.',
    arabic: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ', transliteration: 'As-salamu ‘alaykum wa rahmatullah', meaning: 'Peace and the mercy of Allah be upon you.',
    source: { label: 'Sunan Abi Dawud 996 · The salam', url: 'https://sunnah.com/abudawud:996' },
  },
];

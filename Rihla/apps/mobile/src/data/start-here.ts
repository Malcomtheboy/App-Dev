export type StartTopic = {
  id: 'belief' | 'prophets' | 'wudu' | 'prayer' | 'fatihah';
  title: string;
  subtitle: string;
  icon: 'sparkles-outline' | 'people-outline' | 'water-outline' | 'time-outline' | 'book-outline';
  introduction: string;
  steps: string[];
  note?: string;
  sources: { label: string; url: string }[];
};

// Short introductions, with source links so readers can explore further.
export const startTopics: StartTopic[] = [
  {
    id: 'belief', title: 'Foundations of faith', subtitle: 'A gentle place to begin', icon: 'sparkles-outline',
    introduction: 'Islam begins with the worship of Allah alone and belief that Muhammad is His messenger. You can learn one step at a time.',
    steps: [
      'The shahadah is the testimony that none has the right to be worshipped except Allah, and that Muhammad is the messenger of Allah.',
      'The five pillars include the testimony of faith, prayer, zakat, fasting Ramadan, and pilgrimage for those able to make the journey.',
      'Bring your questions to someone you trust in your local Muslim community, or use the Guide to explore the sources.',
    ],
    sources: [{ label: 'Sahih al-Bukhari 8 · The five pillars', url: 'https://sunnah.com/bukhari:8' }],
  },
  {
    id: 'prophets', title: 'The Prophets', subtitle: 'A story of guidance', icon: 'people-outline',
    introduction: 'Allah sent prophets to guide humanity. Discover their shared message and begin to know some of their stories, one step at a time.',
    steps: [],
    sources: [],
  },
  {
    id: 'wudu', title: 'Preparing with wudu', subtitle: 'A simple step-by-step introduction', icon: 'water-outline',
    introduction: 'Wudu is a form of purification before prayer. Begin with the intention in your heart and use clean water.',
    steps: [
      'Wash your hands, then rinse your mouth and nose.',
      'Wash your face, then wash both arms up to and including the elbows.',
      'Wipe your head with wet hands.',
      'Wash both feet up to and including the ankles.',
    ],
    note: 'This is an introduction. Details can differ between schools of thought; a trusted teacher can help with your circumstances.',
    sources: [
      { label: "Quran 5:6 · Purification for prayer", url: 'https://quran.com/5/6' },
      { label: 'Sahih al-Bukhari 159 · An example of wudu', url: 'https://sunnah.com/bukhari:159' },
    ],
  },
  {
    id: 'prayer', title: 'Beginning to pray', subtitle: 'The basic movements of salah', icon: 'time-outline',
    introduction: 'Salah is the daily prayer. This overview introduces the movements of a prayer unit (rak‘ah); learn the recitations gradually with a trusted teacher.',
    steps: [
      'Prepare with wudu, find a clean place and face the qibla. Form the intention for the prayer.',
      'Begin standing if able, say Allahu akbar, and recite Al-Fatihah.',
      'Bow (ruku), then rise to stand again.',
      'Prostrate (sujud), sit briefly, then prostrate a second time. This completes one unit.',
      'Continue with the required units. In the final sitting, recite the tashahhud and end with the salam.',
    ],
    note: 'Prayer times, the number of units and details of recitation vary by prayer. This short overview is not a complete guide; ask a knowledgeable teacher for support.',
    sources: [
      { label: 'Sahih al-Bukhari 757 · The movements of prayer', url: 'https://sunnah.com/bukhari:757' },
      { label: 'Sahih Muslim 395a · Reciting Al-Fatihah', url: 'https://sunnah.com/muslim:395a' },
    ],
  },
  {
    id: 'fatihah', title: 'Al-Fatihah', subtitle: 'Read, listen and reflect', icon: 'book-outline',
    introduction: 'Al-Fatihah means the Opening. These seven verses begin the Quran and hold a special place in the daily prayer. Let’s explore their meaning together.',
    steps: [
      'Al-Fatihah is the first chapter of the Quran. Muslims recite it in their daily prayers, returning to its words throughout the day.',
      'The chapter begins by praising Allah, Lord of all worlds, and remembering His mercy and the Day of Judgment.',
      'We turn to Allah alone in worship and ask Him for help. These words express our reliance on Him.',
      'The chapter ends with a prayer for guidance: we ask Allah to guide us along the straight path, the path of those He has blessed.',
      'Learning takes time. Open Al-Fatihah in Rihla to read the verses, follow their translation and listen. Begin with a small part and return whenever you are ready.',
    ],
    sources: [{ label: 'Quran 1 · Al-Fatihah', url: 'https://quran.com/1' }],
  },
];

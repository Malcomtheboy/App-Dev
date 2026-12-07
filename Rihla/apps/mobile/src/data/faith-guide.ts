export type FaithStep = {
  title: string;
  subtitle: string;
  body: string;
  explanation: { term: string; text: string };
  source: { label: string; url: string };
  arabic?: string;
  transliteration?: string;
  meaning?: string;
};

// Introductory material, to be reviewed by a qualified teacher before release.
export const faithSteps: FaithStep[] = [
  {
    title: 'Who is Allah?', subtitle: 'The beginning of the journey',
    body: 'Allah is the Arabic name for God. In Islam, Allah is the One who created everything and sustains all creation. He knows us, hears us, and is never in need of anything.',
    explanation: { term: 'Allah', text: 'Allah is the Arabic name for God. Muslims worship Allah alone; Arabic-speaking Christians and Jews also use the word Allah for God.' },
    source: { label: 'Quran 2:255 · Allah, the Sustainer', url: 'https://quran.com/2/255' },
  },
  {
    title: 'Allah is One', subtitle: 'Understanding tawhid',
    body: 'Allah is One, without equal or partner. Tawhid means recognizing His oneness and directing worship to Him alone. We can turn to Him in prayer, gratitude and hope.',
    explanation: { term: 'Tawhid', text: 'Tawhid means affirming the oneness of Allah and worshipping Him alone.' },
    source: { label: 'Quran 112 · The oneness of Allah', url: 'https://quran.com/112' },
  },
  {
    title: 'The shahadah', subtitle: 'The testimony of faith',
    body: 'The shahadah is the testimony that none has the right to be worshipped except Allah, and that Muhammad is the messenger of Allah. Take your time to learn its meaning and pronunciation.',
    arabic: 'أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ',
    transliteration: 'Ashhadu an la ilaha illallah, wa ashhadu anna Muhammadan rasulullah.',
    meaning: 'I testify that none has the right to be worshipped except Allah, and I testify that Muhammad is the messenger of Allah.',
    explanation: { term: 'Shahadah', text: 'Shahadah means testimony. It expresses faith in Allah alone and in Muhammad as His messenger.' },
    source: { label: 'Sahih al-Bukhari 8 · The testimony and pillars', url: 'https://sunnah.com/bukhari:8' },
  },
  {
    title: 'What Muslims believe', subtitle: 'The foundations of iman',
    body: 'Muslims believe in Allah, His angels, His revealed books, His messengers, the Last Day, and divine decree. These are often called the six articles of faith.',
    explanation: { term: 'Iman', text: 'Iman means faith. These foundations are described in the hadith known as the hadith of Jibril.' },
    source: { label: 'Sahih Muslim 8a · Faith', url: 'https://sunnah.com/muslim:8a' },
  },
  {
    title: 'Faith in practice', subtitle: 'The five pillars of Islam',
    body: 'The five pillars are the shahadah, the five daily prayers, zakat, fasting Ramadan, and pilgrimage to Makkah for those who are able. You do not have to learn everything at once.',
    explanation: { term: 'The five pillars', text: 'The pillars are foundational acts of Islam. Their details and individual circumstances can be learned gradually with a trusted teacher.' },
    source: { label: 'Sahih al-Bukhari 8 · The five pillars', url: 'https://sunnah.com/bukhari:8' },
  },
];

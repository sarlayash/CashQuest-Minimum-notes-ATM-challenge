import type { VoiceLanguage } from './introScript';

export interface JourneyScene {
  id: number;
  titleEn: string;
  titleHi: string;
  en: string;
  hi: string;
  tip: string;
}

export const JOURNEY_SCENES: JourneyScene[] = [
  {
    id: 0,
    titleEn: '1. Arrive & Check Surroundings',
    titleHi: '1. पहुँचें और आसपास जाँच करें',
    en: 'Aarav arrives at a well-lit bank ATM and quickly checks the card slot and keypad for any loose attachments.',
    hi: 'आरव एक रोशन बैंक ATM पर पहुँचता है और कार्ड स्लॉट तथा कीपैड पर किसी भी ढीली या संदिग्ध वस्तु की जाँच करता है।',
    tip: 'Always pick well-lit ATMs and avoid booths where strangers crowd behind you.',
  },
  {
    id: 1,
    titleEn: '2. Insert Debit Card',
    titleHi: '2. डेबिट कार्ड डालें',
    en: 'He inserts his EMV chip debit card smoothly into the glowing green slot while keeping his bag secure.',
    hi: 'वह अपना EMV चिप डेबिट कार्ड चमकते हुए हरे स्लॉट में डालता है और अपने बैग का ध्यान रखता है।',
    tip: 'Never force a card if the slot feels blocked or unusually tight.',
  },
  {
    id: 2,
    titleEn: '3. Shield Keypad & Enter PIN',
    titleHi: '3. कीपैड ढककर PIN दर्ज करें',
    en: 'Aarav covers the keypad with his free hand before entering his four-digit secret PIN so no camera or bystander can see it.',
    hi: 'आरव अपना चार अंकों का गुप्त PIN दर्ज करने से पहले दूसरे हाथ से कीपैड ढक लेता है ताकि कोई कैमरा या व्यक्ति देख न सके।',
    tip: 'Masking the keypad stops both overhead pinhole cameras and shoulder surfing.',
  },
  {
    id: 3,
    titleEn: '4. Choose Account & Withdrawal Amount',
    titleHi: '4. खाता और राशि चुनें',
    en: 'On the ATM screen, he chooses Savings Account and enters two thousand seven hundred and fifty-three rupees for withdrawal.',
    hi: 'ATM स्क्रीन पर वह सेविंग्स अकाउंट चुनता है और दो हज़ार सात सौ तिरेपन रुपये की निकासी राशि दर्ज करता है।',
    tip: 'Double-check the digits on screen before pressing Confirm.',
  },
  {
    id: 4,
    titleEn: '5. Greedy Vault Cassette Processing',
    titleHi: '5. ग्रीडी वॉल्ट कैसेट प्रोसेसिंग',
    en: 'Inside the ATM vault, the greedy engine selects the fewest notes possible: one 2000, one 500, one 200, one 50, one 2, and one 1 note.',
    hi: 'ATM वॉल्ट के अंदर ग्रीडी इंजन सबसे कम नोट चुनता है: एक 2000, एक 500, एक 200, एक 50, एक 2 और एक 1 का नोट।',
    tip: 'Total dispensed = 6 optimal notes using descending integer division & modulo.',
  },
  {
    id: 5,
    titleEn: '6. Cash Dispensing & Shutter Opens',
    titleHi: '6. नकद निकासी और शटर खुलना',
    en: 'The dispenser shutter slides open with a crisp mechanical sound, and the fresh stack of currency notes glides out into the tray.',
    hi: 'मशीनी आवाज़ के साथ डिस्पेंसर शटर खुलता है और नोटों की गड्डी धीरे से बाहर ट्रे में आ जाती है।',
    tip: 'Count cash discreetly right at the tray and avoid waving money openly.',
  },
  {
    id: 6,
    titleEn: '7. Take Card, Cash & Wait for Reset',
    titleHi: '7. कार्ड, नकद लें और रीसेट का इंतज़ार करें',
    en: 'Aarav collects his card, cash, and SMS receipt, then waits until the Welcome screen returns before stepping away safely.',
    hi: 'आरव अपना कार्ड, नकद और रसीद लेता है, और सुरक्षित जाने से पहले स्क्रीन पर Welcome संदेश आने का इंतज़ार करता है।',
    tip: 'Never leave until your card is back in hand and the ATM resets.',
  },
];

export type AudioLang = 'en' | 'hi';

export function getIntroVoiceoverUrl(chapterIndex: number, lang: AudioLang): string {
  const padded = String(chapterIndex).padStart(2, '0');
  return `./audio/voiceovers/intro-${padded}-${lang}.mp3`;
}

export function getJourneyVoiceoverUrl(sceneIndex: number, lang: AudioLang): string {
  const padded = String(sceneIndex).padStart(2, '0');
  return `./audio/voiceovers/journey-${padded}-${lang}.mp3`;
}

export function getLangPairOrder(mode: VoiceLanguage): AudioLang[] {
  if (mode === 'en') return ['en'];
  if (mode === 'hi') return ['hi'];
  return ['en', 'hi'];
}

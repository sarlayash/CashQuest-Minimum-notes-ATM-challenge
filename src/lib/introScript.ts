export type VoiceLanguage = 'en' | 'hi' | 'both';

export interface NarrationPair {
  en: string;
  hi: string;
}

export interface IntroChapter {
  id: number;
  titleEn: string;
  titleHi: string;
  segments: NarrationPair[];
  narrationEn: string;
  narrationHi: string;
  durationSingleSec: number;
  durationBothSec: number;
  keyPoint: string;
}

function makeChapter(
  id: number,
  titleEn: string,
  titleHi: string,
  segments: NarrationPair[],
  keyPoint: string,
): IntroChapter {
  const narrationEn = segments.map((s) => s.en).join(' ');
  const narrationHi = segments.map((s) => s.hi).join(' ');
  // Generous reading/speaking estimates (~2.3 words/sec + sentence pauses)
  const enWords = narrationEn.split(/\s+/).length;
  const hiWords = narrationHi.split(/\s+/).length;
  const durationSingleSec = Math.max(18, Math.ceil(Math.max(enWords, hiWords) / 2.2) + 4);
  const durationBothSec = Math.max(30, Math.ceil((enWords + hiWords) / 2.1) + segments.length * 2 + 4);

  return {
    id,
    titleEn,
    titleHi,
    segments,
    narrationEn,
    narrationHi,
    durationSingleSec,
    durationBothSec,
    keyPoint,
  };
}

export const INTRO_CHAPTERS: IntroChapter[] = [
  makeChapter(
    0,
    'Welcome to CashQuest',
    'CashQuest में आपका स्वागत है',
    [
      {
        en: 'Welcome to CashQuest, powered by Kapil.',
        hi: 'कपिल द्वारा संचालित CashQuest में आपका स्वागत है।',
      },
      {
        en: 'This interactive challenge turns the minimum-notes ATM problem into a fast, competitive game for both web and mobile.',
        hi: 'यह इंटरैक्टिव चैलेंज न्यूनतम नोट ATM समस्या को वेब और मोबाइल दोनों पर खेलने योग्य एक तेज़ और रोचक गेम बनाता है।',
      },
    ],
    '10 denominations · Web & Mobile · Live Multiplayer',
  ),
  makeChapter(
    1,
    'How to Enroll & Sign In',
    'नामांकन और साइन-इन कैसे करें',
    [
      {
        en: 'To enroll, click Sign In at the top right corner and continue with Google.',
        hi: 'नामांकन के लिए ऊपर दाईं ओर Sign In बटन पर क्लिक करें और अपने Google अकाउंट से जुड़ें।',
      },
      {
        en: 'You can play immediately as a guest, and signing in saves your XP, scores, global rank, and match history across devices.',
        hi: 'आप गेस्ट के रूप में तुरंत खेल सकते हैं, और साइन इन करने से आपका XP, स्कोर और ग्लोबल रैंक सभी डिवाइस पर सुरक्षित रहता है।',
      },
    ],
    'Instant guest access · One-click Google enrollment',
  ),
  makeChapter(
    2,
    'The Minimum-Notes ATM Problem',
    'न्यूनतम नोट ATM समस्या',
    [
      {
        en: 'Your mission is to match any withdrawal amount from 1 to 1,000,000 using the fewest possible currency notes.',
        hi: 'आपका लक्ष्य 1 से 10,00,000 तक की किसी भी राशि को सबसे कम नोटों में पूरा करना है।',
      },
      {
        en: 'Available denominations run from 2000 down to 1, while zero or negative amounts trigger a validation error.',
        hi: 'उपलब्ध नोट 2000 से 1 तक हैं, और शून्य या नकारात्मक राशि देने पर सिस्टम त्रुटि संदेश दिखाता है।',
      },
    ],
    '[2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]',
  ),
  makeChapter(
    3,
    'How the Greedy Strategy Works',
    'ग्रीडी एल्गोरिथ्म कैसे काम करता है',
    [
      {
        en: 'Always choose the largest denomination that fits inside the remaining balance.',
        hi: 'हमेशा शेष राशि में फिट होने वाले सबसे बड़े नोट को पहले चुनें।',
      },
      {
        en: 'For 2753, take one 2000, one 500, one 200, one 50, one 2, and one 1 note to reach the exact total in only 6 notes.',
        hi: 'उदाहरण के लिए 2753 के लिए एक 2000, एक 500, एक 200, एक 50, एक 2 और एक 1 का नोट लें, जो केवल 6 नोटों में पूरा हो जाता है।',
      },
    ],
    '2753 = 2000 + 500 + 200 + 50 + 2 + 1 (6 notes)',
  ),
  makeChapter(
    4,
    'Playing Solo Sprint & Streak',
    'सोलो स्प्रिंट और स्ट्रीक मोड खेलना',
    [
      {
        en: 'Open Solo Play and pick 60-second Sprint or Optimal Streak across three difficulty tiers.',
        hi: 'Solo Play खोलें और तीन कठिनाई स्तरों में से 60 सेकंड Sprint या Optimal Streak चुनें।',
      },
      {
        en: 'Tap note cards or press keys 1 through 0, then hit Enter to dispense cash and toggle Hints whenever practicing.',
        hi: 'नोट कार्ड पर टैप करें या कीबोर्ड के 1 से 0 बटन दबाएं, फिर Enter दबाकर राशि निकालें और अभ्यास के लिए Hint चालू करें।',
      },
    ],
    'Keys 1–0 · Backspace Undo · Enter Dispense',
  ),
  makeChapter(
    5,
    'Live 1v1 Duels & Co-op Relay',
    'लाइव 1v1 डुएल और को-ऑप रिले',
    [
      {
        en: 'In Multiplayer, create a live room for a 1v1 Speed Duel or a 2 to 4 player Co-op Relay.',
        hi: 'Multiplayer में 1v1 Speed Duel या 2 से 4 खिलाड़ियों वाला Co-op Relay रूम बनाएं।',
      },
      {
        en: 'Every player gets the same target amount simultaneously, and locking the minimum note count fastest wins the round.',
        hi: 'सभी खिलाड़ियों को एक साथ समान लक्ष्य राशि मिलती है, और सबसे तेज़ न्यूनतम नोट लॉक करने वाला खिलाड़ी राउंड जीतता है।',
      },
    ],
    'Real-time WebSocket rooms · Best of 3, 5, or 7',
  ),
  makeChapter(
    6,
    'Scan QR for Mobile & Laptop',
    'मोबाइल और लैपटॉप पर खेलने के लिए QR स्कैन',
    [
      {
        en: 'Want to switch to your phone or invite a friend nearby? Scan the live QR code on screen.',
        hi: 'अपने फ़ोन पर खेलना चाहते हैं या किसी मित्र को जोड़ना चाहते हैं? स्क्रीन पर दिए गए लाइव QR कोड को स्कैन करें।',
      },
      {
        en: 'Your phone camera opens CashQuest or the exact multiplayer room instantly with zero typing.',
        hi: 'आपके फ़ोन का कैमरा बिना कोई लिंक टाइप किए सीधे CashQuest या उसी मल्टीप्लेयर रूम को खोल देता है।',
      },
    ],
    'Zero setup · Instant camera join link',
  ),
  makeChapter(
    7,
    'Problem, Code & Test Cases',
    'समस्या, कोड और टेस्ट केस',
    [
      {
        en: 'Visit the Learn section to read the full problem statement and copy complete solutions in C, C++, Java, and Python.',
        hi: 'Learn अनुभाग में पूरा प्रश्न पढ़ें और C, C++, Java और Python में पूर्ण समाधान कॉपी करें।',
      },
      {
        en: 'Run all 8 built-in test cases or add your own custom amount to verify exact output.',
        hi: 'सभी 8 अंतर्निर्मित टेस्ट केस चलाएं या अपना स्वयं का अमाउंट जोड़कर तुरंत आउटपुट जांचें।',
      },
    ],
    'C · C++ · Java · Python · Custom test runner',
  ),
  makeChapter(
    8,
    'XP, Levels & 8 Achievement Badges',
    'XP, लेवल और 8 अचीवमेंट बैज',
    [
      {
        en: 'Every optimal round, duel win, viewed code language, and passed test suite earns you XP.',
        hi: 'हर सटीक राउंड, डुएल जीत, सभी 4 भाषाएं देखने और टेस्ट सूट पास करने पर आपको XP मिलता है।',
      },
      {
        en: 'Climb from Level 1 Apprentice up to Level 8 Grandmaster and download any unlocked badge as a PNG image.',
        hi: 'लेवल 1 Apprentice से लेवल 8 Grandmaster तक बढ़ें और किसी भी अनलॉक बैज को PNG में डाउनलोड करें।',
      },
    ],
    'Levels 1–8 · 8 unlockable PNG badges',
  ),
  makeChapter(
    9,
    'QR Certificates, LOR & Ready to Play',
    'QR प्रमाणपत्र, LOR और शुरुआत करें',
    [
      {
        en: 'Open Badges and Cert to download your official CashQuest certificate and Letter of Recommendation powered by Kapil.',
        hi: 'Badges और Cert खोलकर कपिल द्वारा संचालित अपना आधिकारिक CashQuest प्रमाणपत्र और अनुशंसा पत्र डाउनलोड करें।',
      },
      {
        en: 'Every document includes the CashQuest logo and a scannable QR verification code. Good luck and enjoy playing!',
        hi: 'हर दस्तावेज़ में CashQuest लोगो और स्कैन करने योग्य QR सत्यापन कोड शामिल है। शुभकामनाएं और खेल का आनंद लें!',
      },
    ],
    'Logo-enriched PNG Certificate & LOR · Powered by Kapil',
  ),
];

export function getChapterDuration(chapter: IntroChapter, mode: VoiceLanguage): number {
  return mode === 'both' ? chapter.durationBothSec : chapter.durationSingleSec;
}

export function getTotalDuration(mode: VoiceLanguage): number {
  return INTRO_CHAPTERS.reduce((sum, ch) => sum + getChapterDuration(ch, mode), 0);
}

export function getChapterStartSec(chapterIndex: number, mode: VoiceLanguage): number {
  let acc = 0;
  for (let i = 0; i < chapterIndex && i < INTRO_CHAPTERS.length; i += 1) {
    acc += getChapterDuration(INTRO_CHAPTERS[i], mode);
  }
  return acc;
}

export function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function pickVoice(lang: 'en' | 'hi'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  if (lang === 'hi') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'hi-in') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ??
      voices.find((v) => v.name.toLowerCase().includes('hindi')) ??
      null
    );
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ??
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    null
  );
}

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeechQueueStep {
  segmentIndex: number;
  lang: 'en' | 'hi';
  text: string;
}

export function buildChapterQueue(chapter: IntroChapter, mode: VoiceLanguage): SpeechQueueStep[] {
  const steps: SpeechQueueStep[] = [];
  chapter.segments.forEach((seg, idx) => {
    if (mode === 'en') {
      steps.push({ segmentIndex: idx, lang: 'en', text: seg.en });
    } else if (mode === 'hi') {
      steps.push({ segmentIndex: idx, lang: 'hi', text: seg.hi });
    } else {
      // Strictly complete each sentence in English, THEN immediately in Hindi
      steps.push({ segmentIndex: idx, lang: 'en', text: seg.en });
      steps.push({ segmentIndex: idx, lang: 'hi', text: seg.hi });
    }
  });
  return steps;
}

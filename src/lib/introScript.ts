export type VoiceLanguage = 'en' | 'hi' | 'both';

export interface IntroChapter {
  id: number;
  startSec: number;
  endSec: number;
  durationSec: number;
  titleEn: string;
  titleHi: string;
  narrationEn: string;
  narrationHi: string;
  keyPoint: string;
}

export const TOTAL_INTRO_SECONDS = 180;

export const INTRO_CHAPTERS: IntroChapter[] = [
  {
    id: 0,
    startSec: 0,
    endSec: 18,
    durationSec: 18,
    titleEn: 'Welcome to CashQuest',
    titleHi: 'CashQuest में आपका स्वागत है',
    narrationEn:
      'Welcome to CashQuest, powered by Kapil. This futuristic interactive challenge turns the classic minimum-notes ATM problem into a fast, competitive game playable on both laptop and mobile.',
    narrationHi:
      'कपिल द्वारा संचालित CashQuest में आपका स्वागत है। यह इंटरैक्टिव चैलेंज क्लासिक न्यूनतम नोट ATM समस्या को लैपटॉप और मोबाइल दोनों पर खेलने योग्य एक तेज़ और रोचक गेम बनाता है।',
    keyPoint: '10 denominations · Web & Mobile · Live Multiplayer',
  },
  {
    id: 1,
    startSec: 18,
    endSec: 36,
    durationSec: 18,
    titleEn: 'How to Enroll & Sign In',
    titleHi: 'नामांकन और साइन-इन कैसे करें',
    narrationEn:
      'To enroll, tap Sign In at the top right corner and continue with your Google account. You can also play instantly as a guest, while signing in syncs your XP, scores, global rank, and match history across devices.',
    narrationHi:
      'नामांकन के लिए ऊपर दाईं ओर Sign In बटन पर क्लिक करें और अपने Google अकाउंट से जुड़ें। आप गेस्ट के रूप में भी तुरंत खेल सकते हैं, लेकिन साइन इन करने से आपका XP, स्कोर और ग्लोबल रैंक सभी डिवाइस पर सुरक्षित रहता है।',
    keyPoint: 'Instant guest access · One-click Google enrollment',
  },
  {
    id: 2,
    startSec: 36,
    endSec: 54,
    durationSec: 18,
    titleEn: 'The Minimum-Notes ATM Problem',
    titleHi: 'न्यूनतम नोट ATM समस्या',
    narrationEn:
      'Your mission is simple: match any withdrawal amount between 1 and 1,000,000 using the fewest possible currency notes from 2000 down to 1. Non-positive inputs like zero are rejected cleanly with a validation message.',
    narrationHi:
      'आपका लक्ष्य सरल है: 1 से 10,00,000 तक की किसी भी राशि को 2000 से 1 तक के सबसे कम नोटों में पूरा करना। शून्य या नकारात्मक राशि को सिस्टम तुरंत अस्वीकार कर देता है।',
    keyPoint: '[2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]',
  },
  {
    id: 3,
    startSec: 54,
    endSec: 72,
    durationSec: 18,
    titleEn: 'How the Greedy Strategy Works',
    titleHi: 'ग्रीडी एल्गोरिथ्म कैसे काम करता है',
    narrationEn:
      'Always start with the largest denomination that fits inside the remaining amount. For 2753, take one 2000, one 500, one 200, one 50, one 2, and one 1 note. That forms the exact total in only 6 notes.',
    narrationHi:
      'हमेशा शेष राशि में फिट होने वाले सबसे बड़े नोट से शुरुआत करें। उदाहरण के लिए 2753 के लिए एक 2000, एक 500, एक 200, एक 50, एक 2 और एक 1 का नोट लें। कुल मिलाकर केवल 6 नोटों में सही राशि तैयार हो जाती है।',
    keyPoint: '2753 = 2000 + 500 + 200 + 50 + 2 + 1 (6 notes)',
  },
  {
    id: 4,
    startSec: 72,
    endSec: 90,
    durationSec: 18,
    titleEn: 'Playing Solo Sprint & Streak',
    titleHi: 'सोलो स्प्रिंट और स्ट्रीक मोड खेलना',
    narrationEn:
      'Open Solo Play and choose 60-second Sprint or Optimal Streak across Standard, Vault, or Central difficulty. Tap the banknote cards or press keys 1 through 0, then hit Enter to dispense. Toggle Hints whenever you want to practice.',
    narrationHi:
      'Solo Play खोलें और Standard, Vault या Central स्तर पर 60 सेकंड Sprint या Optimal Streak चुनें। नोट कार्ड पर टैप करें या कीबोर्ड के 1 से 0 बटन दबाएं और फिर Enter दबाएं। अभ्यास के लिए Hint चालू कर सकते हैं।',
    keyPoint: 'Keys 1–0 · Backspace Undo · Enter Dispense',
  },
  {
    id: 5,
    startSec: 90,
    endSec: 108,
    durationSec: 18,
    titleEn: 'Live 1v1 Duels & Co-op Relay',
    titleHi: 'लाइव 1v1 डुएल और को-ऑप रिले',
    narrationEn:
      'In Multiplayer, create a live room for a 1v1 Speed Duel or a 2 to 4 player Co-op Relay. Both players receive the same target amount simultaneously via WebSockets. Lock the exact minimum note count fastest to win the round.',
    narrationHi:
      'Multiplayer में 1v1 Speed Duel या 2 से 4 खिलाड़ियों वाला Co-op Relay रूम बनाएं। सभी खिलाड़ियों को एक साथ समान लक्ष्य राशि मिलती है। सबसे तेज़ और सटीक न्यूनतम नोट लॉक करने वाला खिलाड़ी राउंड जीतता है।',
    keyPoint: 'Real-time WebSocket rooms · Best of 3, 5, or 7',
  },
  {
    id: 6,
    startSec: 108,
    endSec: 126,
    durationSec: 18,
    titleEn: 'Scan QR to Play on Mobile & Laptop',
    titleHi: 'मोबाइल और लैपटॉप पर खेलने के लिए QR स्कैन',
    narrationEn:
      'Want to play on your phone or invite a friend sitting next to you? Simply scan the live QR code on the home screen or inside any multiplayer waiting room to jump straight into the match without typing a URL.',
    narrationHi:
      'अपने फ़ोन पर खेलना चाहते हैं या किसी मित्र को आमंत्रित करना चाहते हैं? होम स्क्रीन या मल्टीप्लेयर रूम में दिए गए लाइव QR कोड को स्कैन करें और बिना लिंक टाइप किए सीधे मैच में शामिल हों।',
    keyPoint: 'Zero setup · Instant camera join link',
  },
  {
    id: 7,
    startSec: 126,
    endSec: 144,
    durationSec: 18,
    titleEn: 'Problem, Code & Test Cases',
    titleHi: 'समस्या, कोड और टेस्ट केस',
    narrationEn:
      'Visit the Learn tab to read the full problem statement and inspect complete runnable solutions in C, C++, Java, and Python. Run all 8 sample, boundary, and stress test cases or add your own custom amount to verify output.',
    narrationHi:
      'Learn टैब में पूरा प्रश्न पढ़ें और C, C++, Java और Python में पूर्ण समाधान देखें। सभी 8 टेस्ट केस चलाएं या अपना स्वयं का अमाउंट जोड़कर तुरंत आउटपुट सत्यापित करें।',
    keyPoint: 'C · C++ · Java · Python · Custom test runner',
  },
  {
    id: 8,
    startSec: 144,
    endSec: 162,
    durationSec: 18,
    titleEn: 'XP, Levels & 8 Achievement Badges',
    titleHi: 'XP, लेवल और 8 अचीवमेंट बैज',
    narrationEn:
      'Every optimal round, duel victory, language solution viewed, and passed test suite awards XP. Climb from Level 1 Apprentice up to Level 8 Grandmaster while unlocking 8 distinct badges tracked inside Ranks and XP.',
    narrationHi:
      'हर सटीक राउंड, डुएल जीत, सभी 4 भाषाएं देखने और टेस्ट सूट पास करने पर आपको XP मिलता है। लेवल 1 Apprentice से लेवल 8 Grandmaster तक बढ़ें और 8 विशेष बैज अनलॉक करें।',
    keyPoint: 'Levels 1–8 · 8 unlockable achievement badges',
  },
  {
    id: 9,
    startSec: 162,
    endSec: 180,
    durationSec: 18,
    titleEn: 'QR-Verified Certificates & Ready to Play',
    titleHi: 'QR-सत्यापित प्रमाणपत्र और शुरुआत करें',
    narrationEn:
      'Open Badges and Cert to enter your name and download a high-resolution CashQuest certificate powered by Kapil, complete with a checksum-verified QR code anyone can scan to verify. Good luck, and enjoy the quest!',
    narrationHi:
      'Badges और Cert खोलकर अपना नाम दर्ज करें और कपिल द्वारा संचालित सत्यापित CashQuest प्रमाणपत्र PNG में डाउनलोड करें, जिसे कोई भी QR स्कैन करके सत्यापित कर सकता है। शुभकामनाएं और खेल का आनंद लें!',
    keyPoint: 'PNG certificate · Checksum QR verification · Powered by Kapil',
  },
];

export function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_INTRO_SECONDS, Math.floor(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function getChapterForSecond(sec: number): IntroChapter {
  const clamped = Math.max(0, Math.min(TOTAL_INTRO_SECONDS - 0.01, sec));
  return (
    INTRO_CHAPTERS.find((c) => clamped >= c.startSec && clamped < c.endSec) ??
    INTRO_CHAPTERS[INTRO_CHAPTERS.length - 1]
  );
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

export function speakChapter(
  chapter: IntroChapter,
  mode: VoiceLanguage,
  rate: number,
  muted: boolean,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  if (muted) return;

  const queue: Array<{ text: string; lang: 'en' | 'hi' }> =
    mode === 'en'
      ? [{ text: chapter.narrationEn, lang: 'en' }]
      : mode === 'hi'
        ? [{ text: chapter.narrationHi, lang: 'hi' }]
        : [
            { text: chapter.narrationEn, lang: 'en' },
            { text: chapter.narrationHi, lang: 'hi' },
          ];

  queue.forEach((item) => {
    const utter = new SpeechSynthesisUtterance(item.text);
    const chosen = pickVoice(item.lang);
    utter.lang = chosen?.lang ?? (item.lang === 'hi' ? 'hi-IN' : 'en-IN');
    if (chosen) utter.voice = chosen;
    utter.rate = Math.max(0.75, Math.min(1.6, rate * (mode === 'both' ? 1.18 : 1.0)));
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  });
}

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

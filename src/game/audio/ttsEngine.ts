import { soundEngine } from './soundEngine';

export type TtsLanguage = 'zh-HK' | 'zh-CN' | 'es-ES' | 'en-US';

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  cachedVoices = window.speechSynthesis.getVoices() || [];
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.onvoiceschanged = refreshVoices;
}

export function speakText(text: string, lang: TtsLanguage): void {
  if (!text) return;
  // Always provide gentle tactile feedback without blocking
  soundEngine.playSoftTone(lang === 'zh-HK' ? 660 : lang === 'zh-CN' ? 600 : 540);

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = lang.startsWith('zh') ? 0.92 : 1.0;
    utterance.pitch = 1.0;

    if (cachedVoices.length === 0) {
      cachedVoices = synth.getVoices() || [];
    }

    const normalizedTarget = lang.toLowerCase();
    const baseLang = normalizedTarget.split('-')[0];

    const exactVoice = cachedVoices.find((v) => v.lang.toLowerCase() === normalizedTarget);
    const cantoneseFallback =
      lang === 'zh-HK'
        ? cachedVoices.find((v) => /hk|yue|canton/i.test(`${v.lang} ${v.name}`))
        : undefined;
    const prefixVoice = cachedVoices.find((v) => v.lang.toLowerCase().startsWith(baseLang));

    const chosen = exactVoice || cantoneseFallback || prefixVoice;
    if (chosen) {
      utterance.voice = chosen;
    }

    // Never let speech synthesis errors crash or block UI
    utterance.onerror = () => undefined;
    synth.speak(utterance);
  } catch {
    // Graceful no-op in headless/restricted environments
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

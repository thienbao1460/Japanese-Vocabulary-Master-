export interface SpeakResult {
  ok: boolean;
  message?: string;
}

export const JAPANESE_TTS_ERROR_EVENT = 'japanese-tts-error';
export const JAPANESE_TTS_FALLBACK_EVENT = 'japanese-tts-fallback';

let cachedJaVoice: SpeechSynthesisVoice | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudio: HTMLAudioElement | null = null;
let fallbackNoticeShown = false;

function pickJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedJaVoice;

  const exact =
    voices.find((v) => v.lang.toLowerCase() === 'ja-jp' && /google|kyoko|otoya|haruka|ayumi|sayaka|nanami/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase() === 'ja-jp') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('ja'));

  if (exact) {
    cachedJaVoice = exact;
  }
  return exact ?? null;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function notifyTtsError(message: string): void {
  window.dispatchEvent(new CustomEvent(JAPANESE_TTS_ERROR_EVENT, { detail: { message } }));
}

function splitForOnlineTts(text: string): string[] {
  const chars = Array.from(text);
  const chunks: string[] = [];
  while (chars.length > 0) {
    let end = Math.min(chars.length, 180);
    if (end < chars.length) {
      const sentenceEnd = Math.max(
        chars.lastIndexOf('。', end - 1),
        chars.lastIndexOf('！', end - 1),
        chars.lastIndexOf('？', end - 1),
        chars.lastIndexOf('、', end - 1)
      );
      if (sentenceEnd >= 60) end = sentenceEnd + 1;
    }
    chunks.push(chars.splice(0, end).join(''));
  }
  return chunks.filter((chunk) => chunk.trim().length > 0);
}

function playOnlineFallback(text: string, rate: number): void {
  const chunks = splitForOnlineTts(text);
  if (!chunks.length) return;
  const ttsHosts = [
    'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=ja&q=',
    'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ja&q=',
  ];

  if (!fallbackNoticeShown) {
    fallbackNoticeShown = true;
    window.dispatchEvent(new CustomEvent(JAPANESE_TTS_FALLBACK_EVENT));
  }

  const audio = new Audio();
  audio.playbackRate = Math.max(0.5, Math.min(1.5, rate));
  activeAudio = audio;
  let chunkIndex = 0;
  let hostIndex = 0;
  let attemptId = 0;
  const reportFailure = () => {
    if (activeAudio !== audio) return;
    activeAudio = null;
    audio.onended = null;
    audio.onerror = null;
    notifyTtsError(
      'Không tải được giọng Nhật online. Hãy kiểm tra mạng hoặc cài giọng Japanese trong Settings > Time & language > Language & region > Japanese > Language options > Speech.'
    );
  };

  const playChunk = () => {
    if (activeAudio !== audio) return;
    if (chunkIndex >= chunks.length) {
      activeAudio = null;
      audio.onended = null;
      audio.onerror = null;
      return;
    }

    hostIndex = 0;
    playCurrentHost();
  };

  const playCurrentHost = () => {
    if (activeAudio !== audio) return;
    const currentAttempt = ++attemptId;
    const retryOrFail = () => {
      if (activeAudio !== audio || attemptId !== currentAttempt) return;
      if (hostIndex + 1 < ttsHosts.length) {
        hostIndex++;
        playCurrentHost();
      } else {
        reportFailure();
      }
    };
    audio.onerror = retryOrFail;
    audio.src = `${ttsHosts[hostIndex]}${encodeURIComponent(chunks[chunkIndex])}`;
    void audio.play().catch(retryOrFail);
  };

  audio.onended = () => {
    chunkIndex++;
    playChunk();
  };
  playChunk();
}

export function stopJapaneseSpeech(): void {
  if (isTtsSupported()) {
    try {
      activeUtterance = null;
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech cancel errors
    }
  }
  if (activeAudio) {
    const audio = activeAudio;
    activeAudio = null;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
}

export function speakJapanese(text: string, rate = 0.92): SpeakResult {
  const cleanText = text.trim();
  if (!cleanText) {
    return { ok: false, message: 'Không có văn bản tiếng Nhật để phát âm.' };
  }
  if (typeof window === 'undefined') {
    return { ok: false, message: 'Không thể phát âm trong môi trường hiện tại.' };
  }

  stopJapaneseSpeech();
  const voice = pickJapaneseVoice();
  if (!isTtsSupported() || !voice) {
    playOnlineFallback(cleanText, rate);
    return { ok: true };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(cleanText);
    activeUtterance = utterance;
    utterance.lang = 'ja-JP';
    utterance.rate = Math.max(0.5, Math.min(1.5, rate));
    utterance.pitch = 1.0;
    utterance.voice = voice;
    utterance.onend = () => {
      if (activeUtterance === utterance) activeUtterance = null;
    };
    utterance.onerror = () => {
      if (activeUtterance !== utterance) return;
      activeUtterance = null;
      playOnlineFallback(cleanText, rate);
    };

    window.speechSynthesis.speak(utterance);
    return { ok: true };
  } catch {
    activeUtterance = null;
    playOnlineFallback(cleanText, rate);
    return { ok: true };
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickJapaneseVoice();
  };
}

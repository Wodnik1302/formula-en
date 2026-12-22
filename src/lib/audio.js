export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function getEnglishVoices() {
  if (!isSpeechSupported()) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => {
      const aPref = a.lang.startsWith('en-US') || a.lang.startsWith('en-GB') ? 0 : 1;
      const bPref = b.lang.startsWith('en-US') || b.lang.startsWith('en-GB') ? 0 : 1;
      return aPref - bPref || a.name.localeCompare(b.name);
    });
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore browser quirks
  }
}

export function speakEnglish(text, options = {}) {
  if (!isSpeechSupported() || !text) return false;
  const { rate = 1, voiceURI = '', onStart, onEnd } = options;

  try {
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(String(text));
    utterance.lang = 'en-US';
    utterance.rate = Math.max(0.5, Math.min(1.4, Number(rate) || 1));

    const voices = getEnglishVoices();
    if (voiceURI) {
      const chosen = voices.find((v) => v.voiceURI === voiceURI);
      if (chosen) utterance.voice = chosen;
    } else if (voices.length > 0) {
      utterance.voice = voices.find((v) => v.lang === 'en-US') || voices[0];
    }

    if (onStart) utterance.onstart = onStart;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    if (onEnd) onEnd();
    return false;
  }
}

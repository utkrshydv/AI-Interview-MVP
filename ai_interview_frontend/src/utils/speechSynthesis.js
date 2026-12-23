let activeUtteranceToken = 0;

export const speakText = (text, onEnd, lang = "en-US") => {
  const token = ++activeUtteranceToken;

  if (!text || !text.trim()) {
    onEnd?.();
    return;
  }

  const SpeechSynthesisUtteranceCtor = window.SpeechSynthesisUtterance;
  if (!window.speechSynthesis || !SpeechSynthesisUtteranceCtor) {
    onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtteranceCtor(text);
  utterance.lang = lang || "en-US";
  utterance.rate = 1;
  utterance.volume = 1;
  utterance.pitch = 1;

  const finish = () => {
    if (token === activeUtteranceToken) {
      onEnd?.();
    }
  };

  utterance.onend = finish;
  utterance.onerror = finish;

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
};

export const cancelSpeech = () => {
  activeUtteranceToken += 1;
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};

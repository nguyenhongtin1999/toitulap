/* Mẫu 360: Cò Vàng đọc to câu trả lời bằng giọng có sẵn trên máy (Web Speech API). */
const viVoice = (voice: SpeechSynthesisVoice) => /^vi(?:[-_]|$)/i.test(voice.lang);

export const coachSpeechSupported = () => typeof window !== 'undefined' && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function';

/** Các giọng tiếng Việt trên máy này (danh sách có thể đến muộn, nghe sự kiện voiceschanged). */
export function coachVoices(): SpeechSynthesisVoice[] {
  if (!coachSpeechSupported()) return [];
  try { return window.speechSynthesis.getVoices().filter(viVoice); } catch { return []; }
}

/** Đọc một đoạn; đoạn đang đọc dở sẽ dừng. Trả về false khi máy không đọc được.
 * onEnd chạy khi đọc xong, bị dừng hoặc lỗi (N4: nút Nghe trở lại trạng thái chờ). */
export function speakCoach(text: string, voiceName = '', onEnd?: () => void): boolean {
  if (!text || !coachSpeechSupported()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    const voices = synth.getVoices();
    const voice = voices.find(item => item.name === voiceName) || voices.find(viVoice);
    if (voice) utterance.voice = voice;
    if (onEnd) { utterance.onend = () => onEnd(); utterance.onerror = () => onEnd(); }
    synth.speak(utterance);
    return true;
  } catch { return false; }
}

export function stopCoachSpeech() {
  if (!coachSpeechSupported()) return;
  try { window.speechSynthesis.cancel(); } catch { /* Không có gì đang đọc. */ }
}

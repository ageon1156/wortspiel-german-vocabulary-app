import { useSyncExternalStore } from "react";

const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
let voice: SpeechSynthesisVoice | null = null;
const listeners = new Set<() => void>();

// Browsers load voices late, and some write de_DE instead of de-DE.
function findVoice() {
  const german = (synth?.getVoices() ?? []).filter((v) => /^de[-_]DE/i.test(v.lang));
  // An on-device voice keeps working offline.
  voice = german.find((v) => v.localService) ?? german[0] ?? null;
  listeners.forEach((l) => l());
}
findVoice();
synth?.addEventListener?.("voiceschanged", findVoice);

export const useHasVoice = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => voice !== null);

export function speak(text: string) {
  if (!synth || !voice) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = "de-DE";
  u.rate = 0.9;
  synth.speak(u);
}

import type { LangCode } from "./data";

// Offline demo script used when no AI Gateway key is configured.
const SCRIPTS: Partial<Record<LangCode, { r: string; t: string; s: string[] }[]>> = {
  en: [
    { r: "Hi there! I'm so happy to meet you. How are you today?", t: "Salut ! Je suis ravie de te rencontrer. Comment vas-tu aujourd'hui ?", s: ["I'm fine, thanks!", "I'm a bit tired.", "Great, and you?"] },
    { r: "Nice! Tell me, what do you like to do on weekends?", t: "Super ! Dis-moi, qu'aimes-tu faire le week-end ?", s: ["I like hiking.", "I watch movies.", "I see my friends."] },
    { r: "That sounds fun. Why do you want to learn English?", t: "Ça a l'air sympa. Pourquoi veux-tu apprendre l'anglais ?", s: ["For my job.", "To travel.", "I love English music."] },
    { r: "Great reason! What is your favorite place you have visited?", t: "Excellente raison ! Quel est ton endroit préféré que tu as visité ?", s: ["I loved Lisbon.", "Probably Japan.", "My grandparents' village."] },
  ],
  es: [
    { r: "¡Hola! Encantada de conocerte. ¿Cómo estás hoy?", t: "Salut ! Ravie de te rencontrer. Comment vas-tu aujourd'hui ?", s: ["Estoy bien, gracias.", "Un poco cansado.", "¡Muy bien! ¿Y tú?"] },
    { r: "¡Qué bien! ¿Qué te gusta hacer los fines de semana?", t: "Super ! Qu'aimes-tu faire le week-end ?", s: ["Me gusta leer.", "Salgo con amigos.", "Hago deporte."] },
    { r: "Suena genial. ¿Por qué quieres aprender español?", t: "Ça a l'air génial. Pourquoi veux-tu apprendre l'espagnol ?", s: ["Para viajar.", "Por mi trabajo.", "Me encanta la cultura."] },
  ],
  fr: [
    { r: "Bonjour ! Ravie de te rencontrer. Comment ça va aujourd'hui ?", t: "Hi! Nice to meet you. How are you today?", s: ["Ça va bien, merci.", "Je suis un peu fatigué.", "Très bien, et toi ?"] },
    { r: "Super ! Qu'est-ce que tu aimes faire le week-end ?", t: "Great! What do you like to do on weekends?", s: ["J'aime lire.", "Je vois mes amis.", "Je fais du sport."] },
  ],
  de: [
    { r: "Hallo! Schön, dich kennenzulernen. Wie geht es dir heute?", t: "Salut ! Ravie de te rencontrer. Comment vas-tu aujourd'hui ?", s: ["Mir geht es gut, danke.", "Ich bin etwas müde.", "Super, und dir?"] },
    { r: "Toll! Was machst du gern am Wochenende?", t: "Génial ! Qu'aimes-tu faire le week-end ?", s: ["Ich lese gern.", "Ich treffe Freunde.", "Ich mache Sport."] },
  ],
};

export function demoReply(target: LangCode, historyLen: number, last?: string) {
  const script = SCRIPTS[target] ?? SCRIPTS.en!;
  const step = script[Math.floor(historyLen / 2) % script.length];
  const lower = (last ?? "").toLowerCase();
  const hasError = target === "en" && /\bi am agree\b|\bi have \d+ years\b|\bpeoples\b|\bhe go\b/.test(lower);
  return {
    reply: step.r,
    translation: step.t,
    correction: hasError
      ? { hasError: true, corrected: last!.replace(/i am agree/i, "I agree").replace(/i have (\d+) years/i, "I am $1 years old").replace(/peoples/i, "people").replace(/he go/i, "he goes"), explanation: "Petite erreur de grammaire courante chez les francophones." }
      : { hasError: false, corrected: "", explanation: "" },
    suggestions: step.s,
    newWords: historyLen === 0 ? [] : [{ word: step.s[0], meaning: "réponse utile" }],
    scenarioComplete: false,
  };
}

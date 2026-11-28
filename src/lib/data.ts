export type LangCode = "en" | "es" | "fr" | "de" | "it" | "pt" | "ja" | "ko";

export const LANGUAGES: Record<LangCode, { name: string; native: string; flag: string; locale: string }> = {
  en: { name: "English", native: "English", flag: "🇬🇧", locale: "en-US" },
  es: { name: "Spanish", native: "Español", flag: "🇪🇸", locale: "es-ES" },
  fr: { name: "French", native: "Français", flag: "🇫🇷", locale: "fr-FR" },
  de: { name: "German", native: "Deutsch", flag: "🇩🇪", locale: "de-DE" },
  it: { name: "Italian", native: "Italiano", flag: "🇮🇹", locale: "it-IT" },
  pt: { name: "Portuguese", native: "Português", flag: "🇧🇷", locale: "pt-BR" },
  ja: { name: "Japanese", native: "日本語", flag: "🇯🇵", locale: "ja-JP" },
  ko: { name: "Korean", native: "한국어", flag: "🇰🇷", locale: "ko-KR" },
};

export const LEVELS = [
  { id: "A1", label: "Débutant", desc: "Je connais quelques mots" },
  { id: "A2", label: "Élémentaire", desc: "Phrases simples du quotidien" },
  { id: "B1", label: "Intermédiaire", desc: "Je me débrouille en voyage" },
  { id: "B2", label: "Avancé", desc: "Conversations fluides" },
  { id: "C1", label: "Expert", desc: "Nuances et expressions" },
] as const;
export type Level = (typeof LEVELS)[number]["id"];

export const GOALS = ["Voyager", "Travail & carrière", "Études", "Culture & films", "Se faire des amis", "Pour le plaisir"];

export type AvatarLook = {
  skin: string;
  hair: string;
  hairStyle: "short" | "long" | "bun" | "curly" | "buzz";
  shirt: string;
  eyes: string;
  bg: [string, string];
  glasses?: boolean;
  beard?: boolean;
};

export type Tutor = {
  id: string;
  name: string;
  tagline: string;
  personality: string;
  voicePitch: number;
  voiceGender: "f" | "m";
  look: AvatarLook;
};

export const TUTORS: Tutor[] = [
  {
    id: "maya",
    name: "Maya",
    tagline: "Chaleureuse & patiente",
    personality: "warm, patient and encouraging; celebrates small wins; speaks simply",
    voicePitch: 1.15,
    voiceGender: "f",
    look: { skin: "#e8b48f", hair: "#3b2219", hairStyle: "long", shirt: "#7c5cff", eyes: "#4a2f1d", bg: ["#ff9a8b", "#ff6a88"] },
  },
  {
    id: "leo",
    name: "Léo",
    tagline: "Drôle & décontracté",
    personality: "funny, laid-back, loves jokes and pop culture; uses casual expressions",
    voicePitch: 0.9,
    voiceGender: "m",
    look: { skin: "#c68863", hair: "#1d1d1f", hairStyle: "curly", shirt: "#18c29c", eyes: "#2b1a10", bg: ["#43e97b", "#38f9d7"], beard: true },
  },
  {
    id: "sora",
    name: "Sora",
    tagline: "Business & précise",
    personality: "professional, precise and structured; ideal for work English, interviews and presentations",
    voicePitch: 1.05,
    voiceGender: "f",
    look: { skin: "#f1cfb0", hair: "#141414", hairStyle: "bun", shirt: "#1f2a44", eyes: "#2a1c12", bg: ["#a18cd1", "#fbc2eb"], glasses: true },
  },
  {
    id: "kofi",
    name: "Kofi",
    tagline: "Curieux & voyageur",
    personality: "curious globetrotter who tells short travel stories and asks lots of questions",
    voicePitch: 0.85,
    voiceGender: "m",
    look: { skin: "#7a4a2e", hair: "#0f0b09", hairStyle: "buzz", shirt: "#ff8a3d", eyes: "#1b110b", bg: ["#f6d365", "#fda085"] },
  },
];

export type Scenario = {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  role: string;
  goal: string;
  minLevel?: Level;
};

export const SCENARIOS: Scenario[] = [
  { id: "free", emoji: "💬", title: "Conversation libre", desc: "Parle de tout et de rien", role: "a friendly conversation partner", goal: "Have a natural chat about the learner's life, interests and day." },
  { id: "intro", emoji: "👋", title: "Se présenter", desc: "Nom, origine, passions", role: "a new friend meeting the learner", goal: "Get the learner to introduce themselves: name, origin, job/studies, hobbies." },
  { id: "cafe", emoji: "☕", title: "Au café", desc: "Commander une boisson", role: "a barista in a busy café", goal: "Learner orders a drink and a snack, asks the price and pays." },
  { id: "airport", emoji: "✈️", title: "À l'aéroport", desc: "Check-in & sécurité", role: "an airline check-in agent", goal: "Learner checks in, answers questions about luggage, gets seat and gate info." },
  { id: "hotel", emoji: "🏨", title: "À l'hôtel", desc: "Réserver une chambre", role: "a hotel receptionist", goal: "Learner checks in, asks about breakfast, wifi and resolves a small problem with the room." },
  { id: "doctor", emoji: "🩺", title: "Chez le médecin", desc: "Décrire des symptômes", role: "a general practitioner", goal: "Learner explains symptoms and understands the advice and prescription." },
  { id: "interview", emoji: "💼", title: "Entretien d'embauche", desc: "Décroche le job", role: "a recruiter interviewing the learner", goal: "Classic job interview: strengths, weaknesses, experience, why this company.", minLevel: "B1" },
  { id: "directions", emoji: "🗺️", title: "Demander son chemin", desc: "Se repérer en ville", role: "a local passer-by", goal: "Learner asks how to get to a museum and understands directions." },
  { id: "debate", emoji: "🔥", title: "Débat", desc: "Défends ton opinion", role: "a friendly debate opponent", goal: "Debate a light topic (remote work, social media, city vs countryside). Push the learner to justify opinions.", minLevel: "B2" },
];

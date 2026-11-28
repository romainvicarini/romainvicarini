import { generateText, Output } from "ai";
import { z } from "zod";
import { LANGUAGES, SCENARIOS, TUTORS, type LangCode } from "@/lib/data";
import { demoReply } from "@/lib/demo";

export const maxDuration = 60;

const turnSchema = z.object({
  reply: z.string().describe("What the tutor says next, in the TARGET language. 1-3 short spoken sentences. Usually ends with a question."),
  translation: z.string().describe("Translation of `reply` into the learner's NATIVE language."),
  correction: z.object({
    hasError: z.boolean().describe("True only if the learner's LAST message contains a real grammar, vocabulary or naturalness mistake."),
    corrected: z.string().describe("The learner's last message rewritten correctly and naturally (empty if no error)."),
    explanation: z.string().describe("Very short explanation of the mistake in the learner's NATIVE language (empty if no error)."),
  }),
  suggestions: z.array(z.string()).describe("Exactly 3 short possible answers the learner could say next, in the TARGET language, adapted to their level."),
  newWords: z.array(z.object({ word: z.string(), meaning: z.string() })).describe("0-2 useful words/expressions from `reply` worth learning, meaning in NATIVE language."),
  scenarioComplete: z.boolean().describe("True when the scenario goal has been reached."),
});
export type TutorTurn = z.infer<typeof turnSchema>;

const bodySchema = z.object({
  tutorId: z.string(),
  scenarioId: z.string(),
  target: z.string(),
  native: z.string(),
  level: z.string(),
  learnerName: z.string().optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).max(60),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) return Response.json({ error: "bad request" }, { status: 400 });
  const b = parsed.data;
  const tutor = TUTORS.find((t) => t.id === b.tutorId) ?? TUTORS[0];
  const scenario = SCENARIOS.find((s) => s.id === b.scenarioId) ?? SCENARIOS[0];
  const target = LANGUAGES[b.target as LangCode] ?? LANGUAGES.en;
  const native = LANGUAGES[b.native as LangCode] ?? LANGUAGES.fr;

  const hasKey = Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
  if (!hasKey) {
    return Response.json({ ...demoReply(b.target as LangCode, b.history.length, b.history.at(-1)?.content), demo: true });
  }

  const system = `You are ${tutor.name}, an AI language tutor shown to the learner as an animated video avatar. Personality: ${tutor.personality}.
The learner${b.learnerName ? ` (${b.learnerName})` : ""} speaks ${native.name} natively and is learning ${target.name} at CEFR level ${b.level}.
Role-play scenario: you play ${scenario.role}. Scenario goal: ${scenario.goal}
Rules:
- Speak ONLY ${target.name} in "reply". Match level ${b.level}: for A1/A2 use very short, simple sentences and common words; for B2/C1 be natural and idiomatic.
- Your words are spoken aloud by text-to-speech: no emojis, no markdown, no lists, no parentheses.
- Keep it a real conversation: react to what the learner said, then ask ONE follow-up question.
- If the learner writes in ${native.name} or seems stuck, help gently in simple ${target.name}.
- Correct mistakes in the "correction" field only, never lecture in "reply".
- If the history is empty, open the scenario with a short greeting in character.`;

  const messages = b.history.length
    ? b.history.map((m) => ({ role: m.role, content: m.content }))
    : [{ role: "user" as const, content: "(The learner just joined. Start the conversation.)" }];

  try {
    const { output } = await generateText({
      model: process.env.TUTOR_MODEL || "anthropic/claude-haiku-5.5",
      system,
      messages,
      output: Output.object({ schema: turnSchema }),
    });
    return Response.json(output);
  } catch (err) {
    console.error("tutor error", err);
    return Response.json({ ...demoReply(b.target as LangCode, b.history.length, b.history.at(-1)?.content), demo: true, error: String(err) });
  }
}

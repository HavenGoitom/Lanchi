import { randomUUID } from "crypto";
import { ChatSession } from "../models/ChatSession";
import { AppError } from "../utils/errors";
import { generateText, GeminiRateLimitError } from "./geminiService";
import { buildDirectoryContext } from "./mentalHealthService";
import { buildMasterPrompt, CRISIS_MESSAGE } from "./masterPrompt";
import type { AssessmentResult } from "./assessmentService";
import { LANGUAGE_LABELS, type Language } from "../utils/language";

// Only inject the mental health directory when the conversation is about mental
// health, so ordinary conversations are not pushed toward a referral.
const MENTAL_HEALTH_INTENT =
  /\b(depress|anxiet|anxious|trauma|emotional|mental health|therapist|therapy|psychiatr|psycholog|counsel|distress|suicid|self[- ]?harm|hopeless|overwhelm|grief|panic|insomnia)\b/i;

async function buildDirectorySection(message: string): Promise<string> {
  if (!MENTAL_HEALTH_INTENT.test(message)) return "";
  const directory = await buildDirectoryContext();
  if (!directory) return "";
  return `\n\nMENTAL HEALTH DIRECTORY (these are the only mental health facilities that exist; use ONLY these, never invent contacts):\n${directory}\n\nWhen the user mentions depression, anxiety, trauma or wants to speak to a psychiatrist or psychologist, you may suggest 1-3 facilities from the list above. Always include the name, location and phone number exactly as listed. Never promise availability, prices or appointments. Do not force a referral when the user only wants to talk.`;
}

const FALLBACK_REPLIES: Record<Language, string> = {
  english: "I am here with you. Can you tell me a little more about what you need right now?",
  amharic: "እዚህ ከእርስዎ ጋር ነኝ። አሁን ምን እንደሚያስፈልግዎ ትንሽ ሊነግሩኝ ይችላሉ?",
  oromo: "Ani si bira jira. Amma maal akka si barbaachisu xiqqoo natti himuu dandeessa?",
  tigrinya: "ኣነ ምሳኻ ኣለኹ። ሕጂ እንታይ ከም ዘድልየካ ቁሩብ ክትነግረኒ ትኽእል?",
  somali: "Waan kula joogaa. Ma hadda waxa aad u baahan tahay wax yar ma ii sheegi kartaa?",
  afar: "Anu koo luk an. Away maca faxxam koo kataate aki inki yab.",
};

const SUICIDE_PATTERN =
  /(suicid|kill myself|killing myself|end my life|end it all|want to die|wanna die|don'?t want to live|no reason to live|self[- ]?harm|hurt myself|cut myself|take my own life|ራሴን|ራሴን ማጥፋት|ልገደል|መሞት እፈልጋለሁ|ሞት እፈልጋለሁ)/i;

const DANGER_PATTERN =
  /(in danger right now|in danger now|immediate danger|he (is )?(going to|will|wants to|might) kill me|going to kill me|threaten(ed|ing)? to kill me|afraid he (will|might) kill|scared he (will|might) kill|he is attacking me|attacking me now|አሁን አደጋ|ሊገድለኝ|ይገድለኛል)/i;

export type CrisisKind = "suicide" | "danger" | null;

export function detectCrisis(message: string): CrisisKind {
  if (SUICIDE_PATTERN.test(message)) return "suicide";
  if (DANGER_PATTERN.test(message)) return "danger";
  return null;
}

function crisisReply(language: Language): string {
  return language === "amharic" ? CRISIS_MESSAGE.amharic : CRISIS_MESSAGE.english;
}

export async function chat(opts: {
  userId: string;
  message: string;
  sessionId?: string;
  language?: Language;
  result?: AssessmentResult | null;
}): Promise<{ sessionId: string; reply: string; crisis?: CrisisKind }> {
  const language = opts.language ?? "english";
  const sessionId = opts.sessionId || randomUUID();
  let session = await ChatSession.findOne({ sessionId, userId: opts.userId });
  if (!session) {
    session = await ChatSession.create({ userId: opts.userId, sessionId, messages: [] });
  }
  if (opts.result) session.result = opts.result;

  // Crisis check happens BEFORE any model call.
  const crisis = detectCrisis(opts.message);
  if (crisis === "suicide") {
    const reply = crisisReply(language);
    session.messages.push({ role: "user", content: opts.message });
    session.messages.push({ role: "assistant", content: reply });
    await session.save();
    return { sessionId, reply, crisis };
  }

  const history = session.messages
    .slice(-20)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  const responseLanguage = LANGUAGE_LABELS[language];
  const directorySection = await buildDirectorySection(opts.message);

  const result = opts.result ?? (session.result as AssessmentResult | undefined);
  const resultSection = result
    ? `\n\nThe user's self-check result (already scored by the app; you MUST only explain it, never recalculate or change it):\n${JSON.stringify(result)}\nFollow the "AFTER A RESULT" rules above.`
    : "";

  const safetySection =
    crisis === "danger"
      ? `\n\nIMPORTANT: The user may be in immediate danger. Begin your reply with exactly this sentence: "If you are in danger now, call 991." Then help.`
      : "";

  const prompt = `${buildMasterPrompt()}${directorySection}${resultSection}${safetySection}\n\nReply in the language the user writes in. If it is unclear, use ${responseLanguage}.\n\nConversation:\n${history}\nUser: ${opts.message}\nAssistant:`;

  let reply: string;
  try {
    let attempt = 0;
    do {
      attempt += 1;
      try {
        reply = (await generateText(prompt)).trim();
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        const isTimeout = /timeout/i.test(msg);
        if (isTimeout && attempt < 2) continue;
        throw err;
      }
    } while (true);
    if (!reply) reply = FALLBACK_REPLIES[language];
  } catch (err) {
    if (err instanceof GeminiRateLimitError) {
      throw new AppError(429, "AI_BUSY", "AI is busy. Try again shortly.");
    }
    throw new AppError(503, "AI_UNAVAILABLE", "Support chat is unavailable right now.");
  }

  session.messages.push({ role: "user", content: opts.message });
  session.messages.push({ role: "assistant", content: reply });
  await session.save();
  return { sessionId, reply };
}

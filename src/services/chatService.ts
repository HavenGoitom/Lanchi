import { randomUUID } from "crypto";
import { ChatSession } from "../models/ChatSession";
import { AppError } from "../utils/errors";
import { generateText, GeminiRateLimitError } from "./geminiService";
import { buildDirectoryContext } from "./mentalHealthService";
import { getResearchText } from "./papersService";
import { LANGUAGE_LABELS, type Language } from "../utils/language";

const SYSTEM = `You are a warm, non-judgmental support companion for survivors of gender-based violence in Ethiopia. Base answers on the research below. Gently address guilt, shame and stigma. Never blame the survivor. You are not a therapist and don't diagnose. If the user mentions immediate danger or self-harm, tell them to use the SOS button or call emergency numbers. Keep replies short and simple. You may only mention mental health facilities that appear in the directory provided to you; never invent doctors, facilities, phone numbers, prices, availability or services. RESEARCH: `;

// Only inject the directory when the conversation is about mental health, so
// ordinary emotional conversations are not pushed toward a referral.
const MENTAL_HEALTH_INTENT =
  /\b(depress|anxiet|anxious|trauma|emotional|mental health|therapist|therapy|psychiatr|psycholog|counsel|distress|suicid|self[- ]?harm|hopeless|overwhelm|grief|panic|insomnia)\b/i;

async function buildDirectorySection(message: string): Promise<string> {
  if (!MENTAL_HEALTH_INTENT.test(message)) return "";
  const directory = await buildDirectoryContext();
  if (!directory) return "";
  return `\n\nMENTAL HEALTH DIRECTORY (these are the only facilities that exist; use ONLY these, never invent contacts):\n${directory}\n\nWhen the user mentions depression, anxiety, trauma, emotional distress or wants to speak to a psychiatrist or psychologist, you may suggest 1-3 facilities from the list above that best match their need and location. If they ask for a psychologist, prefer psychology/counselling entries; if they ask for a psychiatrist, prefer psychiatry entries. Always include the facility name, location and phone number exactly as listed. Never promise availability, prices or appointments. Do not force a referral when the user only wants to talk. If the user seems in immediate danger or describes self-harm, prioritise immediate safety and emergency services instead of the directory.`;
}

const FALLBACK_REPLIES: Record<Language, string> = {
  english: "I am here with you. Can you tell me a little more about what you need right now?",
  amharic: "እዚህ ከእርስዎ ጋር ነኝ። አሁን ምን እንደሚያስፈልግዎ ትንሽ ሊነግሩኝ ይችላሉ?",
  oromo: "Ani si bira jira. Amma maal akka si barbaachisu xiqqoo natti himuu dandeessa?",
  tigrinya: "ኣነ ምሳኻ ኣለኹ። ሕጂ እንታይ ከም ዘድልየካ ቁሩብ ክትነግረኒ ትኽእል?",
  somali: "Waan kula joogaa. Ma hadda waxa aad u baahan tahay wax yar ma ii sheegi kartaa?",
  afar: "Anu koo luk an. Away maca faxxam koo kataate aki inki yab.",
};

export async function chat(opts: {
  userId: string;
  message: string;
  sessionId?: string;
  language?: Language;
}): Promise<{ sessionId: string; reply: string }> {
  const language = opts.language ?? "english";
  const sessionId = opts.sessionId || randomUUID();
  let session = await ChatSession.findOne({ sessionId, userId: opts.userId });
  if (!session) {
    session = await ChatSession.create({
      userId: opts.userId,
      sessionId,
      messages: [],
    });
  }

  const research = await getResearchText();
  const history = session.messages
    .slice(-20)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  const responseLanguage = LANGUAGE_LABELS[language];
  const directorySection = await buildDirectorySection(opts.message);
  const prompt = `${SYSTEM}${directorySection} Respond only in ${responseLanguage}, regardless of the language used in conversation history. ${research}\n\nConversation:\n${history}\nUser: ${opts.message}\nAssistant:`;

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
    if (!reply) {
      reply = FALLBACK_REPLIES[language];
    }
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

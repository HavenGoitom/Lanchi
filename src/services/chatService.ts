import { randomUUID } from "crypto";
import { ChatSession } from "../models/ChatSession";
import { AppError } from "../utils/errors";
import { generateText, GeminiRateLimitError } from "./geminiService";
import { getResearchText } from "./papersService";
import { LANGUAGE_LABELS, type Language } from "../utils/language";

const SYSTEM = `You are a warm, non-judgmental support companion for survivors of gender-based violence in Ethiopia. Base answers on the research below. Gently address guilt, shame and stigma. Never blame the survivor. You are not a therapist and don't diagnose. If the user mentions immediate danger or self-harm, tell them to use the SOS button or call emergency numbers. Keep replies short and simple. RESEARCH: `;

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
  const prompt = `${SYSTEM}Respond only in ${responseLanguage}, regardless of the language used in conversation history. ${research}\n\nConversation:\n${history}\nUser: ${opts.message}\nAssistant:`;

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

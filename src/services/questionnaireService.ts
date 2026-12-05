import { z } from "zod";
import { QuestionnaireCache } from "../models/QuestionnaireCache";
import { getSettings } from "./settingsService";
import { getResearchText } from "./papersService";
import { extractJson, generateText } from "./geminiService";
import type { Language } from "../utils/language";

const RISK_CATEGORIES = [
  "Coercive Control",
  "Physical Abuse",
  "Emotional and Psychological Abuse",
  "Financial Abuse",
  "Sexual Abuse",
  "Digital and Stalking Behavior",
  "Isolation",
] as const;

const riskItemSchema = z.object({
  id: z.string(),
  category: z.string(),
  question: z.string(),
  understandThisQuestion: z.string(),
});

const mythsItemSchema = z.object({
  id: z.string(),
  statement: z.string(),
  answer: z.boolean(),
  explanation: z.string(),
});

export type RiskQuestion = z.infer<typeof riskItemSchema>;
export type MythQuestion = z.infer<typeof mythsItemSchema>;

function fallbackRisk(count: number, language: Language = "english"): RiskQuestion[] {
  const all: RiskQuestion[] = [
    {
      id: "r1",
      category: "Coercive Control",
      question: "Does this person make most decisions for someone else and punish disagreement?",
      understandThisQuestion:
        "Control can look like rules about who they see, what they wear, or when they leave home.",
    },
    {
      id: "r2",
      category: "Coercive Control",
      question: "Are threats used to keep the person quiet or compliant?",
      understandThisQuestion: "Threats to children, reputation, or immigration status are still control.",
    },
    {
      id: "r3",
      category: "Physical Abuse",
      question: "Has anyone been shoved, slapped, or blocked from leaving a room?",
      understandThisQuestion: "Harm does not have to leave a visible injury to be physical abuse.",
    },
    {
      id: "r4",
      category: "Emotional and Psychological Abuse",
      question: "Is the person regularly insulted, mocked, or told they are worthless?",
      understandThisQuestion: "Repeated humiliation is abuse even when there is no hitting.",
    },
    {
      id: "r5",
      category: "Emotional and Psychological Abuse",
      question: "Does the person doubt their own memory because someone insists they are 'crazy'?",
      understandThisQuestion: "Denying events or twisting facts can make a survivor distrust themselves.",
    },
    {
      id: "r6",
      category: "Financial Abuse",
      question: "Is money, ID, or a bank account taken away or tightly controlled?",
      understandThisQuestion: "Blocking work or seizing pay is a way to trap someone.",
    },
    {
      id: "r7",
      category: "Sexual Abuse",
      question: "Is sexual activity demanded, pressured, or done without a clear yes?",
      understandThisQuestion: "Marriage or a relationship never removes the need for consent.",
    },
    {
      id: "r8",
      category: "Digital and Stalking Behavior",
      question: "Are messages, location, or social accounts checked without permission?",
      understandThisQuestion: "Tracking apps, shared passwords under pressure, and constant calling are warning signs.",
    },
    {
      id: "r9",
      category: "Digital and Stalking Behavior",
      question: "Does someone show up uninvited after learning where the person would be?",
      understandThisQuestion: "Following or watching someone to frighten them is stalking.",
    },
    {
      id: "r10",
      category: "Isolation",
      question: "Has the person been cut off from friends, family, or community groups?",
      understandThisQuestion: "Isolation often starts as 'we only need each other' and becomes a cage.",
    },
    {
      id: "r11",
      category: "Isolation",
      question: "Are they discouraged from going to work, school, or a place of worship?",
      understandThisQuestion: "Losing independent spaces makes it harder to get help.",
    },
    {
      id: "r12",
      category: "Physical Abuse",
      question: "Have objects been thrown or pets harmed during arguments?",
      understandThisQuestion: "Violence toward things or animals often comes with rising danger.",
    },
    {
      id: "r13",
      category: "Financial Abuse",
      question: "Are they forced to account for every small purchase?",
      understandThisQuestion: "Extreme monitoring of spending can be financial control.",
    },
    {
      id: "r14",
      category: "Sexual Abuse",
      question: "Is the person pressured into sexual photos or sharing intimate images?",
      understandThisQuestion: "Image-based abuse is a form of sexual and digital harm.",
    },
  ];
  const questions = spreadCategories(all, count);
  if (language === "english") return questions;
  return questions.map((question) => {
    const translated = amharicRisk[question.id];
    return translated
      ? { ...question, question: translated.question, understandThisQuestion: translated.understandThisQuestion }
      : question;
  });
}

function spreadCategories(all: RiskQuestion[], count: number): RiskQuestion[] {
  const byCat = new Map<string, RiskQuestion[]>();
  for (const c of RISK_CATEGORIES) byCat.set(c, []);
  for (const q of all) {
    const list = byCat.get(q.category) ?? [];
    list.push(q);
    byCat.set(q.category, list);
  }
  const picked: RiskQuestion[] = [];
  let i = 0;
  while (picked.length < count) {
    const cat = RISK_CATEGORIES[i % RISK_CATEGORIES.length];
    const list = byCat.get(cat) ?? [];
    const next = list.shift();
    if (next) picked.push(next);
    i += 1;
    if (i > 200) break;
  }
  return picked.slice(0, count);
}

function fallbackMyths(count: number, language: Language = "english"): MythQuestion[] {
  const all: MythQuestion[] = [
    {
      id: "m1",
      statement: "If someone stays in a relationship, the harm cannot be that serious.",
      answer: false,
      explanation: "People stay for safety, children, money, housing, or fear — not because abuse is mild.",
    },
    {
      id: "m2",
      statement: "Abuse is only real when there are bruises or broken bones.",
      answer: false,
      explanation: "Control, threats, sexual coercion and financial harm are abuse without injuries.",
    },
    {
      id: "m3",
      statement: "Drinking or khat use is what causes a partner to become violent.",
      answer: false,
      explanation: "Substances may worsen danger but they do not cause or excuse abuse. Many people use substances and never harm anyone.",
    },
    {
      id: "m4",
      statement: "A survivor's clothing or behaviour can provoke sexual violence.",
      answer: false,
      explanation: "Responsibility sits with the person who chose to harm, never with the survivor.",
    },
    {
      id: "m5",
      statement: "Jealous checking of phones is a normal sign of love.",
      answer: false,
      explanation: "Constant surveillance is control, not care.",
    },
    {
      id: "m6",
      statement: "Only strangers commit sexual assault.",
      answer: false,
      explanation: "Harm often comes from partners, relatives, or people the survivor knows.",
    },
    {
      id: "m7",
      statement: "If a couple is married, consent is automatic.",
      answer: false,
      explanation: "Every person has the right to say no, including in marriage.",
    },
    {
      id: "m8",
      statement: "Men and boys cannot experience gender-based violence.",
      answer: false,
      explanation: "Anyone can be harmed. Gendered power still shapes how violence happens and who is believed.",
    },
    {
      id: "m9",
      statement: "Asking for help means someone is trying to break up a family for no reason.",
      answer: false,
      explanation: "Seeking safety protects people. Silence protects the person causing harm.",
    },
    {
      id: "m10",
      statement: "If neighbours did not hear shouting, nothing violent happened.",
      answer: false,
      explanation: "Much abuse is quiet: isolation, threats, and control behind closed doors.",
    },
    {
      id: "m11",
      statement: "A sincere apology after violence means it will not happen again.",
      answer: false,
      explanation: "Cycles of harm often include apologies. Patterns matter more than promises.",
    },
    {
      id: "m12",
      statement: "Reporting to police or trusted people is a sign of weakness.",
      answer: false,
      explanation: "Asking for help is a safety skill, not a weakness.",
    },
  ];
  const questions = all.slice(0, count);
  if (language === "english") return questions;
  return questions.map((question) => {
    const translated = amharicMyths[question.id];
    return translated
      ? { ...question, statement: translated.statement, explanation: translated.explanation }
      : question;
  });
}

const amharicRisk: Record<string, Pick<RiskQuestion, "question" | "understandThisQuestion">> = {
  r1: {
    question: "ይህ ሰው ለሌላ ሰው አብዛኞቹን ውሳኔዎች ይወስናል እና ካልተስማማ ይቀጣዋል?",
    understandThisQuestion: "ማንን እንደሚያዩ፣ ምን እንደሚለብሱ ወይም መቼ ከቤት እንደሚወጡ የሚያወጡ ሕጎች ቁጥጥር ሊሆኑ ይችላሉ።",
  },
  r2: {
    question: "አንድን ሰው ዝም ለማሰኘት ወይም እንዲታዘዝ ለማድረግ ዛቻ ይጠቀማሉ?",
    understandThisQuestion: "በልጆች፣ በስም ወይም በመኖሪያ ሁኔታ ላይ የሚደረግ ዛቻም ቁጥጥር ነው።",
  },
  r3: {
    question: "አንድ ሰው ተገፍቷል፣ ተመትቷል ወይም ከክፍል እንዳይወጣ ተከልክሏል?",
    understandThisQuestion: "በሰውነት ላይ የሚታይ ጉዳት ባይኖርም አካላዊ ጥቃት ሊኖር ይችላል።",
  },
  r4: {
    question: "ይህ ሰው በተደጋጋሚ ይሰደባል፣ ይሳለቅበታል ወይም ምንም ዋጋ እንደሌለው ይነገረዋል?",
    understandThisQuestion: "በተደጋጋሚ ማዋረድ አካላዊ ድብደባ ባይኖርም ስሜታዊ ጥቃት ነው።",
  },
  r5: {
    question: "አንድ ሰው 'አእምሮህ አይሰራም' ብሎ በመደጋገም ይህ ሰው ትዝታውን እንዲጠራጠር ያደርጋል?",
    understandThisQuestion: "ክስተቶችን መካድ ወይም እውነታን ማዛባት ሰውየው ራሱን እንዲጠራጠር ሊያደርግ ይችላል።",
  },
  r6: {
    question: "ገንዘብ፣ መታወቂያ ወይም የባንክ ሂሳብ ይወሰድበታል ወይም በጥብቅ ይቆጣጠርበታል?",
    understandThisQuestion: "ሥራን መከልከል ወይም ደመወዝን መውሰድ አንድን ሰው ለማጥመድ የሚደረግ የገንዘብ ቁጥጥር ሊሆን ይችላል።",
  },
  r7: {
    question: "ያለ ግልጽ ፈቃድ የጾታ ግንኙነት ይጠየቃል፣ ጫና ይደረጋል ወይም ይፈጸማል?",
    understandThisQuestion: "ጋብቻ ወይም ግንኙነት የግልጽ ፈቃድ አስፈላጊነትን አያስወግድም።",
  },
  r8: {
    question: "መልዕክቶች፣ አካባቢ ወይም የማህበራዊ መለያዎች ያለ ፈቃድ ይመረመራሉ?",
    understandThisQuestion: "የክትትል መተግበሪያዎች፣ በግፊት የሚጋሩ የይለፍ ቃላት እና ቀጣይ ጥሪዎች የማስጠንቀቂያ ምልክቶች ናቸው።",
  },
  r9: {
    question: "አንድ ሰው ይህ ሰው የት እንደሚሆን ካወቀ በኋላ ያለ ግብዣ ይመጣል?",
    understandThisQuestion: "ሰውን ለማስፈራራት መከታተል ወይም መጠበቅ የማሳደድ ባህሪ ሊሆን ይችላል።",
  },
  r10: {
    question: "ይህ ሰው ከጓደኞቹ፣ ከቤተሰቡ ወይም ከማህበረሰቡ እንዲርቅ ተደርጓል?",
    understandThisQuestion: "ማግለል ብዙ ጊዜ 'እኛ ብቻችን በቂ ነን' በሚል ይጀምርና ከዚያ ወደ ቁጥጥር ያድጋል።",
  },
  r11: {
    question: "ወደ ሥራ፣ ትምህርት ወይም የእምነት ቦታ እንዳይሄድ ይከለከላል?",
    understandThisQuestion: "ነጻ ቦታዎችን ማጣት እርዳታ ለማግኘት ያለውን ዕድል ሊያሳንስ ይችላል።",
  },
  r12: {
    question: "በክርክር ጊዜ እቃዎች ተወርውረዋል ወይም እንስሳት ተጎድተዋል?",
    understandThisQuestion: "በእቃዎች ወይም በእንስሳት ላይ የሚደረግ ጥቃት አደጋ እየጨመረ መሆኑን ሊያመለክት ይችላል።",
  },
  r13: {
    question: "ለእያንዳንዱ ትንሽ ግዢ ሂሳብ እንዲያቀርብ ይገደዳል?",
    understandThisQuestion: "ወጪን ከመጠን በላይ መቆጣጠር የገንዘብ ቁጥጥር ሊሆን ይችላል።",
  },
  r14: {
    question: "የጾታ ምስሎችን እንዲልክ ወይም የግል ምስሎችን እንዲያጋራ ጫና ይደረግበታል?",
    understandThisQuestion: "የግል ምስሎችን በግፍ ማጋራት የጾታዊ እና የዲጂታል ጥቃት አይነት ነው።",
  },
};

const amharicMyths: Record<string, Pick<MythQuestion, "statement" | "explanation">> = {
  m1: {
    statement: "አንድ ሰው በግንኙነት ውስጥ ከቆየ፣ የደረሰበት ጉዳት ከባድ ሊሆን አይችልም።",
    explanation: "ሰዎች ለደህንነት፣ ለልጆች፣ ለገንዘብ፣ ለመኖሪያ ወይም በፍርሃት ምክንያት ሊቆዩ ይችላሉ።",
  },
  m2: {
    statement: "ቁስል ወይም የተሰበረ አጥንት ሲኖር ብቻ ጥቃት እውነተኛ ነው።",
    explanation: "ቁጥጥር፣ ዛቻ፣ የጾታ ግፊት እና የገንዘብ ጉዳት አካላዊ ጉዳት ሳይኖርም ጥቃት ናቸው።",
  },
  m3: {
    statement: "አልኮል ወይም ጫት አጠቃቀም አጋርን ወደ ጥቃት ያመጣል።",
    explanation: "አደገኛ ሁኔታን ሊያባብስ ቢችልም ንጥረ ነገር ጥቃትን አያስከትልም ወይም ምክንያት አይሆንም። ጥቃትን አያጸድቅም።",
  },
  m4: {
    statement: "የተጎጂው አለባበስ ወይም ባህሪ የጾታ ጥቃትን ሊያነሳሳ ይችላል።",
    explanation: "ጉዳት ለማድረስ የወሰነው ሰው ብቻ ተጠያቂ ነው፤ ተጎጂው ፈጽሞ ተጠያቂ አይደለም።",
  },
  m5: {
    statement: "በቅናት የሌላ ሰውን ስልክ መቆጣጠር መደበኛ የፍቅር ምልክት ነው።",
    explanation: "የማያቋርጥ ክትትል ቁጥጥር ነው፤ እንክብካቤ አይደለም።",
  },
  m6: {
    statement: "የጾታ ጥቃት የሚፈጽሙት የማያውቁ ሰዎች ብቻ ናቸው።",
    explanation: "ጉዳት በአጋር፣ በዘመድ ወይም ተጎጂው በሚያውቀው ሰው ሊደርስ ይችላል።",
  },
  m7: {
    statement: "ባልና ሚስት ከሆኑ የጾታ ፈቃድ በራሱ ይኖራል።",
    explanation: "በጋብቻ ውስጥም ሁሉም ሰው እምቢ የማለት መብት አለው።",
  },
  m8: {
    statement: "ወንዶችና ወንድ ልጆች የጾታ-ተኮር ጥቃት ሊደርስባቸው አይችልም።",
    explanation: "ማንኛውም ሰው ጉዳት ሊደርስበት ይችላል። የሥልጣን እና የጾታ ልዩነቶች ጥቃቱን እና ሰዎች የሚታመኑበትን ሁኔታ ይነካሉ።",
  },
  m9: {
    statement: "እርዳታ መጠየቅ ማለት ያለ ምክንያት ቤተሰብን ለመበተን መሞከር ነው።",
    explanation: "ደህንነትን መፈለግ ሰዎችን ይጠብቃል። ዝምታ ጉዳት የሚያደርሰውን ሰው ይጠብቃል።",
  },
  m10: {
    statement: "ጎረቤቶች ጩኸት ካልሰሙ ምንም ጥቃት አልተፈጠረም።",
    explanation: "ብዙ ጥቃቶች በጸጥታ ይፈጸማሉ፤ ማግለል፣ ዛቻ እና ቁጥጥር በዝግ በሮች ጀርባ ሊፈጠሩ ይችላሉ።",
  },
  m11: {
    statement: "ከጥቃት በኋላ ከልብ ይቅርታ መጠየቅ ዳግም እንደማይደገም ያረጋግጣል።",
    explanation: "የጥቃት ዑደት ይቅርታን ሊያካትት ይችላል። ቃል ኪዳን ሳይሆን ተደጋጋሚ ባህሪውን ይመልከቱ።",
  },
  m12: {
    statement: "ለፖሊስ ወይም ለሚታመኑ ሰዎች ማሳወቅ የድክመት ምልክት ነው።",
    explanation: "እርዳታ መጠየቅ የደህንነት እርምጃ ነው፤ ድክመት አይደለም።",
  },
};

async function generateRisk(count: number, research: string, language: Language): Promise<RiskQuestion[]> {
  const requestedLanguage = language === "amharic" ? "Amharic (አማርኛ)" : "English";
  const prompt = `Using the research below, write ORIGINAL questionnaire items (do not copy any existing public questionnaire wording) for people who worry a friend or family member in Ethiopia may be at risk of gender-based violence. Write all user-facing text in ${requestedLanguage}. Keep category values in English exactly as listed.

Return ONLY JSON: an array of exactly ${count} objects with keys id, category, question, understandThisQuestion.
Spread items across these 7 categories: ${RISK_CATEGORIES.join(", ")}.
understandThisQuestion is a short note helping the user notice subtle warning signs.
RESEARCH:\n${research}`;
  const text = await generateText(prompt);
  const parsed = z.array(riskItemSchema).min(1).parse(extractJson(text));
  return parsed.slice(0, count);
}

async function generateMyths(count: number, research: string, language: Language): Promise<MythQuestion[]> {
  const requestedLanguage = language === "amharic" ? "Amharic (አማርኛ)" : "English";
  const prompt = `Using the research below, write ORIGINAL true/false statements that challenge common myths about gender-based violence in Ethiopia (for example: that substance use or the survivor's behaviour causes abuse, or that abuse is only physical). Do not copy wording from any public quiz. Write statement and explanation in ${requestedLanguage}.

Return ONLY JSON: an array of exactly ${count} objects with keys id, statement, answer (boolean), explanation.
RESEARCH:\n${research}`;
  const text = await generateText(prompt);
  const parsed = z.array(mythsItemSchema).min(1).parse(extractJson(text));
  return parsed.slice(0, count);
}

function cachedForLanguage<T>(payload: unknown, language: Language): T[] | undefined {
  if (Array.isArray(payload)) {
    return language === "english" ? (payload as T[]) : undefined;
  }
  if (payload && typeof payload === "object") {
    const localized = (payload as Record<string, unknown>)[language];
    if (Array.isArray(localized)) return localized as T[];
  }
  return undefined;
}

function mergeLanguagePayload(
  existing: unknown,
  language: Language,
  payload: RiskQuestion[] | MythQuestion[]
): Record<string, unknown> {
  const localized: Record<string, unknown> = {};
  if (Array.isArray(existing)) localized.english = existing;
  else if (existing && typeof existing === "object") {
    for (const [key, value] of Object.entries(existing)) {
      if (Array.isArray(value)) localized[key] = value;
    }
  }
  localized[language] = payload;
  return localized;
}

export async function getRiskQuestionnaire(language: Language = "english"): Promise<RiskQuestion[]> {
  const settings = await getSettings();
  const count = settings.aiQuestionCount;
  const cached = await QuestionnaireCache.findOne({ module: "risk", count });
  const cachedPayload = cachedForLanguage<RiskQuestion>(cached?.payload, language);
  if (cachedPayload) return cachedPayload;
  const research = await getResearchText();
  let payload: RiskQuestion[];
  try {
    payload = await generateRisk(count, research, language);
  } catch {
    payload = fallbackRisk(count, language);
  }
  await QuestionnaireCache.findOneAndUpdate(
    { module: "risk", count },
    { module: "risk", count, payload: mergeLanguagePayload(cached?.payload, language, payload) },
    { upsert: true }
  );
  return payload;
}

export async function getMythsQuestionnaire(language: Language = "english"): Promise<MythQuestion[]> {
  const settings = await getSettings();
  const count = settings.mythQuizCount;
  const cached = await QuestionnaireCache.findOne({ module: "myths", count });
  const cachedPayload = cachedForLanguage<MythQuestion>(cached?.payload, language);
  if (cachedPayload) return cachedPayload;
  const research = await getResearchText();
  let payload: MythQuestion[];
  try {
    payload = await generateMyths(count, research, language);
  } catch {
    payload = fallbackMyths(count, language);
  }
  await QuestionnaireCache.findOneAndUpdate(
    { module: "myths", count },
    { module: "myths", count, payload: mergeLanguagePayload(cached?.payload, language, payload) },
    { upsert: true }
  );
  return payload;
}

export async function regenerate(module: "risk" | "myths"): Promise<unknown> {
  await QuestionnaireCache.deleteMany({ module });
  if (module === "risk") return getRiskQuestionnaire();
  return getMythsQuestionnaire();
}

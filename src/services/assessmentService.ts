import {
  ASSESSMENT_CATEGORY_ORDER,
  ASSESSMENT_QUESTIONS,
  type AssessmentCategory,
  type AssessmentQuestion,
} from "../data/assessmentQuestions";
import { SUPPORT_DIRECTORY, type SupportEntry } from "../data/supportDirectory";
import type { Language } from "../utils/language";

export type AssessmentAnswers = Record<string, number | null>;

export type AssessmentLevel = "No clear signs" | "Some signs" | "Clear signs" | "Strong signs";

export type AssessmentResult = {
  overall: number;
  level: AssessmentLevel;
  hitsTotal: number | null;
  hitsPositive: boolean;
  categories: Partial<Record<AssessmentCategory, number>>;
  levels: Partial<Record<AssessmentCategory, AssessmentLevel>>;
  danger: boolean;
  highRisk: boolean;
};

const HITS_IDS = ["PH1", "EM1", "TH1", "EM2"];

function levelFor(average: number): AssessmentLevel {
  if (average <= 1.5) return "No clear signs";
  if (average <= 2.5) return "Some signs";
  if (average <= 3.5) return "Clear signs";
  return "Strong signs";
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round2(value: number): number {
  return Number(value.toFixed(2));
}

/** Deterministic scoring, mirroring scoring_system.md. The model never calculates. */
export function scoreAssessment(answers: AssessmentAnswers): AssessmentResult | null {
  const answered = ASSESSMENT_QUESTIONS.filter(
    (question) => typeof answers[question.id] === "number"
  );
  if (!answered.length) return null;

  const value = (id: string): number => answers[id] as number;

  const categories: Partial<Record<AssessmentCategory, number>> = {};
  const levels: Partial<Record<AssessmentCategory, AssessmentLevel>> = {};
  for (const category of ASSESSMENT_CATEGORY_ORDER) {
    const scores = answered.filter((q) => q.cat === category).map((q) => value(q.id));
    if (!scores.length) continue;
    const average = round2(mean(scores));
    categories[category] = average;
    levels[category] = levelFor(average);
  }

  const overall = round2(mean(answered.map((q) => value(q.id))));

  const hitsComplete = HITS_IDS.every((id) => typeof answers[id] === "number");
  const hitsTotal = hitsComplete
    ? HITS_IDS.reduce((sum, id) => sum + value(id), 0)
    : null;

  const aboveNever = (flag: "critical" | "danger"): number =>
    answered.filter((question) => question[flag] && value(question.id) > 1).length;

  return {
    overall,
    level: levelFor(overall),
    hitsTotal,
    hitsPositive: hitsTotal !== null && hitsTotal > 10,
    categories,
    levels,
    danger: aboveNever("critical") >= 1,
    highRisk: aboveNever("danger") >= 3,
  };
}

export type AssessmentQuestionView = {
  id: string;
  cat: AssessmentCategory;
  text: string;
};

type QuestionTextField = "en" | "am" | "om" | "ti" | "so" | "aa";

const QUESTION_FIELD: Record<Language, QuestionTextField> = {
  english: "en",
  amharic: "am",
  oromo: "om",
  tigrinya: "ti",
  somali: "so",
  afar: "aa",
};

/** Questions for the app screen, localised into every language the app supports. */
export function getAssessmentQuestions(language: Language = "english"): AssessmentQuestionView[] {
  const field = QUESTION_FIELD[language] ?? "en";
  return ASSESSMENT_QUESTIONS.map((question: AssessmentQuestion) => ({
    id: question.id,
    cat: question.cat,
    text: question[field],
  }));
}

export function levelKey(level: AssessmentLevel): "none" | "some" | "clear" | "strong" {
  switch (level) {
    case "No clear signs":
      return "none";
    case "Some signs":
      return "some";
    case "Clear signs":
      return "clear";
    default:
      return "strong";
  }
}

/** Entries the assistant is allowed to surface to users (team-verified only). */
export function getVerifiedSupport(): SupportEntry[] {
  return SUPPORT_DIRECTORY.filter((entry) => entry.status === "verified");
}

/** Plain-text help resources injected into the master prompt's {HELP_RESOURCES}. */
export function buildHelpResources(): string {
  const entries = getVerifiedSupport();
  if (!entries.length) return "No verified help places are available right now. Give 991 and 7711.";
  return entries
    .map((entry) => {
      const phones = entry.phones.join(", ");
      const extra = entry.services.length ? ` (${entry.services.join("; ")})` : "";
      return `- ${entry.organization}: ${phones}${extra}`;
    })
    .join("\n");
}

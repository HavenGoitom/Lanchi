import type { Request, Response } from "express";
import { z } from "zod";
import { chat } from "../services/chatService";
import { searchProfessionals } from "../services/professionalsService";
import { getMythsQuestionnaire, getRiskQuestionnaire } from "../services/questionnaireService";
import { getAssessmentQuestions, scoreAssessment } from "../services/assessmentService";
import { AppError, asyncHandler } from "../utils/errors";
import { languageSchema } from "../utils/language";

export const professionalsSchema = z.object({
  query: z.string().max(200).optional(),
  language: languageSchema.default("english"),
});

export const chatSchema = z.object({
  message: z.string().min(1).max(4000),
  sessionId: z.string().min(1).max(80).optional(),
  language: languageSchema.default("english"),
});

export const searchPros = asyncHandler(async (req: Request, res: Response) => {
  const { query, language } = professionalsSchema.parse(req.body ?? {});
  const items = await searchProfessionals(query, language);
  res.json({ language, professionals: items });
});

export const postChat = asyncHandler(async (req: Request, res: Response) => {
  const body = chatSchema.parse(req.body);
  const result = await chat({
    userId: req.user!.userId,
    message: body.message,
    sessionId: body.sessionId,
    language: body.language,
  });
  res.json({ ...result, language: body.language });
});

const questionnaireQuerySchema = z.object({
  language: languageSchema.default("english"),
});

export const getRisk = asyncHandler(async (req: Request, res: Response) => {
  const { language } = questionnaireQuerySchema.parse(req.query);
  const questions = await getRiskQuestionnaire(language);
  res.json({ language, questions });
});

export const getMyths = asyncHandler(async (req: Request, res: Response) => {
  const { language } = questionnaireQuerySchema.parse(req.query);
  const questions = await getMythsQuestionnaire(language);
  res.json({ language, questions });
});

export const getAssessment = asyncHandler(async (req: Request, res: Response) => {
  const { language } = questionnaireQuerySchema.parse(req.query);
  res.json({ language, questions: getAssessmentQuestions(language) });
});

export const assessmentSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(1).max(5).nullable()),
  language: languageSchema.default("english"),
});

// Scores the fixed 35 questions in code, then asks the assistant to explain the result.
export const postAssessment = asyncHandler(async (req: Request, res: Response) => {
  const { answers, language } = assessmentSchema.parse(req.body ?? {});
  const result = scoreAssessment(answers);
  if (!result) {
    throw new AppError(400, "NO_ANSWERS", "Please answer at least one question.");
  }
  // The score is deterministic; the friendly explanation is optional.
  let reply = "";
  let sessionId: string | undefined;
  try {
    const conversation = await chat({
      userId: req.user!.userId,
      message: "I just finished the self-check. Please explain my result.",
      language,
      result,
    });
    reply = conversation.reply;
    sessionId = conversation.sessionId;
  } catch {
    // Scoring already succeeded, so still return the result.
  }
  res.json({ language, result, sessionId, reply });
});

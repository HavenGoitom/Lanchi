import { Router } from "express";
import * as ai from "../controllers/aiController";

export const professionalsRoutes = Router();
professionalsRoutes.post("/search", ai.searchPros);

export const chatRoutes = Router();
chatRoutes.post("/", ai.postChat);

export const questionnaireRoutes = Router();
questionnaireRoutes.get("/risk", ai.getRisk);
questionnaireRoutes.get("/myths", ai.getMyths);
questionnaireRoutes.get("/assessment", ai.getAssessment);
questionnaireRoutes.post("/assessment", ai.postAssessment);

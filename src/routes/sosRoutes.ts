import { Router } from "express";
import * as sos from "../controllers/sosController";
import { sosLimiter } from "../middleware/rateLimits";
import { requireTelegramLinked } from "../middleware/userAuth";

const r = Router();
r.post("/", sosLimiter, requireTelegramLinked, sos.createSos);
r.get("/history", sos.sosHistory);
export default r;

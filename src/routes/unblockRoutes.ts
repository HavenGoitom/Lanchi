import { Router } from "express";
import { createUnblock } from "../controllers/unblockController";
import { requireBlockedUser } from "../middleware/userAuth";

const r = Router();
r.post("/", requireBlockedUser, createUnblock);
export default r;

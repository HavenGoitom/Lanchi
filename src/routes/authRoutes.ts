import { Router } from "express";
import * as auth from "../controllers/authController";
import { authLimiter } from "../middleware/rateLimits";
import { rejectIfBlocked, userAuth } from "../middleware/userAuth";

const r = Router();
r.post("/register", authLimiter, auth.register);
r.post("/login", authLimiter, auth.login);
r.post("/refresh", auth.refresh);
r.post("/logout", auth.logout);
r.get("/me", userAuth, auth.me);
r.post("/telegram-link", userAuth, rejectIfBlocked, auth.telegramLink);
r.post("/logout-all", userAuth, rejectIfBlocked, auth.logoutAll);
export default r;

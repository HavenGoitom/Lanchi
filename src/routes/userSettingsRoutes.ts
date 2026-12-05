import { Router } from "express";
import * as s from "../controllers/settingsController";

const r = Router();
r.get("/", s.getUserSettings);
r.put("/", s.putUserSettings);
export default r;

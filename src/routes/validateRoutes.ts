import { Router } from "express";
import * as v from "../controllers/validateController";

const r = Router();
r.get("/:token", v.validateGet);
r.post("/:token", v.validatePost);
export default r;

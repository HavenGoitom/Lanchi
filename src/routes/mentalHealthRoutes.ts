import { Router } from "express";
import * as mh from "../controllers/mentalHealthController";

const r = Router();
r.get("/", mh.listDirectory);
r.get("/:id", mh.getDirectoryItem);
export default r;

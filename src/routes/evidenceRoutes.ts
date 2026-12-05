import { Router } from "express";
import * as e from "../controllers/evidenceController";
import { memoryUpload } from "../middleware/upload";

const r = Router();
r.post("/images", memoryUpload.single("file"), e.uploadImage);
r.post("/recordings", memoryUpload.single("file"), e.uploadRecording);
r.get("/images", e.listImages);
r.get("/recordings", e.listRecordings);
r.delete("/:id", e.deleteEvidence);
export default r;

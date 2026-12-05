import { Router } from "express";
import * as c from "../controllers/contactController";

const r = Router();
r.post("/", c.createContact);
r.get("/", c.listContacts);
r.post("/:id/invite", c.inviteContact);
r.delete("/:id", c.deleteContact);
export default r;

import { Router } from "express";
import * as d from "../controllers/driverController";

const r = Router();
r.post("/", d.createDriverReport);
r.get("/search", d.searchDriverReports);
export default r;

import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { rejectIfBlocked, userAuth } from "./middleware/userAuth";
import { validatePage } from "./controllers/validateController";
import adminRoutes from "./routes/adminRoutes";
import { chatRoutes, professionalsRoutes, questionnaireRoutes } from "./routes/aiRoutes";
import authRoutes from "./routes/authRoutes";
import contactRoutes from "./routes/contactRoutes";
import driverRoutes from "./routes/driverRoutes";
import evidenceRoutes from "./routes/evidenceRoutes";
import mentalHealthRoutes from "./routes/mentalHealthRoutes";
import sosRoutes from "./routes/sosRoutes";
import unblockRoutes from "./routes/unblockRoutes";
import userSettingsRoutes from "./routes/userSettingsRoutes";
import validateRoutes from "./routes/validateRoutes";

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
const webOrigins = env.WEB_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);
// Credentials are required so the HttpOnly refresh cookie travels with auth requests.
app.use(cors({ origin: webOrigins.length ? webOrigins : true, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/validate/:token", validatePage);

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/validate", validateRoutes);

app.use("/api/unblock-requests", userAuth, unblockRoutes);
app.use("/api/contacts", userAuth, rejectIfBlocked, contactRoutes);
app.use("/api/sos", userAuth, rejectIfBlocked, sosRoutes);
app.use("/api/evidence", userAuth, rejectIfBlocked, evidenceRoutes);
app.use("/api/settings", userAuth, rejectIfBlocked, userSettingsRoutes);
app.use("/api/professionals", userAuth, rejectIfBlocked, professionalsRoutes);
app.use("/api/chat", userAuth, rejectIfBlocked, chatRoutes);
app.use("/api/questionnaire", userAuth, rejectIfBlocked, questionnaireRoutes);
app.use("/api/mental-health", userAuth, rejectIfBlocked, mentalHealthRoutes);
app.use("/api/driver-reports", userAuth, rejectIfBlocked, driverRoutes);

app.use(errorHandler);
export default app;

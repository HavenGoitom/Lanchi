import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import app from "../src/app";
import { ensureFirstAdmin, ensureSettings } from "../src/bootstrap";
import { Admin } from "../src/models/Admin";
import { AppSettings } from "../src/models/AppSettings";
import { SOSReport } from "../src/models/SOSReport";
import { TelegramContact } from "../src/models/TelegramContact";
import { User } from "../src/models/User";
import { env } from "../src/config/env";
import { generateText, generateWithSearch } from "../src/services/geminiService";
import { clearSettingsCache } from "../src/services/settingsService";
import { sendTelegram } from "../src/services/telegramService";
import { buildLink } from "../src/utils/telegramLink";

const mockedSend = sendTelegram as jest.MockedFunction<typeof sendTelegram>;
const mockedSearch = generateWithSearch as jest.MockedFunction<typeof generateWithSearch>;
const mockedText = generateText as jest.MockedFunction<typeof generateText>;

let mongo: MongoMemoryServer;
let seq = 0;

function nextPhone(): string {
  seq += 1;
  return `09${String(10000000 + seq)}`;
}

function nextFayda(): string {
  seq += 1;
  // Numeric FAN values, up to 16 digits, unique per call.
  return String(1000000000000000 + seq);
}

async function registerUser(overrides: Record<string, string> = {}) {
  const phone = overrides.phone ?? nextPhone();
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      name: overrides.name ?? "Test User",
      phone,
      faydaNumber: overrides.faydaNumber ?? nextFayda(),
      password: overrides.password ?? "Secret1!",
    });
  return { res, phone };
}

async function adminToken(): Promise<string> {
  const res = await request(app)
    .post("/api/admin/login")
    .send({ email: "admin@lanchi.local", password: "ChangeMeAdmin1" });
  return res.body.token as string;
}

async function linkTelegram(userId: string, chatId = "user-chat"): Promise<void> {
  await User.findByIdAndUpdate(userId, { telegramChatId: chatId });
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
  clearSettingsCache();
  env.SOS_DELIVERY_MODE = "test";
  await ensureSettings();
  await ensureFirstAdmin();
  mockedSend.mockReset();
  mockedSend.mockResolvedValue("sent");
  mockedSearch.mockImplementation(async (prompt: string) => {
    if (prompt.includes("mental health")) {
      return {
        text: JSON.stringify([
          {
            name: "Dr Example",
            type: "psychologist",
            phone: "0911223344",
            address: "Bole",
            subCity: "Bole",
            sourceUrl: "https://example.com",
          },
        ]),
        sources: [{ title: "Example clinic", uri: "https://example.com" }],
      };
    }
    if (prompt.includes("Category: traffic")) {
      return {
        text: JSON.stringify([
          {
            name: "Bole Traffic",
            phone: "0922222222",
            address: "Bole Road",
            lat: 9.03,
            lng: 38.75,
            sourceUrl: "https://example.com/traffic",
          },
        ]),
        sources: [{ title: "Bole Traffic", uri: "https://example.com/traffic" }],
      };
    }
    return {
      text: JSON.stringify([
        {
          name: "Bole Police",
          phone: "0911111111",
          address: "Bole",
          lat: 9.03,
          lng: 38.74,
          sourceUrl: "https://example.com/police",
        },
      ]),
      sources: [{ title: "Bole Police", uri: "https://example.com/police" }],
    };
  });
  mockedText.mockImplementation(async (prompt: string) => {
    if (prompt.includes("Conversation:") || prompt.includes("support companion")) {
      return "I am here with you.";
    }
    throw new Error("use fallback questionnaires");
  });
});

describe("auth", () => {
  it("rejects a Fayda FAN that is not 16 digits", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Ada",
      phone: "0911220000",
      faydaNumber: "1234",
      password: "secret1",
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("registers a user and returns telegramLinkUrl", async () => {
    const { res } = await registerUser({ name: "Ada" });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.telegramLinkUrl).toContain("https://t.me/lanchi_test_bot?start=u_");
    expect(res.body.user.phone.startsWith("+251")).toBe(true);
    expect(res.body.user).not.toHaveProperty("passwordHash");
    expect(JSON.stringify(res.body)).not.toMatch(/fayda/i);
  });

  it("rejects duplicate phone", async () => {
    const { phone } = await registerUser();
    const second = await registerUser({ phone });
    expect(second.res.status).toBe(409);
    expect(second.res.body.code).toBe("PHONE_TAKEN");
  });

  it("logs in and fetches me", async () => {
    const { phone } = await registerUser({ password: "Secret1!" });
    const login = await request(app).post("/api/auth/login").send({ phone, password: "Secret1!" });
    expect(login.status).toBe(200);
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.telegramLinked).toBe(false);
    expect(me.body.user.isBlocked).toBe(false);
  });

  it("rejects bad login", async () => {
    const { phone } = await registerUser();
    const login = await request(app).post("/api/auth/login").send({ phone, password: "wrong-password" });
    expect(login.status).toBe(401);
    expect(login.body.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejects me without token", async () => {
    const me = await request(app).get("/api/auth/me");
    expect(me.status).toBe(401);
  });

  it("issues a telegram link then rejects if already linked", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    const link = await request(app).post("/api/auth/telegram-link").set("Authorization", `Bearer ${token}`);
    expect(link.status).toBe(200);
    expect(link.body.telegramLinkUrl).toContain("start=u_");
    await User.findByIdAndUpdate(res.body.user.id, { telegramChatId: "x" });
    const again = await request(app).post("/api/auth/telegram-link").set("Authorization", `Bearer ${token}`);
    expect(again.status).toBe(400);
    expect(again.body.code).toBe("ALREADY_LINKED");
  });

  it("logout-all invalidates the previous token", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    const out = await request(app).post("/api/auth/logout-all").set("Authorization", `Bearer ${token}`);
    expect(out.status).toBe(200);
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(401);
  });

  it("rejects a non-numeric Fayda FAN", async () => {
    const { res } = await registerUser({ faydaNumber: "FAYDA-abc" });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a Fayda FAN longer than 16 digits", async () => {
    const { res } = await registerUser({ faydaNumber: "12345678901234567" });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a duplicate Fayda number", async () => {
    const faydaNumber = nextFayda();
    await registerUser({ faydaNumber });
    const second = await registerUser({ faydaNumber });
    expect(second.res.status).toBe(409);
    expect(second.res.body.code).toBe("FAYDA_TAKEN");
  });

  it("rejects a weak password with clear messages", async () => {
    const { res } = await registerUser({ password: "weakpass" });
    expect(res.status).toBe(400);
    const messages = (res.body.errors as Array<{ message: string }>).map((issue) => issue.message).join(" ");
    expect(messages).toMatch(/uppercase/i);
    expect(messages).toMatch(/number/i);
    expect(messages).toMatch(/special/i);
  });

  it("auto-logs in on register and renews the session from the refresh cookie", async () => {
    const agent = request.agent(app);
    const registered = await agent
      .post("/api/auth/register")
      .send({ name: "Ada", phone: nextPhone(), faydaNumber: nextFayda(), password: "Secret1!" });
    expect(registered.status).toBe(201);
    expect(registered.body.token).toBeTruthy();

    const renewed = await agent.post("/api/auth/refresh");
    expect(renewed.status).toBe(200);
    expect(renewed.body.token).toBeTruthy();
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${renewed.body.token}`);
    expect(me.status).toBe(200);
  });

  it("rotates refresh tokens and rejects a replayed token", async () => {
    const registered = await request(app)
      .post("/api/auth/register")
      .send({ name: "Ada", phone: nextPhone(), faydaNumber: nextFayda(), password: "Secret1!" });
    const cookies = (registered.headers["set-cookie"] ?? []) as unknown as string[];
    const refreshCookie = cookies.find((entry) => entry.startsWith("lanchy_refresh="))!.split(";")[0];
    const first = await request(app).post("/api/auth/refresh").set("Cookie", refreshCookie);
    expect(first.status).toBe(200);
    const replay = await request(app).post("/api/auth/refresh").set("Cookie", refreshCookie);
    expect(replay.status).toBe(401);
  });

  it("revokes the session on logout", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/auth/register")
      .send({ name: "Ada", phone: nextPhone(), faydaNumber: nextFayda(), password: "Secret1!" });
    const out = await agent.post("/api/auth/logout");
    expect(out.status).toBe(200);
    const renewed = await agent.post("/api/auth/refresh");
    expect(renewed.status).toBe(401);
  });
});

describe("contacts", () => {
  it("creates, lists, invites and deletes a contact", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    const created = await request(app)
      .post("/api/contacts")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Sam", phone: "0911000000" });
    expect(created.status).toBe(201);
    expect(created.body.inviteLink).toContain("start=c_");
    expect(created.body.contact.linked).toBe(false);

    const list = await request(app).get("/api/contacts").set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.contacts).toHaveLength(1);

    const invite = await request(app)
      .post(`/api/contacts/${created.body.contact.id}/invite`)
      .set("Authorization", `Bearer ${token}`);
    expect(invite.status).toBe(200);

    const del = await request(app)
      .delete(`/api/contacts/${created.body.contact.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);
  });

  it("enforces max 5 contacts and 404 on missing", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    for (let i = 0; i < 5; i += 1) {
      const c = await request(app)
        .post("/api/contacts")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: `C${i}` });
      expect(c.status).toBe(201);
    }
    const sixth = await request(app)
      .post("/api/contacts")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Too many" });
    expect(sixth.status).toBe(400);
    expect(sixth.body.code).toBe("CONTACT_LIMIT");

    const missing = await request(app)
      .delete("/api/contacts/64b64b64b64b64b64b64b64b")
      .set("Authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });
});

describe("SOS, validation, test mode, invalid blocking", () => {
  it("rejects SOS without telegram link", async () => {
    const { res } = await registerUser();
    const sos = await request(app)
      .post("/api/sos")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ lat: 9.03, lng: 38.74 });
    expect(sos.status).toBe(403);
    expect(sos.body.code).toBe("TELEGRAM_REQUIRED");
  });

  it("in test mode sends police/traffic only to the test recipient chat", async () => {
    const { res } = await registerUser();
    await linkTelegram(res.body.user.id);
    await TelegramContact.create({
      phone: "+251938532839",
      chatId: "TEST-CHAT",
      isGroup: false,
    });
    await TelegramContact.create({
      phone: "+251911111111",
      chatId: "REAL-POLICE",
      isGroup: false,
    });

    const sos = await request(app)
      .post("/api/sos")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ lat: 9.03, lng: 38.74 });
    expect(sos.status).toBe(201);
    expect(sos.body.police.phone).toBe("+251911111111");
    expect(sos.body.results[0].label).toBe("TEST RECIPIENT");
    expect(sos.body.results[0].phone).toBe("0938532839");
    expect(sos.body.results.some((row: { name: string }) => row.name === "Bole Police")).toBe(true);
    expect(sos.body.results.some((row: { name: string }) => row.name === "Bole Traffic")).toBe(true);
    const chats = mockedSend.mock.calls.map((c) => c[0]);
    expect(chats).toEqual(["TEST-CHAT"]);
    expect(chats).not.toContain("REAL-POLICE");
    const payloads = mockedSend.mock.calls.map((c) => String(c[1]));
    expect(payloads.some((p) => p.includes("[TEST] would have gone to:"))).toBe(true);
    expect(payloads.some((p) => p.includes("Fayda FAN:"))).toBe(true);
    expect(payloads.some((p) => p.includes("EMERGENCY SOS REQUEST"))).toBe(true);

    const history = await request(app)
      .get("/api/sos/history")
      .set("Authorization", `Bearer ${res.body.token}`);
    expect(history.status).toBe(200);
    expect(history.body.reports).toHaveLength(1);
  });

  it("when SOS_DELIVERY_MODE is real, sends to the matched station chat", async () => {
    env.SOS_DELIVERY_MODE = "real";
    const { res } = await registerUser();
    await linkTelegram(res.body.user.id);
    await TelegramContact.create({ phone: "+251911111111", chatId: "REAL-POLICE", isGroup: false });
    await TelegramContact.create({ phone: "+251922222222", chatId: "REAL-TRAFFIC", isGroup: false });

    const sos = await request(app)
      .post("/api/sos")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ lat: 9.03, lng: 38.74 });
    expect(sos.status).toBe(201);
    const chats = mockedSend.mock.calls.map((c) => c[0]);
    expect(chats).toContain("REAL-POLICE");
    expect(chats).toContain("REAL-TRAFFIC");
    env.SOS_DELIVERY_MODE = "test";
  });

  it("validates a report and blocks after too many invalid marks", async () => {
    const tokenAdmin = await adminToken();
    await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${tokenAdmin}`)
      .send({ maxInvalidReports: 1 });

    const { res } = await registerUser();
    await linkTelegram(res.body.user.id);
    await TelegramContact.create({ phone: "+251938532839", chatId: "TEST-CHAT", isGroup: false });

    const sos = await request(app)
      .post("/api/sos")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ lat: 9.0, lng: 38.7 });
    expect(sos.status).toBe(201);

    const report = await SOSReport.findOne();
    const vtoken = report!.validationToken;

    const html = await request(app).get(`/validate/${vtoken}`);
    expect(html.status).toBe(200);
    expect(html.text).toContain("REAL");
    expect(html.text).toContain("FAKE");
    expect(html.text).toContain("Emergency ID:");
    expect(html.text).not.toContain("Fayda");

    const summary = await request(app).get(`/api/validate/${vtoken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.status).toBe("pending");
    expect(summary.body).not.toHaveProperty("phone");

    const bad = await request(app).post(`/api/validate/${vtoken}`).send({ valid: false });
    expect(bad.status).toBe(200);
    expect(bad.body.status).toBe("invalid");

    const again = await request(app).post(`/api/validate/${vtoken}`).send({ valid: true });
    expect(again.status).toBe(409);

    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${res.body.token}`);
    expect(me.body.user.isBlocked).toBe(true);

    const contacts = await request(app).get("/api/contacts").set("Authorization", `Bearer ${res.body.token}`);
    expect(contacts.status).toBe(403);
    expect(contacts.body.code).toBe("BLOCKED");

    const unblockFail = await request(app)
      .post("/api/auth/logout-all")
      .set("Authorization", `Bearer ${res.body.token}`);
    expect(unblockFail.body.code).toBe("BLOCKED");

    const ask = await request(app)
      .post("/api/unblock-requests")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ message: "Please review this" });
    expect(ask.status).toBe(201);
  });

  it("returns 404 for unknown validate token", async () => {
    const res = await request(app).get("/api/validate/not-a-real-token");
    expect(res.status).toBe(404);
  });
});

describe("blocked users limited routes", () => {
  it("allows only me and unblock-requests", async () => {
    const { res } = await registerUser();
    await User.findByIdAndUpdate(res.body.user.id, { isBlocked: true, invalidCount: 9 });
    const token = res.body.token as string;
    const auth = { Authorization: `Bearer ${token}` };

    expect((await request(app).get("/api/auth/me").set(auth)).status).toBe(200);

    const un = await request(app).post("/api/unblock-requests").set(auth).send({ message: "help" });
    expect(un.status).toBe(201);

    const blockedPaths: Array<[string, string]> = [
      ["post", "/api/contacts"],
      ["get", "/api/sos/history"],
      ["get", "/api/evidence/images"],
      ["get", "/api/settings"],
      ["post", "/api/professionals/search"],
      ["post", "/api/chat"],
      ["get", "/api/questionnaire/risk"],
      ["get", "/api/questionnaire/myths"],
      ["post", "/api/driver-reports"],
      ["get", "/api/driver-reports/search?plate=AA1"],
    ];
    for (const [method, path] of blockedPaths) {
      const r =
        method === "post"
          ? await request(app)
              .post(path)
              .set(auth)
              .send({ query: "x", message: "hi", platform: "ride", plateNumber: "AA1", driverName: "d", description: "d" })
          : await request(app).get(path).set(auth);
      expect(r.status).toBe(403);
      expect(r.body.code).toBe("BLOCKED");
    }
  });
});

describe("evidence and user settings", () => {
  it("uploads, lists, deletes images and recordings", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    const img = await request(app)
      .post("/api/evidence/images")
      .set("Authorization", `Bearer ${token}`)
      .field("lat", "9.03")
      .field("lng", "38.74")
      .attach("file", Buffer.from("fake-image"), { filename: "a.png", contentType: "image/png" });
    expect(img.status).toBe(201);
    expect(img.body.kind).toBe("image");

    const rec = await request(app)
      .post("/api/evidence/recordings")
      .set("Authorization", `Bearer ${token}`)
      .attach("file", Buffer.from("fake-audio"), { filename: "a.m4a", contentType: "audio/mp4" });
    expect(rec.status).toBe(201);

    const images = await request(app).get("/api/evidence/images").set("Authorization", `Bearer ${token}`);
    expect(images.status).toBe(200);
    expect(images.body.images[0].url).toBe("https://signed.example/file");

    const recordings = await request(app)
      .get("/api/evidence/recordings")
      .set("Authorization", `Bearer ${token}`);
    expect(recordings.status).toBe(200);
    expect(recordings.body.recordings).toHaveLength(1);

    const del = await request(app)
      .delete(`/api/evidence/${img.body.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);

    const missing = await request(app)
      .delete("/api/evidence/64b64b64b64b64b64b64b64b")
      .set("Authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });

  it("rejects evidence without a file", async () => {
    const { res } = await registerUser();
    const img = await request(app)
      .post("/api/evidence/images")
      .set("Authorization", `Bearer ${res.body.token}`);
    expect(img.status).toBe(400);
  });

  it("gets and updates user settings", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    const contact = await request(app)
      .post("/api/contacts")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Sam" });
    const get = await request(app).get("/api/settings").set("Authorization", `Bearer ${token}`);
    expect(get.status).toBe(200);
    expect(get.body.evidenceSaveMode).toBe("manual");

    const put = await request(app)
      .put("/api/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        evidenceSaveMode: "automatic",
        autoSendPolice: true,
        autoSendContactIds: [contact.body.contact.id],
      });
    expect(put.status).toBe(200);
    expect(put.body.user.evidenceSaveMode).toBe("automatic");

    const bad = await request(app)
      .put("/api/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({ autoSendContactIds: ["64b64b64b64b64b64b64b64b"] });
    expect(bad.status).toBe(400);
  });
});

describe("AI endpoints", () => {
  it("searches professionals", async () => {
    const { res } = await registerUser();
    const ok = await request(app)
      .post("/api/professionals/search")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ query: "Bole" });
    expect(ok.status).toBe(200);
    expect(ok.body.professionals[0].phone).toBe("+251911223344");
  });

  it("returns a friendly error when professionals AI fails with no cache", async () => {
    mockedSearch.mockRejectedValue(new Error("down"));
    const { res } = await registerUser();
    const fail = await request(app)
      .post("/api/professionals/search")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({});
    expect(fail.status).toBe(503);
  });

  it("chats with a session id", async () => {
    const { res } = await registerUser();
    const chat = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ message: "I feel ashamed" });
    expect(chat.status).toBe(200);
    expect(chat.body.reply).toBe("I am here with you.");
    expect(chat.body.sessionId).toBeTruthy();
  });

  it("uses the selected language for AI responses and rejects unsupported languages", async () => {
    const { res } = await registerUser();
    const auth = { Authorization: `Bearer ${res.body.token as string}` };
    const chat = await request(app)
      .post("/api/chat")
      .set(auth)
      .send({ message: "Help me", language: "amharic" });
    expect(chat.status).toBe(200);
    expect(chat.body.language).toBe("amharic");
    const chatPrompt = mockedText.mock.calls[mockedText.mock.calls.length - 1][0];
    expect(chatPrompt).toContain("Amharic (አማርኛ)");

    const invalidChat = await request(app)
      .post("/api/chat")
      .set(auth)
      .send({ message: "Help me", language: "french" });
    expect(invalidChat.status).toBe(400);

    const invalidPros = await request(app)
      .post("/api/professionals/search")
      .set(auth)
      .send({ language: "french" });
    expect(invalidPros.status).toBe(400);

    const invalidQuestionnaire = await request(app)
      .get("/api/questionnaire/risk?language=french")
      .set(auth);
    expect(invalidQuestionnaire.status).toBe(400);
  });

  it("rejects empty chat messages", async () => {
    const { res } = await registerUser();
    const chat = await request(app)
      .post("/api/chat")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({ message: "" });
    expect(chat.status).toBe(400);
  });

  it("returns risk and myths questionnaires", async () => {
    const { res } = await registerUser();
    const token = res.body.token as string;
    const risk = await request(app).get("/api/questionnaire/risk").set("Authorization", `Bearer ${token}`);
    expect(risk.status).toBe(200);
    expect(risk.body.questions.length).toBe(12);
    expect(risk.body.questions[0]).toHaveProperty("understandThisQuestion");

    const riskAmharic = await request(app)
      .get("/api/questionnaire/risk?language=amharic")
      .set("Authorization", `Bearer ${token}`);
    expect(riskAmharic.status).toBe(200);
    expect(riskAmharic.body.language).toBe("amharic");
    expect(riskAmharic.body.questions[0].question).toMatch(/[\u1200-\u137F]/);

    const myths = await request(app).get("/api/questionnaire/myths").set("Authorization", `Bearer ${token}`);
    expect(myths.status).toBe(200);
    expect(myths.body.questions.length).toBe(10);
    expect(typeof myths.body.questions[0].answer).toBe("boolean");

    const mythsAmharic = await request(app)
      .get("/api/questionnaire/myths?language=amharic")
      .set("Authorization", `Bearer ${token}`);
    expect(mythsAmharic.status).toBe(200);
    expect(mythsAmharic.body.language).toBe("amharic");
    expect(mythsAmharic.body.questions[0].statement).toMatch(/[\u1200-\u137F]/);
  });
});

describe("driver reports auto-publish", () => {
  it("publishes immediately when driverReportsAutoPublish is true", async () => {
    const { res } = await registerUser();
    const created = await request(app)
      .post("/api/driver-reports")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({
        platform: "yango",
        plateNumber: "aa-12 345",
        driverName: "Abebe",
        description: "Unsafe driving",
      });
    expect(created.status).toBe(201);
    expect(created.body.plateNumber).toBe("AA12345");
    expect(created.body.status).toBe("approved");

    const search = await request(app)
      .get("/api/driver-reports/search")
      .query({ plate: "AA-12345" })
      .set("Authorization", `Bearer ${res.body.token}`);
    expect(search.status).toBe(200);
    expect(search.body.reports).toHaveLength(1);
  });

  it("stays pending when auto-publish is off and is hidden from search", async () => {
    await AppSettings.updateOne({}, { driverReportsAutoPublish: false });
    clearSettingsCache();
    const { res } = await registerUser();
    const created = await request(app)
      .post("/api/driver-reports")
      .set("Authorization", `Bearer ${res.body.token}`)
      .send({
        platform: "ride",
        plateNumber: "ET999",
        driverName: "Kebede",
        description: "Harassment",
      });
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("pending");

    const search = await request(app)
      .get("/api/driver-reports/search")
      .query({ plate: "ET999" })
      .set("Authorization", `Bearer ${res.body.token}`);
    expect(search.body.reports).toHaveLength(0);

    const missingPlate = await request(app)
      .get("/api/driver-reports/search")
      .set("Authorization", `Bearer ${res.body.token}`);
    expect(missingPlate.status).toBe(400);
  });
});

describe("admin API", () => {
  it("logs in and rejects bad password", async () => {
    const ok = await request(app)
      .post("/api/admin/login")
      .send({ email: "admin@lanchi.local", password: "ChangeMeAdmin1" });
    expect(ok.status).toBe(200);
    const bad = await request(app)
      .post("/api/admin/login")
      .send({ email: "admin@lanchi.local", password: "nope-nope" });
    expect(bad.status).toBe(401);
  });

  it("updates password", async () => {
    const token = await adminToken();
    const ok = await request(app)
      .put("/api/admin/password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "ChangeMeAdmin1", newPassword: "NewerPass1" });
    expect(ok.status).toBe(200);
    const bad = await request(app)
      .put("/api/admin/password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "wrong", newPassword: "NewerPass2" });
    expect(bad.status).toBe(401);
  });

  it("gets and updates settings", async () => {
    const token = await adminToken();
    const get = await request(app).get("/api/admin/settings").set("Authorization", `Bearer ${token}`);
    expect(get.status).toBe(200);
    expect(get.body.testMode).toBe(true);
    const put = await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({ testMode: false, maxInvalidReports: 3, aiQuestionCount: 8 });
    expect(put.status).toBe(200);
    expect(put.body.testMode).toBe(false);
    expect(put.body.maxInvalidReports).toBe(3);
  });

  it("lists users and blocks/unblocks", async () => {
    const { res } = await registerUser({ name: "Target" });
    const token = await adminToken();
    const list = await request(app).get("/api/admin/users").set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.users.some((u: { id: string }) => u.id === res.body.user.id)).toBe(true);

    const block = await request(app)
      .put(`/api/admin/users/${res.body.user.id}/block`)
      .set("Authorization", `Bearer ${token}`);
    expect(block.body.isBlocked).toBe(true);

    const unblock = await request(app)
      .put(`/api/admin/users/${res.body.user.id}/unblock`)
      .set("Authorization", `Bearer ${token}`);
    expect(unblock.body.isBlocked).toBe(false);

    const missing = await request(app)
      .put("/api/admin/users/64b64b64b64b64b64b64b64b/block")
      .set("Authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });

  it("handles unblock requests, papers, questionnaires, drivers, sos, telegram group", async () => {
    const userReg = await registerUser();
    await User.findByIdAndUpdate(userReg.res.body.user.id, { isBlocked: true });
    const reqRow = await request(app)
      .post("/api/unblock-requests")
      .set("Authorization", `Bearer ${userReg.res.body.token}`)
      .send({ message: "please" });

    const token = await adminToken();
    const listed = await request(app)
      .get("/api/admin/unblock-requests")
      .set("Authorization", `Bearer ${token}`);
    expect(listed.status).toBe(200);

    const decide = await request(app)
      .put(`/api/admin/unblock-requests/${reqRow.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ action: "approve" });
    expect(decide.body.status).toBe("approved");

    const paper = await request(app)
      .post("/api/admin/papers")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Notes", text: "GBV research for Ethiopia." });
    expect(paper.status).toBe(201);

    const papers = await request(app).get("/api/admin/papers").set("Authorization", `Bearer ${token}`);
    expect(papers.body.papers).toHaveLength(1);

    const regen = await request(app)
      .post("/api/admin/questionnaires/regenerate")
      .set("Authorization", `Bearer ${token}`)
      .send({ module: "risk" });
    expect(regen.status).toBe(200);

    await request(app)
      .put("/api/admin/settings")
      .set("Authorization", `Bearer ${token}`)
      .send({ driverReportsAutoPublish: false });

    const freshUser = await registerUser();
    const dr = await request(app)
      .post("/api/driver-reports")
      .set("Authorization", `Bearer ${freshUser.res.body.token}`)
      .send({
        platform: "feres",
        plateNumber: "BB1",
        driverName: "D",
        description: "report",
      });
    const adminDrivers = await request(app)
      .get("/api/admin/driver-reports")
      .set("Authorization", `Bearer ${token}`);
    expect(adminDrivers.status).toBe(200);
    const upd = await request(app)
      .put(`/api/admin/driver-reports/${dr.body.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "approved" });
    expect(upd.body.status).toBe("approved");

    await linkTelegram(freshUser.res.body.user.id);
    await TelegramContact.create({ phone: "+251938532839", chatId: "TEST-CHAT", isGroup: false });
    await request(app)
      .post("/api/sos")
      .set("Authorization", `Bearer ${freshUser.res.body.token}`)
      .send({ lat: 9.1, lng: 38.8 });
    const sosList = await request(app).get("/api/admin/sos-reports").set("Authorization", `Bearer ${token}`);
    expect(sosList.status).toBe(200);
    expect(sosList.body.reports.length).toBeGreaterThan(0);

    const group = await request(app)
      .post("/api/admin/telegram-group-link")
      .set("Authorization", `Bearer ${token}`)
      .send({ phone: "0111111111", chatId: "-10099" });
    expect(group.status).toBe(200);
    expect(group.body.isGroup).toBe(true);

    const delPaper = await request(app)
      .delete(`/api/admin/papers/${paper.body.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delPaper.status).toBe(200);

    const delMissing = await request(app)
      .delete("/api/admin/papers/64b64b64b64b64b64b64b64b")
      .set("Authorization", `Bearer ${token}`);
    expect(delMissing.status).toBe(404);
  });

  it("rejects admin routes without a token", async () => {
    const res = await request(app).get("/api/admin/users");
    expect(res.status).toBe(401);
  });
});

describe("helpers", () => {
  it("buildLink uses the bot username", () => {
    expect(buildLink("u", "abc")).toBe("https://t.me/lanchi_test_bot?start=u_abc");
  });

  it("creates first admin only once", async () => {
    await ensureFirstAdmin();
    expect(await Admin.countDocuments()).toBe(1);
  });
});

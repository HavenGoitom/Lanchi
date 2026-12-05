jest.mock("../src/services/telegramService", () => ({
  sendTelegram: jest.fn().mockResolvedValue("sent"),
  createBot: jest.fn().mockReturnValue(null),
  getBot: jest.fn().mockReturnValue(null),
  setBot: jest.fn(),
}));

jest.mock("../src/services/cloudinaryService", () => ({
  uploadAuthenticated: jest.fn().mockResolvedValue({ publicId: "lanchi/test-asset" }),
  signedUrl: jest.fn().mockReturnValue("https://signed.example/file"),
  destroyAsset: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("../src/services/geminiService", () => {
  const actual = jest.requireActual("../src/services/geminiService") as typeof import("../src/services/geminiService");
  return {
    ...actual,
    generateWithSearch: jest.fn(),
    generateText: jest.fn(),
  };
});

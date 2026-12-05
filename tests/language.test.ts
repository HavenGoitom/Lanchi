import { languageSchema } from "../src/utils/language";

describe("language selection", () => {
  it.each(["amharic", "english"])("accepts %s", (language) => {
    expect(languageSchema.parse(language)).toBe(language);
  });

  it("rejects unsupported language values", () => {
    expect(() => languageSchema.parse("french")).toThrow();
  });
});

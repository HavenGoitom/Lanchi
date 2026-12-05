import { ResearchPaper } from "../models/ResearchPaper";

const FALLBACK_RESEARCH = `Gender-based violence in Ethiopia includes physical, sexual, emotional, economic and digital abuse. Survivors are never to blame. Substance use, clothing, or a survivor's behaviour does not cause abuse. Coercive control, isolation from family, monitoring phones, withholding money, and threats are warning signs. Shame and stigma keep people silent; warmth and belief help. Immediate danger requires emergency help. This text is an internal fallback until administrators upload research papers.`;

export async function getResearchText(): Promise<string> {
  const papers = await ResearchPaper.find().sort({ createdAt: -1 }).limit(20);
  if (papers.length === 0) return FALLBACK_RESEARCH;
  const joined = papers.map((p) => `# ${p.title}\n${p.text}`).join("\n\n");
  return joined.slice(0, 28000);
}

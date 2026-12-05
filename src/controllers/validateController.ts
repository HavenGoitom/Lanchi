import type { Request, Response } from "express";
import { z } from "zod";
import { Evidence } from "../models/Evidence";
import { SOSReport } from "../models/SOSReport";
import { User } from "../models/User";
import { signedUrl } from "../services/cloudinaryService";
import { getSettings } from "../services/settingsService";
import { AppError, asyncHandler } from "../utils/errors";
import { mapsLink } from "../utils/maps";

export const validateBodySchema = z.object({
  valid: z.boolean(),
});

const DAY_MS = 24 * 60 * 60 * 1000;
const ADDIS_OFFSET_MS = 3 * 60 * 60 * 1000; // Africa/Addis_Ababa is UTC+3.

function formatTime(date: Date): string {
  return date.toLocaleString("en-GB", {
    timeZone: "Africa/Addis_Ababa",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusMeta(status: string): { label: string; tone: string } {
  if (status === "valid") return { label: "Verified real", tone: "ok" };
  if (status === "invalid") return { label: "Marked fake", tone: "bad" };
  return { label: "Pending review", tone: "warn" };
}

/** Evidence captured for this woman on the same calendar day as the report. */
async function evidenceForDay(userId: unknown, occurredAt: Date) {
  const shifted = occurredAt.getTime() + ADDIS_OFFSET_MS;
  const dayStart = new Date(Math.floor(shifted / DAY_MS) * DAY_MS - ADDIS_OFFSET_MS);
  const dayEnd = new Date(dayStart.getTime() + DAY_MS);
  return Evidence.find({ userId, createdAt: { $gte: dayStart, $lt: dayEnd } }).sort({ createdAt: 1 });
}

function evidenceHtml(items: Array<{ kind: string; url: string; originalName: string; createdAt: Date }>): string {
  if (!items.length) {
    return `<p class="empty">No images or voice recordings were attached for this day.</p>`;
  }
  const cards = items
    .map((item) => {
      const isAudio = /\.(mp3|wav|m4a|ogg|aac|oga)$/i.test(item.originalName);
      const media = item.kind === "image"
        ? `<a href="${esc(item.url)}" target="_blank" rel="noreferrer"><img src="${esc(item.url)}" alt="Evidence image" loading="lazy"/></a>`
        : isAudio
          ? `<audio controls preload="none" src="${esc(item.url)}"></audio>`
          : `<video controls preload="metadata" src="${esc(item.url)}"></video>`;
      return `<figure class="evidence">${media}<figcaption>${esc(item.kind === "image" ? "Image" : "Voice recording")} · ${esc(formatTime(new Date(item.createdAt)))}</figcaption></figure>`;
    })
    .join("");
  return `<div class="evidence-grid">${cards}</div>`;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

function pageHtml(opts: {
  token: string;
  id: string;
  name: string;
  phone: string;
  map: string;
  time: string;
  status: string;
  done: boolean;
  evidence: string;
}): string {
  const disabled = opts.done ? "disabled" : "";
  const meta = statusMeta(opts.status);
  const note = opts.done
    ? `<p class="already">This report was already reviewed.</p>`
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="robots" content="noindex"/>
<title>Emergency details</title>
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4f2f8;color:#241f2e;line-height:1.5}
.wrap{max-width:34rem;margin:0 auto;padding:1.5rem 1rem 3rem}
.hero{background:linear-gradient(135deg,#6d4fc4,#a56fe0);color:#fff;border-radius:20px;padding:1.4rem 1.3rem;box-shadow:0 12px 30px rgba(109,79,196,.28)}
.hero .eyebrow{font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;opacity:.85}
.hero h1{margin:.3rem 0 0;font-size:1.35rem}
.card{background:#fff;border-radius:18px;padding:1.2rem 1.2rem;margin-top:1rem;box-shadow:0 6px 20px rgba(36,31,46,.07)}
.card h2{margin:0 0 .8rem;font-size:.95rem;letter-spacing:.02em;color:#5b4a86;text-transform:uppercase}
.row{display:flex;justify-content:space-between;gap:1rem;padding:.55rem 0;border-bottom:1px solid #f0edf5}
.row:last-child{border-bottom:0}
.row span{color:#8b8399;font-size:.85rem}
.row b{text-align:right;font-size:.9rem;font-weight:600;word-break:break-word}
.pill{display:inline-block;border-radius:99px;padding:.3rem .8rem;font-size:.78rem;font-weight:700}
.pill.warn{background:#fdf1dc;color:#a9741a}
.pill.ok{background:#e2f6e8;color:#1f8a44}
.pill.bad{background:#fde6e6;color:#c03434}
.map-btn{display:inline-flex;align-items:center;gap:.4rem;margin-top:.7rem;background:#efe9fb;color:#5c3fae;text-decoration:none;font-weight:600;font-size:.85rem;padding:.55rem .9rem;border-radius:12px}
.evidence-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(9rem,1fr));gap:.8rem}
.evidence{margin:0;background:#faf8fe;border:1px solid #efeaf8;border-radius:14px;overflow:hidden}
.evidence img,.evidence video{width:100%;height:9rem;object-fit:cover;display:block;background:#efeaf8}
.evidence audio{width:100%;padding:.6rem}
.evidence figcaption{font-size:.72rem;color:#7d7490;padding:.45rem .6rem}
.empty{color:#8b8399;font-size:.85rem;margin:0}
.already{margin:.8rem 0 0;font-size:.82rem;color:#a9741a}
.actions{display:flex;gap:.7rem;margin-top:1rem}
.actions button{flex:1;border:0;border-radius:14px;padding:.95rem;font-size:.95rem;font-weight:700;cursor:pointer;color:#fff}
#yes{background:#1f9d55}
#no{background:#d04545}
.actions button:disabled{opacity:.45;cursor:not-allowed}
#msg{margin-top:.9rem;font-size:.88rem;min-height:1.2rem}
</style></head>
<body>
<div class="wrap">
  <div class="hero"><div class="eyebrow">Lanchy Safe · Emergency review</div><h1>Emergency details</h1></div>
  <div class="card">
    <div class="row"><span>Status</span><b><span class="pill ${meta.tone}">${esc(meta.label)}</span></b></div>
    <div class="row"><span>Emergency ID</span><b>${esc(opts.id)}</b></div>
    <div class="row"><span>Full name</span><b>${esc(opts.name)}</b></div>
    <div class="row"><span>Phone</span><b>${esc(opts.phone)}</b></div>
    <div class="row"><span>Time</span><b>${esc(opts.time)}</b></div>
    <a class="map-btn" href="${esc(opts.map)}" target="_blank" rel="noreferrer">📍 Open Google Maps location</a>
    ${note}
  </div>
  <div class="card">
    <h2>Evidence</h2>
    ${opts.evidence}
  </div>
  <div class="card">
    <h2>Review</h2>
    <div class="actions">
      <button id="yes" ${disabled}>Mark REAL</button>
      <button id="no" ${disabled}>Mark FAKE</button>
    </div>
    <p id="msg"></p>
  </div>
</div>
<script>
const token = ${JSON.stringify(opts.token)};
async function send(valid){
  const res = await fetch("/api/validate/"+token, {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({valid})
  });
  const data = await res.json();
  document.getElementById("msg").textContent = res.ok ? "Saved. Thank you." : (data.message || "Could not save");
  document.getElementById("yes").disabled = true;
  document.getElementById("no").disabled = true;
}
document.getElementById("yes").onclick = () => send(true);
document.getElementById("no").onclick = () => send(false);
</script>
</body></html>`;
}

export const validatePage = asyncHandler(async (req: Request, res: Response) => {
  const report = await SOSReport.findOne({ validationToken: req.params.token });
  if (!report) {
    res.status(404).type("html").send("<!DOCTYPE html><p>Invalid or expired link.</p>");
    return;
  }
  const user = await User.findById(report.userId);
  const rows = await evidenceForDay(report.userId, report.occurredAt);
  let evidence = `<p class="empty">No images or voice recordings were attached for this day.</p>`;
  try {
    evidence = evidenceHtml(
      rows.map((row) => ({
        kind: row.kind,
        url: signedUrl(row.publicId, row.resourceType),
        originalName: row.originalName,
        createdAt: row.createdAt,
      }))
    );
  } catch {
    /* Cloudinary not configured: still render the review page. */
  }
  res.type("html").send(
    pageHtml({
      token: req.params.token as string,
      id: String(report._id),
      name: user?.name ?? "Unknown",
      phone: user?.phone ?? "Unknown",
      map: mapsLink(report.lat, report.lng),
      time: formatTime(report.occurredAt),
      status: report.validity,
      done: report.validity !== "pending",
      evidence,
    })
  );
});

export const validateGet = asyncHandler(async (req: Request, res: Response) => {
  const report = await SOSReport.findOne({ validationToken: req.params.token });
  if (!report) throw new AppError(404, "NOT_FOUND", "Invalid or expired link");
  res.json({ time: report.occurredAt, status: report.validity });
});

export const validatePost = asyncHandler(async (req: Request, res: Response) => {
  const { valid } = validateBodySchema.parse(req.body);
  const report = await SOSReport.findOne({ validationToken: req.params.token });
  if (!report) throw new AppError(404, "NOT_FOUND", "Invalid or expired link");
  if (report.validity !== "pending") {
    throw new AppError(409, "ALREADY_VALIDATED", "This report was already validated");
  }
  report.validity = valid ? "valid" : "invalid";
  report.validatedAt = new Date();
  await report.save();

  if (!valid) {
    const user = await User.findById(report.userId);
    if (user) {
      user.invalidCount += 1;
      const settings = await getSettings();
      if (user.invalidCount >= settings.maxInvalidReports) {
        user.isBlocked = true;
      }
      await user.save();
    }
  }

  res.json({ status: report.validity });
});

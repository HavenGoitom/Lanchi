import type { Request, Response } from "express";
import { z } from "zod";
import { SOSReport } from "../models/SOSReport";
import { User } from "../models/User";
import { getSettings } from "../services/settingsService";
import { AppError, asyncHandler } from "../utils/errors";

export const validateBodySchema = z.object({
  valid: z.boolean(),
});

function pageHtml(opts: { token: string; time: string; status: string; done: boolean }): string {
  const disabled = opts.done ? "disabled" : "";
  const note = opts.done ? `<p>This report was already marked: ${opts.status}.</p>` : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Validate report</title>
<style>
body{font-family:system-ui,sans-serif;max-width:28rem;margin:2rem auto;padding:0 1rem;line-height:1.4}
button{margin-right:.5rem;padding:.6rem 1rem;font-size:1rem;cursor:pointer}
button:disabled{opacity:.5;cursor:not-allowed}
#msg{margin-top:1rem}
</style></head>
<body>
<h1>SOS report</h1>
<p>Time: ${opts.time}</p>
<p>Status: ${opts.status}</p>
${note}
<p>
<button id="yes" ${disabled}>Report valid</button>
<button id="no" ${disabled}>Report not valid</button>
</p>
<p id="msg"></p>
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
  res.type("html").send(
    pageHtml({
      token: req.params.token as string,
      time: report.occurredAt.toISOString(),
      status: report.validity,
      done: report.validity !== "pending",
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

import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      code: "VALIDATION_ERROR",
      message: "Invalid input",
      errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ code: err.code, message: err.message });
    return;
  }
  const anyErr = err as { status?: number; code?: string; message?: string; name?: string };
  if (anyErr?.code === "INVALID_PHONE" || anyErr?.status === 400) {
    res.status(400).json({ code: anyErr.code ?? "BAD_REQUEST", message: anyErr.message ?? "Bad request" });
    return;
  }
  if (anyErr?.name === "MulterError") {
    res.status(400).json({ code: "UPLOAD_ERROR", message: "File upload failed" });
    return;
  }
  res.status(500).json({ code: "INTERNAL", message: "Something went wrong" });
}

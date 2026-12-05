import type { Request, Response } from "express";
import { z } from "zod";
import { TrustedContact } from "../models/TrustedContact";
import { createContactLink } from "../services/linkTokenService";
import { AppError, asyncHandler } from "../utils/errors";
import { normalizeEthiopianPhone } from "../utils/phone";

export const createContactSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().min(8).max(20).optional(),
});

export const createContact = asyncHandler(async (req: Request, res: Response) => {
  const body = createContactSchema.parse(req.body);
  const count = await TrustedContact.countDocuments({ userId: req.user!.userId });
  if (count >= 5) throw new AppError(400, "CONTACT_LIMIT", "Maximum 5 trusted contacts");
  const phone = body.phone ? normalizeEthiopianPhone(body.phone) : null;
  if (body.phone && !phone) throw new AppError(400, "INVALID_PHONE", "Invalid Ethiopian phone number");
  const contact = await TrustedContact.create({
    userId: req.user!.userId,
    name: body.name.trim(),
    phone,
  });
  const { url } = await createContactLink(String(contact._id));
  res.status(201).json({
    contact: serialize(contact),
    inviteLink: url,
  });
});

export const listContacts = asyncHandler(async (req: Request, res: Response) => {
  const rows = await TrustedContact.find({ userId: req.user!.userId }).sort({ createdAt: 1 });
  res.json({ contacts: rows.map(serialize) });
});

export const inviteContact = asyncHandler(async (req: Request, res: Response) => {
  const contact = await TrustedContact.findOne({ _id: req.params.id, userId: req.user!.userId });
  if (!contact) throw new AppError(404, "NOT_FOUND", "Contact not found");
  const { url } = await createContactLink(String(contact._id));
  res.json({ inviteLink: url });
});

export const deleteContact = asyncHandler(async (req: Request, res: Response) => {
  const contact = await TrustedContact.findOneAndDelete({ _id: req.params.id, userId: req.user!.userId });
  if (!contact) throw new AppError(404, "NOT_FOUND", "Contact not found");
  res.json({ ok: true });
});

function serialize(c: { _id: unknown; name: string; phone: string | null; telegramChatId: string | null }) {
  return {
    id: String(c._id),
    name: c.name,
    phone: c.phone,
    linked: Boolean(c.telegramChatId),
  };
}

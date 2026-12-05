import type { Request, Response } from "express";
import { z } from "zod";
import { FACILITY_CATEGORIES, VERIFICATION_STATUSES } from "../models/MentalHealthFacility";
import {
  createFacility,
  deleteFacility,
  getFacility,
  listFacilities,
  updateFacility,
} from "../services/mentalHealthService";
import { AppError, asyncHandler } from "../utils/errors";

const categorySchema = z.enum(FACILITY_CATEGORIES);
const verificationSchema = z.enum(VERIFICATION_STATUSES);

export const directoryQuerySchema = z.object({
  q: z.string().max(200).optional(),
  category: categorySchema.optional(),
  city: z.string().max(120).optional(),
});

const phoneList = z.array(z.string().min(1).max(30)).max(10).optional();
const serviceList = z.array(z.string().min(1).max(40)).max(12).optional();

export const facilityCreateSchema = z.object({
  facilityName: z.string().min(2).max(200),
  facilityCategory: categorySchema,
  description: z.string().max(1000).optional(),
  city: z.string().max(120).optional(),
  subCity: z.string().max(120).optional(),
  specificLocation: z.string().max(300).optional(),
  phoneNumbers: phoneList,
  services: serviceList,
  sourceUrl: z.string().max(500).optional(),
  verificationStatus: verificationSchema.optional(),
});

export const facilityUpdateSchema = facilityCreateSchema.partial();

export const listDirectory = asyncHandler(async (req: Request, res: Response) => {
  const { q, category, city } = directoryQuerySchema.parse(req.query);
  const facilities = await listFacilities({ q, category, city });
  res.json({ facilities });
});

export const getDirectoryItem = asyncHandler(async (req: Request, res: Response) => {
  const facility = await getFacility(req.params.id);
  if (!facility) throw new AppError(404, "NOT_FOUND", "Facility not found");
  res.json({ facility });
});

export const createFacilityAdmin = asyncHandler(async (req: Request, res: Response) => {
  const body = facilityCreateSchema.parse(req.body);
  const facility = await createFacility(body);
  res.status(201).json({ facility });
});

export const updateFacilityAdmin = asyncHandler(async (req: Request, res: Response) => {
  const body = facilityUpdateSchema.parse(req.body);
  const facility = await updateFacility(req.params.id, body);
  if (!facility) throw new AppError(404, "NOT_FOUND", "Facility not found");
  res.json({ facility });
});

export const deleteFacilityAdmin = asyncHandler(async (req: Request, res: Response) => {
  const ok = await deleteFacility(req.params.id);
  if (!ok) throw new AppError(404, "NOT_FOUND", "Facility not found");
  res.json({ ok: true });
});

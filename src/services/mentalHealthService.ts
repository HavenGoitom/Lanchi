import mongoose from "mongoose";
import {
  FACILITY_CATEGORIES,
  MentalHealthFacility,
  VERIFICATION_STATUSES,
  type FacilityCategory,
  type MentalHealthFacilityDoc,
  type VerificationStatus,
} from "../models/MentalHealthFacility";
import { FACILITY_SEED } from "./mentalHealthSeedData";

export interface FacilityView {
  id: string;
  facilityName: string;
  facilityCategory: FacilityCategory;
  description: string;
  city: string;
  subCity: string;
  specificLocation: string;
  phoneNumbers: string[];
  services: string[];
  sourceUrl: string;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeFacility(doc: MentalHealthFacilityDoc): FacilityView {
  return {
    id: String(doc._id),
    facilityName: doc.facilityName,
    facilityCategory: doc.facilityCategory,
    description: doc.description,
    city: doc.city,
    subCity: doc.subCity,
    specificLocation: doc.specificLocation,
    phoneNumbers: doc.phoneNumbers ?? [],
    services: doc.services ?? [],
    sourceUrl: doc.sourceUrl,
    verificationStatus: doc.verificationStatus,
    lastVerifiedAt: doc.lastVerifiedAt ? doc.lastVerifiedAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface ListFacilityOptions {
  q?: string;
  category?: string;
  city?: string;
}

/** Browse / search the directory. Only real stored records are ever returned. */
export async function listFacilities(options: ListFacilityOptions = {}): Promise<FacilityView[]> {
  const filter: Record<string, unknown> = {};
  if (options.category && (FACILITY_CATEGORIES as readonly string[]).includes(options.category)) {
    filter.facilityCategory = options.category;
  }
  if (options.city?.trim()) {
    filter.city = new RegExp(escapeRegex(options.city.trim()), "i");
  }
  if (options.q?.trim()) {
    const term = new RegExp(escapeRegex(options.q.trim()), "i");
    filter.$or = [
      { facilityName: term },
      { city: term },
      { subCity: term },
      { specificLocation: term },
      { services: term },
    ];
  }
  const rows = await MentalHealthFacility.find(filter).sort({ facilityName: 1 }).limit(500);
  return rows.map(serializeFacility);
}

export async function getFacility(id: string): Promise<FacilityView | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await MentalHealthFacility.findById(id);
  return doc ? serializeFacility(doc) : null;
}

export interface FacilityInput {
  facilityName: string;
  facilityCategory: FacilityCategory;
  description?: string;
  city?: string;
  subCity?: string;
  specificLocation?: string;
  phoneNumbers?: string[];
  services?: string[];
  sourceUrl?: string;
  verificationStatus?: VerificationStatus;
}

export async function createFacility(input: FacilityInput): Promise<FacilityView> {
  const doc = await MentalHealthFacility.create({
    ...input,
    description: input.description ?? "",
    city: input.city ?? "",
    subCity: input.subCity ?? "",
    specificLocation: input.specificLocation ?? "",
    phoneNumbers: input.phoneNumbers ?? [],
    services: input.services ?? [],
    sourceUrl: input.sourceUrl ?? "",
    verificationStatus: input.verificationStatus ?? "unverified",
    lastVerifiedAt: input.verificationStatus === "verified" ? new Date() : null,
  });
  return serializeFacility(doc);
}

export async function updateFacility(id: string, input: Partial<FacilityInput>): Promise<FacilityView | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await MentalHealthFacility.findById(id);
  if (!doc) return null;
  if (input.facilityName !== undefined) doc.facilityName = input.facilityName;
  if (input.facilityCategory !== undefined) doc.facilityCategory = input.facilityCategory;
  if (input.description !== undefined) doc.description = input.description;
  if (input.city !== undefined) doc.city = input.city;
  if (input.subCity !== undefined) doc.subCity = input.subCity;
  if (input.specificLocation !== undefined) doc.specificLocation = input.specificLocation;
  if (input.phoneNumbers !== undefined) doc.phoneNumbers = input.phoneNumbers;
  if (input.services !== undefined) doc.services = input.services;
  if (input.sourceUrl !== undefined) doc.sourceUrl = input.sourceUrl;
  if (input.verificationStatus !== undefined) {
    doc.verificationStatus = input.verificationStatus;
    doc.lastVerifiedAt = input.verificationStatus === "verified" ? new Date() : null;
  }
  await doc.save();
  return serializeFacility(doc);
}

export async function deleteFacility(id: string): Promise<boolean> {
  if (!mongoose.isValidObjectId(id)) return false;
  const doc = await MentalHealthFacility.findByIdAndDelete(id);
  return Boolean(doc);
}

export function isVerificationStatus(value: string): value is VerificationStatus {
  return (VERIFICATION_STATUSES as readonly string[]).includes(value);
}

/** Idempotently insert the initial research records when the collection is empty. */
export async function ensureFacilitiesSeeded(): Promise<number> {
  if ((await MentalHealthFacility.countDocuments()) > 0) return 0;
  await MentalHealthFacility.insertMany(FACILITY_SEED);
  return FACILITY_SEED.length;
}

/**
 * Compact, factual directory text for the AI prompt. The assistant may only
 * reference facilities that exist here — it must never invent contacts.
 */
export async function buildDirectoryContext(): Promise<string> {
  const rows = await MentalHealthFacility.find().sort({ facilityName: 1 }).limit(200);
  if (rows.length === 0) return "";
  return rows
    .map((row) => {
      const parts = [
        row.facilityName,
        `category: ${row.facilityCategory}`,
        row.services.length ? `services: ${row.services.join(", ")}` : "",
        [row.city, row.subCity, row.specificLocation].filter(Boolean).join(", "),
        row.phoneNumbers.length ? `phone: ${row.phoneNumbers.join(" / ")}` : "",
        `status: ${row.verificationStatus}`,
      ];
      return `- ${parts.filter(Boolean).join(" | ")}`;
    })
    .join("\n");
}

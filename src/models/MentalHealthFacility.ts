import mongoose, { Document, Model, Schema } from "mongoose";

// Category and service vocabulary shared by the directory UI and the AI prompt.
export const FACILITY_CATEGORIES = [
  "psychiatric_hospital",
  "psychiatry",
  "psychology",
  "counselling",
  "psychotherapy",
  "rehabilitation",
  "mental_health",
  "general_hospital",
] as const;

export type FacilityCategory = (typeof FACILITY_CATEGORIES)[number];

export const VERIFICATION_STATUSES = ["verified", "unverified"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export interface MentalHealthFacilityDoc extends Document {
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
  lastVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<MentalHealthFacilityDoc>(
  {
    facilityName: { type: String, required: true, trim: true },
    facilityCategory: { type: String, enum: FACILITY_CATEGORIES, required: true, index: true },
    description: { type: String, default: "" },
    city: { type: String, default: "", index: true },
    subCity: { type: String, default: "" },
    specificLocation: { type: String, default: "" },
    phoneNumbers: { type: [String], default: [] },
    services: { type: [String], default: [] },
    sourceUrl: { type: String, default: "" },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: "unverified",
      index: true,
    },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const MentalHealthFacility: Model<MentalHealthFacilityDoc> =
  mongoose.models.MentalHealthFacility ||
  mongoose.model<MentalHealthFacilityDoc>("MentalHealthFacility", schema);

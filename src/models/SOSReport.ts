import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type DeliveryStatus = "sent" | "failed" | "not_on_telegram" | "not_linked";
export type ValidityStatus = "pending" | "valid" | "invalid";
export type RecipientType = "contact" | "police" | "traffic";

export interface SOSRecipient {
  type: RecipientType;
  name: string;
  phone: string | null;
  status: DeliveryStatus;
}

export interface SosDiscovery {
  category: "police" | "traffic";
  name: string;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  sourceUrl: string | null;
}

export interface SosSource {
  title: string;
  uri: string;
}

export interface SOSReportDoc extends Document {
  userId: Types.ObjectId;
  lat: number;
  lng: number;
  occurredAt: Date;
  validity: ValidityStatus;
  validationToken: string;
  validatedAt: Date | null;
  recipients: SOSRecipient[];
  police: { name: string; phone: string | null; address: string | null };
  traffic: { name: string; phone: string | null; address: string | null };
  discoveries: SosDiscovery[];
  policeSources: SosSource[];
  trafficSources: SosSource[];
}

const schema = new Schema<SOSReportDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    occurredAt: { type: Date, required: true },
    validity: { type: String, enum: ["pending", "valid", "invalid"], default: "pending" },
    validationToken: { type: String, required: true, unique: true, index: true },
    validatedAt: { type: Date, default: null },
    recipients: [
      {
        type: { type: String, enum: ["contact", "police", "traffic"], required: true },
        name: { type: String, required: true },
        phone: { type: String, default: null },
        status: {
          type: String,
          enum: ["sent", "failed", "not_on_telegram", "not_linked"],
          required: true,
        },
      },
    ],
    police: {
      name: { type: String, default: "" },
      phone: { type: String, default: null },
      address: { type: String, default: null },
    },
    traffic: {
      name: { type: String, default: "" },
      phone: { type: String, default: null },
      address: { type: String, default: null },
    },
    discoveries: {
      type: [
        {
          category: { type: String, enum: ["police", "traffic"], required: true },
          name: { type: String, required: true },
          phone: { type: String, default: null },
          address: { type: String, default: null },
          lat: { type: Number, default: null },
          lng: { type: Number, default: null },
          sourceUrl: { type: String, default: null },
        },
      ],
      default: [],
    },
    policeSources: { type: [{ title: String, uri: String }], default: [] },
    trafficSources: { type: [{ title: String, uri: String }], default: [] },
  },
  { timestamps: true }
);

export const SOSReport: Model<SOSReportDoc> =
  mongoose.models.SOSReport || mongoose.model<SOSReportDoc>("SOSReport", schema);

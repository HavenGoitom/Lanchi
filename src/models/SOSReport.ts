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
  },
  { timestamps: true }
);

export const SOSReport: Model<SOSReportDoc> =
  mongoose.models.SOSReport || mongoose.model<SOSReportDoc>("SOSReport", schema);

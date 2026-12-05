import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type EvidenceSaveMode = "automatic" | "manual";
export type SosDefaultMode = "automatic" | "manual";

export interface UserDoc extends Document {
  name: string;
  phone: string;
  faydaCiphertext: string;
  faydaIv: string;
  faydaTag: string;
  faydaHash: string;
  passwordHash: string;
  telegramChatId: string | null;
  tokenVersion: number;
  isBlocked: boolean;
  invalidCount: number;
  evidenceSaveMode: EvidenceSaveMode;
  sosDefaultMode: SosDefaultMode;
  autoSendPolice: boolean;
  autoSendTraffic: boolean;
  autoSendContactIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<UserDoc>(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true, index: true },
    faydaCiphertext: { type: String, required: true, select: false },
    faydaIv: { type: String, required: true, select: false },
    faydaTag: { type: String, required: true, select: false },
    faydaHash: { type: String, required: true, unique: true, select: false },
    passwordHash: { type: String, required: true, select: false },
    telegramChatId: { type: String, default: null },
    tokenVersion: { type: Number, default: 0 },
    isBlocked: { type: Boolean, default: false },
    invalidCount: { type: Number, default: 0 },
    evidenceSaveMode: { type: String, enum: ["automatic", "manual"], default: "manual" },
    sosDefaultMode: { type: String, enum: ["automatic", "manual"], default: "automatic" },
    autoSendPolice: { type: Boolean, default: false },
    autoSendTraffic: { type: Boolean, default: false },
    autoSendContactIds: [{ type: Schema.Types.ObjectId, ref: "TrustedContact" }],
  },
  { timestamps: true }
);

export const User: Model<UserDoc> =
  mongoose.models.User || mongoose.model<UserDoc>("User", schema);

import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface TelegramLinkTokenDoc extends Document {
  prefix: "u" | "c";
  token: string;
  userId?: Types.ObjectId;
  contactId?: Types.ObjectId;
  used: boolean;
  expiresAt: Date;
}

const schema = new Schema<TelegramLinkTokenDoc>({
  prefix: { type: String, enum: ["u", "c"], required: true },
  token: { type: String, required: true, unique: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User" },
  contactId: { type: Schema.Types.ObjectId, ref: "TrustedContact" },
  used: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const TelegramLinkToken: Model<TelegramLinkTokenDoc> =
  mongoose.models.TelegramLinkToken ||
  mongoose.model<TelegramLinkTokenDoc>("TelegramLinkToken", schema);

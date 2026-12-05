import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface TrustedContactDoc extends Document {
  userId: Types.ObjectId;
  name: string;
  phone: string | null;
  telegramChatId: string | null;
}

const schema = new Schema<TrustedContactDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    phone: { type: String, default: null },
    telegramChatId: { type: String, default: null },
  },
  { timestamps: true }
);

export const TrustedContact: Model<TrustedContactDoc> =
  mongoose.models.TrustedContact ||
  mongoose.model<TrustedContactDoc>("TrustedContact", schema);

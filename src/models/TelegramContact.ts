import mongoose, { Document, Model, Schema } from "mongoose";

export interface TelegramContactDoc extends Document {
  phone: string;
  chatId: string;
  isGroup: boolean;
}

const schema = new Schema<TelegramContactDoc>(
  {
    phone: { type: String, required: true, unique: true, index: true },
    chatId: { type: String, required: true, index: true },
    isGroup: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const TelegramContact: Model<TelegramContactDoc> =
  mongoose.models.TelegramContact ||
  mongoose.model<TelegramContactDoc>("TelegramContact", schema);

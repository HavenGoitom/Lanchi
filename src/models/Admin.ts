import mongoose, { Document, Model, Schema } from "mongoose";

export interface AdminDoc extends Document {
  email: string;
  passwordHash: string;
}

const schema = new Schema<AdminDoc>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

export const Admin: Model<AdminDoc> =
  mongoose.models.Admin || mongoose.model<AdminDoc>("Admin", schema);

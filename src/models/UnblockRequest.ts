import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type UnblockStatus = "pending" | "approved" | "rejected";

export interface UnblockRequestDoc extends Document {
  userId: Types.ObjectId;
  message: string;
  status: UnblockStatus;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<UnblockRequestDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

export const UnblockRequest: Model<UnblockRequestDoc> =
  mongoose.models.UnblockRequest ||
  mongoose.model<UnblockRequestDoc>("UnblockRequest", schema);

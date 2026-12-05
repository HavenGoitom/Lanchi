import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type DriverPlatform = "ride" | "yango" | "feres" | "other";
export type DriverReportStatus = "pending" | "approved" | "rejected";

export interface DriverReportDoc extends Document {
  userId: Types.ObjectId;
  platform: DriverPlatform;
  plateNumber: string;
  driverName: string;
  description: string;
  status: DriverReportStatus;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<DriverReportDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    platform: { type: String, enum: ["ride", "yango", "feres", "other"], required: true },
    plateNumber: { type: String, required: true, index: true },
    driverName: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

export const DriverReport: Model<DriverReportDoc> =
  mongoose.models.DriverReport || mongoose.model<DriverReportDoc>("DriverReport", schema);

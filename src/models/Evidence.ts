import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type EvidenceKind = "image" | "recording";

export interface EvidenceDoc extends Document {
  userId: Types.ObjectId;
  kind: EvidenceKind;
  publicId: string;
  resourceType: "image" | "video";
  originalName: string;
  lat: number | null;
  lng: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<EvidenceDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["image", "recording"], required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, enum: ["image", "video"], required: true },
    originalName: { type: String, default: "file" },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
  },
  { timestamps: true }
);

export const Evidence: Model<EvidenceDoc> =
  mongoose.models.Evidence || mongoose.model<EvidenceDoc>("Evidence", schema);

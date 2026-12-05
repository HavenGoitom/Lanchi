import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface RefreshTokenDoc extends Document {
  userId: Types.ObjectId;
  /** SHA-256 hash of the raw refresh token; the raw value is never stored. */
  tokenHash: string;
  /** Snapshot of the user's tokenVersion so logout-all revokes every session. */
  tokenVersion: number;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<RefreshTokenDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    tokenVersion: { type: Number, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export const RefreshToken: Model<RefreshTokenDoc> =
  mongoose.models.RefreshToken || mongoose.model<RefreshTokenDoc>("RefreshToken", schema);

import mongoose, { Document, Model, Schema } from "mongoose";

export interface ServicePlace {
  name: string;
  phone: string | null;
  address: string | null;
}

export interface NearbyCacheDoc extends Document {
  key: string;
  police: ServicePlace;
  traffic: ServicePlace;
  expiresAt: Date;
}

const schema = new Schema<NearbyCacheDoc>({
  key: { type: String, required: true, unique: true },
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
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const NearbyCache: Model<NearbyCacheDoc> =
  mongoose.models.NearbyCache || mongoose.model<NearbyCacheDoc>("NearbyCache", schema);

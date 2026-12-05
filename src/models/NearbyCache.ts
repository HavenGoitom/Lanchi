import mongoose, { Document, Model, Schema } from "mongoose";

export interface CachedSource {
  title: string;
  uri: string;
}

export interface ServicePlace {
  name: string;
  phone: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  sourceUrl: string | null;
  category: "police" | "traffic";
}

export interface NearbyCacheDoc extends Document {
  key: string;
  police: ServicePlace[];
  traffic: ServicePlace[];
  policeSources: CachedSource[];
  trafficSources: CachedSource[];
  expiresAt: Date;
}

const placeSchema = {
  name: { type: String, default: "" },
  phone: { type: String, default: null },
  address: { type: String, default: null },
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  sourceUrl: { type: String, default: null },
  category: { type: String, enum: ["police", "traffic"], required: true },
};

const sourceSchema = {
  title: { type: String, default: "" },
  uri: { type: String, default: "" },
};

const schema = new Schema<NearbyCacheDoc>({
  key: { type: String, required: true, unique: true },
  police: { type: [placeSchema], default: [] },
  traffic: { type: [placeSchema], default: [] },
  policeSources: { type: [sourceSchema], default: [] },
  trafficSources: { type: [sourceSchema], default: [] },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const NearbyCache: Model<NearbyCacheDoc> =
  mongoose.models.NearbyCache || mongoose.model<NearbyCacheDoc>("NearbyCache", schema);

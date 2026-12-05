import mongoose, { Document, Model, Schema } from "mongoose";

export interface ProfessionalItem {
  name: string;
  type: string;
  phone: string;
  address: string;
  subCity: string;
  sourceUrl: string;
}

export interface ProfessionalsCacheDoc extends Document {
  key: string;
  items: ProfessionalItem[];
  expiresAt: Date;
}

const professionalItemSchema = new Schema<ProfessionalItem>(
  {
    name: { type: String, required: true },
    type: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, default: "" },
    subCity: { type: String, default: "" },
    sourceUrl: { type: String, default: "" },
  },
  { _id: false }
);

const schema = new Schema<ProfessionalsCacheDoc>({
  key: { type: String, required: true, unique: true },
  items: { type: [professionalItemSchema], default: [] },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const ProfessionalsCache: Model<ProfessionalsCacheDoc> =
  mongoose.models.ProfessionalsCache ||
  mongoose.model<ProfessionalsCacheDoc>("ProfessionalsCache", schema);

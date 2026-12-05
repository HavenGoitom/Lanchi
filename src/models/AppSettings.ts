import mongoose, { Document, Model, Schema } from "mongoose";

export interface AppSettingsDoc extends Document {
  maxInvalidReports: number;
  aiQuestionCount: number;
  mythQuizCount: number;
  driverReportsAutoPublish: boolean;
  testMode: boolean;
  testRecipientPhone: string;
  fallbackPolicePhone: string;
  fallbackTrafficPhone: string;
}

const schema = new Schema<AppSettingsDoc>(
  {
    maxInvalidReports: { type: Number, default: 5, min: 1, max: 100 },
    aiQuestionCount: { type: Number, default: 12, min: 1, max: 20 },
    mythQuizCount: { type: Number, default: 10, min: 1, max: 20 },
    driverReportsAutoPublish: { type: Boolean, default: true },
    testMode: { type: Boolean, default: true },
    testRecipientPhone: { type: String, default: "0938532839" },
    fallbackPolicePhone: { type: String, default: "" },
    fallbackTrafficPhone: { type: String, default: "" },
  },
  { timestamps: true }
);

export const AppSettings: Model<AppSettingsDoc> =
  mongoose.models.AppSettings || mongoose.model<AppSettingsDoc>("AppSettings", schema);

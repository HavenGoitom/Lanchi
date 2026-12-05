import mongoose, { Document, Model, Schema } from "mongoose";

export interface ResearchPaperDoc extends Document {
  title: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ResearchPaperDoc>(
  {
    title: { type: String, default: "Untitled" },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

export const ResearchPaper: Model<ResearchPaperDoc> =
  mongoose.models.ResearchPaper ||
  mongoose.model<ResearchPaperDoc>("ResearchPaper", schema);

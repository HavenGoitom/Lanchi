import mongoose, { Document, Model, Schema } from "mongoose";

export interface QuestionnaireCacheDoc extends Document {
  module: "risk" | "myths";
  count: number;
  payload: unknown;
}

const schema = new Schema<QuestionnaireCacheDoc>(
  {
    module: { type: String, enum: ["risk", "myths"], required: true },
    count: { type: Number, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

schema.index({ module: 1, count: 1 }, { unique: true });

export const QuestionnaireCache: Model<QuestionnaireCacheDoc> =
  mongoose.models.QuestionnaireCache ||
  mongoose.model<QuestionnaireCacheDoc>("QuestionnaireCache", schema);

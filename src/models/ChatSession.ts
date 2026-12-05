import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatSessionDoc extends Document {
  userId: Types.ObjectId;
  sessionId: string;
  messages: ChatMessage[];
  /** Self-check result attached to this conversation, so later turns keep context. */
  result?: unknown;
}

const schema = new Schema<ChatSessionDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sessionId: { type: String, required: true, unique: true, index: true },
    messages: [
      {
        role: { type: String, enum: ["user", "assistant"], required: true },
        content: { type: String, required: true },
      },
    ],
    result: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export const ChatSession: Model<ChatSessionDoc> =
  mongoose.models.ChatSession || mongoose.model<ChatSessionDoc>("ChatSession", schema);

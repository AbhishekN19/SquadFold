import mongoose, { Schema, type InferSchemaType } from "mongoose";

const questionSchema = new Schema(
  {
    prompt: { type: String, required: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true },
  },
  { _id: false },
);

const dailyChallengeSchema = new Schema(
  {
    date: { type: String, required: true, unique: true }, // "YYYY-MM-DD" UTC
    title: { type: String, required: true },
    questions: { type: [questionSchema], required: true },
  },
  { timestamps: true },
);

export type DailyChallengeDoc = InferSchemaType<typeof dailyChallengeSchema>;
export const DailyChallenge = mongoose.model(
  "DailyChallenge",
  dailyChallengeSchema,
);

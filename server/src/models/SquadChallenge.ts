import mongoose, { Schema, type InferSchemaType } from "mongoose";

const squadQuestionSchema = new Schema(
  {
    prompt: { type: String, required: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true },
    imageUrl: { type: String, default: null },
  },
  { _id: false },
);

const squadChallengeSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: { type: String, required: true }, // "YYYY-MM-DD" UTC
    questions: { type: [squadQuestionSchema], required: true },
    answers: { type: [Number], default: null },
    correctCount: { type: Number, default: null },
    durationMs: { type: Number, default: null },
    score: { type: Number, default: null },
  },
  { timestamps: true },
);

squadChallengeSchema.index({ userId: 1, date: 1 }, { unique: true });

export type SquadChallengeDoc = InferSchemaType<typeof squadChallengeSchema>;
export const SquadChallenge = mongoose.model(
  "SquadChallenge",
  squadChallengeSchema,
);

import mongoose, { Schema, type InferSchemaType } from "mongoose";

const challengeSubmissionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: { type: String, required: true },
    answers: { type: [Number], required: true },
    correctCount: { type: Number, required: true },
    totalQuestions: { type: Number, required: true },
    durationMs: { type: Number, required: true },
    score: { type: Number, required: true },
  },
  { timestamps: true },
);

challengeSubmissionSchema.index({ userId: 1, date: 1 }, { unique: true });
challengeSubmissionSchema.index({ date: 1, score: -1, durationMs: 1 });

export type ChallengeSubmissionDoc = InferSchemaType<
  typeof challengeSubmissionSchema
>;
export const ChallengeSubmission = mongoose.model(
  "ChallengeSubmission",
  challengeSubmissionSchema,
);

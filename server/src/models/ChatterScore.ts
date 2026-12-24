import mongoose, { Schema, type InferSchemaType } from "mongoose";

const chatterScoreSchema = new Schema(
  {
    channel: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    chatterUsername: {
      type: String,
      required: true,
      trim: true,
    },
    points: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  { timestamps: true },
);

chatterScoreSchema.index({ channel: 1, chatterUsername: 1 }, { unique: true });
chatterScoreSchema.index({ channel: 1, points: -1 });

export type ChatterScoreDoc = InferSchemaType<typeof chatterScoreSchema>;
export const ChatterScore = mongoose.model("ChatterScore", chatterScoreSchema);

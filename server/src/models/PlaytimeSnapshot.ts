import mongoose, { Schema, type InferSchemaType } from "mongoose";

const gamePlaytimeSchema = new Schema(
  {
    appId: { type: Number, required: true },
    name: { type: String, required: true },
    playtimeForever: { type: Number, required: true },
  },
  {
    _id: false,
  },
);

const playtimeSnapshotSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    games: {
      type: [gamePlaytimeSchema],
      default: [],
    },
    privacyRestricted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

playtimeSnapshotSchema.index({ userId: 1, date: 1 }, { unique: true });

export type PlaytimeSnapshotDoc = InferSchemaType<
  typeof playtimeSnapshotSchema
>;
export const PlaytimeSnapshot = mongoose.model(
  "PlaytimeSnapshot",
  playtimeSnapshotSchema,
);

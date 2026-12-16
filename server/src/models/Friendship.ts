import mongoose, { type InferSchemaType, Schema } from "mongoose";

const friendshipSchema = new Schema(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted"],
      default: "pending",
      required: true,
    },
  },
  { timestamps: true },
);

friendshipSchema.index({ requester: 1, recipient: 1 }, { unique: true });

export type FriendshipDoc = InferSchemaType<typeof friendshipSchema>;
export const Friendship = mongoose.model("Friendship", friendshipSchema);

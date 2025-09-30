import mongoose from "mongoose";

const SentimentSchema = new mongoose.Schema(
  {
    label: { type: String, enum: ["neg", "neu", "pos"], required: true },
    score: { type: Number, min: 0, max: 1, required: true },
    modelVersion: { type: String, default: "v1" }
  },
  { _id: false }
);

const EntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
    text: { type: String, required: true },
    tags: [{ type: String }],
    sentiment: SentimentSchema,      // set after ML
    isDraft: { type: Boolean, default: false }
  },
  { timestamps: true }
);

EntrySchema.index({ userId: 1, createdAt: -1 });
EntrySchema.index({ text: "text" });

export default mongoose.model("Entry", EntrySchema);

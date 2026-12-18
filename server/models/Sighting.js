import mongoose from "mongoose";

const sightingSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
    finder: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

sightingSchema.index({ item: 1, finder: 1 }, { unique: true });

export default mongoose.model("Sighting", sightingSchema);

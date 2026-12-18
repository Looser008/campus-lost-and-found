import mongoose from "mongoose";

export const CATEGORIES = [
  "Electronics",
  "Wallet",
  "ID Card",
  "Keys",
  "Books",
  "Bag",
  "Clothing",
  "Other",
];

const itemSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["lost", "found"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    category: { type: String, enum: CATEGORIES, required: true },
    place: { type: String, required: true, trim: true, maxlength: 120 },
    date: { type: Date, required: true },
    photo: { type: String, default: "" },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["open", "claimed", "returned"], default: "open" },
  },
  { timestamps: true }
);

export default mongoose.model("Item", itemSchema);

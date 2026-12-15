import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    titulo: { type: String, trim: true, default: "" },
    abstract: { type: String, trim: true, default: "" },
    keywords: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Metadados ||
  mongoose.model("Metadados", schema);

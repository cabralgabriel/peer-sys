import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    nivel: {
      type: String,
      required: true,
      enum: ["Graduação", "Especialização", "Mestrado", "Doutorado"],
    },
    areaConhecimento: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.Formacao ||
  mongoose.model("Formacao", schema);

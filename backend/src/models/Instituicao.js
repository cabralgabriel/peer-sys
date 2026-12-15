import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    sigla: { type: String, trim: true, default: "" },
    pais: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.Instituicao ||
  mongoose.model("Instituicao", schema);

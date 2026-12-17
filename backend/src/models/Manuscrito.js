import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    nomeArquivo: { type: String, trim: true, default: "" },
    formato: { type: String, enum: ["", "docx"], default: "" },
    tamanho: { type: Number, min: 0, default: 0 },
    conteudo: { type: Buffer },
  },
  { timestamps: true }
);

export default mongoose.models.Manuscrito ||
  mongoose.model("Manuscrito", schema);

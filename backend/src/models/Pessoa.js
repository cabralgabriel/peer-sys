import mongoose from "mongoose";

const pessoaSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
  },
  { discriminatorKey: "tipo", timestamps: true }
);

export default mongoose.models.Pessoa ||
  mongoose.model("Pessoa", pessoaSchema);

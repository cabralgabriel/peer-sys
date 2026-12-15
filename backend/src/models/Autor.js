import mongoose from "mongoose";
import Pessoa from "./Pessoa.js";

const schema = new mongoose.Schema({
  orcid: {
    type: String,
    required: true,
    unique: true,
    match: /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/,
  },
  instituicao: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Instituicao",
    required: true,
  },
  formacao: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Formacao",
    required: true,
  },
});

export default mongoose.models.Autor
  ? mongoose.models.Autor
  : Pessoa.discriminator("Autor", schema);

import mongoose from "mongoose";

const coautoriaSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    orcid: { type: String, required: true, trim: true },
    instituicao: { type: String, trim: true, default: "" },
    formacao: {
      type: String,
      enum: ["", "Graduação", "Especialização", "Mestrado", "Doutorado"],
      default: "",
    },
    statusConfirmacao: {
      type: String,
      enum: ["pendente", "confirmado"],
      default: "pendente",
    },
  },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    autorPrincipal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Autor",
      required: true,
    },
    tipoArtigo: {
      type: String,
      enum: ["", "regular", "review", "erratum"],
      default: "",
    },
    areaPublicacao: {
      type: String,
      enum: ["", "Física", "Computação", "Matemática", "Química"],
      default: "",
    },
    metadados: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Metadados",
      required: true,
    },
    manuscrito: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Manuscrito",
      required: true,
    },
    coautorias: { type: [coautoriaSchema], default: [] },
    status: {
      type: String,
      enum: ["Rascunho", "Submetido"],
      default: "Rascunho",
    },
    dataCriacao: { type: String, default: "" },
    dataSubmissao: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Submissao ||
  mongoose.model("Submissao", schema);

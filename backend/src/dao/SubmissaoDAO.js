import mongoose from "mongoose";
import Autor from "../models/Autor.js";
import Submissao from "../models/Submissao.js";
import Metadados from "../models/Metadados.js";
import Manuscrito from "../models/Manuscrito.js";

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default class SubmissaoDAO {
  async validar(objeto) {
    if (!objeto.autorPrincipal ||
      !mongoose.isValidObjectId(objeto.autorPrincipal)) {
      throw new Error("Autor principal inválido.");
    }
    if (!(await Autor.exists({ _id: objeto.autorPrincipal }))) {
      throw new Error("Autor principal não encontrado.");
    }
    if (objeto.tipoArtigo &&
      !["regular", "review", "erratum"].includes(objeto.tipoArtigo)) {
      throw new Error("Tipo de artigo inválido.");
    }
    if (objeto.areaPublicacao &&
      !["Física", "Computação", "Matemática", "Química"].includes(
        objeto.areaPublicacao
      )) {
      throw new Error("Área de publicação inválida.");
    }
    if (objeto.manuscrito?.formato &&
      !["docx", "tex"].includes(objeto.manuscrito.formato)) {
      throw new Error("Formato do manuscrito inválido.");
    }

    const ids = (objeto.coautorias || []).map((item) => item.autor);
    if (new Set(ids.map(String)).size !== ids.length) {
      throw new Error("Não repita autores entre os coautores.");
    }
    if (ids.some((id) => String(id) === String(objeto.autorPrincipal))) {
      throw new Error("O autor principal não pode ser coautor.");
    }
    for (const id of ids) {
      if (!mongoose.isValidObjectId(id) || !(await Autor.exists({ _id: id }))) {
        throw new Error("Coautor não encontrado.");
      }
    }

    if (objeto.status === "Submetido") {
      const meta = objeto.metadados || {};
      const manuscrito = objeto.manuscrito || {};
      if (!objeto.tipoArtigo) throw new Error("Tipo de artigo é obrigatório.");
      if (!objeto.areaPublicacao) throw new Error("Área de publicação é obrigatória.");
      if (!meta.titulo?.trim()) throw new Error("Título é obrigatório.");
      if (!meta.abstract?.trim()) throw new Error("Abstract é obrigatório.");
      const termos = (meta.keywords || "")
        .split(";")
        .filter((item) => item.trim());
      if (termos.length < 4) throw new Error("Keywords exigem no mínimo 4 termos.");
      if (!manuscrito.nomeArquivo?.trim()) throw new Error("Manuscrito é obrigatório.");
      if (!["docx", "tex"].includes(manuscrito.formato)) {
        throw new Error("Formato do manuscrito é obrigatório.");
      }
    }
  }

  async listar() {
    return Submissao.find()
      .populate("autorPrincipal")
      .populate("metadados")
      .populate("manuscrito")
      .populate("coautorias.autor")
      .sort({ createdAt: -1 });
  }

  async listarByTitle(titulo = "") {
    const metas = await Metadados.find({
      titulo: { $regex: escaparRegex(titulo.trim()), $options: "i" },
    }).select("_id");
    return Submissao.find({ metadados: { $in: metas.map((item) => item._id) } })
      .populate("autorPrincipal")
      .populate("metadados")
      .populate("manuscrito")
      .populate("coautorias.autor")
      .sort({ createdAt: -1 });
  }

  async salvar(objeto) {
    await this.validar(objeto);
    const status = objeto.status === "Submetido" ? "Submetido" : "Rascunho";
    const metadados = await Metadados.create({
      titulo: objeto.metadados?.titulo?.trim() || "",
      abstract: objeto.metadados?.abstract?.trim() || "",
      keywords: objeto.metadados?.keywords?.trim() || "",
    });
    const manuscrito = await Manuscrito.create({
      nomeArquivo: objeto.manuscrito?.nomeArquivo?.trim() || "",
      formato: objeto.manuscrito?.formato || "",
      tamanho: Number(objeto.manuscrito?.tamanho || 0),
    });
    try {
      const submissao = await Submissao.create({
        autorPrincipal: objeto.autorPrincipal,
        tipoArtigo: objeto.tipoArtigo || "",
        areaPublicacao: objeto.areaPublicacao || "",
        metadados: metadados._id,
        manuscrito: manuscrito._id,
        coautorias: (objeto.coautorias || []).map((item) => ({
          autor: item.autor,
          statusConfirmacao: item.statusConfirmacao === "confirmado"
            ? "confirmado"
            : "pendente",
        })),
        status,
        dataCriacao: new Date().toISOString(),
        dataSubmissao: status === "Submetido" ? new Date().toISOString() : "",
      });
      return Submissao.findById(submissao._id)
        .populate("autorPrincipal")
        .populate("metadados")
        .populate("manuscrito")
        .populate("coautorias.autor");
    } catch (erro) {
      await Metadados.findByIdAndDelete(metadados._id);
      await Manuscrito.findByIdAndDelete(manuscrito._id);
      throw erro;
    }
  }

  async atualizar(id, objeto) {
    const atual = await Submissao.findById(id);
    if (!atual) return null;
    if (atual.status === "Submetido") {
      const erro = new Error("Uma submissão submetida não pode ser alterada.");
      erro.statusCode = 400;
      throw erro;
    }
    await this.validar(objeto);

    await Metadados.findByIdAndUpdate(
      atual.metadados,
      {
        titulo: objeto.metadados?.titulo?.trim() || "",
        abstract: objeto.metadados?.abstract?.trim() || "",
        keywords: objeto.metadados?.keywords?.trim() || "",
      },
      { new: true, runValidators: true }
    );
    await Manuscrito.findByIdAndUpdate(
      atual.manuscrito,
      {
        nomeArquivo: objeto.manuscrito?.nomeArquivo?.trim() || "",
        formato: objeto.manuscrito?.formato || "",
        tamanho: Number(objeto.manuscrito?.tamanho || 0),
      },
      { new: true, runValidators: true }
    );
    atual.autorPrincipal = objeto.autorPrincipal;
    atual.tipoArtigo = objeto.tipoArtigo || "";
    atual.areaPublicacao = objeto.areaPublicacao || "";
    atual.coautorias = (objeto.coautorias || []).map((item) => ({
      autor: item.autor,
      statusConfirmacao: item.statusConfirmacao === "confirmado"
        ? "confirmado"
        : "pendente",
    }));
    atual.status = objeto.status === "Submetido" ? "Submetido" : "Rascunho";
    if (atual.status === "Submetido" && !atual.dataSubmissao) {
      atual.dataSubmissao = new Date().toISOString();
    }
    await atual.save();
    return Submissao.findById(atual._id)
      .populate("autorPrincipal")
      .populate("metadados")
      .populate("manuscrito")
      .populate("coautorias.autor");
  }

  async excluir(id) {
    const atual = await Submissao.findById(id);
    if (!atual) return null;
    if (atual.status === "Submetido") {
      const erro = new Error("Uma submissão submetida não pode ser excluída.");
      erro.statusCode = 400;
      throw erro;
    }
    await Metadados.findByIdAndDelete(atual.metadados);
    await Manuscrito.findByIdAndDelete(atual.manuscrito);
    await Submissao.findByIdAndDelete(id);
    return atual;
  }
}

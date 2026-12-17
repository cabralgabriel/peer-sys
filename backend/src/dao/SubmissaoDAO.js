import mongoose from "mongoose";
import Autor from "../models/Autor.js";
import Submissao from "../models/Submissao.js";
import Metadados from "../models/Metadados.js";
import Manuscrito from "../models/Manuscrito.js";

const TAMANHO_MAXIMO_MANUSCRITO = 3 * 1024 * 1024;
const BASE64_VALIDO = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function converterConteudo(manuscrito = {}) {
  if (!Object.hasOwn(manuscrito, "conteudo")) return undefined;
  if (manuscrito.conteudo === null) return null;
  if (typeof manuscrito.conteudo !== "string" ||
    !BASE64_VALIDO.test(manuscrito.conteudo)) {
    throw new Error("Conteúdo do manuscrito inválido.");
  }
  const conteudo = Buffer.from(manuscrito.conteudo, "base64");
  if (!conteudo.length || conteudo.toString("base64") !== manuscrito.conteudo) {
    throw new Error("Conteúdo do manuscrito inválido.");
  }
  if (!manuscrito.nomeArquivo?.toLowerCase().endsWith(".docx")) {
    throw new Error("O manuscrito deve ser um arquivo .docx.");
  }
  if (conteudo.length > TAMANHO_MAXIMO_MANUSCRITO) {
    throw new Error("O manuscrito não pode exceder 3 MB.");
  }
  return conteudo;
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
      objeto.manuscrito.formato !== "docx") {
      throw new Error("Formato do manuscrito inválido.");
    }
    if (objeto.manuscrito?.nomeArquivo &&
      !objeto.manuscrito.nomeArquivo.toLowerCase().endsWith(".docx")) {
      throw new Error("O manuscrito deve ser um arquivo .docx.");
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
      if (manuscrito.formato !== "docx") {
        throw new Error("Formato do manuscrito é obrigatório.");
      }
    }
  }

  async listar() {
    return Submissao.find()
      .populate("autorPrincipal")
      .populate("metadados")
      .populate("manuscrito", "-conteudo")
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
      .populate("manuscrito", "-conteudo")
      .populate("coautorias.autor")
      .sort({ createdAt: -1 });
  }

  async buscarManuscrito(id) {
    const submissao = await Submissao.findById(id).select("manuscrito");
    if (!submissao) return null;
    return Manuscrito.findById(submissao.manuscrito);
  }

  async salvar(objeto) {
    await this.validar(objeto);
    const conteudo = converterConteudo(objeto.manuscrito);
    const temNomeArquivo = Boolean(objeto.manuscrito?.nomeArquivo?.trim());
    if (temNomeArquivo && !conteudo) {
      throw new Error("Selecione o arquivo do manuscrito.");
    }
    if (objeto.status === "Submetido" && !conteudo) {
      throw new Error("O conteúdo do manuscrito é obrigatório.");
    }
    const status = objeto.status === "Submetido" ? "Submetido" : "Rascunho";
    const metadados = await Metadados.create({
      titulo: objeto.metadados?.titulo?.trim() || "",
      abstract: objeto.metadados?.abstract?.trim() || "",
      keywords: objeto.metadados?.keywords?.trim() || "",
    });
    const manuscrito = await Manuscrito.create({
      nomeArquivo: conteudo
        ? objeto.manuscrito.nomeArquivo.trim()
        : "",
      formato: conteudo ? "docx" : "",
      tamanho: conteudo?.length || 0,
      ...(conteudo ? { conteudo } : {}),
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
        .populate("manuscrito", "-conteudo")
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
    const conteudo = converterConteudo(objeto.manuscrito);
    const manuscritoAtual = await Manuscrito.findById(atual.manuscrito);
    const temConteudo = conteudo === null
      ? false
      : conteudo !== undefined
        ? true
        : Boolean(manuscritoAtual?.conteudo?.length);
    if (objeto.status === "Submetido" && !temConteudo) {
      throw new Error("O conteúdo do manuscrito é obrigatório.");
    }
    const temNomeArquivo = Boolean(objeto.manuscrito?.nomeArquivo?.trim());
    if (conteudo === undefined && !temConteudo && temNomeArquivo) {
      throw new Error("Selecione o arquivo do manuscrito.");
    }

    await Metadados.findByIdAndUpdate(
      atual.metadados,
      {
        titulo: objeto.metadados?.titulo?.trim() || "",
        abstract: objeto.metadados?.abstract?.trim() || "",
        keywords: objeto.metadados?.keywords?.trim() || "",
      },
      { new: true, runValidators: true }
    );
    if (conteudo !== undefined) {
      const atualizacaoManuscrito = conteudo
        ? {
          nomeArquivo: objeto.manuscrito.nomeArquivo.trim(),
          formato: "docx",
          tamanho: conteudo.length,
          conteudo,
        }
        : {
          nomeArquivo: "",
          formato: "",
          tamanho: 0,
          $unset: { conteudo: 1 },
        };
      await Manuscrito.findByIdAndUpdate(
        atual.manuscrito,
        atualizacaoManuscrito,
        { new: true, runValidators: true }
      );
    }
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
      .populate("manuscrito", "-conteudo")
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

import mongoose from "mongoose";
import Autor from "../models/Autor.js";
import Submissao from "../models/Submissao.js";
import Metadados from "../models/Metadados.js";
import Manuscrito from "../models/Manuscrito.js";

const TAMANHO_MAXIMO_MANUSCRITO = 3 * 1024 * 1024;
const BASE64_VALIDO = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORCID_VALIDO = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const FORMACOES = ["Graduação", "Especialização", "Mestrado", "Doutorado"];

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
    const autorPrincipal = await Autor.findById(objeto.autorPrincipal)
      .select("email orcid");
    if (!autorPrincipal) {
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

    const coautorias = objeto.coautorias || [];
    if (!Array.isArray(coautorias)) {
      throw new Error("Lista de coautores inválida.");
    }
    const emails = new Set();
    const orcids = new Set();
    for (const coautoria of coautorias) {
      if (!coautoria || typeof coautoria !== "object") {
        throw new Error("Dados do coautor inválidos.");
      }
      const nome = typeof coautoria.nome === "string"
        ? coautoria.nome.trim()
        : "";
      const email = typeof coautoria.email === "string"
        ? coautoria.email.trim()
        : "";
      const orcid = typeof coautoria.orcid === "string"
        ? coautoria.orcid.trim()
        : "";
      if (!nome) throw new Error("Nome do coautor é obrigatório.");
      if (!email) throw new Error("E-mail do coautor é obrigatório.");
      if (!EMAIL_VALIDO.test(email)) {
        throw new Error("E-mail do coautor inválido.");
      }
      if (!orcid) throw new Error("ORCID do coautor é obrigatório.");
      if (!ORCID_VALIDO.test(orcid)) {
        throw new Error("ORCID do coautor inválido.");
      }

      const emailNormalizado = email.toLowerCase();
      const emailPrincipal = autorPrincipal.email.trim().toLowerCase();
      if (emailNormalizado === emailPrincipal) {
        throw new Error("O e-mail do coautor não pode ser igual ao do autor principal.");
      }
      if (emails.has(emailNormalizado)) {
        throw new Error("Não repita e-mails entre os coautores.");
      }
      emails.add(emailNormalizado);

      if (orcid === autorPrincipal.orcid) {
        throw new Error("O ORCID do coautor não pode ser igual ao do autor principal.");
      }
      if (orcids.has(orcid)) {
        throw new Error("Não repita ORCID entre os coautores.");
      }
      orcids.add(orcid);

      if (coautoria.instituicao !== undefined &&
        typeof coautoria.instituicao !== "string") {
        throw new Error("Instituição do coautor inválida.");
      }
      if (coautoria.formacao &&
        !FORMACOES.includes(coautoria.formacao)) {
        throw new Error("Formação acadêmica do coautor inválida.");
      }
      if (coautoria.statusConfirmacao &&
        !["pendente", "confirmado"].includes(coautoria.statusConfirmacao)) {
        throw new Error("Status de confirmação do coautor inválido.");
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
          nome: item.nome.trim(),
          email: item.email.trim(),
          orcid: item.orcid.trim(),
          instituicao: item.instituicao?.trim() || "",
          formacao: item.formacao || "",
          statusConfirmacao: item.statusConfirmacao || "pendente",
        })),
        status,
        dataCriacao: new Date().toISOString(),
        dataSubmissao: status === "Submetido" ? new Date().toISOString() : "",
      });
      return Submissao.findById(submissao._id)
        .populate("autorPrincipal")
        .populate("metadados")
        .populate("manuscrito", "-conteudo");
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
      nome: item.nome.trim(),
      email: item.email.trim(),
      orcid: item.orcid.trim(),
      instituicao: item.instituicao?.trim() || "",
      formacao: item.formacao || "",
      statusConfirmacao: item.statusConfirmacao || "pendente",
    }));
    atual.status = objeto.status === "Submetido" ? "Submetido" : "Rascunho";
    if (atual.status === "Submetido" && !atual.dataSubmissao) {
      atual.dataSubmissao = new Date().toISOString();
    }
    await atual.save();
    return Submissao.findById(atual._id)
      .populate("autorPrincipal")
      .populate("metadados")
      .populate("manuscrito", "-conteudo");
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

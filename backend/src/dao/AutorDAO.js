import Autor from "../models/Autor.js";
import Instituicao from "../models/Instituicao.js";
import Formacao from "../models/Formacao.js";

export default class AutorDAO {
  validar(objeto) {
    if (!objeto.nome?.trim()) throw new Error("Nome é obrigatório.");
    if (!objeto.email?.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(objeto.email.trim())) {
      throw new Error("E-mail inválido.");
    }
    if (!objeto.orcid?.trim() ||
      !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(objeto.orcid.trim())) {
      throw new Error("ORCID inválido.");
    }
    if (!objeto.instituicao?.nome?.trim() ||
      !objeto.instituicao?.pais?.trim()) {
      throw new Error("Instituição e país são obrigatórios.");
    }
    if (!["Graduação", "Especialização", "Mestrado", "Doutorado"].includes(
      objeto.formacao?.nivel
    ) || !objeto.formacao?.areaConhecimento?.trim()) {
      throw new Error("Formação inválida.");
    }
  }

  async listar() {
    return Autor.find()
      .populate("instituicao")
      .populate("formacao")
      .sort({ nome: 1 });
  }

  async listarByName(nome = "") {
    return Autor.find({ nome: { $regex: nome.trim(), $options: "i" } })
      .populate("instituicao")
      .populate("formacao")
      .sort({ nome: 1 });
  }

  async salvar(objeto) {
    this.validar(objeto);
    let instituicao = await Instituicao.findOne({
      nome: objeto.instituicao.nome.trim(),
      pais: objeto.instituicao.pais.trim(),
    });
    if (!instituicao) {
      instituicao = await Instituicao.create({
        nome: objeto.instituicao.nome.trim(),
        sigla: objeto.instituicao.sigla?.trim() || "",
        pais: objeto.instituicao.pais.trim(),
      });
    }
    const formacao = await Formacao.create({
      nivel: objeto.formacao.nivel,
      areaConhecimento: objeto.formacao.areaConhecimento.trim(),
    });
    try {
      const autor = await Autor.create({
        nome: objeto.nome.trim(),
        email: objeto.email.trim(),
        orcid: objeto.orcid.trim(),
        instituicao: instituicao._id,
        formacao: formacao._id,
      });
      return Autor.findById(autor._id)
        .populate("instituicao")
        .populate("formacao");
    } catch (erro) {
      await Formacao.findByIdAndDelete(formacao._id);
      throw erro;
    }
  }

  async atualizar(id, objeto) {
    this.validar(objeto);
    const atual = await Autor.findById(id);
    if (!atual) return null;

    let instituicao = await Instituicao.findById(atual.instituicao);
    if (!instituicao) {
      instituicao = await Instituicao.findOne({
        nome: objeto.instituicao.nome.trim(),
        pais: objeto.instituicao.pais.trim(),
      });
    }
    if (!instituicao) {
      instituicao = await Instituicao.create({
        nome: objeto.instituicao.nome.trim(),
        sigla: objeto.instituicao.sigla?.trim() || "",
        pais: objeto.instituicao.pais.trim(),
      });
    } else {
      instituicao.nome = objeto.instituicao.nome.trim();
      instituicao.sigla = objeto.instituicao.sigla?.trim() || "";
      instituicao.pais = objeto.instituicao.pais.trim();
      await instituicao.save();
    }

    if (atual.formacao) {
      await Formacao.findByIdAndUpdate(
        atual.formacao,
        {
          nivel: objeto.formacao.nivel,
          areaConhecimento: objeto.formacao.areaConhecimento.trim(),
        },
        { new: true, runValidators: true }
      );
    } else {
      const formacao = await Formacao.create({
        nivel: objeto.formacao.nivel,
        areaConhecimento: objeto.formacao.areaConhecimento.trim(),
      });
      atual.formacao = formacao._id;
    }

    atual.nome = objeto.nome.trim();
    atual.email = objeto.email.trim();
    atual.orcid = objeto.orcid.trim();
    atual.instituicao = instituicao._id;
    await atual.save();
    return Autor.findById(atual._id)
      .populate("instituicao")
      .populate("formacao");
  }

  async excluir(id) {
    const atual = await Autor.findById(id);
    if (!atual) return null;
    const Submissao = (await import("../models/Submissao.js")).default;
    const vinculado = await Submissao.exists({
      $or: [
        { autorPrincipal: id },
        { "coautorias.autor": id },
      ],
    });
    if (vinculado) {
      const erro = new Error(
        "Este autor está vinculado a uma submissão e não pode ser excluído."
      );
      erro.statusCode = 400;
      throw erro;
    }
    await Formacao.findByIdAndDelete(atual.formacao);
    await Autor.findByIdAndDelete(id);
    return atual;
  }
}

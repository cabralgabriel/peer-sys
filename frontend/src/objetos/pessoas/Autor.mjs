import Pessoa from "./Pessoa.mjs";
import Instituicao from "./Instituicao.mjs";
import Formacao from "./Formacao.mjs";

export default class Autor extends Pessoa {
  #orcid;
  #instituicao;
  #formacao;

  setOrcid(orcid) {
    if (typeof orcid === "string" &&
      /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(orcid.trim())) {
      this.#orcid = orcid.trim();
      return true;
    }
    return false;
  }
  getOrcid() {
    return this.#orcid;
  }
  setInstituicao(instituicao) {
    if (instituicao instanceof Instituicao) {
      this.#instituicao = instituicao;
      return true;
    }
    return false;
  }
  getInstituicao() {
    return this.#instituicao;
  }
  setFormacao(formacao) {
    if (formacao instanceof Formacao) {
      this.#formacao = formacao;
      return true;
    }
    return false;
  }
  getFormacao() {
    return this.#formacao;
  }
}

export default class Coautoria {
  #nome;
  #email;
  #orcid;
  #instituicao;
  #formacao;
  #statusConfirmacao;
  setNome(nome) {
    this.#nome = typeof nome === "string" ? nome.trim() : "";
    return true;
  }
  getNome() {
    return this.#nome;
  }
  setEmail(email) {
    this.#email = typeof email === "string" ? email.trim() : "";
    return true;
  }
  getEmail() {
    return this.#email;
  }
  setOrcid(orcid) {
    this.#orcid = typeof orcid === "string" ? orcid.trim() : "";
    return true;
  }
  getOrcid() {
    return this.#orcid;
  }
  setInstituicao(instituicao) {
    this.#instituicao = typeof instituicao === "string"
      ? instituicao.trim()
      : "";
    return true;
  }
  getInstituicao() {
    return this.#instituicao;
  }
  setFormacao(formacao) {
    if ([
      "",
      "Graduação",
      "Especialização",
      "Mestrado",
      "Doutorado",
    ].includes(formacao)) {
      this.#formacao = formacao;
      return true;
    }
    return false;
  }
  getFormacao() {
    return this.#formacao;
  }
  setStatusConfirmacao(status) {
    if (status === "pendente" || status === "confirmado") {
      this.#statusConfirmacao = status;
      return true;
    }
    return false;
  }
  getStatusConfirmacao() {
    return this.#statusConfirmacao;
  }
}

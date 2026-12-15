export default class Instituicao {
  #nome;
  #sigla;
  #pais;

  setNome(nome) {
    if (typeof nome === "string" && nome.trim()) {
      this.#nome = nome.trim();
      return true;
    }
    return false;
  }
  getNome() {
    return this.#nome;
  }
  setSigla(sigla) {
    this.#sigla = typeof sigla === "string" ? sigla.trim() : "";
    return true;
  }
  getSigla() {
    return this.#sigla;
  }
  setPais(pais) {
    if (typeof pais === "string" && pais.trim()) {
      this.#pais = pais.trim();
      return true;
    }
    return false;
  }
  getPais() {
    return this.#pais;
  }
}

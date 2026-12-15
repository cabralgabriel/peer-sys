import Metadados from "./Metadados.mjs";
import Manuscrito from "./Manuscrito.mjs";
import Coautoria from "./Coautoria.mjs";

export const AREAS = ["Física", "Computação", "Matemática", "Química"];
export const TIPOS_ARTIGO = ["regular", "review", "erratum"];

export default class Submissao {
  #autorPrincipalId;
  #tipoArtigo;
  #areaPublicacao;
  #metadados;
  #manuscrito;
  #coautorias = [];
  #status;
  #dataCriacao;
  #dataSubmissao;

  setAutorPrincipalId(id) {
    if (typeof id === "string" && id) {
      this.#autorPrincipalId = id;
      return true;
    }
    return false;
  }
  getAutorPrincipalId() {
    return this.#autorPrincipalId;
  }
  setTipoArtigo(tipo) {
    if (tipo === "" || TIPOS_ARTIGO.includes(tipo)) {
      this.#tipoArtigo = tipo;
      return true;
    }
    return false;
  }
  getTipoArtigo() {
    return this.#tipoArtigo;
  }
  setAreaPublicacao(area) {
    if (area === "" || AREAS.includes(area)) {
      this.#areaPublicacao = area;
      return true;
    }
    return false;
  }
  getAreaPublicacao() {
    return this.#areaPublicacao;
  }
  setMetadados(metadados) {
    if (metadados instanceof Metadados) {
      this.#metadados = metadados;
      return true;
    }
    return false;
  }
  getMetadados() {
    return this.#metadados;
  }
  setManuscrito(manuscrito) {
    if (manuscrito instanceof Manuscrito) {
      this.#manuscrito = manuscrito;
      return true;
    }
    return false;
  }
  getManuscrito() {
    return this.#manuscrito;
  }
  setCoautorias(coautorias) {
    if (Array.isArray(coautorias) &&
      coautorias.every((item) => item instanceof Coautoria)) {
      this.#coautorias = coautorias;
      return true;
    }
    return false;
  }
  getCoautorias() {
    return this.#coautorias;
  }
  setStatus(status) {
    if (status === "Rascunho" || status === "Submetido") {
      this.#status = status;
      return true;
    }
    return false;
  }
  getStatus() {
    return this.#status;
  }
  setDataCriacao(data) {
    this.#dataCriacao = typeof data === "string" ? data : "";
    return true;
  }
  getDataCriacao() {
    return this.#dataCriacao;
  }
  setDataSubmissao(data) {
    this.#dataSubmissao = typeof data === "string" ? data : "";
    return true;
  }
  getDataSubmissao() {
    return this.#dataSubmissao;
  }

  validarParaEnvio() {
    const pendencias = [];
    if (!this.#autorPrincipalId) pendencias.push("Autor principal");
    if (!this.#tipoArtigo) pendencias.push("Tipo do artigo");
    if (!this.#areaPublicacao) pendencias.push("Área de publicação");
    if (!this.#metadados?.getTitulo()) pendencias.push("Título");
    if (!this.#metadados?.getAbstract()) pendencias.push("Abstract");
    if ((this.#metadados?.contarTermos() || 0) < 4) {
      pendencias.push("Keywords (mínimo 4)");
    }
    if (!this.#manuscrito?.getNomeArquivo()) pendencias.push("Manuscrito");
    if (!["docx", "tex"].includes(this.#manuscrito?.getFormato())) {
      pendencias.push("Formato do manuscrito");
    }
    return pendencias;
  }
}

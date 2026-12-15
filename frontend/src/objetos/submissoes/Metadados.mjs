export default class Metadados {
  #titulo;
  #abstract;
  #keywords;
  setTitulo(titulo) {
    this.#titulo = typeof titulo === "string" ? titulo.trim() : "";
    return true;
  }
  getTitulo() {
    return this.#titulo;
  }
  setAbstract(texto) {
    this.#abstract = typeof texto === "string" ? texto.trim() : "";
    return true;
  }
  getAbstract() {
    return this.#abstract;
  }
  setKeywords(keywords) {
    this.#keywords = typeof keywords === "string" ? keywords.trim() : "";
    return true;
  }
  getKeywords() {
    return this.#keywords;
  }
  contarTermos() {
    return (this.#keywords || "")
      .split(";")
      .filter((item) => item.trim()).length;
  }
}

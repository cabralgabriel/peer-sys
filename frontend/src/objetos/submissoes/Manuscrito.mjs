export default class Manuscrito {
  #nomeArquivo;
  #formato;
  #tamanho;
  setNomeArquivo(nome) {
    this.#nomeArquivo = typeof nome === "string" ? nome : "";
    return true;
  }
  getNomeArquivo() {
    return this.#nomeArquivo;
  }
  setFormato(formato) {
    if (formato === "" || formato === "docx" || formato === "tex") {
      this.#formato = formato;
      return true;
    }
    return false;
  }
  getFormato() {
    return this.#formato;
  }
  setTamanho(tamanho) {
    const numero = Number(tamanho);
    if (tamanho === "" || (Number.isFinite(numero) && numero >= 0)) {
      this.#tamanho = tamanho === "" ? 0 : numero;
      return true;
    }
    return false;
  }
  getTamanho() {
    return this.#tamanho;
  }
}

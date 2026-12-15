export default class Coautoria {
  #autorId;
  #statusConfirmacao;
  setAutorId(id) {
    if (typeof id === "string" && id) {
      this.#autorId = id;
      return true;
    }
    return false;
  }
  getAutorId() {
    return this.#autorId;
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

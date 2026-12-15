export default class Formacao {
  #nivel;
  #areaConhecimento;

  setNivel(nivel) {
    if (["Graduação", "Especialização", "Mestrado", "Doutorado"].includes(nivel)) {
      this.#nivel = nivel;
      return true;
    }
    return false;
  }
  getNivel() {
    return this.#nivel;
  }
  setAreaConhecimento(area) {
    if (typeof area === "string" && area.trim()) {
      this.#areaConhecimento = area.trim();
      return true;
    }
    return false;
  }
  getAreaConhecimento() {
    return this.#areaConhecimento;
  }
}

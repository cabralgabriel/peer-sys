export default class Pessoa {
  #nome;
  #email;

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
  setEmail(email) {
    if (typeof email === "string" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      this.#email = email.trim();
      return true;
    }
    return false;
  }
  getEmail() {
    return this.#email;
  }
}

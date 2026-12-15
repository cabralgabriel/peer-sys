export default class AutorDAOBackEnd {
  constructor() {
    this.baseUrl = `${(import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "")}/autores`;
    this.cache = [];
  }
  async carregarLista() {
    const resposta = await fetch(this.baseUrl);
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.erro ? `${dados.erro} ${dados.detalhe || ""}` : "Erro ao listar autores.");
    }
    const dados = await resposta.json();
    this.cache = dados.map((item) => this.mapAutor(item));
    return [...this.cache];
  }
  async listar() {
    return this.cache.length ? [...this.cache] : this.carregarLista();
  }
  async listarByName(nome = "") {
    const resposta = await fetch(
      `${this.baseUrl}/filtrar?nome=${encodeURIComponent(nome)}`
    );
    if (!resposta.ok) throw new Error("Erro ao filtrar autores.");
    return (await resposta.json()).map((item) => this.mapAutor(item));
  }
  async salvar(autor) {
    const resposta = await fetch(this.baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.toPlain(autor)),
    });
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.detalhe || "Erro ao salvar autor.");
    }
    const dados = await resposta.json();
    const registro = this.mapAutor(dados);
    this.cache.push(registro);
    return registro;
  }
  async atualizar(id, autor) {
    const resposta = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.toPlain(autor)),
    });
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.detalhe || "Erro ao atualizar autor.");
    }
    const registro = this.mapAutor(await resposta.json());
    const indice = this.cache.findIndex((item) => item.id === id);
    if (indice >= 0) this.cache[indice] = registro;
    return registro;
  }
  async excluir(id) {
    const resposta = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.detalhe || "Erro ao excluir autor.");
    }
    this.cache = this.cache.filter((item) => item.id !== id);
  }
  async buscarPorId(id) {
    const existente = this.cache.find((item) => item.id === id);
    if (existente) return existente;
    const lista = await this.carregarLista();
    return lista.find((item) => item.id === id) || null;
  }
  toPlain(autor) {
    const instituicao = autor.getInstituicao?.();
    const formacao = autor.getFormacao?.();
    return {
      nome: autor.getNome?.(),
      email: autor.getEmail?.(),
      orcid: autor.getOrcid?.(),
      instituicao: {
        nome: instituicao?.getNome?.(),
        sigla: instituicao?.getSigla?.(),
        pais: instituicao?.getPais?.(),
      },
      formacao: {
        nivel: formacao?.getNivel?.(),
        areaConhecimento: formacao?.getAreaConhecimento?.(),
      },
    };
  }
  mapAutor(autor) {
    return {
      id: autor._id,
      nome: autor.nome,
      email: autor.email,
      orcid: autor.orcid,
      instituicao: autor.instituicao || {},
      formacao: autor.formacao || {},
    };
  }
}

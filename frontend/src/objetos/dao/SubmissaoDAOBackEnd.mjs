export default class SubmissaoDAOBackEnd {
  constructor() {
    this.baseUrl = `${(import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "")}/submissoes`;
    this.cache = [];
  }
  async carregarLista() {
    const resposta = await fetch(this.baseUrl);
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.erro ? `${dados.erro} ${dados.detalhe || ""}` : "Erro ao listar submissões.");
    }
    const dados = await resposta.json();
    this.cache = dados.map((item) => this.mapSubmissao(item));
    return [...this.cache];
  }
  async listar() {
    return this.cache.length ? [...this.cache] : this.carregarLista();
  }
  async listarByTitle(titulo = "") {
    const resposta = await fetch(
      `${this.baseUrl}/filtrar?titulo=${encodeURIComponent(titulo)}`
    );
    if (!resposta.ok) throw new Error("Erro ao filtrar submissões.");
    return (await resposta.json()).map((item) => this.mapSubmissao(item));
  }
  async erroResposta(resposta, mensagemFallback) {
    const texto = await resposta.text();
    let dados;
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = null;
    }
    const detalhe = dados?.detalhe || dados?.message || texto.trim();
    throw new Error(
      `HTTP ${resposta.status}: ${detalhe || mensagemFallback}`
    );
  }
  async salvar(submissao) {
    const resposta = await fetch(this.baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.toPlain(submissao)),
    });
    if (!resposta.ok) {
      await this.erroResposta(resposta, "Erro ao salvar submissão.");
    }
    const registro = this.mapSubmissao(await resposta.json());
    this.cache.push(registro);
    return registro;
  }
  async atualizar(id, submissao) {
    const resposta = await fetch(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.toPlain(submissao)),
    });
    if (!resposta.ok) {
      await this.erroResposta(resposta, "Erro ao atualizar submissão.");
    }
    const registro = this.mapSubmissao(await resposta.json());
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
      throw new Error(dados?.detalhe || "Erro ao excluir submissão.");
    }
    this.cache = this.cache.filter((item) => item.id !== id);
  }
  async baixarManuscrito(id) {
    const resposta = await fetch(
      `${this.baseUrl}/${encodeURIComponent(id)}/manuscrito`
    );
    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      throw new Error(dados?.detalhe || "Erro ao baixar manuscrito.");
    }
    return resposta.blob();
  }
  async buscarPorId(id) {
    const existente = this.cache.find((item) => item.id === id);
    if (existente) return existente;
    const lista = await this.carregarLista();
    return lista.find((item) => item.id === id) || null;
  }
  toPlain(submissao) {
    const metadados = submissao.getMetadados?.();
    const manuscrito = submissao.getManuscrito?.();
    return {
      autorPrincipal: submissao.getAutorPrincipalId?.(),
      tipoArtigo: submissao.getTipoArtigo?.() || "",
      areaPublicacao: submissao.getAreaPublicacao?.() || "",
      metadados: {
        titulo: metadados?.getTitulo?.() || "",
        abstract: metadados?.getAbstract?.() || "",
        keywords: metadados?.getKeywords?.() || "",
      },
      manuscrito: {
        nomeArquivo: manuscrito?.getNomeArquivo?.() || "",
        formato: manuscrito?.getFormato?.() || "",
        tamanho: manuscrito?.getTamanho?.() || 0,
        ...(manuscrito?.getConteudo?.() !== undefined
          ? { conteudo: manuscrito.getConteudo() }
          : {}),
      },
      coautorias: (submissao.getCoautorias?.() || []).map((item) => ({
        nome: item.getNome?.() || "",
        email: item.getEmail?.() || "",
        orcid: item.getOrcid?.() || "",
        instituicao: item.getInstituicao?.() || "",
        formacao: item.getFormacao?.() || "",
        statusConfirmacao: item.getStatusConfirmacao?.() || "pendente",
      })),
      status: submissao.getStatus?.(),
    };
  }
  mapSubmissao(submissao) {
    const principal = submissao.autorPrincipal;
    return {
      id: submissao._id,
      autorPrincipalId: typeof principal === "object" ? principal?._id : principal,
      autorPrincipalNome: typeof principal === "object" ? principal?.nome : "",
      tipoArtigo: submissao.tipoArtigo,
      areaPublicacao: submissao.areaPublicacao,
      metadados: submissao.metadados || {},
      manuscrito: submissao.manuscrito || {},
      coautorias: (submissao.coautorias || []).map((item) => ({
        nome: item.nome,
        email: item.email,
        orcid: item.orcid,
        instituicao: item.instituicao || "",
        formacao: item.formacao || "",
        statusConfirmacao: item.statusConfirmacao,
      })),
      status: submissao.status,
      dataCriacao: submissao.dataCriacao,
      dataSubmissao: submissao.dataSubmissao,
    };
  }
}

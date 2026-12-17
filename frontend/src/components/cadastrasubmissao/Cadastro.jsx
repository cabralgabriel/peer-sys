import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Form, Radio, Button, Alert, Spin, message } from "antd";

import AutorForm from "./AutorForm.jsx";
import SubmissaoForm from "./SubmissaoForm.jsx";
import Autor from "../../objetos/pessoas/Autor.mjs";
import Instituicao from "../../objetos/pessoas/Instituicao.mjs";
import Formacao from "../../objetos/pessoas/Formacao.mjs";
import Submissao from "../../objetos/submissoes/Submissao.mjs";
import Metadados from "../../objetos/submissoes/Metadados.mjs";
import Manuscrito from "../../objetos/submissoes/Manuscrito.mjs";
import Coautoria from "../../objetos/submissoes/Coautoria.mjs";
import AutorDAOBackEnd from "../../objetos/dao/AutorDAOBackEnd.mjs";
import SubmissaoDAOBackEnd from "../../objetos/dao/SubmissaoDAOBackEnd.mjs";

export default function Cadastro() {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { tipo: tipoParam, id } = useParams();
  const [tipo, setTipo] = useState(tipoParam || "autor");
  const [autores, setAutores] = useState([]);
  const [submissaoAtual, setSubmissaoAtual] = useState(null);
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [lendoManuscrito, setLendoManuscrito] = useState(false);
  const [erro, setErro] = useState(null);
  const autorDao = useRef(new AutorDAOBackEnd()).current;
  const submissaoDao = useRef(new SubmissaoDAOBackEnd()).current;

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setLoading(true);
      setErro(null);
      try {
        const lista = await autorDao.listar();
        if (ativo) setAutores(lista);
        if (!id) {
          form.resetFields();
          form.setFieldsValue({ tipo: tipoParam || "autor", coautorias: [] });
        } else if (tipoParam === "autor") {
          const autor = await autorDao.buscarPorId(id);
          if (!autor) throw new Error("Autor não encontrado.");
          if (ativo) form.setFieldsValue(autor);
        } else if (tipoParam === "submissao") {
          const submissao = await submissaoDao.buscarPorId(id);
          if (!submissao) throw new Error("Submissão não encontrada.");
          if (ativo) {
            setTipo("submissao");
            setSubmissaoAtual(submissao);
            form.setFieldsValue(submissao);
          }
        }
      } catch (falha) {
        if (ativo) setErro(falha.message);
      } finally {
        if (ativo) setLoading(false);
      }
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [autorDao, form, id, submissaoDao, tipoParam]);

  function construirAutor(values) {
    const autor = new Autor();
    if (!autor.setNome(values.nome)) throw new Error("Nome inválido.");
    if (!autor.setEmail(values.email)) throw new Error("E-mail inválido.");
    if (!autor.setOrcid(values.orcid)) throw new Error("ORCID inválido.");
    const instituicao = new Instituicao();
    if (!instituicao.setNome(values.instituicao?.nome)) throw new Error("Instituição inválida.");
    instituicao.setSigla(values.instituicao?.sigla);
    if (!instituicao.setPais(values.instituicao?.pais)) throw new Error("País inválido.");
    autor.setInstituicao(instituicao);
    const formacao = new Formacao();
    if (!formacao.setNivel(values.formacao?.nivel)) throw new Error("Formação inválida.");
    if (!formacao.setAreaConhecimento(values.formacao?.areaConhecimento)) {
      throw new Error("Área de conhecimento inválida.");
    }
    autor.setFormacao(formacao);
    return autor;
  }

  function construirSubmissao(values, status) {
    if (!values.autorPrincipalId) throw new Error("Selecione o autor principal.");
    const ids = (values.coautorias || []).map((item) => item.autorId);
    if (new Set(ids).size !== ids.length) throw new Error("Não repita autores entre os coautores.");
    if (ids.includes(values.autorPrincipalId)) {
      throw new Error("O autor principal não pode ser coautor.");
    }
    const metadados = new Metadados();
    metadados.setTitulo(values.metadados?.titulo || "");
    metadados.setAbstract(values.metadados?.abstract || "");
    metadados.setKeywords(values.metadados?.keywords || "");
    const manuscrito = new Manuscrito();
    manuscrito.setNomeArquivo(values.manuscrito?.nomeArquivo || "");
    manuscrito.setFormato(values.manuscrito?.formato || "");
    manuscrito.setTamanho(values.manuscrito?.tamanho || 0);
    if (values.manuscrito?.conteudo !== undefined) {
      manuscrito.setConteudo(values.manuscrito.conteudo);
    }
    const submissao = new Submissao();
    submissao.setAutorPrincipalId(values.autorPrincipalId);
    submissao.setTipoArtigo(values.tipoArtigo || "");
    submissao.setAreaPublicacao(values.areaPublicacao || "");
    submissao.setMetadados(metadados);
    submissao.setManuscrito(manuscrito);
    const coautorias = (values.coautorias || []).map((item) => {
      const coautoria = new Coautoria();
      coautoria.setAutorId(item.autorId);
      coautoria.setStatusConfirmacao(item.statusConfirmacao || "pendente");
      return coautoria;
    });
    submissao.setCoautorias(coautorias);
    submissao.setStatus(status);
    submissao.setDataCriacao(submissaoAtual?.dataCriacao || new Date().toISOString());
    submissao.setDataSubmissao(status === "Submetido" ? new Date().toISOString() : "");
    return submissao;
  }

  async function salvar(values) {
    setErro(null);
    setSalvando(true);
    try {
      if (lendoManuscrito) throw new Error("Aguarde a leitura do manuscrito.");
      if (tipo === "autor") {
        const autor = construirAutor(values);
        if (id) await autorDao.atualizar(id, autor);
        else await autorDao.salvar(autor);
        message.success("Autor salvo com sucesso.");
      } else {
        const submissao = construirSubmissao(
          form.getFieldsValue(true),
          "Rascunho"
        );
        if (id) await submissaoDao.atualizar(id, submissao);
        else await submissaoDao.salvar(submissao);
        message.success("Rascunho salvo com sucesso.");
      }
      navigate("/listar");
    } catch (falha) {
      setErro(falha.message);
      message.error(falha.message);
    } finally {
      setSalvando(false);
    }
  }

  async function submeter() {
    setErro(null);
    setSalvando(true);
    try {
      if (lendoManuscrito) throw new Error("Aguarde a leitura do manuscrito.");
      await form.validateFields();
      const submissao = construirSubmissao(
        form.getFieldsValue(true),
        "Submetido"
      );
      const pendencias = submissao.validarParaEnvio();
      if (pendencias.length) throw new Error(`Pendências: ${pendencias.join(", ")}`);
      if (id) await submissaoDao.atualizar(id, submissao);
      else await submissaoDao.salvar(submissao);
      message.success("Artigo submetido com sucesso.");
      navigate("/listar");
    } catch (falha) {
      setErro(falha.message);
      message.error(falha.message);
    } finally {
      setSalvando(false);
    }
  }

  if (loading) {
    return <Spin size="large" tip="Consultando cadastro..." />;
  }

  const submetida = submissaoAtual?.status === "Submetido";

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <h2>{id ? "Editar" : "Cadastrar"} {tipo === "autor" ? "autor" : "submissão"}</h2>
      {!id && (
        <Radio.Group
          value={tipo}
          onChange={(evento) => {
            setTipo(evento.target.value);
            form.resetFields();
          }}
          style={{ marginBottom: 24 }}
        >
          <Radio value="autor">Autor</Radio>
          <Radio value="submissao">Submissão</Radio>
        </Radio.Group>
      )}
      {erro && <Alert type="error" showIcon message={erro} style={{ marginBottom: 16 }} />}
      <Form form={form} layout="vertical" onFinish={salvar}>
        {tipo === "autor" ? (
          <AutorForm />
        ) : (
          <SubmissaoForm
            key={id || "nova"}
            autores={autores}
            submissao={submissaoAtual}
            form={form}
            onReadingChange={setLendoManuscrito}
          />
        )}
        {tipo === "autor" && (
          <Button type="primary" htmlType="submit" loading={salvando}>
            {id ? "Atualizar autor" : "Salvar autor"}
          </Button>
        )}
        {tipo === "submissao" && !submetida && (
          <>
            <Button htmlType="submit" loading={salvando} disabled={lendoManuscrito}>
              Salvar rascunho
            </Button>
            <Button
              type="primary"
              loading={salvando}
              disabled={lendoManuscrito}
              onClick={submeter}
              style={{ marginLeft: 12 }}
            >
              Submeter artigo
            </Button>
          </>
        )}
      </Form>
    </div>
  );
}

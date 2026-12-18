import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, Descriptions, Button, Spin, Alert } from "antd";
import dayjs from "dayjs";

import AutorDAOBackEnd from "../../objetos/dao/AutorDAOBackEnd.mjs";
import SubmissaoDAOBackEnd from "../../objetos/dao/SubmissaoDAOBackEnd.mjs";

export default function Visualizar() {
  const { tipo, id } = useParams();
  const navigate = useNavigate();
  const autorDao = useRef(new AutorDAOBackEnd()).current;
  const submissaoDao = useRef(new SubmissaoDAOBackEnd()).current;
  const [registro, setRegistro] = useState(null);
  const [loading, setLoading] = useState(true);
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setLoading(true);
      setErro(null);
      try {
        const encontrado = tipo === "autor"
          ? await autorDao.buscarPorId(id)
          : await submissaoDao.buscarPorId(id);
        if (ativo) setRegistro(encontrado);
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
  }, [autorDao, id, submissaoDao, tipo]);

  if (loading) return <Spin size="large" tip="Consultando cadastro..." />;
  if (erro) {
    return (
      <Alert
        type="error"
        title="Erro ao consultar registro"
        description={erro}
        showIcon
      />
    );
  }
  if (!registro) return <h3>Registro não encontrado.</h3>;

  async function baixarManuscrito() {
    setBaixando(true);
    try {
      const arquivo = await submissaoDao.baixarManuscrito(registro.id);
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = url;
      link.download = registro.manuscrito?.nomeArquivo || "manuscrito.docx";
      link.click();
      URL.revokeObjectURL(url);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setBaixando(false);
    }
  }

  if (tipo === "autor") {
    return (
      <Card title="Detalhes do autor" style={{ maxWidth: 800, margin: "24px auto" }}>
        <Descriptions bordered column={1}>
          <Descriptions.Item label="Nome">{registro.nome}</Descriptions.Item>
          <Descriptions.Item label="E-mail">{registro.email}</Descriptions.Item>
          <Descriptions.Item label="ORCID">{registro.orcid}</Descriptions.Item>
          <Descriptions.Item label="Instituição">
            {registro.instituicao?.nome}
          </Descriptions.Item>
          <Descriptions.Item label="Sigla">
            {registro.instituicao?.sigla || "Não informado"}
          </Descriptions.Item>
          <Descriptions.Item label="País">
            {registro.instituicao?.pais}
          </Descriptions.Item>
          <Descriptions.Item label="Formação">
            {registro.formacao?.nivel}
          </Descriptions.Item>
          <Descriptions.Item label="Área de conhecimento">
            {registro.formacao?.areaConhecimento}
          </Descriptions.Item>
        </Descriptions>
        {registro.manuscrito?.nomeArquivo && (
          <Button
            type="primary"
            loading={baixando}
            onClick={baixarManuscrito}
            style={{ marginTop: 24 }}
          >
            Baixar
          </Button>
        )}
        <Button style={{ marginTop: 24 }} onClick={() => navigate("/listar")}>
          Voltar
        </Button>
      </Card>
    );
  }

  return (
    <Card title="Detalhes da submissão" style={{ maxWidth: 800, margin: "24px auto" }}>
      <Descriptions bordered column={1}>
        <Descriptions.Item label="Título">
          {registro.metadados?.titulo || "Sem título"}
        </Descriptions.Item>
        <Descriptions.Item label="Autor principal">
          {registro.autorPrincipalNome || registro.autorPrincipalId}
        </Descriptions.Item>
        <Descriptions.Item label="Tipo">{registro.tipoArtigo}</Descriptions.Item>
        <Descriptions.Item label="Área">{registro.areaPublicacao}</Descriptions.Item>
        <Descriptions.Item label="Abstract">
          {registro.metadados?.abstract || "Não informado"}
        </Descriptions.Item>
        <Descriptions.Item label="Keywords">
          {registro.metadados?.keywords || "Não informado"}
        </Descriptions.Item>
        <Descriptions.Item label="Manuscrito">
          {registro.manuscrito?.nomeArquivo || "Não informado"}
        </Descriptions.Item>
        <Descriptions.Item label="Coautores">
          {registro.coautorias?.length
            ? registro.coautorias.map((item, indice) => (
              <div key={`${item.orcid}-${indice}`}>
                <strong>{item.nome}</strong>
                {` | ${item.email} | ${item.orcid} | ${item.statusConfirmacao}`}
              </div>
            ))
            : "Nenhum"}
        </Descriptions.Item>
        <Descriptions.Item label="Status">{registro.status}</Descriptions.Item>
        <Descriptions.Item label="Data">
          {registro.dataSubmissao || registro.dataCriacao
            ? dayjs(registro.dataSubmissao || registro.dataCriacao).format("DD/MM/YYYY")
            : "Não informada"}
        </Descriptions.Item>
      </Descriptions>
      <Button style={{ marginTop: 24 }} onClick={() => navigate("/listar")}>
        Voltar
      </Button>
    </Card>
  );
}

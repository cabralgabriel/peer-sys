import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Table,
  Button,
  Space,
  Popconfirm,
  message,
  Input,
  Select,
  Spin,
  Alert,
  Tag,
} from "antd";
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import AutorDAOBackEnd from "../../objetos/dao/AutorDAOBackEnd.mjs";
import SubmissaoDAOBackEnd from "../../objetos/dao/SubmissaoDAOBackEnd.mjs";

export default function ListaRegistros() {
  const navigate = useNavigate();
  const [tipo, setTipo] = useState("autor");
  const [filtro, setFiltro] = useState("");
  const [status, setStatus] = useState("Todos");
  const [dados, setDados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const autorDao = useRef(new AutorDAOBackEnd()).current;
  const submissaoDao = useRef(new SubmissaoDAOBackEnd()).current;

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setLoading(true);
      setErro(null);
      try {
        let lista;
        if (tipo === "autor") {
          lista = filtro
            ? await autorDao.listarByName(filtro)
            : await autorDao.carregarLista();
        } else {
          lista = await submissaoDao.carregarLista();
          if (filtro) {
            lista = lista.filter((item) =>
              (item.metadados?.titulo || "")
                .toLowerCase()
                .includes(filtro.toLowerCase())
            );
          }
          if (status !== "Todos") {
            lista = lista.filter((item) => item.status === status);
          }
        }
        if (ativo) setDados(lista);
      } catch (falha) {
        if (ativo) {
          setDados([]);
          setErro(falha.message);
        }
      } finally {
        if (ativo) setLoading(false);
      }
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [autorDao, filtro, status, submissaoDao, tipo]);

  async function excluirAutor(id) {
    try {
      await autorDao.excluir(id);
      message.success("Autor excluído com sucesso.");
      setDados(await autorDao.carregarLista());
    } catch (falha) {
      message.error(falha.message);
      setErro(falha.message);
    }
  }

  async function excluirSubmissao(id) {
    try {
      await submissaoDao.excluir(id);
      message.success("Submissão excluída com sucesso.");
      setDados(await submissaoDao.carregarLista());
    } catch (falha) {
      message.error(falha.message);
      setErro(falha.message);
    }
  }

  const colunasAutores = [
    { title: "Nome", dataIndex: "nome", key: "nome" },
    { title: "E-mail", dataIndex: "email", key: "email" },
    { title: "ORCID", dataIndex: "orcid", key: "orcid" },
    {
      title: "Instituição",
      key: "instituicao",
      render: (_, registro) => registro.instituicao?.nome || "Não informado",
    },
    {
      title: "Ações",
      key: "acoes",
      render: (_, registro) => (
        <Space>
          <Button
            icon={<EyeOutlined />}
            title="Visualizar"
            onClick={() => navigate(`/visualizar/autor/${registro.id}`)}
          />
          <Button
            icon={<EditOutlined />}
            title="Editar"
            onClick={() => navigate(`/editar/autor/${registro.id}`)}
          />
          <Popconfirm
            title="Deseja realmente excluir?"
            onConfirm={() => excluirAutor(registro.id)}
          >
            <Button danger icon={<DeleteOutlined />} title="Excluir" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const colunasSubmissoes = [
    {
      title: "Título",
      key: "titulo",
      render: (_, registro) => registro.metadados?.titulo || "Sem título",
    },
    {
      title: "Autor principal",
      key: "autorPrincipal",
      render: (_, registro) =>
        registro.autorPrincipalNome || registro.autorPrincipalId,
    },
    {
      title: "Área",
      dataIndex: "areaPublicacao",
      key: "area",
      render: (valor) => valor || "Não informada",
    },
    { title: "Tipo", dataIndex: "tipoArtigo", key: "tipo" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (valor) => (
        <Tag color={valor === "Submetido" ? "#0F766E" : "#B45309"}>
          {valor}
        </Tag>
      ),
    },
    {
      title: "Data",
      key: "data",
      render: (_, registro) =>
        dayjs(registro.dataSubmissao || registro.dataCriacao).format("DD/MM/YYYY"),
    },
    {
      title: "Ações",
      key: "acoes",
      render: (_, registro) => (
        <Space>
          <Button
            icon={<EyeOutlined />}
            title="Visualizar"
            onClick={() => navigate(`/visualizar/submissao/${registro.id}`)}
          />
          {registro.status === "Rascunho" && (
            <Button
              icon={<EditOutlined />}
              title="Editar"
              onClick={() => navigate(`/editar/submissao/${registro.id}`)}
            />
          )}
          {registro.status === "Rascunho" && (
            <Popconfirm
              title="Deseja realmente excluir?"
              onConfirm={() => excluirSubmissao(registro.id)}
            >
              <Button danger icon={<DeleteOutlined />} title="Excluir" />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  if (loading) {
    return <Spin size="large" tip="Consultando registros..." />;
  }

  return (
    <div style={{ maxWidth: 1000, margin: "24px auto" }}>
      <h2>Listagem de registros</h2>
      {erro && <Alert type="error" showIcon message={erro} style={{ marginBottom: 16 }} />}
      <Space wrap style={{ marginBottom: 20 }}>
        <Select
          value={tipo}
          onChange={setTipo}
          style={{ width: 180 }}
          options={[
            { value: "autor", label: "Autores" },
            { value: "submissao", label: "Submissões" },
          ]}
        />
        <Input
          placeholder={tipo === "autor" ? "Filtrar por nome" : "Filtrar por título"}
          value={filtro}
          onChange={(evento) => setFiltro(evento.target.value)}
          allowClear
        />
        {tipo === "submissao" && (
          <Select
            value={status}
            onChange={setStatus}
            options={[
              { value: "Todos", label: "Todos" },
              { value: "Rascunho", label: "Rascunho" },
              { value: "Submetido", label: "Submetido" },
            ]}
          />
        )}
      </Space>
      <Table
        dataSource={dados}
        columns={tipo === "autor" ? colunasAutores : colunasSubmissoes}
        rowKey="id"
        pagination={{ pageSize: 6 }}
        scroll={{ x: "max-content" }}
      />
    </div>
  );
}

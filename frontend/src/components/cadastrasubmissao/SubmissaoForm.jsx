import React, { useState } from "react";
import {
  Form,
  Input,
  Select,
  Button,
  Alert,
  Upload,
  message,
} from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";

import { AREAS, TIPOS_ARTIGO } from "../../objetos/submissoes/Submissao.mjs";

const TAMANHO_MAXIMO_MANUSCRITO = 3 * 1024 * 1024;
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ORCID_VALIDO = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/;
const COAUTOR_VAZIO = {
  nome: "",
  email: "",
  orcid: "",
  instituicao: "",
  formacao: "",
};

export default function SubmissaoForm({
  autores,
  submissao,
  form,
  onReadingChange,
}) {
  const keywords = Form.useWatch(["metadados", "keywords"], form) || "";
  const [nomeArquivo, setNomeArquivo] = useState(
    submissao?.manuscrito?.nomeArquivo || ""
  );
  const [novoCoautor, setNovoCoautor] = useState(COAUTOR_VAZIO);
  const [novoCoautorAberto, setNovoCoautorAberto] = useState(false);
  const [errosCoautor, setErrosCoautor] = useState({});
  const somenteLeitura = submissao?.status === "Submetido";
  const autoresOptions = autores.map((autor) => ({
    value: autor.id,
    label: `${autor.nome} (${autor.orcid})`,
  }));

  function atualizarNovoCoautor(campo, valor) {
    setNovoCoautor((atual) => ({ ...atual, [campo]: valor }));
    if (campo === "email" && valor.trim()) {
      setErrosCoautor((atuais) => ({
        ...atuais,
        email: EMAIL_VALIDO.test(valor.trim())
          ? ""
          : "Informe um e-mail válido.",
      }));
    }
    if (campo === "orcid" && valor.trim()) {
      setErrosCoautor((atuais) => ({
        ...atuais,
        orcid: ORCID_VALIDO.test(valor.trim())
          ? ""
          : "Use o formato 0000-0000-0000-000X.",
      }));
    }
    if (campo === "nome" && valor.trim()) {
      setErrosCoautor((atuais) => ({ ...atuais, nome: "" }));
    }
  }

  function salvarCoautor(actions) {
    const nome = novoCoautor.nome.trim();
    const email = novoCoautor.email.trim();
    const orcid = novoCoautor.orcid.trim();
    const erros = {
      nome: nome ? "" : "Informe o nome.",
      email: !email
        ? "Informe o e-mail."
        : EMAIL_VALIDO.test(email)
          ? ""
          : "Informe um e-mail válido.",
      orcid: !orcid
        ? "Informe o ORCID."
        : ORCID_VALIDO.test(orcid)
          ? ""
          : "Use o formato 0000-0000-0000-000X.",
    };
    if (Object.values(erros).some(Boolean)) {
      setErrosCoautor(erros);
      return;
    }

    actions.add({
      ...novoCoautor,
      nome,
      email,
      orcid,
      statusConfirmacao: "pendente",
    });
    setNovoCoautor(COAUTOR_VAZIO);
    setErrosCoautor({});
    setNovoCoautorAberto(false);
    message.success("Coautor salvo na submissão.");
  }

  function cancelarNovoCoautor() {
    setNovoCoautor(COAUTOR_VAZIO);
    setErrosCoautor({});
    setNovoCoautorAberto(false);
  }

  function beforeUpload(file) {
    if (!file.name.toLowerCase().endsWith(".docx")) {
      message.error("Selecione um arquivo .docx.");
      return Upload.LIST_IGNORE;
    }
    if (file.size > TAMANHO_MAXIMO_MANUSCRITO) {
      message.error("O arquivo não pode exceder 3 MB.");
      return Upload.LIST_IGNORE;
    }

    setNomeArquivo(file.name);
    form.setFieldValue(["manuscrito", "nomeArquivo"], file.name);
    form.setFieldValue(["manuscrito", "formato"], "docx");
    form.setFieldValue(["manuscrito", "tamanho"], file.size);
    form.setFieldValue(["manuscrito", "conteudo"], undefined);
    onReadingChange(true);

    const leitor = new FileReader();
    leitor.onload = () => {
      const resultado = leitor.result;
      const separador = typeof resultado === "string"
        ? resultado.indexOf(",")
        : -1;
      if (separador < 0) {
        message.error("Não foi possível ler o arquivo.");
      } else {
        form.setFieldValue(
          ["manuscrito", "conteudo"],
          resultado.slice(separador + 1)
        );
      }
      onReadingChange(false);
    };
    leitor.onerror = () => {
      message.error("Não foi possível ler o arquivo.");
      onReadingChange(false);
    };
    leitor.readAsDataURL(file);
    return false;
  }

  function removerArquivo() {
    setNomeArquivo("");
    form.setFieldValue(["manuscrito", "nomeArquivo"], "");
    form.setFieldValue(["manuscrito", "formato"], "");
    form.setFieldValue(["manuscrito", "tamanho"], 0);
    form.setFieldValue(["manuscrito", "conteudo"], null);
  }

  return (
    <>
      <Form.Item
        label="Autor principal"
        name="autorPrincipalId"
        rules={[{ required: true, message: "Selecione o autor principal." }]}
      >
        <Select options={autoresOptions} />
      </Form.Item>
      <Form.Item label="Tipo do artigo" name="tipoArtigo">
        <Select
          allowClear
          options={TIPOS_ARTIGO.map((tipo) => ({ value: tipo, label: tipo }))}
        />
      </Form.Item>
      <Form.Item label="Área de publicação" name="areaPublicacao">
        <Select
          allowClear
          options={AREAS.map((area) => ({ value: area, label: area }))}
        />
      </Form.Item>
      <Form.Item label="Título" name={["metadados", "titulo"]}>
        <Input />
      </Form.Item>
      <Form.Item label="Abstract" name={["metadados", "abstract"]}>
        <Input.TextArea rows={4} />
      </Form.Item>
      <Form.Item
        label="Keywords"
        name={["metadados", "keywords"]}
      >
        <Input
          addonAfter={
            `${String(keywords).split(";").filter((item) => item.trim()).length}/4`
          }
        />
      </Form.Item>
      <h3>Coautores</h3>
      <Form.List name="coautorias">
        {(campos, actions) => (
          <>
            {campos.map(({ key, name, ...rest }) => (
              <div
                key={key}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 12,
                }}
              >
                <Form.Item
                  {...rest}
                  name={[name, "nome"]}
                  label="Nome"
                  rules={[{ required: true, message: "Informe o nome." }]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  {...rest}
                  name={[name, "email"]}
                  label="E-mail"
                  validateTrigger="onChange"
                  rules={[
                    { required: true, message: "Informe o e-mail." },
                    {
                      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Informe um e-mail válido.",
                    },
                  ]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  {...rest}
                  name={[name, "orcid"]}
                  label="ORCID"
                  validateTrigger="onChange"
                  rules={[
                    { required: true, message: "Informe o ORCID." },
                    {
                      pattern: /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/,
                      message: "Use o formato 0000-0000-0000-000X.",
                    },
                  ]}
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  {...rest}
                  name={[name, "instituicao"]}
                  label="Instituição (opcional)"
                >
                  <Input />
                </Form.Item>
                <Form.Item
                  {...rest}
                  name={[name, "formacao"]}
                  label="Formação acadêmica (opcional)"
                >
                  <Select
                    allowClear
                    options={[
                      "Graduação",
                      "Especialização",
                      "Mestrado",
                      "Doutorado",
                    ].map((nivel) => ({ value: nivel, label: nivel }))}
                  />
                </Form.Item>
                <Form.Item
                  {...rest}
                  name={[name, "statusConfirmacao"]}
                  label="Status"
                  style={{ width: 160 }}
                >
                  <Select
                    disabled
                    options={[
                      { value: "pendente", label: "Pendente" },
                      { value: "confirmado", label: "Confirmado" },
                    ]}
                  />
                </Form.Item>
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  aria-label="Remover coautor"
                  onClick={() => actions.remove(name)}
                  style={{ alignSelf: "center" }}
                />
              </div>
            ))}
            {novoCoautorAberto ? (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 12,
                    marginTop: 16,
                  }}
                >
                  <Form.Item
                    label="Nome"
                    htmlFor="novo-coautor-nome"
                    required
                    validateStatus={errosCoautor.nome ? "error" : ""}
                    help={errosCoautor.nome}
                  >
                    <Input
                      id="novo-coautor-nome"
                      value={novoCoautor.nome}
                      onChange={(evento) => atualizarNovoCoautor(
                        "nome",
                        evento.target.value
                      )}
                      disabled={somenteLeitura}
                    />
                  </Form.Item>
                  <Form.Item
                    label="E-mail"
                    htmlFor="novo-coautor-email"
                    required
                    validateStatus={errosCoautor.email ? "error" : ""}
                    help={errosCoautor.email}
                  >
                    <Input
                      id="novo-coautor-email"
                      value={novoCoautor.email}
                      onChange={(evento) => atualizarNovoCoautor(
                        "email",
                        evento.target.value
                      )}
                      disabled={somenteLeitura}
                    />
                  </Form.Item>
                  <Form.Item
                    label="ORCID"
                    htmlFor="novo-coautor-orcid"
                    required
                    validateStatus={errosCoautor.orcid ? "error" : ""}
                    help={errosCoautor.orcid}
                  >
                    <Input
                      id="novo-coautor-orcid"
                      value={novoCoautor.orcid}
                      onChange={(evento) => atualizarNovoCoautor(
                        "orcid",
                        evento.target.value
                      )}
                      disabled={somenteLeitura}
                    />
                  </Form.Item>
                  <Form.Item
                    label="Instituição (opcional)"
                    htmlFor="novo-coautor-instituicao"
                  >
                    <Input
                      id="novo-coautor-instituicao"
                      value={novoCoautor.instituicao}
                      onChange={(evento) => atualizarNovoCoautor(
                        "instituicao",
                        evento.target.value
                      )}
                      disabled={somenteLeitura}
                    />
                  </Form.Item>
                  <Form.Item
                    label="Formação acadêmica (opcional)"
                    htmlFor="novo-coautor-formacao"
                  >
                    <Select
                      allowClear
                      id="novo-coautor-formacao"
                      value={novoCoautor.formacao || undefined}
                      onChange={(valor) => atualizarNovoCoautor(
                        "formacao",
                        valor || ""
                      )}
                      disabled={somenteLeitura}
                      options={[
                        "Graduação",
                        "Especialização",
                        "Mestrado",
                        "Doutorado",
                      ].map((nivel) => ({ value: nivel, label: nivel }))}
                    />
                  </Form.Item>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    disabled={somenteLeitura}
                    onClick={() => salvarCoautor(actions)}
                  >
                    Salvar coautor
                  </Button>
                  <Button onClick={cancelarNovoCoautor}>
                    Cancelar
                  </Button>
                </div>
              </>
            ) : (
              !somenteLeitura && (
                <Button
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={() => setNovoCoautorAberto(true)}
                >
                  Adicionar coautor
                </Button>
              )
            )}
          </>
        )}
      </Form.List>
      <h3 style={{ marginTop: 24 }}>Manuscrito</h3>
      <Form.Item label="Arquivo (.docx, até 3 MB)">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span>{nomeArquivo || "Nenhum arquivo selecionado"}</span>
          <Upload
            accept=".docx"
            maxCount={1}
            showUploadList={false}
            beforeUpload={beforeUpload}
            disabled={somenteLeitura}
          >
            <Button disabled={somenteLeitura}>
              {nomeArquivo ? "Trocar" : "Selecionar arquivo"}
            </Button>
          </Upload>
          {nomeArquivo && (
            <Button
              danger
              disabled={somenteLeitura}
              onClick={removerArquivo}
            >
              Remover
            </Button>
          )}
        </div>
      </Form.Item>
      {submissao?.status === "Submetido" && (
        <Alert
          type="info"
          showIcon
          message="Esta submissão submetida é somente leitura."
        />
      )}
    </>
  );
}

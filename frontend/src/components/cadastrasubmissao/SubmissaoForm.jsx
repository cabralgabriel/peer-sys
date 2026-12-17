import React, { useState } from "react";
import { Form, Input, Select, Button, Alert, Upload, message } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";

import { AREAS, TIPOS_ARTIGO } from "../../objetos/submissoes/Submissao.mjs";

const TAMANHO_MAXIMO_MANUSCRITO = 3 * 1024 * 1024;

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
  const somenteLeitura = submissao?.status === "Submetido";
  const autoresOptions = autores.map((autor) => ({
    value: autor.id,
    label: `${autor.nome} (${autor.orcid})`,
  }));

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
              <div key={key} style={{ display: "flex", gap: 12 }}>
                <Form.Item
                  {...rest}
                  name={[name, "autorId"]}
                  label="Autor"
                  style={{ flex: 1 }}
                >
                  <Select
                    options={autoresOptions}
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
                  style={{ marginTop: 30 }}
                />
              </div>
            ))}
            <Button
              type="dashed"
              icon={<PlusOutlined />}
              onClick={() => actions.add({
                autorId: undefined,
                statusConfirmacao: "pendente",
              })}
            >
              Adicionar coautor
            </Button>
            {autores.length === 0 && (
              <Alert
                type="warning"
                showIcon
                message="Não há autores disponíveis."
                style={{ marginTop: 12 }}
              />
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

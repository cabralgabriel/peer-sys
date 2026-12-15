import React from "react";
import { Form, Input, Select, Button, Alert } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";

import { AREAS, TIPOS_ARTIGO } from "../../objetos/submissoes/Submissao.mjs";

export default function SubmissaoForm({ autores, submissao, form }) {
  const keywords = Form.useWatch(["metadados", "keywords"], form) || "";
  const autoresOptions = autores.map((autor) => ({
    value: autor.id,
    label: `${autor.nome} (${autor.orcid})`,
  }));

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
      <Form.Item
        label="Nome do arquivo"
        name={["manuscrito", "nomeArquivo"]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        label="Formato"
        name={["manuscrito", "formato"]}
      >
        <Select
          allowClear
          options={[
            { value: "docx", label: "docx" },
            { value: "tex", label: "tex" },
          ]}
        />
      </Form.Item>
      <Form.Item
        label="Tamanho em bytes"
        name={["manuscrito", "tamanho"]}
      >
        <Input type="number" />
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

import React from "react";
import { Form, Input, Select } from "antd";

export default function AutorForm() {
  return (
    <>
      <Form.Item
        label="Nome"
        name="nome"
        rules={[{ required: true, message: "Informe o nome." }]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        label="E-mail"
        name="email"
        rules={[
          { required: true, message: "Informe o e-mail." },
          { type: "email", message: "Informe um e-mail válido." },
        ]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        label="ORCID"
        name="orcid"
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
        label="Instituição"
        name={["instituicao", "nome"]}
        rules={[{ required: true, message: "Informe a instituição." }]}
      >
        <Input />
      </Form.Item>
      <Form.Item label="Sigla" name={["instituicao", "sigla"]}>
        <Input />
      </Form.Item>
      <Form.Item
        label="País"
        name={["instituicao", "pais"]}
        rules={[{ required: true, message: "Informe o país." }]}
      >
        <Input />
      </Form.Item>
      <Form.Item
        label="Nível da formação"
        name={["formacao", "nivel"]}
        rules={[{ required: true, message: "Selecione o nível." }]}
      >
        <Select
          options={[
            "Graduação",
            "Especialização",
            "Mestrado",
            "Doutorado",
          ].map((nivel) => ({ value: nivel, label: nivel }))}
        />
      </Form.Item>
      <Form.Item
        label="Área de conhecimento"
        name={["formacao", "areaConhecimento"]}
        rules={[{ required: true, message: "Informe a área de conhecimento." }]}
      >
        <Input />
      </Form.Item>
    </>
  );
}

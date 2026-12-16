import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";

let mongo;

try {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const { default: app } = await import("./index.js");

  const autorPayload = {
    nome: "Mariana Silva",
    email: "mariana@exemplo.org",
    orcid: "0000-0002-1825-0097",
    instituicao: {
      nome: "IFB",
      sigla: "IFB",
      pais: "Brasil",
    },
    formacao: {
      nivel: "Doutorado",
      areaConhecimento: "Computação",
    },
  };

  const autor = await request(app)
    .post("/autores")
    .send(autorPayload)
    .expect(201);

  const autorCompartilhado = await request(app)
    .post("/autores")
    .send({
      ...autorPayload,
      nome: "Outro Autor",
      email: "outro@exemplo.org",
      orcid: "0000-0002-1825-0098",
    })
    .expect(201);

  await request(app).get("/autores").expect(200);
  await request(app).get("/autores/filtrar?nome=Mariana").expect(200);
  const buscaNomeComRegex = await request(app)
    .get("/autores/filtrar?nome=Mariana.*")
    .expect(200);
  assert.equal(buscaNomeComRegex.body.length, 0);

  await request(app)
    .put(`/autores/${autor.body._id}`)
    .send({
      ...autorPayload,
      nome: "Mariana Atualizada",
      instituicao: {
        nome: "Universidade Nova",
        sigla: "UN",
        pais: "Brasil",
      },
    })
    .expect(200);
  const autores = await request(app).get("/autores").expect(200);
  const autorAindaCompartilhado = autores.body.find(
    (item) => item._id === autorCompartilhado.body._id
  );
  assert.equal(autorAindaCompartilhado.instituicao.nome, "IFB");

  const emailDuplicado = await request(app)
    .post("/autores")
    .send({
      ...autorPayload,
      nome: "Autor com e-mail repetido",
      orcid: "0000-0002-1825-0099",
    })
    .expect(400);
  assert.equal(emailDuplicado.body.detalhe, "E-mail já cadastrado.");

  const orcidDuplicado = await request(app)
    .post("/autores")
    .send({
      ...autorPayload,
      nome: "Autor com ORCID repetido",
      email: "orcid-repetido@exemplo.org",
    })
    .expect(400);
  assert.equal(orcidDuplicado.body.detalhe, "ORCID já cadastrado.");

  const rascunho = {
    autorPrincipal: autor.body._id,
    tipoArtigo: "",
    areaPublicacao: "",
    metadados: { titulo: "", abstract: "", keywords: "" },
    manuscrito: { nomeArquivo: "", formato: "", tamanho: 0 },
    coautorias: [],
    status: "Rascunho",
  };

  const criada = await request(app)
    .post("/submissoes")
    .send(rascunho)
    .expect(201);

  await request(app)
    .delete(`/autores/${autor.body._id}`)
    .expect(400);

  await request(app)
    .put(`/submissoes/${criada.body._id}`)
    .send(rascunho)
    .expect(200);

  await request(app)
    .post("/submissoes")
    .send({ ...rascunho, status: "Submetido" })
    .expect(400);

  const submetida = await request(app)
    .post("/submissoes")
    .send({
      autorPrincipal: autor.body._id,
      tipoArtigo: "regular",
      areaPublicacao: "Computação",
      metadados: {
        titulo: "Submissão válida",
        abstract: "Resumo válido.",
        keywords: "teste; api; mongo; submissao",
      },
      manuscrito: {
        nomeArquivo: "artigo.tex",
        formato: "tex",
        tamanho: 20480,
      },
      coautorias: [],
      status: "Submetido",
    })
    .expect(201);

  const buscaTituloComRegex = await request(app)
    .get("/submissoes/filtrar?titulo=Submissão.*")
    .expect(200);
  assert.equal(buscaTituloComRegex.body.length, 0);

  await request(app)
    .delete(`/submissoes/${submetida.body._id}`)
    .expect(400);

  await request(app)
    .delete(`/submissoes/${criada.body._id}`)
    .expect(200);

  await request(app)
    .delete(`/autores/${autor.body._id}`)
    .expect(400);

  console.log("Testes de API concluídos com sucesso.");
} catch (erro) {
  console.error("Falha no teste de API:");
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

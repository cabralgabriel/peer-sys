import express from "express";
import SubmissaoDAO from "../dao/SubmissaoDAO.js";

const router = express.Router();
const dao = new SubmissaoDAO();

function enviarErro(res, erro) {
  let status = erro.statusCode || 500;
  if (erro.name === "ValidationError" || erro.name === "CastError") status = 400;
  res.status(status).json({
    erro: status === 400 ? "Dados inválidos." : "Erro no servidor.",
    detalhe: erro.message,
  });
}

router.get("/", async (_req, res) => {
  try {
    res.json(await dao.listar());
  } catch (erro) {
    enviarErro(res, erro);
  }
});

router.get("/filtrar", async (req, res) => {
  try {
    res.json(await dao.listarByTitle(req.query.titulo));
  } catch (erro) {
    enviarErro(res, erro);
  }
});

router.get("/:id/manuscrito", async (req, res) => {
  try {
    const manuscrito = await dao.buscarManuscrito(req.params.id);
    if (!manuscrito?.conteudo?.length) {
      return res.status(404).json({
        erro: "Não encontrado.",
        detalhe: "Manuscrito não encontrado.",
      });
    }
    res.type("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.attachment(manuscrito.nomeArquivo);
    res.send(manuscrito.conteudo);
  } catch (erro) {
    enviarErro(res, erro);
  }
});

router.post("/", async (req, res) => {
  try {
    const submissao = await dao.salvar(req.body);
    res.status(201).json(submissao);
  } catch (erro) {
    erro.statusCode = erro.statusCode || 400;
    enviarErro(res, erro);
  }
});

router.put("/:id", async (req, res) => {
  try {
    const submissao = await dao.atualizar(req.params.id, req.body);
    if (!submissao) {
      return res.status(404).json({ erro: "Não encontrado.", detalhe: "Submissão não encontrada." });
    }
    res.json(submissao);
  } catch (erro) {
    erro.statusCode = erro.statusCode || 400;
    enviarErro(res, erro);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const submissao = await dao.excluir(req.params.id);
    if (!submissao) {
      return res.status(404).json({ erro: "Não encontrado.", detalhe: "Submissão não encontrada." });
    }
    res.json({ mensagem: "Submissão excluída com sucesso." });
  } catch (erro) {
    enviarErro(res, erro);
  }
});

export default router;

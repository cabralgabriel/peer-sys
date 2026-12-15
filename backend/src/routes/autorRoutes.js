import express from "express";
import AutorDAO from "../dao/AutorDAO.js";

const router = express.Router();
const dao = new AutorDAO();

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
    res.json(await dao.listarByName(req.query.nome));
  } catch (erro) {
    enviarErro(res, erro);
  }
});

router.post("/", async (req, res) => {
  try {
    const autor = await dao.salvar(req.body);
    res.status(201).json(autor);
  } catch (erro) {
    erro.statusCode = erro.code === 11000 ? 400 : 400;
    enviarErro(res, erro);
  }
});

router.put("/:id", async (req, res) => {
  try {
    const autor = await dao.atualizar(req.params.id, req.body);
    if (!autor) {
      return res.status(404).json({ erro: "Não encontrado.", detalhe: "Autor não encontrado." });
    }
    res.json(autor);
  } catch (erro) {
    erro.statusCode = erro.code === 11000 ? 400 : 400;
    enviarErro(res, erro);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const autor = await dao.excluir(req.params.id);
    if (!autor) {
      return res.status(404).json({ erro: "Não encontrado.", detalhe: "Autor não encontrado." });
    }
    res.json({ mensagem: "Autor excluído com sucesso." });
  } catch (erro) {
    enviarErro(res, erro);
  }
});

export default router;

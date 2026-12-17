import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { connectDB } from "./src/database/connect.js";
import autorRoutes from "./src/routes/autorRoutes.js";
import submissaoRoutes from "./src/routes/submissaoRoutes.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "5mb" }));
app.use(cors());
app.use("/autores", autorRoutes);
app.use("/submissoes", submissaoRoutes);

export default app;

if (process.env.NODE_ENV !== "test") {
  try {
    await connectDB();
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`Servidor iniciado na porta ${PORT}.`);
    });
  } catch (erro) {
    console.error("Falha ao conectar ao MongoDB.");
    process.exitCode = 1;
  }
}

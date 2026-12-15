import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import MainLayout from "../layout/MainLayout.jsx";
import Cadastro from "../components/cadastrasubmissao/Cadastro.jsx";
import ListaRegistros from "../components/listasubmissoes/ListaRegistros.jsx";
import Visualizar from "../components/visualizasubmissao/Visualizar.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Navigate to="cadastrar" replace />} />
        <Route path="cadastrar" element={<Cadastro />} />
        <Route path="listar" element={<ListaRegistros />} />
        <Route path="visualizar/:tipo/:id" element={<Visualizar />} />
        <Route path="editar/:tipo/:id" element={<Cadastro />} />
      </Route>
    </Routes>
  );
}

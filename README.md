# peer-sys

Sistema de submissão de artigos em periódicos científicos, com dois CRUDs relacionados: autores e submissões. Cada submissão referencia um autor principal e coautores e recebe o manuscrito em .docx.

## estrutura do repositório

```text
peer-sys/
├── frontend/
│   └── src/
│       ├── components/     # formulários, listagem e visualização
│       ├── layout/
│       ├── routes/
│       └── objetos/        # classes de domínio e DAOs
├── backend/
│   ├── src/
│   │   ├── database/       # conexão com o MongoDB
│   │   ├── models/
│   │   ├── dao/
│   │   └── routes/
│   └── index.js
└── README.md
```

## tecnologias utilizadas

- React, Vite, Ant Design e React Router
- Node.js, Express e Mongoose
- MongoDB Atlas
- Vercel

## como executar

Backend (porta 3000), com `MONGO_URI` definida em `backend/.env`:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```
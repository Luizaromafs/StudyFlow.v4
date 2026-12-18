<div align="center">

<img src="./client/public/logo.png" alt="StudyFlow" width="96" />

# StudyFlow

**Produtividade de estudos com dados reais — não apenas um cronômetro.**

Uma aplicação full-stack que combina timer Pomodoro flexível, gestão de tarefas e analytics em tempo real com **Python + Pandas**, mantendo **100% dos seus dados salvos** tanto online quanto offline.

<p>
  <img src="https://img.shields.io/badge/React-18-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-6-20232A?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-20232A?style=flat-square&logo=tailwind-css&logoColor=38B2AC" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Python-3.10+-20232A?style=flat-square&logo=python&logoColor=3776AB" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-0.115+-20232A?style=flat-square&logo=fastapi&logoColor=009688" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Pandas-2.2+-20232A?style=flat-square&logo=pandas&logoColor=150458" alt="Pandas" />
  <img src="https://img.shields.io/badge/License-MIT-10B981?style=flat-square" alt="License" />
</p>

[Funcionalidades](#-funcionalidades) •
[Arquitetura](#-arquitetura) •
[Como rodar](#-como-rodar-localmente) •
[API](#-documentação-da-api) •
[Roadmap](#-roadmap)

</div>

---

<!-- Tire um print do dashboard, salve em client/public/preview.png e descomente a linha abaixo -->
<!-- <p align="center"><img src="./client/public/preview.png" alt="StudyFlow Dashboard" width="100%" /></p> -->

## 🎯 Por que o StudyFlow existe?

Cronômetros comuns têm dois problemas: **prendem você em blocos fixos de 25 minutos** e **apagam todo o seu progresso quando a aba fecha**.

O **StudyFlow** nasceu para resolver os dois lados em uma interface rápida, limpa e sem depender de Docker:
- **No seu ritmo:** defina qualquer duração, registre o assunto estudado e conclua a sessão quando quiser.
- **Com dados de verdade:** cada sessão alimenta métricas reais processadas em Python (`pandas` e `numpy`).
- **Sem perder nada:** persistência automática no back-end (`data.json`) e fallback transparente no navegador (`localStorage`).

---

## ✨ Funcionalidades

| Recurso | Descrição |
| :--- | :--- |
| **Timer Flexível** | Presets (`25`, `45`, `60`, `90 min`), ajustes rápidos (`+5` / `-5 min`) e campo livre de `5` a `240 min`. |
| **Analytics em Tempo Real** | Horas totais, número de sessões, média por sessão, *streak* de dias consecutivos e melhor horário de foco. |
| **Gráfico de Evolução** | Área interativa com os minutos estudados nos últimos 7 dias (**Recharts**). |
| **Checklist Inteligente** | Criação rápida, alternância de status (`A fazer` → `Em andamento` → `Concluída`), exclusão individual e botão **Limpar concluídas**. |
| **Memória Online + Offline** | Sincroniza com `server/data.json` quando a API está ativa e salva tudo no `localStorage` em **Modo local**. |
| **Experiência Polida** | Alternância **Dark / Light Mode** salva automaticamente e indicador visual de status da API. |

---

## 🏗️ Arquitetura

O projeto separa claramente a interface reativa do processamento de dados:

```text
StudyFlow/
├── client/                  # Front-end (React + Vite + Tailwind CSS)
│   ├── public/
│   │   └── logo.png         # Logo e favicon da aplicação
│   ├── src/
│   │   ├── App.jsx          # Timer, dashboard, checklist e persistência local
│   │   ├── index.css        # Configuração do Tailwind CSS
│   │   └── main.jsx         # Entrypoint React
│   ├── index.html
│   ├── package.json
│   └── vite.config.js       # Porta padrão: 5174
│
└── server/                  # Back-end (Python + FastAPI)
    ├── app/
    │   ├── analytics.py     # Engine de métricas com Pandas e NumPy
    │   └── main.py          # Rotas REST, CORS e persistência em data.json
    ├── data.json            # Gerado automaticamente no primeiro registro
    └── requirements.txt
```

**Fluxo de dados:**
1. O usuário finaliza uma sessão ou altera uma tarefa no **React**.
2. A mudança é salva imediatamente no `localStorage` (resposta instantânea e suporte offline).
3. Em paralelo, o front-end envia a requisição para o **FastAPI**.
4. O back-end persiste em `server/data.json`, recalcula os insights com **Pandas/NumPy** e devolve o dashboard atualizado.

---

## 🚀 Como rodar localmente

### Pré-requisitos
- **Node.js** `18+`
- **Python** `3.10+`

### 1. Suba o Back-end (Terminal 1)

```powershell
cd server
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

> **Windows (`WinError 10013` / porta 8000 em uso)?**
> Rode na porta `8001`:
> ```powershell
> uvicorn app.main:app --reload --port 8001
> ```
> E altere `API_BASE` na linha `8` de `client/src/App.jsx` para `http://localhost:8001/api`.

Swagger interativo: `http://localhost:8000/docs`

### 2. Suba o Front-end (Terminal 2)

```powershell
cd client
npm install
npm run dev
```

Acesse em: `http://localhost:5174`

---

## 🔌 Documentação da API

| Método | Endpoint | Ação |
| :--- | :--- | :--- |
| `GET` | `/health` | Verifica se a API está online |
| `GET` | `/api/tasks` | Lista todas as tarefas |
| `POST` | `/api/tasks` | Cria uma nova tarefa |
| `PATCH` | `/api/tasks/{task_id}/status` | Atualiza o status (`todo` · `doing` · `done`) |
| `DELETE` | `/api/tasks/{task_id}` | Remove uma tarefa específica |
| `DELETE` | `/api/tasks/completed` | Remove todas as tarefas concluídas |
| `GET` | `/api/sessions` | Lista o histórico de sessões |
| `POST` | `/api/sessions` | Registra uma sessão e retorna os insights atualizados |
| `GET` | `/api/insights` | Retorna métricas processadas com Pandas e NumPy |

---

## 🗺️ Roadmap

- [ ] Migração da persistência local para **PostgreSQL**
- [ ] Exportação de relatório de estudos em **PDF** (`reportlab`)
- [ ] Edição inline de tarefas já criadas
- [ ] Sons ambientes opcionais no Modo Foco (Web Audio API)

---

## 👩‍💻 Autora

Desenvolvido por **Malu Roma** — Recife, PE.

<p>
  <a href="https://www.linkedin.com/in/maluroma">
    <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn" />
  </a>
  <a href="mailto:mlrfs.dev@gmail.com">
    <img src="https://img.shields.io/badge/Email-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email" />
  </a>
</p>

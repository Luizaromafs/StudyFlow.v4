# StudyFlow v4 🧠

Hub de produtividade, Pomodoro personalizável e análise inteligente de estudos em tempo real com **React + Vite + Tailwind CSS + Recharts** no front-end e **Python + FastAPI + Pandas + NumPy** no back-end.

## Novidades desta versão (v4)
- **Memória completa (Online + Offline):** Tudo o que você adiciona ou altera fica salvo automaticamente no `localStorage` do navegador (tarefas, status, exclusões, sessões de estudo, métricas, matéria atual, tempo do cronômetro e tema claro/escuro) e também sincronizado com `server/data.json` quando o back-end Python está ligado.
- **Excluir tarefas já feitas (ou qualquer tarefa):** Botão de lixeira individual em cada item e botão **"Limpar concluídas"** para remover de uma só vez todas as atividades marcadas como feitas.
- **Tempo de estudo personalizável:** Presets (`25m`, `45m`, `60m`, `90m`), `+5` / `-5` min e campo numérico.
- **Métricas 100% dinâmicas em tempo real:** Horas totais, sessões, streak, melhor horário, média por sessão e gráfico dos últimos 7 dias.

## Como rodar localmente (PowerShell, sem Docker)

### 1. Back-end (Python)
```powershell
cd server
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Front-end (React)
```powershell
cd client
npm install
npm run dev
```

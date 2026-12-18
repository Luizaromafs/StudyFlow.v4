import json
from pathlib import Path
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.analytics import calculate_study_insights

app = FastAPI(title="StudyFlow API", version="4.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = Path(__file__).resolve().parent.parent / "data.json"


def load_data() -> dict:
    if DATA_FILE.exists():
        try:
            return json.loads(DATA_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "tasks": [
            {"id": 1, "title": "Revisar Estruturas de Dados", "subject": "ADS", "status": "todo", "priority": "alta"},
            {"id": 2, "title": "Praticar API REST com FastAPI", "subject": "Python", "status": "doing", "priority": "media"},
            {"id": 3, "title": "Estilizar componentes Tailwind", "subject": "Front-end", "status": "done", "priority": "baixa"},
        ],
        "sessions": [],
    }


def save_data(data: dict) -> None:
    DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


class TaskCreate(BaseModel):
    title: str
    subject: str = "Geral"
    priority: str = "media"


class SessionCreate(BaseModel):
    subject: str = "Foco Pomodoro"
    duration_minutes: float = Field(..., gt=0, le=600)


@app.get("/health")
def health():
    return {"status": "ok", "service": "StudyFlow API v4"}


@app.get("/api/tasks")
def list_tasks():
    return load_data()["tasks"]


@app.post("/api/tasks")
def create_task(task: TaskCreate):
    data = load_data()
    new_task = {
        "id": max((t["id"] for t in data["tasks"]), default=0) + 1,
        "title": task.title,
        "subject": task.subject,
        "status": "todo",
        "priority": task.priority,
    }
    data["tasks"].insert(0, new_task)
    save_data(data)
    return new_task


@app.patch("/api/tasks/{task_id}/status")
def update_status(task_id: int, status: str):
    data = load_data()
    for t in data["tasks"]:
        if t["id"] == task_id:
            t["status"] = status
            save_data(data)
            return t
    raise HTTPException(status_code=404, detail="Tarefa não encontrada")


@app.delete("/api/tasks/completed")
def delete_completed_tasks():
    data = load_data()
    before = len(data["tasks"])
    data["tasks"] = [t for t in data["tasks"] if t.get("status") != "done"]
    removed = before - len(data["tasks"])
    save_data(data)
    return {"removed": removed, "tasks": data["tasks"]}


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    data = load_data()
    before = len(data["tasks"])
    data["tasks"] = [t for t in data["tasks"] if t["id"] != task_id]
    if len(data["tasks"]) == before:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    save_data(data)
    return {"deleted_id": task_id, "tasks": data["tasks"]}


@app.post("/api/sessions")
def log_session(session: SessionCreate):
    data = load_data()
    record = {
        "subject": session.subject.strip() or "Foco Pomodoro",
        "duration_minutes": round(float(session.duration_minutes), 1),
        "started_at": datetime.now().isoformat(),
    }
    data["sessions"].append(record)
    save_data(data)
    return {
        "session": record,
        "insights": calculate_study_insights(data["sessions"]),
    }


@app.get("/api/sessions")
def list_sessions():
    return load_data()["sessions"]


@app.get("/api/insights")
def get_insights():
    return calculate_study_insights(load_data()["sessions"])

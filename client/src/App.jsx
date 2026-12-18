import { useEffect, useState, useCallback } from 'react';
import {
  Play, Pause, RotateCcw, Sun, Moon, Flame, Clock, Brain,
  Plus, Minus, CheckCircle2, Save, TrendingUp, Trash2
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

const API_BASE = 'http://localhost:8001/api';
const PRESETS = [25, 45, 60, 90];
const STORAGE_TASKS_KEY = 'studyflow_tasks_v4';
const STORAGE_SESSIONS_KEY = 'studyflow_sessions_v4';
const STORAGE_PREFS_KEY = 'studyflow_prefs_v4';

function buildEmptyWeekly() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    days.push({ day: `${dd}/${mm}`, minutes: 0 });
  }
  return days;
}

const EMPTY_INSIGHTS = {
  total_hours: 0,
  total_sessions: 0,
  streak: 0,
  best_hour: null,
  avg_session: 0,
  weekly_data: buildEmptyWeekly(),
  by_subject: [],
};

function readLocalTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_TASKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function readLocalSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function readLocalPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    return raw ? JSON.parse(raw) : { dark: true, targetMinutes: 25, subject: 'Foco Geral' };
  } catch {
    return { dark: true, targetMinutes: 25, subject: 'Foco Geral' };
  }
}

function calculateLocalInsights(sessions) {
  const weekly = buildEmptyWeekly();
  if (!sessions.length) return { ...EMPTY_INSIGHTS, weekly_data: weekly };

  const totalMin = sessions.reduce((acc, s) => acc + Number(s.duration_minutes || 0), 0);
  const byDay = {};
  const byHour = {};

  sessions.forEach((s) => {
    const d = new Date(s.started_at);
    const dayKey = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const hr = d.getHours();
    byDay[dayKey] = (byDay[dayKey] || 0) + Number(s.duration_minutes || 0);
    byHour[hr] = (byHour[hr] || 0) + Number(s.duration_minutes || 0);
  });

  const bestHour = Object.entries(byHour).sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    total_hours: Math.round((totalMin / 60) * 100) / 100,
    total_sessions: sessions.length,
    streak: Math.max(Object.keys(byDay).length, 1),
    best_hour: bestHour !== undefined ? `${String(bestHour).padStart(2, '0')}:00` : null,
    avg_session: Math.round((totalMin / sessions.length) * 10) / 10,
    weekly_data: weekly.map((w) => ({ ...w, minutes: Math.round((byDay[w.day] || 0) * 10) / 10 })),
    by_subject: [],
  };
}

export default function App() {
  const initialPrefs = readLocalPrefs();
  const [dark, setDark] = useState(initialPrefs.dark);
  const [targetMinutes, setTargetMinutes] = useState(initialPrefs.targetMinutes);
  const [secondsLeft, setSecondsLeft] = useState(initialPrefs.targetMinutes * 60);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState(initialPrefs.subject);
  const [statusMsg, setStatusMsg] = useState('');

  const [localSessions, setLocalSessions] = useState(readLocalSessions);
  const [insights, setInsights] = useState(() => calculateLocalInsights(readLocalSessions()));
  const [tasks, setTasks] = useState(readLocalTasks);
  const [newTask, setNewTask] = useState('');
  const [apiOnline, setApiOnline] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify({ dark, targetMinutes, subject }));
    } catch { }
  }, [dark, targetMinutes, subject]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
    } catch { }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(localSessions));
    } catch { }
  }, [localSessions]);

  const loadInsights = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/insights`);
      if (res.ok) {
        setInsights(await res.json());
        setApiOnline(true);
      }
    } catch {
      setApiOnline(false);
    }
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/tasks`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
        setApiOnline(true);
      }
    } catch { }
  }, []);

  useEffect(() => {
    loadInsights();
    loadTasks();
  }, [loadInsights, loadTasks]);

  const recordSession = useCallback(async (minutesToSave) => {
    const cleanMinutes = Math.max(1, Math.round(minutesToSave * 10) / 10);
    const newRecord = {
      subject: subject.trim() || 'Foco Geral',
      duration_minutes: cleanMinutes,
      started_at: new Date().toISOString(),
    };
    const updatedSessions = [...localSessions, newRecord];
    setLocalSessions(updatedSessions);

    try {
      const res = await fetch(`${API_BASE}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: newRecord.subject, duration_minutes: cleanMinutes }),
      });
      if (res.ok) {
        const data = await res.json();
        setInsights(data.insights);
        setApiOnline(true);
        setStatusMsg(`+${cleanMinutes} min salvos em "${newRecord.subject}"!`);
        setTimeout(() => setStatusMsg(''), 4000);
        return;
      }
    } catch {
      setApiOnline(false);
    }

    setInsights(calculateLocalInsights(updatedSessions));
    setStatusMsg(`+${cleanMinutes} min salvos localmente!`);
    setTimeout(() => setStatusMsg(''), 4000);
  }, [subject, localSessions]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          recordSession(targetMinutes);
          return targetMinutes * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, targetMinutes, recordSession]);

  const applyDuration = (minutes) => {
    const clamped = Math.min(240, Math.max(5, Number(minutes) || 25));
    setRunning(false);
    setTargetMinutes(clamped);
    setSecondsLeft(clamped * 60);
  };

  const handleSaveNow = () => {
    const elapsedSeconds = targetMinutes * 60 - secondsLeft;
    const minutesStudied = elapsedSeconds >= 60 ? elapsedSeconds / 60 : targetMinutes;
    setRunning(false);
    recordSession(minutesStudied);
    setSecondsLeft(targetMinutes * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    const title = newTask.trim();
    setNewTask('');
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, subject: subject.trim() || 'Estudo', priority: 'media' }),
      });
      if (res.ok) {
        const created = await res.json();
        setTasks((prev) => [created, ...prev]);
        return;
      }
    } catch { }
    setTasks((prev) => [{ id: Date.now(), title, subject: subject.trim() || 'Estudo', status: 'todo' }, ...prev]);
  };

  const cycleStatus = async (task) => {
    const order = { todo: 'doing', doing: 'done', done: 'todo' };
    const next = order[task.status] || 'todo';
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    fetch(`${API_BASE}/tasks/${task.id}/status?status=${next}`, { method: 'PATCH' }).catch(() => { });
  };

  const deleteTask = async (e, taskId) => {
    e.stopPropagation();
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    fetch(`${API_BASE}/tasks/${taskId}`, { method: 'DELETE' }).catch(() => { });
  };

  const clearCompletedTasks = async () => {
    setTasks((prev) => prev.filter((t) => t.status !== 'done'));
    fetch(`${API_BASE}/tasks/completed`, { method: 'DELETE' }).catch(() => { });
  };

  const completedCount = tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="min-h-screen transition-colors duration-300">
      <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3 font-bold text-xl tracking-tight">
            <Brain className="h-6 w-6 text-emerald-500" />
            <span>StudyFlow</span>
            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${apiOnline ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
              {apiOnline ? 'API conectada' : 'Modo local'}
            </span>
          </div>
          <button
            onClick={() => setDark((d) => !d)}
            className="rounded-full border border-zinc-200 dark:border-zinc-800 p-2 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="md:col-span-2 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 flex flex-col items-center justify-center space-y-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-500">
              Modo Foco Personalizável
            </span>

            <div className="flex items-center gap-4">
              <button
                onClick={() => applyDuration(targetMinutes - 5)}
                className="rounded-full border border-zinc-200 dark:border-zinc-800 p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Diminuir 5 minutos"
              >
                <Minus className="h-4 w-4" />
              </button>
              <div className="text-6xl font-mono font-bold tracking-tight tabular-nums">
                {mins}:{secs}
              </div>
              <button
                onClick={() => applyDuration(targetMinutes + 5)}
                className="rounded-full border border-zinc-200 dark:border-zinc-800 p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Aumentar 5 minutos"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => applyDuration(p)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${targetMinutes === p
                      ? 'bg-emerald-600 text-white'
                      : 'border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                >
                  {p} min
                </button>
              ))}
              <input
                type="number"
                min="5"
                max="240"
                value={targetMinutes}
                onChange={(e) => applyDuration(e.target.value)}
                className="w-16 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1 text-xs text-center outline-none focus:ring-2 focus:ring-emerald-500"
                title="Tempo personalizado (min)"
              />
            </div>

            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="O que você vai estudar?"
              className="w-full max-w-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm text-center outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setRunning((r) => !r)}
                className="flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pausar' : 'Iniciar'}
              </button>
              <button
                onClick={handleSaveNow}
                className="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
                title="Registrar sessão e atualizar métricas agora"
              >
                <Save className="h-4 w-4" />
                Concluir & Salvar
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(targetMinutes * 60);
                }}
                className="rounded-full border border-zinc-200 dark:border-zinc-800 p-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                title="Reiniciar"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {statusMsg && (
              <p className="text-xs font-medium text-emerald-500">{statusMsg}</p>
            )}
          </div>

          <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 text-sm">
              <span>Streak Atual</span>
              <Flame className="h-5 w-5 text-amber-500" />
            </div>
            <div className="text-4xl font-bold">{insights.streak} {insights.streak === 1 ? 'dia' : 'dias'}</div>
            <p className="text-xs text-zinc-500">Melhor horário: {insights.best_hour || '—'}</p>
          </div>

          <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between text-zinc-500 text-sm">
              <span>Total Estudado</span>
              <Clock className="h-5 w-5 text-indigo-500" />
            </div>
            <div className="text-4xl font-bold">{insights.total_hours}h</div>
            <p className="text-xs text-zinc-500">
              {insights.total_sessions} sessões · Média {insights.avg_session} min
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Evolução nos últimos 7 dias (min)</h2>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={insights.weekly_data}>
                  <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip />
                  <Area type="monotone" dataKey="minutes" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Checklist Rápido</h2>
              {completedCount > 0 && (
                <button
                  onClick={clearCompletedTasks}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition"
                  title="Excluir todas as tarefas concluídas"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpar ({completedCount})
                </button>
              )}
            </div>
            <form onSubmit={addTask} className="flex gap-2">
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Nova tarefa..."
                className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button className="rounded-xl bg-emerald-600 px-3 text-white hover:bg-emerald-500">
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <ul className="space-y-2 max-h-56 overflow-y-auto">
              {tasks.map((t) => (
                <li
                  key={t.id}
                  onClick={() => cycleStatus(t)}
                  className="cursor-pointer flex items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                >
                  <span className={`flex-1 truncate ${t.status === 'done' ? 'line-through text-zinc-400' : ''}`}>
                    {t.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <CheckCircle2
                      className={`h-4 w-4 ${t.status === 'done'
                          ? 'text-emerald-500'
                          : t.status === 'doing'
                            ? 'text-amber-500'
                            : 'text-zinc-400'
                        }`}
                    />
                    <button
                      onClick={(e) => deleteTask(e, t.id)}
                      className="rounded-md p-1 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-500 transition"
                      title="Excluir tarefa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}

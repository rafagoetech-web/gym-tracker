import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Home,
  Dumbbell,
  History,
  TrendingUp,
  Settings,
  ChevronRight,
  Check,
  Timer,
  Download,
  Upload,
  Trash2,
  ArrowLeft,
  Play,
  StickyNote,
  Moon,
  CalendarDays,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* THEME TOKENS                                                        */
/* ------------------------------------------------------------------ */
const ACCENT = "#C6FF3D"; // volt / neon green
const BG = "#0B0B0D";
const CARD = "#161618";
const BORDER = "border-white/10";

/* ------------------------------------------------------------------ */
/* DATA: la rutina, separada de la interfaz                            */
/* ------------------------------------------------------------------ */

const DAY_LABEL = { mon: "Lunes", tue: "Martes", wed: "Miércoles", thu: "Jueves", fri: "Viernes", sat: "Sábado", sun: "Domingo" };
const DAY_KEYS_JS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const TRAINING_ORDER = ["mon", "tue", "thu", "fri"];

const ex = (name, muscle, sets, reps) => ({ id: slugify(name), name, muscle, sets, reps });

function slugify(str) {
  return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const ROUTINES = {
  mon: {
    name: "Tren Inferior 1",
    short: "Inferior 1",
    exercises: [
      ex("Crunch", "Abdomen", 4, 12),
      ex("Aducción de pierna", "Aductores", 4, 10),
      ex("Pantorrilla", "Pantorrillas", 4, 12),
      ex("Femoral acostado", "Isquiotibiales", 4, 12),
      ex("Sentadilla Hack", "Cuádriceps", 3, 10),
      ex("Hip Thrust", "Glúteos", 3, 12),
      ex("Extensión de rodilla", "Cuádriceps", 3, 12),
    ],
  },
  tue: {
    name: "Tren Superior 1",
    short: "Superior 1",
    exercises: [
      ex("Elevación lateral", "Hombros", 4, 10),
      ex("Press inclinado", "Pecho", 3, 12),
      ex("Jalón al pecho", "Espalda", 3, 10),
      ex("Aperturas en polea", "Pecho", 4, 10),
      ex("Remo unilateral", "Espalda", 3, 10),
      ex("Bíceps en banco", "Bíceps", 3, 10),
      ex("Extensión de tríceps", "Tríceps", 3, 10),
    ],
  },
  thu: {
    name: "Tren Inferior 2",
    short: "Inferior 2",
    exercises: [
      ex("Crunch", "Abdomen", 4, 12),
      ex("Aducción de pierna", "Aductores", 4, 12),
      ex("Pantorrilla", "Pantorrillas", 4, 10),
      ex("Femoral acostado", "Isquiotibiales", 4, 10),
      ex("Peso muerto", "Cadena posterior", 3, 12),
      ex("Sentadilla búlgara", "Cuádriceps", 3, 10),
      ex("Extensión de rodilla", "Cuádriceps", 3, 12),
    ],
  },
  fri: {
    name: "Tren Superior 2",
    short: "Superior 2",
    exercises: [
      ex("Elevación lateral", "Hombros", 4, 10),
      ex("Press plano", "Pecho", 3, 10),
      ex("Jalón al pecho", "Espalda", 3, 10),
      ex("Remo con barra", "Espalda", 3, 10),
      ex("Aperturas en polea", "Pecho", 4, 10),
      ex("Bíceps de pie", "Bíceps", 3, 10),
      ex("Extensión de tríceps", "Tríceps", 3, 10),
    ],
  },
};

/* ------------------------------------------------------------------ */
/* HELPERS                                                             */
/* ------------------------------------------------------------------ */

function dateStr(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function dayKeyFromDateStr(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  return DAY_KEYS_JS[new Date(y, m - 1, d).getDay()];
}
function displayDate(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DAY_LABEL[DAY_KEYS_JS[dt.getDay()]]} ${d} de ${MONTHS[m - 1]}`;
}
function shortDate(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`;
}
function monthLabel(ds) {
  const [y, m] = ds.split("-").map(Number);
  return `${MONTHS[m - 1][0].toUpperCase()}${MONTHS[m - 1].slice(1)} ${y}`;
}
function computeWeek(startDate, current) {
  if (!startDate) return 1;
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [cy, cm, cd] = current.split("-").map(Number);
  const s = new Date(sy, sm - 1, sd), c = new Date(cy, cm - 1, cd);
  const diff = Math.floor((c - s) / 86400000);
  return Math.max(1, Math.floor(diff / 7) + 1);
}
function newSessionFromRoutine(dateKey, dayKey, sessions) {
  const routine = ROUTINES[dayKey];
  const exercises = routine.exercises.map((rEx) => {
    const last = findLastExerciseLog(sessions, rEx.id, dateKey);
    const sets = Array.from({ length: rEx.sets }).map((_, i) => ({
      reps: last?.sets?.[i]?.reps ?? last?.sets?.[last.sets.length - 1]?.reps ?? rEx.reps,
      weight: last?.sets?.[i]?.weight ?? (last?.sets?.length ? last.sets[last.sets.length - 1].weight : ""),
      completed: false,
    }));
    return { exerciseId: rEx.id, name: rEx.name, muscle: rEx.muscle, sets, note: "" };
  });
  return { date: dateKey, day: dayKey, routineName: routine.name, exercises, completed: false, startedAt: new Date().toISOString(), finishedAt: null };
}
function findLastExerciseLog(sessions, exerciseId, beforeDate) {
  const prior = sessions.filter((s) => s.date < beforeDate).sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const s of prior) {
    const found = s.exercises.find((e) => e.exerciseId === exerciseId && e.sets.some((st) => st.weight !== "" && st.weight != null));
    if (found) return found;
  }
  return null;
}
function fmtKg(w) {
  if (w === "" || w == null) return "—";
  return `${w} kg`;
}

/* ------------------------------------------------------------------ */
/* STORAGE (window.storage — provided natively in Claude artifacts,    */
/* polyfilled with localStorage in main.jsx for the standalone build)  */
/* ------------------------------------------------------------------ */

const K_SESSIONS = "gymtracker:sessions";
const K_SETTINGS = "gymtracker:settings";

async function loadStorage(key, fallback) {
  try {
    const res = await window.storage.get(key, false);
    if (!res) return fallback;
    return JSON.parse(res.value);
  } catch (e) {
    return fallback;
  }
}
async function saveStorage(key, value) {
  try {
    await window.storage.set(key, JSON.stringify(value), false);
    return true;
  } catch (e) {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* UI PRIMITIVES                                                       */
/* ------------------------------------------------------------------ */

function SetPips({ total, done }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="h-1.5 w-4 rounded-full transition-colors"
          style={{ backgroundColor: i < done ? ACCENT : "rgba(255,255,255,0.12)" }}
        />
      ))}
    </div>
  );
}

function BigButton({ children, onClick, variant = "primary", className = "", disabled }) {
  const base = "w-full py-4 rounded-2xl font-mono font-bold tracking-wide text-sm uppercase flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-30";
  const styles = {
    accent: "text-black",
    primary: "bg-[#1E1E21] text-white border border-white/10",
    ghost: "bg-transparent text-white border border-white/15",
    danger: "bg-red-500/10 text-red-400 border border-red-500/30",
  };
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      style={variant === "accent" ? { backgroundColor: ACCENT } : undefined}
      className={`${base} ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function TopBar({ title, onBack, onSettings }) {
  return (
    <div className="flex items-center justify-between px-5 pt-6 pb-2">
      <div className="flex items-center gap-2">
        {onBack && (
          <button onClick={onBack} className="p-1 -ml-1 text-white/50">
            <ArrowLeft size={20} />
          </button>
        )}
        <h1 className="text-lg font-bold text-white tracking-tight">{title}</h1>
      </div>
      {onSettings && (
        <button onClick={onSettings} className="p-2 text-white/40">
          <Settings size={19} />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MAIN APP                                                            */
/* ------------------------------------------------------------------ */

export default function GymTrackerApp() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [settings, setSettings] = useState({ startDate: null });
  const [tab, setTab] = useState("home");
  const [detailDate, setDetailDate] = useState(null);
  const [activeExerciseId, setActiveExerciseId] = useState(null);
  const [historyDate, setHistoryDate] = useState(null);
  const [selectedDayKey, setSelectedDayKey] = useState(null);
  const [completionStats, setCompletionStats] = useState(null);
  const [toast, setToast] = useState(null);
  const saveTimer = useRef(null);
  const today = dateStr(new Date());
  const todayDayKey = dayKeyFromDateStr(today);

  useEffect(() => {
    (async () => {
      const s = await loadStorage(K_SESSIONS, []);
      let st = await loadStorage(K_SETTINGS, null);
      if (!st) {
        st = { startDate: today };
        await saveStorage(K_SETTINGS, st);
      }
      setSessions(s);
      setSettings(st);
      setLoading(false);
    })();
    // eslint-disable-next-line
  }, []);

  const persistSessions = useCallback((next) => {
    setSessions(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveStorage(K_SESSIONS, next), 450);
  }, []);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  }

  function getSession(ds) {
    return sessions.find((s) => s.date === ds) || null;
  }

  function startWorkout(dayKey, forDate) {
    const ds = forDate || today;
    let s = getSession(ds);
    if (!s || s.day !== dayKey) {
      s = newSessionFromRoutine(ds, dayKey, sessions);
      const filtered = sessions.filter((x) => x.date !== ds);
      persistSessions([...filtered, s]);
    }
    setDetailDate(ds);
    setTab("workout");
  }

  function updateSession(ds, updater) {
    const next = sessions.map((s) => (s.date === ds ? updater(s) : s));
    persistSessions(next);
  }

  function finishWorkout(ds) {
    const s = getSession(ds);
    if (!s) return;
    const totalSets = s.exercises.reduce((a, e) => a + e.sets.length, 0);
    const doneSets = s.exercises.reduce((a, e) => a + e.sets.filter((st) => st.completed).length, 0);
    const totalEx = s.exercises.length;
    const doneEx = s.exercises.filter((e) => e.sets.every((st) => st.completed)).length;
    updateSession(ds, (sess) => ({ ...sess, completed: true, finishedAt: new Date().toISOString() }));
    setCompletionStats({ totalSets, doneSets, totalEx, doneEx, routineName: s.routineName });
    setDetailDate(null);
    setActiveExerciseId(null);
    setTab("complete");
  }

  async function exportData() {
    const payload = { exportedAt: new Date().toISOString(), settings, sessions };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gym-tracker-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Datos exportados");
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (Array.isArray(data.sessions)) {
          persistSessions(data.sessions);
        }
        if (data.settings) {
          setSettings(data.settings);
          await saveStorage(K_SETTINGS, data.settings);
        }
        showToast("Datos importados");
      } catch (err) {
        showToast("Archivo inválido");
      }
    };
    reader.readAsText(file);
  }

  async function clearAllData() {
    persistSessions([]);
    const st = { startDate: today };
    setSettings(st);
    await saveStorage(K_SETTINGS, st);
    showToast("Datos eliminados");
  }

  async function setStartDate(ds) {
    const st = { ...settings, startDate: ds };
    setSettings(st);
    await saveStorage(K_SETTINGS, st);
  }

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center" style={{ backgroundColor: BG }}>
        <div className="font-mono text-xs tracking-widest text-white/30 uppercase">Cargando…</div>
      </div>
    );
  }

  const activeSession = detailDate ? getSession(detailDate) : null;
  const activeExercise = activeSession && activeExerciseId ? activeSession.exercises.find((e) => e.exerciseId === activeExerciseId) : null;

  return (
    <div className="h-screen w-full flex flex-col font-sans overflow-hidden" style={{ backgroundColor: BG }}>
      <div className="flex-1 overflow-y-auto pb-24">
        {tab === "home" && (
          <HomeView
            today={today}
            todayDayKey={todayDayKey}
            settings={settings}
            session={getSession(today)}
            onStart={(dayKey) => startWorkout(dayKey, today)}
            onContinue={(ds) => { setDetailDate(ds); setTab("workout"); }}
            onSettings={() => setTab("settings")}
            onPickDay={(dk) => { setSelectedDayKey(dk); setTab("train"); }}
          />
        )}

        {tab === "train" && (
          <TrainView
            sessions={sessions}
            today={today}
            selectedDayKey={selectedDayKey}
            onStart={(dayKey) => startWorkout(dayKey, today)}
            onContinue={(ds) => { setDetailDate(ds); setTab("workout"); }}
            onSettings={() => setTab("settings")}
          />
        )}

        {tab === "workout" && activeSession && (
          <ActiveWorkoutView
            session={activeSession}
            onOpenExercise={(id) => { setActiveExerciseId(id); setTab("exercise"); }}
            onFinish={() => finishWorkout(activeSession.date)}
            onBack={() => setTab("home")}
          />
        )}

        {tab === "exercise" && activeSession && activeExercise && (
          <ExerciseView
            session={activeSession}
            exercise={activeExercise}
            sessions={sessions}
            onBack={() => setTab("workout")}
            onUpdate={(updater) => updateSession(activeSession.date, updater)}
          />
        )}

        {tab === "complete" && completionStats && (
          <CompletionView stats={completionStats} onDone={() => { setCompletionStats(null); setTab("home"); }} />
        )}

        {tab === "history" && !historyDate && (
          <HistoryView sessions={sessions} onOpen={(ds) => setHistoryDate(ds)} onSettings={() => setTab("settings")} />
        )}
        {tab === "history" && historyDate && (
          <HistoryDetailView session={getSession(historyDate)} onBack={() => setHistoryDate(null)} />
        )}

        {tab === "progress" && (
          <ProgressView sessions={sessions} onSettings={() => setTab("settings")} />
        )}

        {tab === "settings" && (
          <SettingsView
            settings={settings}
            onBack={() => setTab("home")}
            onSetStartDate={setStartDate}
            onExport={exportData}
            onImport={importData}
            onClear={clearAllData}
          />
        )}
      </div>

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-[#1E1E21] text-white text-xs font-mono px-4 py-2 rounded-full shadow-lg border border-white/10 z-50">
          {toast}
        </div>
      )}

      {["home", "train", "history", "progress"].includes(tab) && (
        <BottomNav tab={tab} onChange={(t) => { setTab(t); setHistoryDate(null); }} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* BOTTOM NAV                                                          */
/* ------------------------------------------------------------------ */

function BottomNav({ tab, onChange }) {
  const items = [
    { key: "home", label: "Inicio", icon: Home },
    { key: "train", label: "Entrenamiento", icon: Dumbbell },
    { key: "history", label: "Historial", icon: History },
    { key: "progress", label: "Progreso", icon: TrendingUp },
  ];
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-[#0B0B0D] border-t border-white/10 flex px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-40">
      {items.map(({ key, label, icon: Icon }) => (
        <button key={key} onClick={() => onChange(key)} className="flex-1 flex flex-col items-center gap-1 py-1">
          <Icon size={20} strokeWidth={tab === key ? 2.5 : 1.8} style={{ color: tab === key ? ACCENT : "rgba(255,255,255,0.3)" }} />
          <span className="text-[10px] font-mono uppercase tracking-wide" style={{ color: tab === key ? "#fff" : "rgba(255,255,255,0.3)", fontWeight: tab === key ? 700 : 400 }}>
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HOME                                                                 */
/* ------------------------------------------------------------------ */

function HomeView({ today, todayDayKey, settings, session, onStart, onContinue, onSettings, onPickDay }) {
  const isRestDay = !ROUTINES[todayDayKey];
  const routine = ROUTINES[todayDayKey];
  const week = computeWeek(settings.startDate, today);
  const totalSets = routine ? routine.exercises.reduce((a, e) => a + e.sets, 0) : 0;
  const muscleCount = routine ? new Set(routine.exercises.map((e) => e.muscle)).size : 0;

  let nextTrainingKey = null;
  if (isRestDay) {
    const jsIdx = DAY_KEYS_JS.indexOf(todayDayKey);
    for (let i = 1; i <= 7; i++) {
      const k = DAY_KEYS_JS[(jsIdx + i) % 7];
      if (ROUTINES[k]) { nextTrainingKey = k; break; }
    }
  }

  return (
    <div>
      <TopBar title="Mi entrenamiento" onSettings={onSettings} />
      <div className="px-5">
        <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-4">Semana {week}</div>

        {isRestDay ? (
          <div className="rounded-3xl p-6 border border-white/10" style={{ backgroundColor: CARD }}>
            <div className="flex items-center gap-2 text-white/40 mb-3">
              <Moon size={16} />
              <span className="text-[11px] font-mono uppercase tracking-widest">{displayDate(today)}</span>
            </div>
            <div className="text-2xl font-black text-white mb-1">Día de descanso</div>
            <p className="text-sm text-white/40 mb-5">Aprovecha para recuperar. Mañana sigue el plan.</p>
            {nextTrainingKey && (
              <button onClick={() => onPickDay(nextTrainingKey)} className="text-sm font-mono font-bold flex items-center gap-1" style={{ color: ACCENT }}>
                Ver próxima rutina <ChevronRight size={16} />
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-3xl p-6 border border-white/10" style={{ backgroundColor: CARD }}>
            <div className="flex items-center justify-between mb-5">
              <div className="text-[11px] font-mono uppercase tracking-widest text-white/30">{displayDate(today)}</div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-white/30">{routine.name}</div>
            </div>

            <div className="flex items-end gap-2 mb-1">
              <span className="text-7xl font-black text-white leading-none tracking-tighter">{totalSets}</span>
            </div>
            <div className="text-xs font-mono uppercase tracking-[0.2em] font-bold mb-6" style={{ color: ACCENT }}>Sets hoy</div>

            <div className="flex items-center gap-6 mb-6 pb-6 border-b border-white/10">
              <div>
                <div className="text-lg font-mono font-bold text-white">{routine.exercises.length}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/30">Ejercicios</div>
              </div>
              <div>
                <div className="text-lg font-mono font-bold text-white">{muscleCount}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/30">Grupos</div>
              </div>
              <div>
                <div className="text-lg font-mono font-bold text-white">{week}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/30">Semana</div>
              </div>
            </div>

            {!session && (
              <BigButton variant="accent" onClick={() => onStart(todayDayKey)}>
                <Play size={16} /> Comenzar entrenamiento
              </BigButton>
            )}
            {session && !session.completed && (
              <BigButton variant="primary" onClick={() => onContinue(today)}>Continuar entrenamiento</BigButton>
            )}
            {session && session.completed && (
              <BigButton variant="ghost" onClick={() => onContinue(today)}>
                <Check size={16} /> Entrenamiento completado — ver
              </BigButton>
            )}
          </div>
        )}

        <div className="mt-8">
          <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-3">Rutina semanal</div>
          <div className="grid grid-cols-2 gap-2.5">
            {TRAINING_ORDER.map((k) => {
              const isCurrent = k === todayDayKey && !isRestDay;
              return (
                <button
                  key={k}
                  onClick={() => onPickDay(k)}
                  className="text-left rounded-2xl p-4 border"
                  style={{ backgroundColor: isCurrent ? "rgba(198,255,61,0.08)" : CARD, borderColor: isCurrent ? ACCENT : "rgba(255,255,255,0.1)" }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-widest text-white/30 mb-1">{DAY_LABEL[k]}</div>
                  <div className="text-sm font-bold text-white leading-tight">{ROUTINES[k].short}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TRAIN TAB — the four routines                                       */
/* ------------------------------------------------------------------ */

function TrainView({ sessions, today, selectedDayKey, onStart, onContinue, onSettings }) {
  return (
    <div>
      <TopBar title="Entrenamiento" onSettings={onSettings} />
      <div className="px-5 space-y-3">
        {TRAINING_ORDER.map((k) => {
          const routine = ROUTINES[k];
          const totalSets = routine.exercises.reduce((a, e) => a + e.sets, 0);
          const isToday = dayKeyFromDateStr(today) === k;
          const todaySession = isToday ? sessions.find((s) => s.date === today) : null;
          return (
            <div key={k} className="rounded-2xl p-5 border" style={{ backgroundColor: CARD, borderColor: selectedDayKey === k ? ACCENT : "rgba(255,255,255,0.1)" }}>
              <div className="flex items-center justify-between mb-1">
                <div className="text-[10px] font-mono uppercase tracking-widest text-white/30">{DAY_LABEL[k]}</div>
                {isToday && <span className="text-[10px] font-mono uppercase tracking-widest font-bold" style={{ color: ACCENT }}>Hoy</span>}
              </div>
              <div className="text-lg font-black text-white mb-0.5">{routine.name}</div>
              <div className="text-xs text-white/40 font-mono mb-4">{routine.exercises.length} ejercicios · {totalSets} sets</div>
              {todaySession && !todaySession.completed ? (
                <BigButton variant="primary" onClick={() => onContinue(today)}>Continuar</BigButton>
              ) : todaySession && todaySession.completed ? (
                <BigButton variant="ghost" onClick={() => onContinue(today)}><Check size={16}/> Completado — ver</BigButton>
              ) : (
                <BigButton variant={isToday ? "accent" : "ghost"} onClick={() => onStart(k)}>Comenzar</BigButton>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ACTIVE WORKOUT — cards for each exercise                            */
/* ------------------------------------------------------------------ */

function ActiveWorkoutView({ session, onOpenExercise, onFinish, onBack }) {
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0);
  const doneSets = session.exercises.reduce((a, e) => a + e.sets.filter((s) => s.completed).length, 0);
  const allDone = doneSets === totalSets;

  return (
    <div>
      <TopBar title={session.routineName} onBack={onBack} />
      <div className="px-5">
        <div className="text-xs font-mono text-white/30 mb-4">{doneSets} / {totalSets} sets completados</div>
        <div className="space-y-3 mb-6">
          {session.exercises.map((exr) => {
            const done = exr.sets.filter((s) => s.completed).length;
            return (
              <button
                key={exr.exerciseId}
                onClick={() => onOpenExercise(exr.exerciseId)}
                className="w-full text-left rounded-2xl p-4 border border-white/10 flex items-center justify-between"
                style={{ backgroundColor: CARD }}
              >
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-white/30 mb-0.5">{exr.muscle}</div>
                  <div className="font-bold text-white mb-2">{exr.name}</div>
                  <div className="flex items-center gap-2">
                    <SetPips total={exr.sets.length} done={done} />
                    <span className="text-[11px] font-mono text-white/30">{done}/{exr.sets.length}</span>
                  </div>
                </div>
                <ChevronRight size={18} className="text-white/20 shrink-0" />
              </button>
            );
          })}
        </div>
        <BigButton variant={allDone ? "accent" : "ghost"} onClick={onFinish}>
          <Check size={16} /> Finalizar entrenamiento
        </BigButton>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* EXERCISE DETAIL                                                     */
/* ------------------------------------------------------------------ */

function ExerciseView({ session, exercise, sessions, onBack, onUpdate }) {
  const [showHistory, setShowHistory] = useState(false);
  const [restTime, setRestTime] = useState(null);
  const restRef = useRef(null);

  useEffect(() => {
    if (restTime === null) return;
    if (restTime <= 0) { setRestTime(null); return; }
    restRef.current = setTimeout(() => setRestTime((t) => t - 1), 1000);
    return () => clearTimeout(restRef.current);
  }, [restTime]);

  function setField(idx, field, value) {
    onUpdate((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.exerciseId !== exercise.exerciseId ? e : { ...e, sets: e.sets.map((st, i) => (i === idx ? { ...st, [field]: value } : st)) }
      ),
    }));
  }
  function toggleComplete(idx) {
    onUpdate((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.exerciseId !== exercise.exerciseId ? e : { ...e, sets: e.sets.map((st, i) => (i === idx ? { ...st, completed: !st.completed } : st)) }
      ),
    }));
  }
  function setNote(note) {
    onUpdate((s) => ({ ...s, exercises: s.exercises.map((e) => (e.exerciseId !== exercise.exerciseId ? e : { ...e, note })) }));
  }

  const priorLogs = sessions
    .filter((s) => s.date < session.date)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((s) => ({ date: s.date, log: s.exercises.find((e) => e.exerciseId === exercise.exerciseId) }))
    .filter((x) => x.log)
    .slice(0, 8);

  return (
    <div>
      <TopBar title={exercise.name} onBack={onBack} />
      <div className="px-5">
        <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-5">Músculo: {exercise.muscle}</div>

        <div className="space-y-2.5 mb-5">
          {exercise.sets.map((st, i) => (
            <div
              key={i}
              className="rounded-2xl border p-4 flex items-center gap-3"
              style={{ backgroundColor: st.completed ? "rgba(198,255,61,0.08)" : CARD, borderColor: st.completed ? ACCENT : "rgba(255,255,255,0.1)" }}
            >
              <div className="font-mono text-xs text-white/30 w-10 shrink-0">SET {i + 1}</div>
              <div className="flex-1 flex items-center gap-2">
                <div className="flex-1">
                  <label className="text-[9px] font-mono uppercase text-white/30 block mb-0.5">Reps</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={st.reps}
                    onChange={(e) => setField(i, "reps", e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full bg-transparent font-mono font-bold text-lg text-white outline-none"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[9px] font-mono uppercase text-white/30 block mb-0.5">Peso (kg)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={st.weight}
                    onChange={(e) => setField(i, "weight", e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full bg-transparent font-mono font-bold text-lg text-white outline-none"
                  />
                </div>
              </div>
              <button
                onClick={() => toggleComplete(i)}
                className="h-9 w-9 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: st.completed ? ACCENT : "rgba(255,255,255,0.08)", color: st.completed ? "#000" : "rgba(255,255,255,0.25)" }}
              >
                <Check size={17} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 mb-6">
          {[60, 90, 120].map((s) => (
            <button
              key={s}
              onClick={() => setRestTime(s)}
              className="flex-1 py-2.5 rounded-xl border border-white/10 text-xs font-mono font-bold text-white/60 flex items-center justify-center gap-1"
              style={{ backgroundColor: CARD }}
            >
              <Timer size={13} /> {s}s
            </button>
          ))}
        </div>
        {restTime !== null && (
          <div className="mb-6 text-center rounded-2xl py-5 border border-white/10" style={{ backgroundColor: CARD }}>
            <div className="text-4xl font-mono font-black" style={{ color: ACCENT }}>
              {Math.floor(restTime / 60)}:{String(restTime % 60).padStart(2, "0")}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-white/30 mt-1">Descanso</div>
          </div>
        )}

        <div className="mb-6">
          <label className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-2 flex items-center gap-1.5">
            <StickyNote size={13} /> Nota
          </label>
          <textarea
            value={exercise.note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej: subir peso la próxima semana"
            rows={2}
            className="w-full border border-white/10 rounded-2xl p-3 text-sm text-white/90 outline-none resize-none placeholder:text-white/20"
            style={{ backgroundColor: CARD }}
          />
        </div>

        <button onClick={() => setShowHistory((v) => !v)} className="w-full flex items-center justify-between py-3 border-t border-white/10 text-sm font-mono font-bold text-white uppercase tracking-wide">
          Historial
          <ChevronRight size={16} className={`transition-transform ${showHistory ? "rotate-90" : ""}`} />
        </button>
        {showHistory && (
          <div className="pb-8 space-y-4 pt-2">
            {priorLogs.length === 0 && <div className="text-sm text-white/30">Aún no hay sesiones anteriores.</div>}
            {priorLogs.map(({ date, log }) => (
              <div key={date}>
                <div className="text-xs font-mono font-bold text-white/50 mb-1.5">{shortDate(date)}</div>
                <div className="flex flex-wrap gap-1.5">
                  {log.sets.map((s, i) => (
                    <span key={i} className="text-xs font-mono border border-white/10 rounded-lg px-2 py-1 text-white/70" style={{ backgroundColor: CARD }}>
                      {s.reps} × {fmtKg(s.weight)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* COMPLETION                                                          */
/* ------------------------------------------------------------------ */

function CompletionView({ stats, onDone }) {
  return (
    <div className="px-5 pt-16 flex flex-col items-center text-center">
      <div className="h-16 w-16 rounded-full flex items-center justify-center mb-6" style={{ backgroundColor: ACCENT }}>
        <Check size={30} className="text-black" />
      </div>
      <div className="text-2xl font-black text-white mb-1">¡Entrenamiento completado!</div>
      <div className="text-sm text-white/40 font-mono mb-8">{stats.routineName}</div>
      <div className="w-full grid grid-cols-2 gap-3 mb-10">
        <div className="rounded-2xl border border-white/10 p-5" style={{ backgroundColor: CARD }}>
          <div className="text-2xl font-mono font-black text-white">{stats.doneEx}/{stats.totalEx}</div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-white/30 mt-1">Ejercicios</div>
        </div>
        <div className="rounded-2xl border border-white/10 p-5" style={{ backgroundColor: CARD }}>
          <div className="text-2xl font-mono font-black text-white">{stats.doneSets}/{stats.totalSets}</div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-white/30 mt-1">Sets</div>
        </div>
      </div>
      <BigButton variant="accent" onClick={onDone}>Volver al inicio</BigButton>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HISTORY                                                              */
/* ------------------------------------------------------------------ */

function HistoryView({ sessions, onOpen, onSettings }) {
  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? 1 : -1));
  const groups = {};
  sorted.forEach((s) => {
    const key = monthLabel(s.date);
    groups[key] = groups[key] || [];
    groups[key].push(s);
  });

  return (
    <div>
      <TopBar title="Historial" onSettings={onSettings} />
      <div className="px-5">
        {sorted.length === 0 && <div className="text-sm text-white/30 mt-4">Todavía no registraste entrenamientos.</div>}
        {Object.entries(groups).map(([month, items]) => (
          <div key={month} className="mb-6">
            <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-2.5">{month}</div>
            <div className="space-y-2">
              {items.map((s) => {
                const doneSets = s.exercises.reduce((a, e) => a + e.sets.filter((st) => st.completed).length, 0);
                const totalSets = s.exercises.reduce((a, e) => a + e.sets.length, 0);
                return (
                  <button key={s.date} onClick={() => onOpen(s.date)} className="w-full flex items-center justify-between border border-white/10 rounded-2xl px-4 py-3.5" style={{ backgroundColor: CARD }}>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: s.completed ? ACCENT : "rgba(255,255,255,0.1)" }}>
                        {s.completed ? <Check size={15} className="text-black" /> : <span className="text-[10px] font-mono text-white/50">{doneSets}</span>}
                      </div>
                      <div className="text-left">
                        <div className="text-sm font-bold text-white">{DAY_LABEL[s.day]} {s.date.split("-")[2]} — {s.routineName}</div>
                        <div className="text-xs font-mono text-white/30">{doneSets}/{totalSets} sets</div>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-white/20" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HistoryDetailView({ session, onBack }) {
  if (!session) return null;
  return (
    <div>
      <TopBar title={displayDate(session.date)} onBack={onBack} />
      <div className="px-5">
        <div className="text-sm font-mono text-white/40 mb-5">{session.routineName}</div>
        <div className="space-y-4">
          {session.exercises.map((exr) => (
            <div key={exr.exerciseId} className="rounded-2xl border border-white/10 p-4" style={{ backgroundColor: CARD }}>
              <div className="text-[10px] font-mono uppercase tracking-widest text-white/30 mb-0.5">{exr.muscle}</div>
              <div className="font-bold text-white mb-2">{exr.name}</div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {exr.sets.map((s, i) => (
                  <span
                    key={i}
                    className="text-xs font-mono rounded-lg px-2 py-1 border"
                    style={{ borderColor: s.completed ? ACCENT : "rgba(255,255,255,0.1)", color: s.completed ? ACCENT : "rgba(255,255,255,0.5)", backgroundColor: s.completed ? "rgba(198,255,61,0.08)" : "transparent" }}
                  >
                    {s.reps} × {fmtKg(s.weight)}
                  </span>
                ))}
              </div>
              {exr.note && <div className="text-xs text-white/40 italic">"{exr.note}"</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PROGRESS                                                            */
/* ------------------------------------------------------------------ */

function ProgressView({ sessions, onSettings }) {
  const [selected, setSelected] = useState(null);

  const exerciseMap = {};
  sessions.forEach((s) => {
    s.exercises.forEach((e) => {
      const maxW = Math.max(0, ...e.sets.map((st) => (typeof st.weight === "number" ? st.weight : 0)));
      if (maxW <= 0) return;
      exerciseMap[e.exerciseId] = exerciseMap[e.exerciseId] || { name: e.name, entries: [] };
      exerciseMap[e.exerciseId].entries.push({ date: s.date, weight: maxW });
    });
  });
  const exList = Object.entries(exerciseMap).sort((a, b) => a[1].name.localeCompare(b[1].name));

  if (selected) {
    const data = exerciseMap[selected];
    const sortedEntries = [...data.entries].sort((a, b) => (a.date < b.date ? -1 : 1));
    const byMonth = {};
    sortedEntries.forEach((e) => {
      const key = monthLabel(e.date);
      byMonth[key] = Math.max(byMonth[key] || 0, e.weight);
    });
    return (
      <div>
        <TopBar title={data.name} onBack={() => setSelected(null)} />
        <div className="px-5">
          <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-4">Evolución por mes</div>
          <div className="space-y-2 mb-8">
            {Object.entries(byMonth).map(([m, w]) => (
              <div key={m} className="flex items-center justify-between border border-white/10 rounded-xl px-4 py-3" style={{ backgroundColor: CARD }}>
                <span className="text-sm font-mono text-white/50">{m}</span>
                <span className="text-sm font-mono font-black" style={{ color: ACCENT }}>{w} kg</span>
              </div>
            ))}
          </div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-3">Sesiones</div>
          <div className="space-y-1.5">
            {sortedEntries.slice().reverse().map((e, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b border-white/5">
                <span className="font-mono text-white/30">{shortDate(e.date)}</span>
                <span className="font-mono font-bold text-white">{e.weight} kg</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <TopBar title="Progreso" onSettings={onSettings} />
      <div className="px-5">
        {exList.length === 0 && <div className="text-sm text-white/30 mt-4">Registra pesos en tus entrenamientos para ver tu progreso aquí.</div>}
        <div className="space-y-2">
          {exList.map(([id, data]) => {
            const sorted = [...data.entries].sort((a, b) => (a.date < b.date ? 1 : -1));
            const latest = sorted[0];
            return (
              <button key={id} onClick={() => setSelected(id)} className="w-full flex items-center justify-between border border-white/10 rounded-2xl px-4 py-3.5" style={{ backgroundColor: CARD }}>
                <div className="text-left">
                  <div className="text-sm font-bold text-white">{data.name}</div>
                  <div className="text-xs font-mono text-white/30">Último: {latest.weight} kg · {shortDate(latest.date)}</div>
                </div>
                <ChevronRight size={16} className="text-white/20" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SETTINGS                                                            */
/* ------------------------------------------------------------------ */

function SettingsView({ settings, onBack, onSetStartDate, onExport, onImport, onClear }) {
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef(null);

  return (
    <div>
      <TopBar title="Configuración" onBack={onBack} />
      <div className="px-5 space-y-6">
        <div>
          <label className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-2 flex items-center gap-1.5">
            <CalendarDays size={13} /> Fecha de inicio del programa
          </label>
          <input
            type="date"
            value={settings.startDate || ""}
            onChange={(e) => onSetStartDate(e.target.value)}
            className="w-full border border-white/10 rounded-2xl p-3 text-sm font-mono text-white outline-none"
            style={{ backgroundColor: CARD, colorScheme: "dark" }}
          />
        </div>

        <div className="pt-2 border-t border-white/10">
          <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-3 mt-4">Datos</div>
          <div className="space-y-2.5">
            <button onClick={onExport} className="w-full flex items-center gap-3 border border-white/10 rounded-2xl px-4 py-3.5 text-sm font-bold text-white" style={{ backgroundColor: CARD }}>
              <Download size={17} className="text-white/40" /> Exportar datos (JSON)
            </button>
            <button onClick={() => fileRef.current?.click()} className="w-full flex items-center gap-3 border border-white/10 rounded-2xl px-4 py-3.5 text-sm font-bold text-white" style={{ backgroundColor: CARD }}>
              <Upload size={17} className="text-white/40" /> Importar datos
            </button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files[0] && onImport(e.target.files[0])} />
          </div>
        </div>

        <div className="pt-2 border-t border-white/10 pb-10">
          <div className="text-[11px] font-mono uppercase tracking-widest text-white/30 mb-3 mt-4">Zona de peligro</div>
          {!confirmClear ? (
            <button onClick={() => setConfirmClear(true)} className="w-full flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl px-4 py-3.5 text-sm font-bold text-red-400">
              <Trash2 size={17} /> Borrar todos los datos
            </button>
          ) : (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4">
              <div className="text-sm text-red-400 font-bold mb-3">¿Seguro? Esta acción no se puede deshacer.</div>
              <div className="flex gap-2">
                <button onClick={() => setConfirmClear(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-sm font-bold text-white/70" style={{ backgroundColor: CARD }}>Cancelar</button>
                <button onClick={() => { onClear(); setConfirmClear(false); }} className="flex-1 py-2.5 rounded-xl bg-red-500 text-sm font-bold text-white">Borrar</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

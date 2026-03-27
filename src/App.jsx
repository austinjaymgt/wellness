import { useState, useEffect } from "react";

const WEATHER_API_KEY = "PASTE_YOUR_OPENWEATHERMAP_KEY";
const CITY = "Atlanta";

const HABITS = [
  { id: "morning", label: "Morning Routine", icon: "🌅" },
  { id: "read", label: "Read a Book", icon: "📖" },
  { id: "creative", label: "Creative 15min", icon: "🎨" },
];

const DEFAULT_SCHEDULE = [
  { day: "Mon", label: "Legs", exercises: ["Goblet squats / Summo Squats", "Leg press", "Leg curl", "Hip Thrust", "Abductor / Adductor Workout (Hinge)"] },
  { day: "Tue", label: "Cardio Day", exercises: ["30 min of Interval treadmill incline walking"] },
  { day: "Wed", label: "Back & Core", exercises: ["Standing marches with Kettle ball", "Dead bugs with kettle ball", "Leg ups / flutter kicks", "Low rows (machine or dumbbells)", "Lat pull down"] },
  { day: "Thu", label: "Cardio", exercises: ["30 min of Interval treadmill incline walking"] },
  { day: "Fri", label: "Arms Upper", exercises: ["Tricep Kickbacks", "Incline bench press", "Dumbbell raises front and side", "Shoulder Press", "Hammer Curl"] },
  { day: "Sat", label: "Trainer Day / Full Body", exercises: ["Squats", "Standing Marches", "Rows", "Shoulder press"] },
  { day: "Sun", label: "Rest", exercises: [] },
];

const PROTEIN_FOODS = [
  { label: "Chicken breast 6oz", g: 54 },
  { label: "Ground beef 6oz", g: 42 },
  { label: "Greek yogurt 1 cup", g: 20 },
  { label: "Cottage cheese 1 cup", g: 25 },
  { label: "Eggs x3", g: 18 },
  { label: "Tuna 1 can", g: 27 },
  { label: "Shrimp 6oz", g: 36 },
  { label: "Protein shake", g: 25 },
];

const PROTEIN_GOAL = 80;
const WATER_GOAL = 80;
const WEIGHT_GOAL = 200;
const BF_GOAL = 35;

const todayKey = () => new Date().toISOString().split("T")[0];
const todayDayIdx = () => new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;

function useLocalStorage(key, init) {
  const [val, setVal] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? init; }
    catch { return init; }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(val)), [key, val]);
  return [val, setVal];
}

function CardLabel({ children }) {
  return <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#b5a898", marginBottom: 16 }}>{children}</div>;
}

function ProgressBar({ pct, color }) {
  return (
    <div style={{ height: 6, background: "#f0ede9", borderRadius: 99, overflow: "hidden" }}>
      <div style={{ width: `${Math.min(100, pct)}%`, height: "100%", borderRadius: 99, background: color, transition: "width 0.4s ease" }} />
    </div>
  );
}

// ── PROGRESS PAGE ──────────────────────────────────────────
function ProgressPage({ habits, protein, waterLog, measurements, onBack }) {

  // Last 30 days
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (29 - i));
    return d.toISOString().split("T")[0];
  });

  // Last 12 weeks for protein/water bar charts
  const last14 = last30.slice(-14);

  // Habit calendar: last 30 days
  const habitColor = (id, date) => habits[date]?.[id] ? "#1a1a1a" : "#f0ede9";

  // Mini bar chart component
  function BarChart({ data, goal, color, unit, label }) {
    const max = Math.max(...data.map(d => d.val), goal, 1);
    return (
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#b5a898", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 12 }}>{label}</div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 80, position: "relative" }}>
          {/* goal line */}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: `${(goal / max) * 80}px`, borderTop: "1.5px dashed #e0dbd5", zIndex: 1 }} />
          {data.map((d, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, zIndex: 2 }}>
              <div style={{
                width: "100%", borderRadius: "4px 4px 0 0",
                height: `${Math.max(2, (d.val / max) * 80)}px`,
                background: d.val >= goal ? "#4caf82" : color,
                transition: "height 0.3s ease",
              }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
          <span style={{ fontSize: 10, color: "#ccc" }}>{data[0]?.label}</span>
          <span style={{ fontSize: 10, color: "#ccc" }}>{data[data.length - 1]?.label}</span>
        </div>
      </div>
    );
  }

  // Line chart for body measurements
  function LineChart({ data, goal, color, label, unit }) {
    if (data.length < 2) return (
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#b5a898", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
        <div style={{ height: 100, display: "flex", alignItems: "center", justifyContent: "center", color: "#ccc", fontSize: 13 }}>Log at least 2 entries to see chart</div>
      </div>
    );
    const vals = data.map(d => d.val);
    const min = Math.min(...vals) * 0.97;
    const max = Math.max(...vals) * 1.03;
    const W = 300, H = 100;
    const x = (i) => (i / (data.length - 1)) * W;
    const y = (v) => H - ((v - min) / (max - min)) * H;
    const path = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.val)}`).join(" ");
    const goalY = y(goal);

    return (
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#b5a898", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
        <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
          {/* goal line */}
          {goalY >= 0 && goalY <= H && (
            <line x1="0" y1={goalY} x2={W} y2={goalY} stroke="#4caf82" strokeWidth="1.5" strokeDasharray="4 3" />
          )}
          <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((d, i) => (
            <circle key={i} cx={x(i)} cy={y(d.val)} r="3" fill={color} />
          ))}
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ fontSize: 10, color: "#ccc" }}>{data[0]?.label}</span>
          <span style={{ fontSize: 10, color: "#4caf82" }}>goal: {goal}{unit}</span>
          <span style={{ fontSize: 10, color: "#ccc" }}>{data[data.length - 1]?.label}</span>
        </div>
      </div>
    );
  }

  // Habit streak grid (GitHub-style)
  function HabitGrid({ habitId, habitLabel, icon }) {
    const weeks = [];
    const startDate = new Date(); startDate.setDate(startDate.getDate() - 27);
    // align to Sunday
    const startDay = startDate.getDay();
    const grid = [];
    for (let i = -startDay; i < 28 - startDay; i++) {
      const d = new Date(startDate); d.setDate(d.getDate() + i);
      const key = d.toISOString().split("T")[0];
      const future = d > new Date();
      grid.push({ key, day: d.getDay(), future });
    }
    const cols = [];
    for (let w = 0; w < Math.ceil(grid.length / 7); w++) {
      cols.push(grid.slice(w * 7, w * 7 + 7));
    }
    const streak = (() => {
      let n = 0, d = new Date();
      while (true) {
        const k = d.toISOString().split("T")[0];
        if (habits[k]?.[habitId]) { n++; d.setDate(d.getDate() - 1); } else break;
      }
      return n;
    })();
    const total = last30.filter(k => habits[k]?.[habitId]).length;

    return (
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1a1a" }}>{icon} {habitLabel}</div>
          <div style={{ display: "flex", gap: 12 }}>
            <span style={{ fontSize: 12, color: "#888" }}>🔥 {streak} day streak</span>
            <span style={{ fontSize: 12, color: "#888" }}>{total}/30 days</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 3 }}>
          {cols.map((col, ci) => (
            <div key={ci} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {col.map((cell, ri) => (
                <div key={ri} style={{
                  width: 14, height: 14, borderRadius: 3,
                  background: cell.future ? "transparent" : habits[cell.key]?.[habitId] ? "#1a1a1a" : "#f0ede9",
                  border: cell.key === todayKey() ? "1.5px solid #b5a898" : "none",
                }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const proteinData = last14.map(d => ({ label: d.slice(5), val: protein[d] || 0 }));
  const waterData = last14.map(d => ({ label: d.slice(5), val: waterLog[d] || 0 }));
  const weightData = measurements.filter(m => m.weight).map(m => ({ label: m.date.slice(5), val: m.weight }));
  const bfData = measurements.filter(m => m.bf).map(m => ({ label: m.date.slice(5), val: m.bf }));

  return (
    <div style={S.page}>
      <style>{globalCSS}</style>
      <div style={S.header}>
        <div>
          <div style={S.greeting}>Progress</div>
          <div style={S.sub}>Your journey over time</div>
        </div>
        <button className="btn-sm" onClick={onBack}
          style={{ background: "#1a1a1a", color: "#fff", padding: "10px 20px", fontSize: 13 }}>
          ← Dashboard
        </button>
      </div>

      <div className="dash-grid">

        {/* Habit Grids */}
        <div className="card span-3">
          <CardLabel>Habit Calendar · Last 28 Days</CardLabel>
          {HABITS.map(h => <HabitGrid key={h.id} habitId={h.id} habitLabel={h.label} icon={h.icon} />)}
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
            <div style={{ width: 12, height: 12, borderRadius: 2, background: "#1a1a1a" }} />
            <span style={{ fontSize: 11, color: "#aaa" }}>Completed</span>
            <div style={{ width: 12, height: 12, borderRadius: 2, background: "#f0ede9", marginLeft: 8 }} />
            <span style={{ fontSize: 11, color: "#aaa" }}>Missed</span>
          </div>
        </div>

        {/* Protein chart */}
        <div className="card span-2">
          <CardLabel>Protein · Last 14 Days</CardLabel>
          <BarChart data={proteinData} goal={PROTEIN_GOAL} color="#c9a87a" unit="g" label="" />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 13 }}>
            <span style={{ color: "#888" }}>Avg</span>
            <span style={{ fontWeight: 600 }}>
              {proteinData.length ? Math.round(proteinData.reduce((a, d) => a + d.val, 0) / proteinData.length) : 0}g / day
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 6 }}>
            <span style={{ color: "#888" }}>Days hit goal</span>
            <span style={{ fontWeight: 600, color: "#4caf82" }}>
              {proteinData.filter(d => d.val >= PROTEIN_GOAL).length} / {proteinData.length}
            </span>
          </div>
        </div>

        {/* Water chart */}
        <div className="card span-1">
          <CardLabel>Water · Last 14 Days</CardLabel>
          <BarChart data={waterData} goal={WATER_GOAL} color="#5ba4cf" unit="oz" label="" />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontSize: 13 }}>
            <span style={{ color: "#888" }}>Avg</span>
            <span style={{ fontWeight: 600 }}>
              {waterData.length ? Math.round(waterData.reduce((a, d) => a + d.val, 0) / waterData.length) : 0} oz
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 6 }}>
            <span style={{ color: "#888" }}>Days hit goal</span>
            <span style={{ fontWeight: 600, color: "#4caf82" }}>
              {waterData.filter(d => d.val >= WATER_GOAL).length} / {waterData.length}
            </span>
          </div>
        </div>

        {/* Weight line chart */}
        <div className="card span-2">
          <CardLabel>Weight Over Time</CardLabel>
          <LineChart data={weightData} goal={WEIGHT_GOAL} color="#1a1a1a" label="" unit=" lbs" />
          {weightData.length >= 2 && (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 13 }}>
              <span style={{ color: "#888" }}>Change</span>
              <span style={{ fontWeight: 600, color: weightData[weightData.length - 1].val < weightData[0].val ? "#4caf82" : "#d4614e" }}>
                {(weightData[weightData.length - 1].val - weightData[0].val).toFixed(1)} lbs
              </span>
            </div>
          )}
        </div>

        {/* Body fat line chart */}
        <div className="card span-1">
          <CardLabel>Body Fat Over Time</CardLabel>
          <LineChart data={bfData} goal={BF_GOAL} color="#c9a87a" label="" unit="%" />
          {bfData.length >= 2 && (
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 13 }}>
              <span style={{ color: "#888" }}>Change</span>
              <span style={{ fontWeight: 600, color: bfData[bfData.length - 1].val < bfData[0].val ? "#4caf82" : "#d4614e" }}>
                {(bfData[bfData.length - 1].val - bfData[0].val).toFixed(1)}%
              </span>
            </div>
          )}
        </div>

      </div>

      <div style={{ textAlign: "center", fontSize: 12, color: "#c8c0b8", marginTop: 28, paddingBottom: 8 }}>
        Data saved locally in your browser
      </div>
    </div>
  );
}

// ── GLOBAL CSS ─────────────────────────────────────────────
const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
  html { -webkit-text-size-adjust: 100%; }
  body { background: #f7f5f2; overscroll-behavior: none; }

  .card { background: #fff; border-radius: 18px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04); }
  .btn-sm { border: none; cursor: pointer; border-radius: 8px; padding: 8px 14px; font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; transition: all 0.15s; min-height: 36px; }
  .btn-sm:active { opacity: 0.7; }
  .hbtn { border: none; cursor: pointer; }
  .hbtn:active { opacity: 0.8; }
  .food-chip { border: 1.5px solid #e8e4df; background: #fafaf9; border-radius: 20px; padding: 8px 14px; font-size: 13px; font-family: 'DM Sans', sans-serif; cursor: pointer; transition: all 0.15s; color: #444; min-height: 38px; }
  .food-chip:active { background: #1a1a1a; color: #fff; border-color: #1a1a1a; }
  .wrow { display: flex; align-items: flex-start; gap: 12px; padding: 11px 13px; border-radius: 12px; border: 1.5px solid transparent; transition: background 0.14s; }
  .ninput { border: 1.5px solid #e8e4df; border-radius: 8px; padding: 10px 12px; font-family: 'DM Sans', sans-serif; font-size: 16px; outline: none; width: 100%; background: #fff; }
  .ninput:focus { border-color: #b5a898; }
  .edit-input { border: 1.5px solid #e8e4df; border-radius: 8px; padding: 10px; font-family: 'DM Sans', sans-serif; font-size: 16px; outline: none; background: #fff; width: 100%; }
  .edit-input:focus { border-color: #b5a898; }
  .ex-tag { display: flex; align-items: center; justify-content: space-between; background: #f7f5f2; border-radius: 8px; padding: 8px 10px; font-size: 13px; color: #555; gap: 8px; }
  .rm { background: none; border: none; cursor: pointer; color: #bbb; font-size: 20px; padding: 4px; line-height: 1; min-width: 32px; min-height: 32px; display: flex; align-items: center; justify-content: center; }

  /* Mobile: single column */
  .dash-grid { display: flex; flex-direction: column; gap: 14px; }

  /* Tablet and up: 3-column grid */
  @media (min-width: 700px) {
    .dash-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
    .card { padding: 24px; }
    .span-2 { grid-column: span 2; }
    .span-3 { grid-column: span 3; }
    .span-1 { grid-column: span 1; }
  }
`;

// ── MAIN DASHBOARD ─────────────────────────────────────────
export default function Dashboard() {
  const [habits, setHabits] = useLocalStorage("habits_log", {});
  const [workoutPlan, setWorkoutPlan] = useLocalStorage("workout_plan_v2", DEFAULT_SCHEDULE.map(d => ({ ...d })));
  const [workoutDone, setWorkoutDone] = useLocalStorage("workout_done", {});
  const [protein, setProtein] = useLocalStorage("protein_log", {});
  const [waterLog, setWaterLog] = useLocalStorage("water_log", {});
  const [measurements, setMeasurements] = useLocalStorage("measurements", []);

  const [page, setPage] = useState("dashboard"); // "dashboard" | "progress"
  const [weather, setWeather] = useState(null);
  const [time, setTime] = useState(new Date());
  const [proteinInput, setProteinInput] = useState("");
  const [measInput, setMeasInput] = useState({ weight: "", bf: "" });
  const [showMeasForm, setShowMeasForm] = useState(false);
  const [expandedDays, setExpandedDays] = useState({});
  const [editingDay, setEditingDay] = useState(null);
  const [editDraft, setEditDraft] = useState({ label: "", exercises: [] });
  const [newExercise, setNewExercise] = useState("");

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    async function fetchWeather() {
      try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${CITY}&appid=${WEATHER_API_KEY}&units=imperial`);
        const d = await res.json();
        if (d.main) setWeather(d);
      } catch {}
    }
    fetchWeather();
    const iv = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(iv);
  }, []);

  if (page === "progress") {
    return <ProgressPage habits={habits} protein={protein} waterLog={waterLog} measurements={measurements} onBack={() => setPage("dashboard")} />;
  }

  // Habits
  const todayHabits = habits[todayKey()] || {};
  const toggleHabit = (id) => setHabits(prev => ({ ...prev, [todayKey()]: { ...todayHabits, [id]: !todayHabits[id] } }));
  const getStreak = (id) => {
    let n = 0, d = new Date();
    while (true) {
      const k = d.toISOString().split("T")[0];
      if (habits[k]?.[id]) { n++; d.setDate(d.getDate() - 1); } else break;
    }
    return n;
  };
  const completedToday = HABITS.filter(h => todayHabits[h.id]).length;

  // Workouts
  const toggleWorkoutDone = (idx) => setWorkoutDone(prev => ({ ...prev, [idx]: !prev[idx] }));
  const toggleExpand = (idx) => setExpandedDays(prev => ({ ...prev, [idx]: !prev[idx] }));
  const startEdit = (idx) => { setEditDraft({ label: workoutPlan[idx].label, exercises: [...workoutPlan[idx].exercises] }); setEditingDay(idx); setNewExercise(""); };
  const saveEdit = () => { setWorkoutPlan(prev => prev.map((d, i) => i === editingDay ? { ...d, label: editDraft.label, exercises: editDraft.exercises } : d)); setEditingDay(null); };
  const addExercise = () => { if (!newExercise.trim()) return; setEditDraft(p => ({ ...p, exercises: [...p.exercises, newExercise.trim()] })); setNewExercise(""); };
  const removeExercise = (i) => setEditDraft(p => ({ ...p, exercises: p.exercises.filter((_, j) => j !== i) }));

  // Protein
  const todayProtein = protein[todayKey()] || 0;
  const addProtein = (g) => setProtein(prev => ({ ...prev, [todayKey()]: (prev[todayKey()] || 0) + g }));
  const resetProtein = () => setProtein(prev => ({ ...prev, [todayKey()]: 0 }));
  const proteinPct = Math.min(100, Math.round((todayProtein / PROTEIN_GOAL) * 100));

  // Water
  const todayWater = waterLog[todayKey()] || 0;
  const addWater = (oz) => setWaterLog(prev => ({ ...prev, [todayKey()]: (prev[todayKey()] || 0) + oz }));
  const resetWater = () => setWaterLog(prev => ({ ...prev, [todayKey()]: 0 }));
  const waterPct = Math.min(100, Math.round((todayWater / WATER_GOAL) * 100));

  // Measurements
  const latestMeas = measurements.length > 0 ? measurements[measurements.length - 1] : null;
  const addMeasurement = () => {
    const w = parseFloat(measInput.weight), b = parseFloat(measInput.bf);
    if (!w && !b) return;
    setMeasurements(prev => [...prev, { date: todayKey(), weight: w || null, bf: b || null }]);
    setMeasInput({ weight: "", bf: "" }); setShowMeasForm(false);
  };
  const weightPct = latestMeas?.weight ? Math.round((latestMeas.weight / WEIGHT_GOAL) * 100) : 0;
  const bfPct = latestMeas?.bf ? Math.round((latestMeas.bf / BF_GOAL) * 100) : 0;

  const weatherIcon = (code) => {
    if (!code) return "🌤️";
    if (code.includes("clear")) return "☀️";
    if (code.includes("cloud")) return "☁️";
    if (code.includes("rain") || code.includes("drizzle")) return "🌧️";
    if (code.includes("snow")) return "❄️";
    if (code.includes("thunder")) return "⛈️";
    return "🌤️";
  };

  const formatTime = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  const formatDate = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div style={S.page}>
      <style>{globalCSS}</style>

      <div style={S.header}>
        <div>
          <div style={S.greeting}>Good {greetingTime()}, Ostyn</div>
          <div style={S.sub}>{formatDate(time)}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button className="btn-sm" onClick={() => setPage("progress")}
            style={{ background: "#f0ede9", color: "#555", padding: "8px 18px" }}>
            📈 Progress
          </button>
          <div style={S.clock}>{formatTime(time)}</div>
        </div>
      </div>

      <div className="dash-grid">

        {/* HABITS */}
        <div className="card span-3">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <CardLabel>Daily Habits</CardLabel>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#888", background: "#f0ede9", borderRadius: 20, padding: "4px 12px", marginBottom: 16 }}>
              {completedToday}/{HABITS.length} today
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
            {HABITS.map(h => {
              const done = !!todayHabits[h.id];
              const streak = getStreak(h.id);
              return (
                <button key={h.id} className="hbtn" onClick={() => toggleHabit(h.id)}
                  style={{ borderRadius: 14, padding: "16px 13px", textAlign: "left", display: "flex", flexDirection: "column", width: "100%", minHeight: 110, background: done ? "#1a1a1a" : "#f7f5f2", color: done ? "#fff" : "#1a1a1a" }}>
                  <div style={{ fontSize: 26, marginBottom: 7 }}>{h.icon}</div>
                  <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 3 }}>{h.label}</div>
                  <div style={{ fontSize: 11, opacity: 0.55 }}>{streak > 0 ? `🔥 ${streak} day streak` : "Start today"}</div>
                  <div style={{ marginTop: 8, width: 20, height: 20, borderRadius: "50%", border: `2px solid ${done ? "rgba(255,255,255,0.3)" : "#d4cdc7"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, marginLeft: "auto", color: done ? "#fff" : "transparent" }}>✓</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* PROTEIN */}
        <div className="card span-2">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <CardLabel>Protein · Goal: {PROTEIN_GOAL}g/day</CardLabel>
            <button className="btn-sm" onClick={resetProtein} style={{ background: "#f0ede9", color: "#888", marginBottom: 16 }}>Reset</button>
          </div>
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: "#888" }}>Today</span>
              <span style={{ fontWeight: 700, color: proteinPct >= 100 ? "#4caf82" : "#1a1a1a" }}>{todayProtein}g <span style={{ color: "#bbb", fontWeight: 400 }}>/ {PROTEIN_GOAL}g</span></span>
            </div>
            <ProgressBar pct={proteinPct} color={proteinPct >= 100 ? "#4caf82" : "#1a1a1a"} />
            <div style={{ fontSize: 11, color: "#aaa", marginTop: 4 }}>{proteinPct >= 100 ? "🎉 Goal hit!" : `${PROTEIN_GOAL - todayProtein}g to go`}</div>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input className="ninput" type="number" placeholder="Add grams manually..." value={proteinInput} onChange={e => setProteinInput(e.target.value)} style={{ flex: 1 }} />
            <button className="btn-sm" onClick={() => { if (proteinInput) { addProtein(Number(proteinInput)); setProteinInput(""); } }} style={{ background: "#1a1a1a", color: "#fff", padding: "8px 18px" }}>+ Add</button>
          </div>
          <div style={{ fontSize: 11, color: "#b5a898", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 9 }}>Quick Add</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {PROTEIN_FOODS.map((f, i) => (
              <button key={i} className="food-chip" onClick={() => addProtein(f.g)}>{f.label} <span style={{ color: "#4caf82", fontWeight: 700 }}>+{f.g}g</span></button>
            ))}
          </div>
        </div>

        {/* WATER */}
        <div className="card span-1">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <CardLabel>Water Intake</CardLabel>
            <button className="btn-sm" onClick={resetWater} style={{ background: "#f0ede9", color: "#888", marginBottom: 16, fontSize: 11, padding: "4px 10px" }}>Reset</button>
          </div>
          <div style={{ marginBottom: 6, display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <span style={{ color: "#888" }}>Today</span>
            <span style={{ fontWeight: 700, color: waterPct >= 100 ? "#4caf82" : "#1a1a1a" }}>{todayWater} oz <span style={{ color: "#bbb", fontWeight: 400 }}>/ {WATER_GOAL} oz</span></span>
          </div>
          <ProgressBar pct={waterPct} color={waterPct >= 100 ? "#4caf82" : "#5ba4cf"} />
          <div style={{ fontSize: 11, color: "#aaa", marginTop: 4, marginBottom: 16 }}>{waterPct >= 100 ? "🎉 Goal hit!" : `${WATER_GOAL - todayWater} oz to go`}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[8, 16, 20, 24, 32].map(oz => (
              <button key={oz} className="btn-sm" onClick={() => addWater(oz)} style={{ background: "#e8f4fb", color: "#2e7fb5", fontSize: 12, padding: "6px 12px" }}>+{oz} oz</button>
            ))}
          </div>
        </div>

        {/* WORKOUT SCHEDULE */}
        <div className="card span-2">
          <CardLabel>Workout Schedule</CardLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {workoutPlan.map((w, idx) => {
              const isToday = idx === todayDayIdx();
              const done = !!workoutDone[idx];
              const expanded = !!expandedDays[idx];
              const isEditing = editingDay === idx;

              if (isEditing) return (
                <div key={idx} style={{ border: "1.5px solid #e0dbd5", borderRadius: 14, padding: "14px 16px", background: "#fdfcfb" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#b5a898", letterSpacing: "0.07em", marginBottom: 10 }}>{w.day} — EDITING</div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: "#888", marginBottom: 5 }}>Workout name</div>
                    <input className="edit-input" value={editDraft.label} onChange={e => setEditDraft(p => ({ ...p, label: e.target.value }))} />
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: "#888", marginBottom: 6 }}>Exercises</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8 }}>
                      {editDraft.exercises.map((ex, i) => (
                        <div key={i} className="ex-tag"><span>{ex}</span><button className="rm" onClick={() => removeExercise(i)} style={{ fontSize: 16 }}>×</button></div>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input className="edit-input" placeholder="Add exercise..." value={newExercise}
                        onChange={e => setNewExercise(e.target.value)} onKeyDown={e => e.key === "Enter" && addExercise()} style={{ flex: 1 }} />
                      <button className="btn-sm" onClick={addExercise} style={{ background: "#f0ede9", color: "#555" }}>+ Add</button>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn-sm" onClick={saveEdit} style={{ background: "#1a1a1a", color: "#fff", flex: 1, padding: "8px" }}>Save</button>
                    <button className="btn-sm" onClick={() => setEditingDay(null)} style={{ background: "#f0ede9", color: "#888" }}>Cancel</button>
                  </div>
                </div>
              );

              return (
                <div key={idx} className="wrow" style={{ background: done ? "#1a1a1a" : isToday ? "#f7f5f2" : "transparent", borderColor: isToday && !done ? "#e0dbd5" : "transparent" }}>
                  <div style={{ width: 32, paddingTop: 2, textAlign: "center", fontWeight: 700, fontSize: 11, letterSpacing: "0.05em", flexShrink: 0, color: done ? "#fff" : isToday ? "#1a1a1a" : "#ccc" }}>{w.day}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 13, color: done ? "#fff" : "#1a1a1a" }}>{w.label}</span>
                      {isToday && <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: done ? "rgba(255,255,255,0.4)" : "#b5a898" }}>TODAY</span>}
                    </div>
                    {expanded && w.exercises.length > 0 && (
                      <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 3 }}>
                        {w.exercises.map((ex, i) => <span key={i} style={{ fontSize: 11, color: done ? "rgba(255,255,255,0.55)" : "#888" }}>· {ex}</span>)}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                    {w.exercises.length > 0 && (
                      <button className="btn-sm" onClick={() => toggleExpand(idx)} style={{ background: done ? "rgba(255,255,255,0.12)" : "#f0ede9", color: done ? "rgba(255,255,255,0.6)" : "#888", fontSize: 11, padding: "4px 9px" }}>
                        {expanded ? "▲" : "▼"}
                      </button>
                    )}
                    <button className="btn-sm" onClick={() => startEdit(idx)} style={{ background: done ? "rgba(255,255,255,0.12)" : "#f0ede9", color: done ? "rgba(255,255,255,0.6)" : "#888", fontSize: 11, padding: "4px 9px" }}>Edit</button>
                    <div onClick={() => toggleWorkoutDone(idx)} style={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0, border: `2px solid ${done ? "rgba(255,255,255,0.35)" : "#ddd"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: done ? "#fff" : "transparent", cursor: "pointer", transition: "all 0.14s" }}>✓</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BODY MEASUREMENTS */}
        <div className="card span-1">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <CardLabel>Body Measurements</CardLabel>
            <button className="btn-sm" onClick={() => setShowMeasForm(f => !f)} style={{ background: showMeasForm ? "#1a1a1a" : "#f0ede9", color: showMeasForm ? "#fff" : "#1a1a1a", marginBottom: 16 }}>
              {showMeasForm ? "Cancel" : "+ Log"}
            </button>
          </div>
          {showMeasForm && (
            <div style={{ marginBottom: 18, padding: 14, background: "#f9f7f5", borderRadius: 12, display: "flex", flexDirection: "column", gap: 10 }}>
              <div><div style={{ fontSize: 12, color: "#888", marginBottom: 5 }}>Weight (lbs)</div><input className="ninput" type="number" placeholder="e.g. 215" value={measInput.weight} onChange={e => setMeasInput(p => ({ ...p, weight: e.target.value }))} /></div>
              <div><div style={{ fontSize: 12, color: "#888", marginBottom: 5 }}>Body Fat (%)</div><input className="ninput" type="number" placeholder="e.g. 38" value={measInput.bf} onChange={e => setMeasInput(p => ({ ...p, bf: e.target.value }))} /></div>
              <button className="btn-sm" onClick={addMeasurement} style={{ background: "#1a1a1a", color: "#fff", padding: "10px", width: "100%", borderRadius: 10 }}>Save Entry</button>
            </div>
          )}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
              <span style={{ fontWeight: 500, color: "#555" }}>⚖️ Weight</span>
              <span style={{ fontWeight: 600, color: "#1a1a1a" }}>{latestMeas?.weight ? `${latestMeas.weight} lbs` : "—"}<span style={{ color: "#ccc", fontWeight: 400 }}> / {WEIGHT_GOAL}</span></span>
            </div>
            <ProgressBar pct={weightPct} color={latestMeas?.weight <= WEIGHT_GOAL ? "#4caf82" : "#1a1a1a"} />
            <div style={{ fontSize: 11, color: "#aaa", marginTop: 4 }}>{latestMeas?.weight ? latestMeas.weight <= WEIGHT_GOAL ? "🎯 Goal reached!" : `${(latestMeas.weight - WEIGHT_GOAL).toFixed(1)} lbs above goal` : "Log your first entry"}</div>
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
              <span style={{ fontWeight: 500, color: "#555" }}>📊 Body Fat</span>
              <span style={{ fontWeight: 600, color: "#1a1a1a" }}>{latestMeas?.bf ? `${latestMeas.bf}%` : "—"}<span style={{ color: "#ccc", fontWeight: 400 }}> / {BF_GOAL}%</span></span>
            </div>
            <ProgressBar pct={bfPct} color={latestMeas?.bf <= BF_GOAL ? "#4caf82" : "#1a1a1a"} />
            <div style={{ fontSize: 11, color: "#aaa", marginTop: 4 }}>{latestMeas?.bf ? latestMeas.bf <= BF_GOAL ? "🎯 Goal reached!" : `${(latestMeas.bf - BF_GOAL).toFixed(1)}% above goal` : "Log your first entry"}</div>
          </div>
          {measurements.length > 1 && (
            <div style={{ borderTop: "1px solid #f0ede9", paddingTop: 12 }}>
              <div style={{ fontSize: 11, color: "#b5a898", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 }}>History</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {[...measurements].reverse().slice(0, 5).map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#888" }}>
                    <span>{m.date}</span><span>{m.weight ? `${m.weight} lbs` : "—"} · {m.bf ? `${m.bf}%` : "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

      <div style={{ textAlign: "center", fontSize: 12, color: "#c8c0b8", marginTop: 28, paddingBottom: 8 }}>
        Data saved locally in your browser · Ready to connect to Notion API
      </div>
    </div>
  );
}

function greetingTime() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

const S = {
  page: { fontFamily: "'DM Sans', sans-serif", background: "#f7f5f2", minHeight: "100vh", padding: "24px 16px 40px", maxWidth: 980, margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 22 },
  greeting: { fontFamily: "'DM Serif Display', serif", fontSize: 28, color: "#1a1a1a", lineHeight: 1.1 },
  sub: { fontSize: 13, color: "#aaa", marginTop: 4 },
  clock: { fontFamily: "'DM Serif Display', serif", fontSize: 22, color: "#888" },
  grid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 18 },
};

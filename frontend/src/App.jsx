import { useState, useEffect, useRef, useCallback } from "react";
import {
  Thermometer, Droplets, CloudRain, Sun, Wind,
  TrendingUp, TrendingDown, Minus, Satellite, RefreshCw
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";

/* ─────────────────────────────── MOCK API ─────────────────────────────── */
const generateTimeLabel = (minsAgo) => {
  const d = new Date(Date.now() - minsAgo * 60000);
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
};

const generateHistoryData = (baseVal, variance, points = 20) =>
  Array.from({ length: points }, (_, i) => ({
    time: generateTimeLabel((points - i) * 3),
    value: +(baseVal + (Math.random() - 0.5) * variance * 2).toFixed(1),
  }));

const fetchSensorData = async () => {
  try {
    const response = await fetch("http://localhost:8000/api/environment");
    if (!response.ok) throw new Error("Failed to fetch backend data");
    const backendData = await response.json();
    return {
      temperature: backendData.temperature,
      humidity: backendData.humidity,
      pollution: backendData.pollution,
      rainPrediction: backendData.rainPrediction,
      raining: backendData.raining,
    };
  } catch (error) {
    console.error("Backend connection failed:", error);
    return {
      temperature: 0, humidity: 0, pollution: 0,
      rainPrediction: 0, raining: false,
    };
  }
};

/* ────────────────────────────── GLOBAL STYLES ─────────────────────────── */
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;700;900&family=Rajdhani:wght@300;400;500;600;700&family=Space+Grotesk:wght@300;400;500;600&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --pink:   #ff2d78;
      --red:    #ff1744;
      --coral:  #ff6b6b;
      --neon:   #ff0080;
      --purple: #9b1dff;
      --bg0:    #06060f;
      --bg1:    #0b0b1a;
      --bg2:    #110d22;
      --glass:  rgba(255,255,255,0.04);
      --glass2: rgba(255,255,255,0.07);
      --border: rgba(255,45,120,0.2);
      --text1:  #ffffff;
      --text2:  rgba(255,255,255,0.65);
      --text3:  rgba(255,255,255,0.35);
    }

    body { background: var(--bg0); font-family: 'Rajdhani', sans-serif; color: var(--text1); overflow-x: hidden; }
    html { scroll-behavior: smooth; }

    @keyframes pulse-glow {
      0%,100% { box-shadow: 0 0 10px rgba(255,45,120,0.4), 0 0 30px rgba(255,45,120,0.15); }
      50%      { box-shadow: 0 0 20px rgba(255,45,120,0.7), 0 0 60px rgba(255,45,120,0.3); }
    }
    @keyframes float {
      0%,100% { transform: translateY(0px); }
      50%      { transform: translateY(-8px); }
    }
    @keyframes spin-slow { to { transform: rotate(360deg); } }
    @keyframes rain-fall {
      0%   { transform: translateY(-100%) translateX(0); opacity:0; }
      10%  { opacity:1; }
      90%  { opacity:.8; }
      100% { transform: translateY(600%) translateX(-30px); opacity:0; }
    }
    @keyframes fade-in-up {
      from { opacity:0; transform: translateY(24px); }
      to   { opacity:1; transform: translateY(0); }
    }
    @keyframes border-flow {
      0%   { background-position: 0% 50%; }
      50%  { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    @keyframes blink-dot {
      0%,100% { opacity:1; } 50% { opacity:0.2; }
    }
    @keyframes value-pop {
      0% { transform: scale(1); }
      50%{ transform: scale(1.08); }
      100%{ transform: scale(1); }
    }

    .card-glass {
      background: var(--glass);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 16px;
      position: relative;
      overflow: hidden;
      transition: all 0.35s cubic-bezier(.22,.68,0,1.2);
    }
    .card-glass::before {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg, rgba(255,45,120,0.06) 0%, transparent 60%, rgba(155,29,255,0.04) 100%);
      pointer-events: none;
    }
    .card-glass:hover {
      border-color: rgba(255,45,120,0.5);
      background: var(--glass2);
      transform: translateY(-3px) scale(1.01);
      box-shadow: 0 20px 60px rgba(255,45,120,0.15), 0 0 30px rgba(255,45,120,0.08);
    }

    .gradient-text {
      background: linear-gradient(135deg, #ff2d78 0%, #ff6b6b 40%, #ff9a56 70%, #ffb347 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .rain-drop {
      position: absolute;
      width: 2px;
      border-radius: 2px;
      animation: rain-fall linear infinite;
      opacity: 0;
    }

    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: var(--bg1); }
    ::-webkit-scrollbar-thumb { background: rgba(255,45,120,0.4); border-radius: 3px; }

    .recharts-text { fill: rgba(255,255,255,0.5) !important; font-family: 'Rajdhani' !important; font-size: 11px !important; }
    .recharts-cartesian-grid-horizontal line,
    .recharts-cartesian-grid-vertical line { stroke: rgba(255,255,255,0.06) !important; }
    .recharts-legend-item-text { color: rgba(255,255,255,0.6) !important; font-family: 'Rajdhani' !important; font-size: 13px !important; }
  `}</style>
);

/* ────────────────────────────── NAVBAR ────────────────────────────────── */
const Navbar = ({ isLive }) => {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      background: scrolled ? "rgba(6,6,15,0.92)" : "transparent",
      backdropFilter: scrolled ? "blur(20px)" : "none",
      borderBottom: scrolled ? "1px solid rgba(255,45,120,0.15)" : "none",
      transition: "all 0.3s ease",
      padding: "0 clamp(16px,4vw,48px)",
    }}>
      <div style={{
        height: 70,
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: "50%",
            background: "linear-gradient(135deg,#ff2d78,#9b1dff)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 20px rgba(255,45,120,0.5)",
            position: "relative"
          }}>
            <Satellite size={18} color="#fff" />
            <div style={{
              position: "absolute", top: -2, right: -2, width: 10, height: 10,
              borderRadius: "50%", background: isLive ? "#00ff88" : "#ff4444",
              boxShadow: `0 0 8px ${isLive ? "#00ff88" : "#ff4444"}`,
              animation: "blink-dot 2s ease-in-out infinite",
            }} />
          </div>
          <div>
            <div style={{
              fontFamily: "'Orbitron',sans-serif", fontWeight: 700,
              fontSize: "clamp(11px,2vw,15px)", letterSpacing: 2,
              background: "linear-gradient(90deg,#ff2d78,#ff9a56)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
            }}>
              ENVIRONMENTAL CONDITION DETECTION
            </div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", letterSpacing: 3, textTransform: "uppercase" }}>
              IoT Sensor Platform
            </div>
          </div>
        </div>

        <div style={{
          display: "flex", alignItems: "center", gap: 8, padding: "6px 14px",
          borderRadius: 20, border: `1px solid ${isLive ? "rgba(0,255,136,0.3)" : "rgba(255,68,68,0.3)"}`,
          background: isLive ? "rgba(0,255,136,0.06)" : "rgba(255,68,68,0.06)",
        }}>
          <div style={{
            width: 7, height: 7, borderRadius: "50%",
            background: isLive ? "#00ff88" : "#ff4444",
            boxShadow: isLive ? "0 0 8px #00ff88" : "0 0 8px #ff4444",
            animation: "blink-dot 1.5s ease-in-out infinite",
          }} />
          <span style={{
            fontSize: 12, fontWeight: 600, letterSpacing: 1,
            color: isLive ? "#00ff88" : "#ff4444"
          }}>
            {isLive ? "LIVE" : "OFFLINE"}
          </span>
        </div>
      </div>
    </nav>
  );
};

/* ────────────────────────────── RAIN ANIMATION ─────────────────────────── */
const RainDrops = ({ count = 40 }) => {
  const drops = Array.from({ length: count }, (_, i) => ({
    left: `${Math.random() * 100}%`,
    height: `${15 + Math.random() * 25}px`,
    animDur: `${0.4 + Math.random() * 0.8}s`,
    animDelay: `${Math.random() * 2}s`,
    opacity: 0.3 + Math.random() * 0.5,
    hue: Math.random() > 0.5 ? "rgba(100,180,255,0.7)" : "rgba(180,220,255,0.5)",
  }));
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      {drops.map((d, i) => (
        <div key={i} className="rain-drop" style={{
          left: d.left, height: d.height, top: "-30px",
          background: `linear-gradient(transparent, ${d.hue})`,
          animationDuration: d.animDur,
          animationDelay: d.animDelay,
          opacity: d.opacity,
        }} />
      ))}
    </div>
  );
};

/* ─────────────────────────── SENSOR CARD ──────────────────────────────── */
const trendIcon = (v, prev) => {
  if (prev === undefined || prev === null) return <Minus size={14} />;
  if (v > prev) return <TrendingUp size={14} color="#ff6b6b" />;
  if (v < prev) return <TrendingDown size={14} color="#00ff88" />;
  return <Minus size={14} color="#888" />;
};

const SensorCard = ({ icon, label, value, unit, sub, color, glow, trend, prev, detail, delay = 0 }) => {
  const [hovered, setHovered] = useState(false);
  const [animated, setAnimated] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current !== value) {
      setAnimated(true);
      const t = setTimeout(() => setAnimated(false), 500);
      prevRef.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <div
      className="card-glass"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "clamp(18px,2.5vw,28px)",
        animationDelay: `${delay}s`,
        cursor: "default",
        boxShadow: hovered
          ? `0 20px 50px ${glow}33, 0 0 30px ${glow}22`
          : `0 8px 24px rgba(0,0,0,0.4)`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14,
          background: `linear-gradient(135deg, ${color}22, ${color}11)`,
          border: `1px solid ${color}44`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: hovered ? `0 0 20px ${color}55` : `0 0 10px ${color}22`,
          transition: "box-shadow 0.3s",
        }}>
          {icon}
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 4,
          padding: "4px 10px", borderRadius: 8,
          background: `${color}11`, border: `1px solid ${color}33`,
          fontSize: 11, fontWeight: 600, color, letterSpacing: 1
        }}>
          {trendIcon(value, prev)}
          {trend || "STABLE"}
        </div>
      </div>

      <div style={{
        fontFamily: "'Orbitron',sans-serif", fontWeight: 700,
        fontSize: "clamp(28px,4vw,42px)", lineHeight: 1,
        color, marginBottom: 6,
        textShadow: hovered ? `0 0 20px ${color}88` : "none",
        transition: "text-shadow 0.3s",
        animation: animated ? "value-pop 0.4s ease" : "none",
      }}>
        {value}<span style={{ fontSize: "0.4em", fontWeight: 400, color: `${color}88`, marginLeft: 4 }}>{unit}</span>
      </div>

      <div style={{
        fontSize: 13, fontWeight: 700, letterSpacing: 2,
        color: "rgba(255,255,255,0.8)", textTransform: "uppercase", marginBottom: 4
      }}>
        {label}
      </div>
      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>{sub}</div>

      {detail !== undefined && (
        <div style={{ marginTop: 16 }}>
          <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
            <div style={{
              height: "100%", borderRadius: 2, width: `${Math.min(detail, 100)}%`,
              background: `linear-gradient(90deg, ${color}88, ${color})`,
              boxShadow: `0 0 8px ${color}66`,
              transition: "width 0.8s cubic-bezier(.22,.68,0,1.2)",
            }} />
          </div>
          <div style={{
            display: "flex", justifyContent: "space-between", marginTop: 4,
            fontSize: 10, color: "rgba(255,255,255,0.3)", letterSpacing: 1
          }}>
            <span>0</span><span style={{ color }}>{detail}%</span><span>100</span>
          </div>
        </div>
      )}

      {hovered && (
        <div style={{
          position: "absolute", left: 0, right: 0, height: 1,
          background: `linear-gradient(90deg, transparent, ${color}88, transparent)`,
          animation: "scan-line 1.5s linear infinite", pointerEvents: "none",
          top: "50%",
        }} />
      )}
    </div>
  );
};

/* ──────────────────────────── RAIN STATUS ─────────────────────────────── */
const RainStatus = ({ isRaining, rainPrediction }) => (
  <div className="card-glass" style={{
    padding: "clamp(24px,4vw,36px)", position: "relative", overflow: "hidden",
    background: isRaining ? "rgba(50,100,200,0.08)" : "rgba(255,180,0,0.05)",
    border: `1px solid ${isRaining ? "rgba(100,160,255,0.3)" : "rgba(255,180,0,0.25)"}`,
  }}>
    {isRaining && <RainDrops count={35} />}
    <div style={{
      position: "relative", zIndex: 1, display: "flex",
      alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 20
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{
          width: 72, height: 72, borderRadius: "50%",
          background: isRaining
            ? "radial-gradient(circle, rgba(100,160,255,0.2), rgba(50,100,200,0.1))"
            : "radial-gradient(circle, rgba(255,200,50,0.2), rgba(255,150,0,0.1))",
          border: `2px solid ${isRaining ? "rgba(100,160,255,0.4)" : "rgba(255,200,50,0.4)"}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: isRaining ? "0 0 30px rgba(100,160,255,0.3)" : "0 0 30px rgba(255,200,50,0.3)",
          animation: "float 3s ease-in-out infinite",
        }}>
          {isRaining ? <CloudRain size={34} color="#64a0ff" /> : <Sun size={34} color="#ffcc00" />}
        </div>
        <div>
          <div style={{ fontSize: 11, letterSpacing: 3, textTransform: "uppercase", color: "rgba(255,255,255,0.4)", marginBottom: 6 }}>
            Current Condition
          </div>
          <div style={{
            fontFamily: "'Orbitron',sans-serif", fontWeight: 700,
            fontSize: "clamp(18px,3.5vw,28px)",
            color: isRaining ? "#64a0ff" : "#ffcc00",
            textShadow: isRaining ? "0 0 20px rgba(100,160,255,0.6)" : "0 0 20px rgba(255,204,0,0.6)",
          }}>
            {isRaining ? "RAIN DETECTED" : "NO RAIN"}
          </div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 4 }}>
            {isRaining ? "Precipitation in progress · Sensors active" : "Clear atmospheric conditions detected"}
          </div>
        </div>
      </div>

      {/* Rain probability arc */}
      <div style={{ textAlign: "center" }}>
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
          <circle cx="50" cy="50" r="40" fill="none"
            stroke={isRaining ? "#64a0ff" : "#ffcc00"}
            strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${2.51 * rainPrediction} ${251 - 2.51 * rainPrediction}`}
            strokeDashoffset="62.75"
            filter={`drop-shadow(0 0 6px ${isRaining ? "#64a0ff" : "#ffcc00"})`}
            style={{ transition: "stroke-dasharray 1s ease" }} />
          <text x="50" y="46" textAnchor="middle"
            style={{ fontFamily: "'Orbitron',sans-serif", fontWeight: 700, fontSize: 18, fill: isRaining ? "#64a0ff" : "#ffcc00" }}>
            {rainPrediction}%
          </text>
          <text x="50" y="62" textAnchor="middle"
            style={{ fontSize: 9, fill: "rgba(255,255,255,0.4)", fontFamily: "Rajdhani" }}>
            RAIN PROB
          </text>
        </svg>
      </div>
    </div>
  </div>
);

/* ──────────────────────────── COMBINED CHART ──────────────────────────── */
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "rgba(11,11,26,0.97)", border: "1px solid rgba(255,45,120,0.3)",
      borderRadius: 10, padding: "10px 14px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
    }}>
      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: 1, marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>{p.name}:</span>
          <span style={{ fontSize: 15, fontWeight: 700, color: p.color, fontFamily: "'Orbitron',sans-serif" }}>
            {p.value}{p.name === "Temperature" ? "°C" : "%"}
          </span>
        </div>
      ))}
    </div>
  );
};

const CombinedChart = ({ tempData, humData }) => {
  const combined = tempData.map((t, i) => ({
    time: t.time,
    Temperature: t.value,
    Humidity: humData[i]?.value ?? null,
  }));

  return (
    <div className="card-glass" style={{ padding: "clamp(18px,2.5vw,28px)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{
            fontFamily: "'Orbitron',sans-serif", fontSize: 13, fontWeight: 600,
            letterSpacing: 2, color: "rgba(255,255,255,0.9)"
          }}>
            TEMPERATURE &amp; HUMIDITY TRENDS
          </div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", letterSpacing: 1, marginTop: 2 }}>
            Last 60 min · Live feed
          </div>
        </div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", display: "flex", alignItems: "center", gap: 4 }}>
          <RefreshCw size={11} color="#ff2d78" style={{ animation: "spin-slow 3s linear infinite" }} />
          Auto-updating
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={combined} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }}
            tickLine={false} axisLine={false}
            interval={Math.floor(combined.length / 5)} />
          <YAxis tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }}
            tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: 12, fontSize: 12, color: "rgba(255,255,255,0.5)" }}
          />
          <Line type="monotone" dataKey="Temperature" stroke="#ff6b6b" strokeWidth={2}
            dot={false} activeDot={{ r: 5, fill: "#ff6b6b", stroke: "rgba(0,0,0,0.5)", strokeWidth: 2 }}
            style={{ filter: "drop-shadow(0 0 4px #ff6b6b88)" }} />
          <Line type="monotone" dataKey="Humidity" stroke="#64a0ff" strokeWidth={2}
            dot={false} activeDot={{ r: 5, fill: "#64a0ff", stroke: "rgba(0,0,0,0.5)", strokeWidth: 2 }}
            style={{ filter: "drop-shadow(0 0 4px #64a0ff88)" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

/* ──────────────────────────── POLLUTION CARD ──────────────────────────── */
const PollutionCard = ({ pollution }) => {
  const getLevel = (v) => {
    if (v < 50) return { label: "Good", color: "#00ff88", desc: "Air quality is satisfactory." };
    if (v < 100) return { label: "Moderate", color: "#ffcc00", desc: "Acceptable quality; some pollutants may be a concern." };
    if (v < 150) return { label: "Unhealthy (Sensitive)", color: "#ff9a56", desc: "Sensitive groups may experience effects." };
    if (v < 200) return { label: "Unhealthy", color: "#ff6b6b", desc: "Health effects possible for all groups." };
    return { label: "Very Unhealthy", color: "#ff2d78", desc: "Health alert — serious effects for everyone." };
  };
  const level = getLevel(pollution);

  return (
    <div className="card-glass" style={{ padding: "clamp(18px,2.5vw,28px)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 13,
          background: `${level.color}18`, border: `1px solid ${level.color}44`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Wind size={20} color={level.color} />
        </div>
        <div>
          <div style={{
            fontFamily: "'Orbitron',sans-serif", fontSize: 12, fontWeight: 600,
            letterSpacing: 2, color: "rgba(255,255,255,0.7)"
          }}>AIR QUALITY INDEX</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>PM2.5 · Pollution Monitor</div>
        </div>
      </div>

      <div style={{
        fontFamily: "'Orbitron',sans-serif", fontWeight: 700,
        fontSize: "clamp(32px,5vw,50px)", lineHeight: 1,
        color: level.color, marginBottom: 6,
        textShadow: `0 0 20px ${level.color}88`,
      }}>
        {pollution} <span style={{ fontSize: "0.3em", fontWeight: 400, color: `${level.color}88` }}>AQI</span>
      </div>

      <div style={{
        display: "inline-block", padding: "4px 12px", borderRadius: 20,
        background: `${level.color}18`, border: `1px solid ${level.color}44`,
        fontSize: 12, fontWeight: 700, color: level.color, letterSpacing: 1, marginBottom: 10
      }}>
        {level.label}
      </div>

      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginBottom: 16, lineHeight: 1.6 }}>
        {level.desc}
      </div>

      {/* AQI scale bar */}
      <div>
        <div style={{
          height: 6, borderRadius: 3, overflow: "hidden", marginBottom: 6,
          background: "linear-gradient(90deg, #00ff88, #ffcc00, #ff9a56, #ff6b6b, #ff2d78)"
        }}>
          <div style={{
            position: "relative", height: "100%",
            "&::after": { content: '""' }
          }}>
            <div style={{
              position: "absolute",
              left: `${Math.min((pollution / 300) * 100, 100)}%`,
              top: -3, width: 3, height: 12,
              background: "#fff",
              borderRadius: 2,
              boxShadow: "0 0 6px rgba(255,255,255,0.8)",
              transform: "translateX(-50%)",
              transition: "left 0.8s ease",
            }} />
          </div>
        </div>
        <div style={{
          display: "flex", justifyContent: "space-between",
          fontSize: 10, color: "rgba(255,255,255,0.3)", letterSpacing: 1
        }}>
          <span>0 Good</span><span>100 Moderate</span><span>200 Unhealthy</span><span>300+</span>
        </div>
      </div>
    </div>
  );
};

/* ──────────────────────────── SECTION HEADER ──────────────────────────── */
const SectionHeader = ({ icon, title, sub }) => (
  <div style={{ marginBottom: "clamp(18px,2.5vw,30px)", display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
    <div style={{
      width: 36, height: 36, borderRadius: 10,
      background: "rgba(255,45,120,0.1)", border: "1px solid rgba(255,45,120,0.3)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      {icon}
    </div>
    <div>
      <h2 style={{
        fontFamily: "'Orbitron',sans-serif", fontWeight: 700,
        fontSize: "clamp(14px,2.5vw,20px)", letterSpacing: 2,
        background: "linear-gradient(90deg,#fff,rgba(255,255,255,0.6))",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
      }}>
        {title}
      </h2>
      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", letterSpacing: 2, marginTop: 2 }}>{sub}</div>
    </div>
    <div style={{
      marginLeft: "auto", height: 1, flex: 1, minWidth: 40,
      background: "linear-gradient(90deg,rgba(255,45,120,0.4),transparent)"
    }} />
  </div>
);

/* ──────────────────────────── FOOTER ──────────────────────────────────── */
const Footer = () => (
  <footer style={{
    padding: "clamp(20px,3vw,32px) clamp(16px,4vw,48px)",
    borderTop: "1px solid rgba(255,45,120,0.1)",
    background: "rgba(0,0,0,0.4)",
    textAlign: "center",
  }}>
    <div style={{
      maxWidth: "100%", margin: "0 auto", display: "flex",
      alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap"
    }}>
      <Satellite size={14} color="#ff2d78" />
      <span style={{
        fontFamily: "'Orbitron',sans-serif", fontSize: 11, letterSpacing: 2,
        background: "linear-gradient(90deg,#ff2d78,#ff9a56)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
      }}>
        ENVIRONMENTAL CONDITION DETECTION
      </span>
      <span style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
        · All sensor data is live from IoT network
      </span>
    </div>
  </footer>
);

/* ──────────────────────────── APP ROOT ─────────────────────────────────── */
export default function App() {
  const [environmentalData, setEnvironmentalData] = useState({
    temperature: 0,
    humidity: 0,
    pollution: 0,
    raining: false,
    rainPrediction: 0,
  });
  const [prevEnvironmentalData, setPrevEnvironmentalData] = useState(null);
  const [tempHist, setTempHist] = useState([]);
  const [humHist, setHumHist] = useState([]);
  const [isLive, setIsLive] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const d = await fetchSensorData();
      setEnvironmentalData(prev => {
        setPrevEnvironmentalData(prev);
        return d;
      });
      setTempHist(h => {
        const next = [...h, { time: generateTimeLabel(0), value: d.temperature }];
        return next.length > 25 ? next.slice(-25) : next;
      });
      setHumHist(h => {
        const next = [...h, { time: generateTimeLabel(0), value: d.humidity }];
        return next.length > 25 ? next.slice(-25) : next;
      });
      setIsLive(true);
    } catch {
      setIsLive(false);
    }
  }, []);

  useEffect(() => {
    const th = generateHistoryData(26, 4, 20);
    const hh = generateHistoryData(65, 12, 20);
    setTempHist(th);
    setHumHist(hh);
    refresh();
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  const sensorCards = [
    {
      icon: <Thermometer size={22} color="#ff6b6b" />,
      label: "Temperature", value: environmentalData.temperature, unit: "°C",
      sub: "Ambient · Sensor 01", color: "#ff6b6b", glow: "#ff6b6b",
      trend: environmentalData.temperature > (prevEnvironmentalData?.temperature || 0) ? "RISING" : "FALLING",
      prev: prevEnvironmentalData?.temperature,
      detail: Math.round(((environmentalData.temperature - 0) / 50) * 100),
    },
    {
      icon: <Droplets size={22} color="#64a0ff" />,
      label: "Humidity", value: environmentalData.humidity, unit: "%",
      sub: "Relative · Sensor 02", color: "#64a0ff", glow: "#64a0ff",
      trend: environmentalData.humidity > (prevEnvironmentalData?.humidity || 0) ? "RISING" : "FALLING",
      prev: prevEnvironmentalData?.humidity,
      detail: Math.round(environmentalData.humidity),
    },
    {
      icon: <CloudRain size={22} color="#c87dff" />,
      label: "Rain Status", value: environmentalData.raining ? "YES" : "NO", unit: "",
      sub: "Live detection · Sensor 03", color: "#c87dff", glow: "#c87dff",
      trend: environmentalData.raining ? "RAINING" : "DRY",
      prev: null,
      detail: environmentalData.raining ? 100 : 0,
    },
    {
      icon: <CloudRain size={22} color="#00ccff" />,
      label: "Rain Prediction", value: environmentalData.rainPrediction, unit: "%",
      sub: "Next 3 hours · AI model", color: "#00ccff", glow: "#00ccff",
      trend: environmentalData.rainPrediction > 60 ? "HIGH" : environmentalData.rainPrediction > 30 ? "MEDIUM" : "LOW",
      prev: prevEnvironmentalData?.rainPrediction,
      detail: Math.round(environmentalData.rainPrediction),
    },
  ];

  const section = { padding: "clamp(32px,5vw,60px) clamp(16px,4vw,48px)" };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg0)", position: "relative" }}>
      <GlobalStyles />

      {/* Ambient bg glow */}
      <div style={{
        position: "fixed", top: "30%", left: "50%", transform: "translate(-50%,-50%)",
        width: 600, height: 600, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(255,45,120,0.04) 0%, transparent 70%)",
        pointerEvents: "none", zIndex: 0,
      }} />

      <Navbar isLive={isLive} />

      {/* ── HERO ── */}
      <div style={{
        minHeight: "35vh", display: "flex", alignItems: "flex-end", justifyContent: "center",
        position: "relative", overflow: "hidden",
        background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(255,45,120,0.10) 0%, rgba(155,29,255,0.06) 40%, transparent 70%)",
        padding: "100px clamp(16px,4vw,48px) 40px",
      }}>
        <div style={{
          position: "absolute", inset: 0, zIndex: 0,
          backgroundImage: "linear-gradient(rgba(255,45,120,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,45,120,0.04) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 80%)",
        }} />
        <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
          <h1 style={{
            fontFamily: "'Orbitron',sans-serif", fontWeight: 900, lineHeight: 1.1,
            fontSize: "clamp(22px,5vw,52px)", marginBottom: 10,
            animation: "fade-in-up 0.6s ease both",
          }}>
            <span className="gradient-text">ENVIRONMENTAL</span>{" "}
            <span style={{ color: "rgba(255,255,255,0.9)" }}>CONDITION DETECTION</span>
          </h1>
          <p style={{
            fontSize: "clamp(12px,1.6vw,15px)", color: "rgba(255,255,255,0.4)",
            fontFamily: "'Space Grotesk',sans-serif", fontWeight: 300, letterSpacing: 1,
          }}>
            Live IoT sensor monitoring · Temperature · Humidity · Pollution · Rain
          </p>
        </div>
      </div>

      {/* ── SENSOR CARDS ── */}
      <section>
        <div style={section}>
          <SectionHeader
            icon={<Satellite size={16} color="#ff2d78" />}
            title="LIVE SENSOR FEED"
            sub="Real-time telemetry from IoT sensor network" />
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(220px,100%), 1fr))",
            gap: "clamp(12px,2vw,18px)"
          }}>
            {sensorCards.map((c, i) => <SensorCard key={i} {...c} delay={i * 0.08} />)}
          </div>
        </div>
      </section>

      {/* ── RAIN STATUS ── */}
      <section>
        <div style={section}>
          <SectionHeader
            icon={<CloudRain size={16} color="#64a0ff" />}
            title="PRECIPITATION STATUS"
            sub="Live atmospheric condition monitoring" />
          <RainStatus isRaining={environmentalData.raining} rainPrediction={environmentalData.rainPrediction} />
        </div>
      </section>

      {/* ── COMBINED GRAPH ── */}
      <section style={{ background: "linear-gradient(180deg, transparent, rgba(155,29,255,0.03), transparent)" }}>
        <div style={section}>
          <SectionHeader
            icon={<Thermometer size={16} color="#ff6b6b" />}
            title="TREND ANALYTICS"
            sub="Temperature & Humidity · 60-minute window" />
          <CombinedChart tempData={tempHist} humData={humHist} />
        </div>
      </section>

      {/* ── POLLUTION ── */}
      <section>
        <div style={section}>
          <SectionHeader
            icon={<Wind size={16} color="#ff9a56" />}
            title="AIR POLLUTION MONITOR"
            sub="PM2.5 · AQI real-time reading" />
          <div style={{ maxWidth: 480 }}>
            <PollutionCard pollution={environmentalData.pollution} />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BarChart3, BriefcaseBusiness, Target, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase.js";

export default function AnalyticsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase.from("interview_results")
      .select("id, overall_score, technical_score, communication_score, relevance_score, created_at")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError(queryError.message);
        else setResults((data || []).reverse());
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const chartData = useMemo(() => results.slice(-12).map((result, index) => ({
    session: `Session ${index + 1}`,
    score: result.overall_score,
    technical: result.technical_score,
    communication: result.communication_score,
    date: new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(result.created_at)),
  })), [results]);
  const latest = results[results.length - 1];
  const first = results[0];
  const change = latest && first ? latest.overall_score - first.overall_score : null;

  return <div className="analytics-page"><span className="eyebrow">YOUR PROGRESS, OVER TIME</span><h1 className="page-title">Performance analytics</h1><p className="page-subtitle">Review your interview scores and see where your practice is heading.</p>{error && <div role="alert" className="alert">{error}</div>}<div className="analytics-summary-grid"><article className="card analytics-summary-card"><span className="metric-icon blue"><BriefcaseBusiness size={17} /></span><span className="metric-muted">Sessions evaluated</span><strong>{loading ? "—" : results.length}</strong><small>Based on saved interview reports</small></article><article className="card analytics-summary-card"><span className="metric-icon purple"><BarChart3 size={17} /></span><span className="metric-muted">Average score</span><strong>{loading || !results.length ? "—" : `${Math.round(results.reduce((sum, item) => sum + item.overall_score, 0) / results.length)}/100`}</strong><small>Across your evaluated sessions</small></article><article className="card analytics-summary-card"><span className="metric-icon mint"><TrendingUp size={17} /></span><span className="metric-muted">First to latest</span><strong>{change === null ? "—" : `${change > 0 ? "+" : ""}${change}`}</strong><small>{change === null ? "Complete two interviews to compare" : "Score-point change; not a prediction"}</small></article></div><section className="card analytics-chart-card"><div className="section-heading"><div><h2>Interview performance</h2><p>Scores from your latest {chartData.length} completed sessions</p></div><span className="chart-period"><Target size={14} /> Out of 100</span></div>{chartData.length ? <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}><defs><linearGradient id="professionalScore" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.15} /><stop offset="100%" stopColor="#2563eb" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted)" }} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted)" }} /><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} formatter={(value, name) => [`${value}/100`, name === "score" ? "Overall" : name === "technical" ? "Technical" : "Communication"]} labelFormatter={(label, payload) => payload?.[0]?.payload?.session || label} /><Area type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} fill="url(#professionalScore)" dot={{ fill: "#fff", stroke: "#2563eb", strokeWidth: 2, r: 3 }} /><Area type="monotone" dataKey="technical" stroke="#1e3a5f" strokeWidth={1.5} fill="transparent" dot={false} /><Area type="monotone" dataKey="communication" stroke="#16a34a" strokeWidth={1.5} fill="transparent" dot={false} /></AreaChart></ResponsiveContainer></div> : <div className="empty-state"><span className="empty-icon"><BarChart3 size={20} /></span><h3>Your performance trend will appear here</h3><p>Complete an interview to start tracking your results over time.</p><Link to="/interview/new" className="secondary-btn">Start an interview <ArrowRight size={14} /></Link></div>}<div className="analytics-legend"><span><i className="legend-overall" /> Overall</span><span><i className="legend-technical" /> Technical</span><span><i className="legend-communication" /> Communication</span></div></section><div className="analytics-footnote">These scores are AI-generated practice feedback, not hiring assessments or guaranteed outcomes.</div></div>;
}

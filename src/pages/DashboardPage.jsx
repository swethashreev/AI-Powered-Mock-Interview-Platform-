import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, BarChart3, BriefcaseBusiness, CalendarDays, CheckCircle2, Clock3, Mic2, Target, TrendingUp, Trophy } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDate } from "../lib/format.js";

export default function DashboardPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [results, setResults] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [dailyQuestion, setDailyQuestion] = useState(null);
  const [startingChallenge, setStartingChallenge] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase || !user) { setLoading(false); return; }
      const [interviewResponse, resultResponse, completedResponse, questionResponse] = await Promise.all([
        supabase.from("interviews").select("id, job_role, interview_type, status, created_at, duration_minutes").order("created_at", { ascending: false }).limit(8),
        supabase.from("interview_results").select("id, interview_id, overall_score, technical_score, communication_score, relevance_score, suggested_topics, improvement_areas, created_at").order("created_at", { ascending: false }).limit(50),
        supabase.from("interviews").select("id, created_at", { count: "exact" }).eq("status", "completed").order("created_at", { ascending: false }).limit(365),
        supabase.from("interview_questions").select("id, job_role, question_text, question_type").is("interview_id", null).is("created_by", null).order("id"),
      ]);
      if (!active) return;
      if (interviewResponse.error || resultResponse.error || completedResponse.error || questionResponse.error) setError(interviewResponse.error?.message || resultResponse.error?.message || completedResponse.error?.message || questionResponse.error?.message);
      setInterviews(interviewResponse.data || []);
      setResults(resultResponse.data || []);
      setCompletedCount(completedResponse.count || 0);
      const activeDays = new Set((completedResponse.data || []).map((item) => new Date(item.created_at).toDateString()));
      const currentDay = new Date();
      if (!activeDays.has(currentDay.toDateString())) currentDay.setDate(currentDay.getDate() - 1);
      let streak = 0;
      while (activeDays.has(currentDay.toDateString())) {
        streak += 1;
        currentDay.setDate(currentDay.getDate() - 1);
      }
      setStreakDays(streak);
      const curatedQuestions = questionResponse.data || [];
      if (curatedQuestions.length) {
        const start = new Date(new Date().getFullYear(), 0, 0);
        const dayOfYear = Math.floor((Date.now() - start.getTime()) / 86400000);
        setDailyQuestion(curatedQuestions[dayOfYear % curatedQuestions.length]);
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [user]);

  const navigate = useNavigate();
  async function startDailyChallenge() {
    if (!dailyQuestion || !supabase) return;
    setStartingChallenge(true);
    setError("");
    const { data: session, error: sessionError } = await supabase.from("interviews").insert({
      job_role: dailyQuestion.job_role || "Software Developer",
      experience_level: "Beginner",
      interview_type: "Daily challenge",
      difficulty: "Easy",
      question_count: 1,
      duration_minutes: 15,
      language: "English",
      status: "in_progress",
    }).select("id").single();
    if (sessionError) {
      setError(sessionError.message);
      setStartingChallenge(false);
      return;
    }
    const { error: questionError } = await supabase.from("interview_questions").insert({
      interview_id: session.id,
      job_role: dailyQuestion.job_role,
      question_text: dailyQuestion.question_text,
      question_type: dailyQuestion.question_type,
      sort_order: 0,
    });
    if (questionError) {
      const { error: cleanupError } = await supabase.from("interviews").delete().eq("id", session.id);
      setError(cleanupError ? `${questionError.message} Session cleanup failed: ${cleanupError.message}` : questionError.message);
      setStartingChallenge(false);
      return;
    }
    navigate(`/interview/${session.id}`);
  }

  const avg = useMemo(() => results.length ? Math.round(results.reduce((sum, item) => sum + item.overall_score, 0) / results.length) : null, [results]);
  const skillAverages = useMemo(() => ({
    technical: results.length ? Math.round(results.reduce((sum, item) => sum + (item.technical_score || 0), 0) / results.length) : null,
    communication: results.length ? Math.round(results.reduce((sum, item) => sum + (item.communication_score || 0), 0) / results.length) : null,
  }), [results]);
  const chartData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(now);
      day.setDate(now.getDate() - 6 + index);
      const scores = results.filter((result) => new Date(result.created_at).toDateString() === day.toDateString());
      return { day: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(day), score: scores.length ? Math.round(scores.reduce((sum, item) => sum + item.overall_score, 0) / scores.length) : null };
    });
  }, [results]);
  const displayName = user?.user_metadata?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const mostRecent = results.slice(0, 1)[0];

  return (
    <div className="dashboard-page">
      <section className="welcome-row"><div><span className="eyebrow">YOUR PREPARATION, AT A GLANCE</span><h1 className="page-title">Good to see you, {displayName}</h1><p className="page-subtitle">A little practice today can make a big difference tomorrow.</p></div><Link to="/interview/new" className="primary-btn"><BriefcaseBusiness size={15} /> Start new interview</Link></section>
      {error && <div role="alert" className="alert">{error}</div>}
      <section className="metric-grid">
        <article className="metric-card card"><div className="metric-top"><span>Interviews completed</span><span className="metric-icon purple"><BriefcaseBusiness size={17} /></span></div><strong>{loading ? "—" : completedCount}</strong><div className="metric-foot"><span className="metric-muted">{completedCount ? "Completed practice sessions" : "Your first practice is waiting"}</span></div></article>
        <article className="metric-card card"><div className="metric-top"><span>Average score</span><span className="metric-icon blue"><TrendingUp size={17} /></span></div><strong>{loading || avg === null ? "—" : `${avg}`}<small>{avg !== null && <em>/100</em>}</small></strong><div className="metric-foot"><span className="metric-muted">{avg !== null ? "Across completed interviews" : "Scores appear after your first session"}</span></div></article>
        <article className="metric-card card"><div className="metric-top"><span>Technical knowledge</span><span className="metric-icon mint"><Target size={17} /></span></div><strong>{loading || skillAverages.technical === null ? "—" : `${skillAverages.technical}`}<small>{skillAverages.technical !== null && <em>/100</em>}</small></strong><div className="metric-foot"><div className="mini-track"><i style={{ width: `${skillAverages.technical || 0}%` }} /></div><span className="metric-muted">{skillAverages.technical !== null ? "Based on your evaluations" : "No data yet"}</span></div></article>
        <article className="metric-card card"><div className="metric-top"><span>Communication</span><span className="metric-icon peach"><Mic2 size={17} /></span></div><strong>{loading || skillAverages.communication === null ? "—" : `${skillAverages.communication}`}<small>{skillAverages.communication !== null && <em>/100</em>}</small></strong><div className="metric-foot"><div className="mini-track"><i style={{ width: `${skillAverages.communication || 0}%` }} /></div><span className="metric-muted">{skillAverages.communication !== null ? "Based on your evaluations" : "No data yet"}</span></div></article>
      </section>
      <section className="dashboard-main-grid">
        <article className="card chart-card"><div className="section-heading"><div><h2>Your progress</h2><p>Interview scores from the last 7 days</p></div><span className="chart-period"><CalendarDays size={14} /> This week</span></div>{results.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}><defs><linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7764ef" stopOpacity={0.22} /><stop offset="100%" stopColor="#7764ef" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="var(--border)" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted)" }} /><YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted)" }} /><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 9, fontSize: 11 }} formatter={(value) => [`${value}/100`, "Score"]} /><Area connectNulls type="monotone" dataKey="score" stroke="#6e5be7" strokeWidth={2.5} fill="url(#scoreFill)" dot={{ fill: "#fff", stroke: "#6e5be7", strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} /></AreaChart></ResponsiveContainer></div> : <div className="chart-empty"><span className="chart-empty-icon"><BarChart3 size={22} /></span><strong>Your progress, over time</strong><p>Complete an interview and your real results will appear here.</p><Link to="/interview/new" className="text-link">Start your first interview <ArrowRight size={13} /></Link></div>}</article>
        <article className="card focus-card"><div className="section-heading"><div><h2>Recommended topics</h2><p>Based on your latest feedback</p></div><span className="focus-spark"><Target size={16} /></span></div>{mostRecent ? <div className="focus-content"><div className="focus-badge"><TrendingUp size={15} /> Your next learning focus</div><h3>{mostRecent.suggested_topics?.[0] || mostRecent.improvement_areas?.[0] || "Add detail to your examples"}</h3><p>{mostRecent.improvement_areas?.[0] || "Practice describing the situation, your approach, and the outcome to make your answers more specific."}</p><Link to="/roadmap" className="text-link">View your learning roadmap <ArrowRight size={13} /></Link><div className="focus-art"><div className="focus-orbit"><Target size={25} /></div></div></div> : <div className="focus-content"><div className="focus-badge"><Target size={15} /> A good first goal</div><h3>Practice one interview this week</h3><p>Choose a role you’re aiming for and see which questions feel easy—and which deserve another try.</p><Link to="/interview/new" className="text-link">Set up your first session <ArrowRight size={13} /></Link><div className="focus-art"><div className="focus-orbit"><Target size={25} /></div></div></div>}</article>
      </section>
      <section className="card daily-challenge-card"><div className="daily-challenge-icon"><Target size={18} /></div><div className="daily-challenge-copy"><span className="eyebrow">DAILY CHALLENGE · {new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric" }).format(new Date())}</span><h2>{dailyQuestion ? dailyQuestion.question_text : "Your next quick practice is waiting."}</h2><p>{dailyQuestion ? `${dailyQuestion.job_role} · ${dailyQuestion.question_type} · One question, personalized feedback.` : "A question will appear here when the curated question bank is available."}</p></div><button className="primary-btn" onClick={startDailyChallenge} disabled={!dailyQuestion || startingChallenge}>{startingChallenge ? <><span className="spinner spinner-light" /> Starting…</> : <>Take the challenge <ArrowRight size={14} /></>}</button></section>
      <section className="lower-grid">
        <article className="card history-card" id="history"><div className="section-heading"><div><h2>Recent interviews</h2><p>Your latest practice sessions</p></div><Link to="/interview/new" className="text-link">New interview <ArrowUpRight size={13} /></Link></div>{loading ? <div className="table-loading"><span className="spinner" /></div> : interviews.length ? <div className="history-list">{interviews.map((interview) => { const result = results.find((item) => item.interview_id === interview.id); return <div className="history-item" key={interview.id}><div className={`history-type-icon ${interview.interview_type === "technical" ? "purple" : "blue"}`}><BriefcaseBusiness size={16} /></div><div className="history-info"><strong>{interview.job_role}</strong><span>{interview.interview_type} · {formatDate(interview.created_at)}</span></div><div className="history-status">{result ? <><strong>{result.overall_score}</strong><span>Score</span></> : <span className="status-pill">{interview.status}</span>}</div><Link to={result ? `/results/${interview.id}` : `/interview/${interview.id}`} className="icon-btn" aria-label="Open interview"><ArrowRight size={16} /></Link></div>})}</div> : <div className="empty-state"><span className="empty-icon"><BriefcaseBusiness size={20} /></span><h3>Your practice starts here</h3><p>Your interview history will show up after your first session.</p><Link to="/interview/new" className="secondary-btn">Set up an interview <ArrowRight size={14} /></Link></div>}</article>
        <article className="card goals-card" id="practice"><div className="section-heading"><div><h2>Practice goals</h2><p>Keep your momentum going</p></div><span className="goal-icon"><Trophy size={17} /></span></div><div className="streak-summary"><span className="streak-symbol">✦</span><div><strong>{streakDays} day{streakDays === 1 ? "" : "s"}</strong><span>Current practice streak</span></div><span className="streak-total">{completedCount} completed</span></div><div className="goal-row"><span className="goal-check">{completedCount > 0 ? <CheckCircle2 size={16} /> : <Clock3 size={16} />}</span><div><strong>Complete an interview</strong><span>{completedCount ? "First session complete — great start" : "Your first session is one click away"}</span></div></div><div className="goal-row"><span className="goal-check"><Clock3 size={16} /></span><div><strong>Reflect on your feedback</strong><span>Review one strength and one area to improve</span></div></div><div className="achievement-row"><span>Milestones</span>{[{ title: "First practice", threshold: 1 }, { title: "5 interviews", threshold: 5 }, { title: "10 interviews", threshold: 10 }].map((badge) => <span className={`achievement-badge ${completedCount >= badge.threshold ? "earned" : ""}`} key={badge.title} title={badge.title}><Trophy size={13} /><span>{badge.title}</span></span>)}</div><Link to="/interview/new" className="goal-action">Keep building your skills <ArrowRight size={14} /></Link></article>
      </section>
    </div>
  );
}


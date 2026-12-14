import { useEffect, useState } from "react";
import { Activity, ArrowRight, BarChart3, Brain, UsersRound } from "lucide-react";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDate } from "../lib/format.js";

export default function AdminPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [stats, setStats] = useState({ users: 0, interviews: 0, recent: [], popular: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (!active) return;
      if (profileError) { setError(profileError.message); setLoading(false); return; }
      if (profile?.role !== "admin") { setIsAdmin(false); setLoading(false); return; }
      setIsAdmin(true);
      const [profiles, interviews, recent, activeProfiles] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("interviews").select("id, interview_type, status, created_at, job_role", { count: "exact" }).order("created_at", { ascending: false }).limit(50),
        supabase.from("profiles").select("id, display_name, email, last_active_at").order("last_active_at", { ascending: false }).limit(6),
        supabase.from("profiles").select("id", { count: "exact", head: true }).gte("last_active_at", new Date(Date.now() - 7 * 86400000).toISOString()),
      ]);
      if (!active) return;
      if (profiles.error || interviews.error || recent.error || activeProfiles.error) setError(profiles.error?.message || interviews.error?.message || recent.error?.message || activeProfiles.error?.message);
      const countByType = (interviews.data || []).reduce((map, item) => { map[item.interview_type] = (map[item.interview_type] || 0) + 1; return map; }, {});
      setStats({
        users: profiles.count || 0,
        interviews: interviews.count || 0,
        recent: recent.data || [],
        active: activeProfiles.count || 0,
        popular: Object.entries(countByType).sort((a, b) => b[1] - a[1]).slice(0, 4),
      });
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [user.id]);

  if (loading) return <div className="page-loading"><span className="spinner" />Loading admin workspace…</div>;
  if (!isAdmin) return <div className="empty-page"><div className="empty-state card"><span className="empty-icon"><UsersRound size={20} /></span><h3>Admin access only</h3><p>This area is only available to platform administrators.</p></div></div>;

  return <div className="admin-page"><span className="eyebrow">PLATFORM OVERVIEW</span><h1 className="page-title">Admin dashboard</h1><p className="page-subtitle">A high-level view of platform usage and learner activity.</p>{error && <div role="alert" className="alert">{error}</div>}<div className="metric-grid admin-metrics"><article className="metric-card card"><div className="metric-top"><span>Registered users</span><span className="metric-icon purple"><UsersRound size={17} /></span></div><strong>{stats.users}</strong><div className="metric-foot"><span className="metric-muted">Total accounts</span></div></article><article className="metric-card card"><div className="metric-top"><span>Interviews conducted</span><span className="metric-icon blue"><Brain size={17} /></span></div><strong>{stats.interviews}</strong><div className="metric-foot"><span className="metric-muted">All session statuses</span></div></article><article className="metric-card card"><div className="metric-top"><span>Recently active</span><span className="metric-icon mint"><Activity size={17} /></span></div><strong>{stats.active || 0}</strong><div className="metric-foot"><span className="metric-muted">Active in the last 7 days</span></div></article><article className="metric-card card"><div className="metric-top"><span>Categories used</span><span className="metric-icon peach"><BarChart3 size={17} /></span></div><strong>{stats.popular.length}</strong><div className="metric-foot"><span className="metric-muted">In latest 50 sessions</span></div></article></div><div className="admin-grid"><section className="card admin-table"><div className="section-heading"><div><h2>Recent learner activity</h2><p>Latest account activity</p></div></div>{stats.recent.length ? stats.recent.map((profile) => <div className="admin-user" key={profile.id}><span className="avatar">{(profile.display_name || profile.email || "U").slice(0, 2).toUpperCase()}</span><div><strong>{profile.display_name || "InterviewIQ learner"}</strong><span>{profile.email || "Private account"}</span></div><span className="admin-time">{profile.last_active_at ? formatDate(profile.last_active_at) : "No activity yet"}</span></div>) : <div className="empty-state"><p>No registered users yet.</p></div>}</section><section className="card admin-categories"><div className="section-heading"><div><h2>Popular categories</h2><p>Latest 50 interview sessions</p></div></div>{stats.popular.length ? stats.popular.map(([category, count]) => <div className="category-row" key={category}><span>{category}</span><div className="mini-track"><i style={{ width: `${Math.min(100, Math.round(count / Math.max(1, stats.popular[0][1]) * 100))}%` }} /></div><strong>{count}</strong></div>) : <div className="empty-state"><p>Category data will appear as interviews are created.</p></div>}</section></div><QuestionBankManager /></div>;
}

function QuestionBankManager() {
  const [questions, setQuestions] = useState([]);
  const [role, setRole] = useState("Software Developer");
  const [type, setType] = useState("Technical");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadQuestions() {
    const { data, error: loadError } = await supabase.from("interview_questions").select("id, job_role, question_type, question_text").is("interview_id", null).is("created_by", null).order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else setQuestions(data || []);
  }

  useEffect(() => { loadQuestions(); }, []);

  async function addQuestion(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error: insertError } = await supabase.from("interview_questions").insert({ job_role: role, question_type: type.toLowerCase(), question_text: text.trim() });
    if (insertError) setError(insertError.message);
    else { setText(""); await loadQuestions(); }
    setBusy(false);
  }

  async function removeQuestion(id) {
    if (!window.confirm("Remove this curated question from the bank?")) return;
    const { error: deleteError } = await supabase.from("interview_questions").delete().eq("id", id).is("interview_id", null);
    if (deleteError) setError(deleteError.message);
    else setQuestions((items) => items.filter((item) => item.id !== id));
  }

  return <section className="card question-manager"><div className="section-heading"><div><h2>Manage question bank</h2><p>Add or remove curated practice prompts.</p></div></div>{error && <div role="alert" className="alert">{error}</div>}<form className="question-manager-form" onSubmit={addQuestion}><label className="form-field">Role<select value={role} onChange={(event) => setRole(event.target.value)}>{["Software Developer", "Frontend Developer", "Backend Developer", "Web Developer", "Java Developer", "Python Developer", "Data Analyst", "Data Scientist", "Cybersecurity Analyst", "Product Manager", "UX/UI Designer", "DevOps Engineer"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="form-field">Category<select value={type} onChange={(event) => setType(event.target.value)}>{["Technical", "HR", "Behavioral", "Coding", "Mixed"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="form-field question-manager-text">Question<input value={text} onChange={(event) => setText(event.target.value)} placeholder="Write a curated practice question…" maxLength={1200} required /></label><button className="primary-btn" type="submit" disabled={busy}>{busy ? "Adding…" : "Add question"}</button></form>{questions.length ? <div className="manager-list">{questions.map((question) => <div key={question.id}><span className="manager-tag">{question.job_role} · {question.question_type}</span><p>{question.question_text}</p><button className="remove-question" onClick={() => removeQuestion(question.id)} aria-label="Remove question">Remove</button></div>)}</div> : <div className="empty-state"><p>No curated questions yet. Add the first one above.</p></div>}</section>;
}

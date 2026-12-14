import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, CheckCircle2, Circle, Compass, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase.js";

export default function RoadmapPage() {
  const [result, setResult] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from("interview_results").select("suggested_topics, improvement_areas, improvement_plan").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("interviews").select("id").eq("status", "completed").order("created_at", { ascending: false }).limit(1),
    ]).then(([latest, completed]) => {
      if (!active) return;
      if (latest.error || completed.error) setError(latest.error?.message || completed.error?.message);
      else {
        setResult(latest.data);
        setInterviews(completed.data || []);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const steps = useMemo(() => {
    if (result?.improvement_plan?.length) return result.improvement_plan;
    return [
      "Choose one target role and complete a practice interview.",
      "Review your feedback and note one strength and one area to develop.",
      "Practice a second interview focused on the skill you chose.",
    ];
  }, [result]);
  const topics = result?.suggested_topics?.length ? result.suggested_topics : result?.improvement_areas || [];

  return <div className="roadmap-page"><span className="eyebrow">A PRACTICAL PLAN FOR YOUR NEXT STEP</span><h1 className="page-title">Learning roadmap</h1><p className="page-subtitle">A focused way to turn interview practice into steady skill development.</p>{error && <div role="alert" className="alert">{error}</div>}{loading ? <div className="page-loading"><span className="spinner" />Building your roadmap…</div> : <><section className="roadmap-intro card"><span className="roadmap-intro-icon"><Compass size={21} /></span><div><h2>{result ? "Your plan reflects your latest interview." : "Start with a clear, manageable goal."}</h2><p>{result ? "Suggestions below are based on the feedback saved from your most recent session." : "Your personal recommendations will become more specific after your first evaluated practice session."}</p></div><Link to="/interview/new" className="primary-btn">Practice now <ArrowRight size={14} /></Link></section><div className="roadmap-grid"><section className="card roadmap-card"><div className="section-heading"><div><h2>Recommended actions</h2><p>Work through these at your own pace</p></div><Target size={17} className="roadmap-icon-blue" /></div><div className="roadmap-steps">{steps.map((step, index) => <div className="roadmap-step" key={`${index}-${step}`}><span className="roadmap-step-icon">{interviews.length && index === 0 ? <CheckCircle2 size={17} /> : <Circle size={17} />}</span><div><span className="roadmap-step-label">STEP {String(index + 1).padStart(2, "0")}</span><p>{step}</p></div></div>)}</div></section><section className="card roadmap-card"><div className="section-heading"><div><h2>Suggested topics</h2><p>Areas worth exploring next</p></div><BookOpenCheck size={17} className="roadmap-icon-blue" /></div>{topics.length ? <div className="roadmap-topics">{topics.map((topic) => <div key={topic}><span><BookOpenCheck size={14} /></span><p>{topic}</p></div>)}</div> : <div className="roadmap-empty"><p>Complete an interview to receive role-relevant topic suggestions.</p><Link to="/interview/new" className="text-link">Start a practice session <ArrowRight size={13} /></Link></div>}<Link to="/questions" className="roadmap-bank-link">Browse question bank <ArrowRight size={13} /></Link></section></div></>}</div>;
}

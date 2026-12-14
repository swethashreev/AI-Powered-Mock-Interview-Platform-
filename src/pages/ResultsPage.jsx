import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Download, Lightbulb, Sparkles, Target, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import { supabase } from "../lib/supabase.js";
import { formatDate } from "../lib/format.js";

const scoreColor = (score) => score >= 80 ? "#34a981" : score >= 60 ? "#edaa4b" : "#df7276";
const scoreDimensions = [
  ["Technical", "technical_score"],
  ["Communication", "communication_score"],
  ["Relevance", "relevance_score"],
  ["Completeness", "completeness_score"],
  ["Problem-solving", "problem_solving_score"],
  ["Answer structure", "structure_score"],
];

export default function ResultsPage() {
  const { id } = useParams();
  const [interview, setInterview] = useState(null);
  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [interviewQuery, resultQuery, answerQuery, questionQuery] = await Promise.all([
        supabase.from("interviews").select("*").eq("id", id).single(),
        supabase.from("interview_results").select("*").eq("interview_id", id).single(),
        supabase.from("user_answers").select("id, question_id, answer_text, evaluation, created_at").eq("interview_id", id).order("created_at"),
        supabase.from("interview_questions").select("id, question_text, sort_order, is_follow_up").eq("interview_id", id).order("sort_order"),
      ]);
      if (!active) return;
      if (interviewQuery.error || resultQuery.error || answerQuery.error || questionQuery.error) {
        setError(interviewQuery.error?.message || resultQuery.error?.message || answerQuery.error?.message || questionQuery.error?.message);
      } else {
        setInterview(interviewQuery.data);
        setResult(resultQuery.data);
        setAnswers(answerQuery.data || []);
        setQuestions(questionQuery.data || []);
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [id]);

  const scoreBars = useMemo(() => result
    ? scoreDimensions.map(([name, key]) => ({ name, score: result[key] || 0 }))
    : [], [result]);
  async function downloadPdf() {
    if (!interview || !result) return;
    const pdf = new jsPDF();
    let y = 18;
    const addLine = (text, size = 11, bold = false) => {
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      const lines = pdf.splitTextToSize(String(text), 176);
      if (y + lines.length * (size * 0.45) > 280) { pdf.addPage(); y = 18; }
      pdf.text(lines, 17, y);
      y += lines.length * (size * 0.45) + 4;
    };
    addLine("InterviewIQ — Interview Report", 18, true);
    addLine(`${interview.job_role} · ${interview.interview_type} · ${formatDate(interview.completed_at || interview.created_at)}`, 10);
    addLine(`Overall score: ${result.overall_score}/100`, 14, true);
    addLine(`Technical: ${result.technical_score}/100   Communication: ${result.communication_score}/100   Relevance: ${result.relevance_score}/100`);
    addLine(`Completeness: ${result.completeness_score}/100   Problem-solving: ${result.problem_solving_score}/100   Answer structure: ${result.structure_score}/100`);
    addLine("Answer structure reflects clarity and organization only; it is not an emotion or voice-based confidence measurement.");
    y += 3;
    addLine("Strengths", 13, true);
    (result.strengths || []).forEach((item) => addLine(`• ${item}`));
    addLine("Areas to improve", 13, true);
    (result.improvement_areas || []).forEach((item) => addLine(`• ${item}`));
    addLine("Suggested topics", 13, true);
    (result.suggested_topics || []).forEach((item) => addLine(`• ${item}`));
    addLine("Personalized improvement plan", 13, true);
    (result.improvement_plan || []).forEach((item, index) => addLine(`${index + 1}. ${item}`));
    addLine("Question-by-question feedback", 13, true);
    answers.forEach((item, index) => {
      const prompt = questions.find((question) => question.id === item.question_id)?.question_text || `Question ${index + 1}`;
      addLine(`${index + 1}. ${prompt}`, 11, true);
      addLine(`Score: ${item.evaluation?.score ?? "—"}/100 · ${item.evaluation?.feedback || ""}`);
    });
    const blob = pdf.output("blob");
    const fileName = `InterviewIQ-report-${interview.job_role.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf`;
    pdf.save(fileName);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error(authError?.message || "Sign in again to store this report.");
      const storagePath = `${authData.user.id}/${id}/report.pdf`;
      const { error: uploadError } = await supabase.storage.from("interview-reports").upload(storagePath, blob, {
        contentType: "application/pdf",
        upsert: true,
      });
      if (uploadError) throw uploadError;
      const { error: updateError } = await supabase.from("interview_results")
        .update({ report_storage_path: storagePath }).eq("interview_id", id);
      if (updateError) throw updateError;
    } catch (saveError) {
      setError(`The report was downloaded, but could not be saved to private storage: ${saveError.message}`);
    }
  }

  if (loading) return <div className="page-loading"><span className="spinner" />Building your report…</div>;
  if (error || !result) return <div className="empty-page">{error && <div role="alert" className="alert">{error}</div>}<div className="empty-state card"><span className="empty-icon"><Sparkles size={20} /></span><h3>Your report isn’t available yet</h3><p>Finish an interview to get your personalized feedback and results.</p><Link to="/dashboard" className="secondary-btn">Back to overview</Link></div></div>;

  return (
    <div className="results-page">
      <div className="results-top"><Link to="/dashboard" className="back-link"><ArrowLeft size={15} /> Overview</Link><button className="secondary-btn" onClick={downloadPdf}><Download size={15} /> Download PDF</button></div>
      {error && <div role="alert" className="alert">{error}</div>}
      <div className="results-heading"><span className="eyebrow">YOUR INTERVIEW REPORT · {formatDate(interview.completed_at || interview.created_at)}</span><h1 className="page-title">Look how far you’ve come.</h1><p className="page-subtitle">{interview.job_role} · {interview.interview_type} interview · {answers.length} answers evaluated</p></div>
      <section className="results-overview">
        <article className="card overall-score-card"><span className="score-orb" style={{ "--score": `${result.overall_score}%` }}><span>{result.overall_score}<small>/100</small></span></span><div><span className="score-label">OVERALL SCORE</span><h2>{result.overall_score >= 80 ? "Strong work." : result.overall_score >= 60 ? "A solid foundation." : "A good place to grow."}</h2><p>Each answer is a chance to learn. Keep practicing what matters to you.</p></div></article>
        <article className="card scores-card"><div className="section-heading"><div><h2>Your skill breakdown</h2><p>Based on your submitted answers</p></div><TrendingUp size={17} className="skill-chart-icon" /></div><div className="skills-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={scoreBars} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}><CartesianGrid stroke="var(--border)" horizontal={false} /><XAxis type="number" domain={[0, 100]} hide /><YAxis type="category" dataKey="name" width={94} tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: "var(--muted)" }} /><Tooltip formatter={(value) => [`${value}/100`, "Score"]} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 9, fontSize: 11 }} /><Bar dataKey="score" radius={[0, 5, 5, 0]} barSize={11}>{scoreBars.map((entry) => <Cell key={entry.name} fill={scoreColor(entry.score)} />)}</Bar></BarChart></ResponsiveContainer></div>{scoreBars.map((item) => <div className="score-line" key={item.name}><span>{item.name}</span><div className="mini-track"><i style={{ width: `${item.score}%`, background: scoreColor(item.score) }} /></div><strong>{item.score}</strong></div>)}<p className="score-disclaimer">Answer structure reflects clarity and organization only—not emotion or voice-based confidence.</p></article>
      </section>
      <section className="results-insights-grid">
        <article className="card insight-card"><div className="insight-title"><span className="insight-icon green"><CheckCircle2 size={17} /></span><div><h2>What went well</h2><p>Strengths to keep building on</p></div></div>{result.strengths?.length ? <ul>{result.strengths.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p className="muted-copy">Your answers are the start of your progress.</p>}</article>
        <article className="card insight-card"><div className="insight-title"><span className="insight-icon amber"><Target size={17} /></span><div><h2>Room to grow</h2><p>Small changes, meaningful impact</p></div></div>{result.improvement_areas?.length ? <ul>{result.improvement_areas.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p className="muted-copy">Keep practicing to uncover your next growth area.</p>}</article>
      </section>
      <section className="card question-results"><div className="section-heading"><div><h2>Answer-by-answer</h2><p>A closer look at each response</p></div><span className="question-count">{answers.length} evaluated</span></div>{answers.map((item, index) => { const question = questions.find((entry) => entry.id === item.question_id); return <details className="answer-review" key={item.id}><summary><span className="review-number">{String(index + 1).padStart(2, "0")}</span><span className="review-question">{question?.question_text || `Question ${index + 1}`}</span><span className="review-score" style={{ color: scoreColor(item.evaluation?.score || 0) }}>{item.evaluation?.score ?? "—"}<small>/100</small></span><span className="review-chevron"><ArrowRight size={14} /></span></summary><div className="answer-review-body"><div><span className="review-label">YOUR ANSWER</span><p>{item.answer_text}</p></div><div className="review-feedback"><span className="review-label">AI FEEDBACK</span><p>{item.evaluation?.feedback || "No written feedback available."}</p>{Array.isArray(item.evaluation?.improvement_areas) && item.evaluation.improvement_areas.length > 0 && <p><strong>Try next:</strong> {item.evaluation.improvement_areas.join(" ")}</p>}</div><div className="evaluation-dimensions">{scoreDimensions.map(([label, key]) => <div key={key}><span>{label}</span><strong>{item.evaluation?.[key] ?? "—"}</strong></div>)}</div></div></details>; })}</section>
      <section className="card plan-card"><div className="plan-art"><span><Lightbulb size={22} /></span></div><div className="plan-content"><span className="eyebrow">YOUR NEXT STEP</span><h2>A small plan for your next practice.</h2><p>These suggestions are based on your interview responses.</p><div className="plan-list">{(result.improvement_plan || []).map((item, index) => <div key={`${index}-${item}`}><span>{String(index + 1).padStart(2, "0")}</span><p>{item}</p></div>)}</div><div className="topic-chips">{(result.suggested_topics || []).map((item) => <span key={item}>{item}</span>)}</div><Link to="/interview/new" className="primary-btn">Practice again <ArrowRight size={15} /></Link></div></section>
    </div>
  );
}

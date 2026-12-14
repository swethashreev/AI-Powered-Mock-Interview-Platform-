import { useState } from "react";
import { ArrowRight, CheckCircle2, FileText, Lightbulb, Sparkles, Target, UploadCloud } from "lucide-react";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function ResumeAnalyzerPage() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [role, setRole] = useState("Software Developer");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  async function analyze(event) {
    event.preventDefault();
    setError("");
    setReport(null);
    if (!file || !consent) {
      setError("Choose a PDF resume and confirm consent before continuing.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf") || file.size > 4 * 1024 * 1024) {
      setError("Please choose a PDF under 4 MB.");
      return;
    }
    setLoading(true);
    let storagePath = null;
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180);
      storagePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("resumes").upload(storagePath, file, {
        contentType: "application/pdf",
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { data, error: aiError } = await supabase.functions.invoke("resume-analyzer", {
        body: { storage_path: storagePath, file_name: file.name, job_role: role, consent },
      });
      if (aiError) throw aiError;
      setReport(data);
    } catch (requestError) {
      let message = requestError.message || "Resume analysis could not be completed. Please try again.";
      if (storagePath) {
        const { error: cleanupError } = await supabase.storage.from("resumes").remove([storagePath]);
        if (cleanupError) message += ` The uploaded resume could not be removed: ${cleanupError.message}`;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return <div className="resume-page"><span className="eyebrow">A CLEARER VIEW OF YOUR EXPERIENCE</span><h1 className="page-title">Resume analyzer</h1><p className="page-subtitle">Get role-specific suggestions to make your experience easier to understand and talk about.</p><div className="resume-layout"><form className="card resume-form" onSubmit={analyze}><div className="setup-card-heading"><span className="setup-icon"><FileText size={18} /></span><div><h2>Review your resume</h2><p>We’ll offer suggestions—not hiring predictions.</p></div></div><label className="form-field">Target role<select value={role} onChange={(event) => setRole(event.target.value)}>{["Software Developer", "Frontend Developer", "Backend Developer", "Web Developer", "Java Developer", "Python Developer", "Data Analyst", "Data Scientist", "Cybersecurity Analyst", "Product Manager", "UX/UI Designer", "DevOps Engineer"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="resume-drop" htmlFor="resume-file"><UploadCloud size={23} /><strong>{file ? file.name : "Choose a PDF resume"}</strong><span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "PDF format · up to 4 MB"}</span><input id="resume-file" type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label><div className="consent-row resume-consent"><input id="analyzer-consent" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><label htmlFor="analyzer-consent">I consent to send this resume to our AI provider for analysis. Provider processing and retention terms apply; InterviewIQ does not make hiring decisions.</label></div>{error && <div role="alert" className="alert">{error}</div>}<button type="submit" className="primary-btn full-btn" disabled={loading}>{loading ? <><span className="spinner spinner-light" /> Analyzing resume…</> : <><Sparkles size={15} /> Analyze my resume <ArrowRight size={14} /></>}</button><p className="resume-privacy">Your document is sent only after you give consent. Remove personal contact details if you don’t want them processed.</p></form><aside className="resume-side"><div className="card resume-explainer"><span className="resume-explainer-icon"><Target size={17} /></span><h2>What you’ll get</h2><p>Practical feedback on role-relevant skills, clear strengths, and ways to describe your impact.</p><div><CheckCircle2 size={14} /> Specific suggestions—not a pass/fail score</div><div><CheckCircle2 size={14} /> Example interview prompts based on your experience</div></div></aside></div>{report && <section className="card resume-report" aria-live="polite"><div className="resume-report-heading"><span className="resume-explainer-icon"><Lightbulb size={18} /></span><div><span className="eyebrow">YOUR RESUME REVIEW</span><h2>Thoughtful ways to strengthen your story.</h2></div></div><p className="resume-summary">{report.summary}</p><div className="resume-report-grid"><ResumeList title="Relevant skills spotted" icon={<CheckCircle2 size={16} />} items={report.relevant_skills} /><ResumeList title="What already stands out" icon={<Sparkles size={16} />} items={report.strengths} /><ResumeList title="Ways to strengthen it" icon={<Target size={16} />} items={report.improvement_suggestions} /><ResumeList title="Questions to practice" icon={<FileText size={16} />} items={report.practice_questions} /></div><p className="resume-disclaimer">AI-generated suggestions can be incomplete. Review them carefully and keep your resume accurate to your experience.</p></section>}</div>;
}

function ResumeList({ title, icon, items }) {
  return <article className="resume-result-group"><div><span>{icon}</span><h3>{title}</h3></div>{items?.length ? <ul>{items.map((item, index) => <li key={`${title}-${index}`}>{item}</li>)}</ul> : <p>No suggestions available for this section.</p>}</article>;
}

import { useState } from "react";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, ChevronDown, Clock3, FileText, Info, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";

const roles = ["Software Developer", "Frontend Developer", "Backend Developer", "Web Developer", "Java Developer", "Python Developer", "Data Analyst", "Data Scientist", "Cybersecurity Analyst", "Product Manager", "UX/UI Designer", "DevOps Engineer", "Other"];
const types = ["Technical", "HR", "Behavioral", "Coding", "Mixed", "Resume-based", "Company-specific", "Internship", "Placement preparation"];
const defaults = { job_role: "Software Developer", experience_level: "Beginner", interview_type: "Technical", difficulty: "Medium", question_count: 5, duration_minutes: 15, language: "English" };

export default function InterviewSetupPage() {
  const [config, setConfig] = useState(defaults);
  const [company, setCompany] = useState("");
  const [resume, setResume] = useState(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const isResume = config.interview_type === "Resume-based";
  const isCompany = config.interview_type === "Company-specific";
  function update(key, value) { setConfig((current) => ({ ...current, [key]: value })); }

  async function startInterview(event) {
    event.preventDefault();
    setError("");
    if (isResume && (!resume || !consent)) {
      setError("Upload a PDF resume and confirm your consent before continuing.");
      return;
    }
    if (isCompany && !company.trim()) {
      setError("Enter a company name to tailor your practice.");
      return;
    }
    if (!supabase) {
      setError("Supabase isn't configured yet. Add the project URL and anon key to your .env file.");
      return;
    }
    setBusy(true);
    let uploadedResumePath = null;
    try {
      if (resume) {
        if (!resume.name.toLowerCase().endsWith(".pdf") || (resume.type && resume.type !== "application/pdf") || resume.size > 4 * 1024 * 1024) {
          throw new Error("Please choose a PDF under 4 MB.");
        }
        const safeName = resume.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180);
        uploadedResumePath = `${user.id}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("resumes").upload(uploadedResumePath, resume, {
          contentType: "application/pdf",
          upsert: false,
        });
        if (uploadError) throw uploadError;
      }
      const { data: generated, error: aiError } = await supabase.functions.invoke("generate-interview", {
        body: {
          config,
          company: company.trim() || undefined,
          resumePath: uploadedResumePath || undefined,
          resumeFileName: resume?.name,
          resumeConsent: consent,
        },
      });
      if (aiError) throw aiError;
      if (!generated?.interview_id || !Array.isArray(generated.questions) || generated.questions.length !== Number(config.question_count)) {
        throw new Error("The interview service returned an incomplete session.");
      }
      navigate(`/interview/${generated.interview_id}`);
    } catch (requestError) {
      let message = requestError.message || "Unable to start your interview. Check your connection and try again.";
      if (uploadedResumePath) {
        const { error: cleanupError } = await supabase.storage.from("resumes").remove([uploadedResumePath]);
        if (cleanupError) message += ` The uploaded resume could not be removed: ${cleanupError.message}`;
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="setup-page">
      <Link to="/dashboard" className="back-link"><ArrowLeft size={15} /> Back to overview</Link>
      <div className="setup-heading"><span className="eyebrow">YOUR NEXT PRACTICE SESSION</span><h1 className="page-title">Make this interview yours.</h1><p className="page-subtitle">Tell us what you’re preparing for. We’ll shape the questions around you.</p></div>
      {error && <div role="alert" className="alert">{error}</div>}
      <form className="setup-grid" onSubmit={startInterview}>
        <div className="card setup-form-card">
          <div className="setup-card-heading"><span className="setup-icon"><BriefcaseBusiness size={18} /></span><div><h2>Interview details</h2><p>Choose your focus and challenge level.</p></div></div>
          <div className="field-grid">
            <label className="form-field">Job role<select value={config.job_role} onChange={(event) => update("job_role", event.target.value)}>{roles.map((role) => <option key={role}>{role}</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            <label className="form-field">Experience level<select value={config.experience_level} onChange={(event) => update("experience_level", event.target.value)}>{["Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            <label className="form-field">Interview type<select value={config.interview_type} onChange={(event) => update("interview_type", event.target.value)}>{types.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            <label className="form-field">Difficulty<select value={config.difficulty} onChange={(event) => update("difficulty", event.target.value)}>{["Easy", "Medium", "Hard"].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            <label className="form-field">Number of questions<select value={config.question_count} onChange={(event) => update("question_count", Number(event.target.value))}>{[5, 10, 15, 20].map((item) => <option value={item} key={item}>{item} questions</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            <label className="form-field">Interview duration<select value={config.duration_minutes} onChange={(event) => update("duration_minutes", Number(event.target.value))}>{[15, 30, 45].map((item) => <option value={item} key={item}>{item} minutes</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            <label className="form-field">Preferred language<select value={config.language} onChange={(event) => update("language", event.target.value)}>{["English", "Spanish", "French", "German", "Hindi", "Portuguese", "Japanese"].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="select-chevron" size={15} /></label>
            {isCompany && <label className="form-field">Company name<input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="e.g. Acme Inc." required /></label>}
            {isResume && <div className="resume-field"><label htmlFor="resume-upload" className="form-field">Your resume (PDF)<input id="resume-upload" type="file" accept="application/pdf,.pdf" onChange={(event) => setResume(event.target.files?.[0] || null)} /></label><div className="consent-row"><input id="resume-consent" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><label htmlFor="resume-consent">I consent to send this resume to our AI provider to generate interview questions. The provider’s processing terms apply.</label></div><div className="inline-hint"><Info size={14} /> PDF only · 4 MB max. Your resume is stored privately with your account.</div></div>}
          </div>
          <div className="setup-note"><Info size={15} /><p>Your session is private to your account. Questions and feedback are generated for this practice—not shared with employers.</p></div>
          <button type="submit" className="primary-btn setup-submit" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Creating your session…</> : <><Sparkles size={16} /> Generate my interview <ArrowRight size={15} /></>}</button>
        </div>
        <aside className="setup-aside">
          <div className="card preview-card"><div className="preview-heading"><span className="preview-icon"><FileText size={17} /></span><div><h3>Your session</h3><span>Ready to customize</span></div></div><div className="preview-item"><span>Role</span><strong>{config.job_role}</strong></div><div className="preview-item"><span>Interview type</span><strong>{config.interview_type}</strong></div><div className="preview-item"><span>Experience</span><strong>{config.experience_level}</strong></div><div className="preview-item"><span>Time</span><strong><Clock3 size={13} /> {config.duration_minutes} min</strong></div><div className="preview-item"><span>Questions</span><strong>{config.question_count}</strong></div><div className="preview-item"><span>Difficulty</span><strong className="difficulty-label">{config.difficulty}</strong></div><div className="preview-foot"><Check size={14} /> Personalized for your goals</div></div>
          <div className="setup-tip"><span><Sparkles size={16} /></span><strong>Good to know</strong><p>You can pause your interview anytime and return when you're ready to continue.</p></div>
        </aside>
      </form>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Search } from "lucide-react";
import { supabase } from "../lib/supabase.js";
import { useAuth } from "../context/AuthContext.jsx";

const roles = ["All roles", "Software Developer", "Frontend Developer", "Backend Developer", "Web Developer", "Java Developer", "Python Developer", "Data Analyst", "Data Scientist", "Cybersecurity Analyst", "Product Manager", "UX/UI Designer", "DevOps Engineer"];
const types = ["All types", "Technical", "HR", "Behavioral", "Coding", "Mixed"];

export default function QuestionBankPage() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [bookmarks, setBookmarks] = useState(new Set());
  const [role, setRole] = useState("All roles");
  const [type, setType] = useState("All types");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [questionResult, bookmarkResult] = await Promise.all([
        supabase.from("interview_questions").select("id, job_role, question_text, question_type").is("interview_id", null).is("created_by", null).order("job_role"),
        supabase.from("bookmarked_questions").select("question_id"),
      ]);
      if (!active) return;
      if (questionResult.error || bookmarkResult.error) setError(questionResult.error?.message || bookmarkResult.error?.message);
      setQuestions(questionResult.data || []);
      setBookmarks(new Set((bookmarkResult.data || []).map((item) => item.question_id)));
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [user.id]);

  const visible = useMemo(() => questions.filter((question) => {
    return (role === "All roles" || question.job_role === role) &&
      (type === "All types" || question.question_type.toLowerCase() === type.toLowerCase()) &&
      (!search || question.question_text.toLowerCase().includes(search.toLowerCase()));
  }), [questions, role, type, search]);

  async function toggleBookmark(questionId) {
    setBusyId(questionId);
    setError("");
    const isSaved = bookmarks.has(questionId);
    const { error: saveError } = isSaved
      ? await supabase.from("bookmarked_questions").delete().eq("question_id", questionId).eq("user_id", user.id)
      : await supabase.from("bookmarked_questions").insert({ question_id: questionId });
    if (saveError) setError(saveError.message);
    else setBookmarks((current) => {
      const updated = new Set(current);
      if (isSaved) updated.delete(questionId);
      else updated.add(questionId);
      return updated;
    });
    setBusyId("");
  }

  return <div className="question-bank-page"><span className="eyebrow">YOUR PRACTICE LIBRARY</span><h1 className="page-title">Question bank</h1><p className="page-subtitle">Explore curated questions by role, and bookmark the ones you want to revisit.</p>{error && <div role="alert" className="alert">{error}</div>}<div className="question-filters"><label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions…" /></label><select value={role} onChange={(event) => setRole(event.target.value)}>{roles.map((item) => <option key={item}>{item}</option>)}</select><select value={type} onChange={(event) => setType(event.target.value)}>{types.map((item) => <option key={item}>{item}</option>)}</select></div><div className="bank-results-label">{loading ? "Loading library…" : `${visible.length} ${visible.length === 1 ? "question" : "questions"}`}</div>{loading ? <div className="page-loading"><span className="spinner" /></div> : visible.length ? <div className="question-bank-grid">{visible.map((question) => <article className="card bank-question-card" key={question.id}><div className="bank-question-meta"><span>{question.job_role || "General"}</span><span>{question.question_type}</span></div><p>{question.question_text}</p><button className={`bookmark-button ${bookmarks.has(question.id) ? "bookmarked" : ""}`} onClick={() => toggleBookmark(question.id)} disabled={busyId === question.id} aria-label={bookmarks.has(question.id) ? "Remove bookmark" : "Bookmark question"}>{bookmarks.has(question.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}{bookmarks.has(question.id) ? "Saved" : "Save for later"}</button></article>)}</div> : <div className="card empty-state bank-empty"><span className="empty-icon"><Search size={19} /></span><h3>{questions.length ? "No questions match those filters" : "Your library is ready to grow"}</h3><p>{questions.length ? "Try another role or search term." : "Curated questions will show up here once an administrator adds them."}</p></div>}</div>;
}

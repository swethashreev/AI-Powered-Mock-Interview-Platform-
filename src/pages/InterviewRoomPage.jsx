import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, Clock3, MessageSquare, Mic, MicOff, Pause, Play, RotateCcw, Send, Square, Volume2, VolumeX } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase.js";
import { formatDate } from "../lib/format.js";

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function InterviewRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [interview, setInterview] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answer, setAnswer] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const recognitionRef = useRef(null);
  const answerRef = useRef("");
  const answerStartedAtRef = useRef(Date.now());
  const autoFinalizeRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const [interviewResult, questionResult, answerResult] = await Promise.all([
        supabase.from("interviews").select("*").eq("id", id).single(),
        supabase.from("interview_questions").select("*").eq("interview_id", id).order("sort_order").order("is_follow_up"),
        supabase.from("user_answers").select("id, question_id, answer_text, evaluation, created_at").eq("interview_id", id).order("created_at"),
      ]);
      if (!active) return;
      if (interviewResult.error || questionResult.error || answerResult.error) {
        setError(interviewResult.error?.message || questionResult.error?.message || answerResult.error?.message || "Unable to load this interview.");
      } else {
        setInterview(interviewResult.data);
        setQuestions(questionResult.data || []);
        setAnswers(answerResult.data || []);
        const answeredIds = new Set((answerResult.data || []).map((item) => item.question_id));
        const nextIndex = (questionResult.data || []).findIndex((question) => !answeredIds.has(question.id));
        setCurrent(nextIndex < 0 ? (questionResult.data || []).length : nextIndex);
        setPaused(interviewResult.data.status === "paused");
        setSeconds(Math.max(0, Math.floor((Date.now() - new Date(interviewResult.data.created_at).getTime()) / 1000)));
      }
      setLoading(false);
    }
    load();
    return () => { active = false; recognitionRef.current?.stop(); window.speechSynthesis?.cancel(); };
  }, [id]);

  useEffect(() => {
    if (loading || paused || busy || interview?.status === "completed") return undefined;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [loading, paused, busy, interview?.status]);

  const question = questions[current];
  const formatTime = (total) => `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

  useEffect(() => {
    answerStartedAtRef.current = Date.now();
  }, [question?.id]);

  const finalize = useCallback(async (finalAnswers) => {
    if (!finalAnswers.length) {
      await supabase.from("interviews").update({ status: "abandoned", completed_at: new Date().toISOString() }).eq("id", id);
      navigate("/dashboard", { replace: true });
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: reportError } = await supabase.functions.invoke("generate-report", {
        body: { interview_id: id },
      });
      if (reportError) throw reportError;
      navigate(`/results/${id}`, { replace: true });
    } catch (finishError) {
      setError(finishError.message || "Could not create your report. Your answers are saved; try finishing again.");
      setBusy(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (!loading && interview?.status === "completed") navigate(`/results/${id}`, { replace: true });
  }, [loading, interview, id, navigate]);

  useEffect(() => {
    if (!loading && interview && questions.length > 0 && current >= questions.length && answers.length > 0 &&
        interview.status !== "completed" && !autoFinalizeRef.current) {
      autoFinalizeRef.current = true;
      finalize(answers);
    }
  }, [loading, interview, questions.length, current, answers, finalize]);

  const speechLocale = {
    English: "en-US",
    Spanish: "es-ES",
    French: "fr-FR",
    German: "de-DE",
    Hindi: "hi-IN",
    Portuguese: "pt-BR",
    Japanese: "ja-JP",
  }[interview?.language] || "en-US";

  function toggleVoice() {
    setError("");
    if (!SpeechRecognition) {
      setError("Speech recognition isn't available in this browser. You can still type your answer.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = speechLocale;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(" ");
      answerRef.current = transcript;
      setAnswer(transcript);
    };
    recognition.onerror = (event) => { setListening(false); setError(`Voice recognition stopped: ${event.error}. You can continue by typing.`); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  function speakQuestion() {
    if (!question || !window.speechSynthesis) {
      setNotice("Text-to-speech isn't available in this browser.");
      return;
    }
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const utterance = new SpeechSynthesisUtterance(question.question_text);
    utterance.lang = speechLocale;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function togglePause() {
    if (!interview) return;
    const nextPaused = !paused;
    const { error: pauseError } = await supabase.from("interviews").update({ status: nextPaused ? "paused" : "in_progress" }).eq("id", id);
    if (pauseError) { setError(pauseError.message); return; }
    setPaused(nextPaused);
    setNotice(nextPaused ? "Session paused. Your progress is saved." : "Welcome back. Let’s continue.");
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (!answer.trim() || !question || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    recognitionRef.current?.stop();
    setListening(false);
    try {
      const { data: evaluated, error: evaluationError } = await supabase.functions.invoke("evaluate-answer", {
        body: {
          interview_id: id,
          question_id: question.id,
          answer_text: answer.trim(),
          answer_duration: Math.max(0, Math.floor((Date.now() - answerStartedAtRef.current) / 1000)),
        },
      });
      if (evaluationError) throw evaluationError;
      const { answer: saved, evaluation } = evaluated || {};
      if (!saved || !evaluation) throw new Error("The answer service returned an incomplete evaluation.");
      const nextAnswers = [...answers, saved];
      setAnswers(nextAnswers);
      setAnswer("");
      answerRef.current = "";
      answerStartedAtRef.current = Date.now();
      let nextQuestions = questions;
      if (!question.is_follow_up) {
        const { data: followupData, error: followupError } = await supabase.functions.invoke("generate-followup", {
          body: { interview_id: id, question_id: question.id },
        });
        if (followupError) setNotice("Your answer was evaluated, but a follow-up could not be created.");
        else if (followupData?.follow_up) {
          const followUp = followupData.follow_up;
          nextQuestions = [...questions.slice(0, current + 1), followUp, ...questions.slice(current + 1)];
          setQuestions(nextQuestions);
        }
      }
      const followingQuestion = nextQuestions[current + 1];
      if (followingQuestion) {
        setCurrent(current + 1);
        setNotice(`Answer evaluated: ${evaluation.score}/100. ${evaluation.feedback}`);
      } else {
        await finalize(nextAnswers);
      }
    } catch (answerError) {
      setError(answerError.message || "Could not evaluate this answer. Your draft is still here—please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function endEarly() {
    if (!window.confirm("End this interview now? Your submitted answers will be saved and included in your report.")) return;
    if (!answers.length) {
      const { error: updateError } = await supabase.from("interviews").update({ status: "abandoned", completed_at: new Date().toISOString() }).eq("id", id);
      if (updateError) { setError(updateError.message); return; }
      navigate("/dashboard", { replace: true });
      return;
    }
    await finalize(answers);
  }

  if (loading) return <div className="page-loading"><span className="spinner" />Loading your interview…</div>;
  if (error && !interview) return <div className="empty-page"><div role="alert" className="alert">{error}</div><Link to="/dashboard" className="secondary-btn">Back to overview</Link></div>;
  if (!interview) return null;
  const progress = questions.length ? Math.min(100, Math.round((answers.length / questions.length) * 100)) : 0;
  const completedQuestion = !question;

  return (
    <div className="room-page">
      <header className="room-top"><Link to="/dashboard" className="room-back"><ChevronLeft size={17} /> Exit interview</Link><div className="room-title"><span className="room-live"><i /> {interview.status === "paused" || paused ? "PAUSED" : "LIVE PRACTICE"}</span><strong>{interview.job_role} <span>·</span> {interview.interview_type}</strong></div><div className="room-clock"><Clock3 size={15} /> {formatTime(seconds)}</div></header>
      <div className="room-progress"><div><span>QUESTION {Math.min(current + 1, questions.length)} <i>OF {questions.length}</i></span><span>{progress}% complete</span></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div>
      {(error || notice) && <div role={error ? "alert" : "status"} className={`alert room-alert ${notice && !error ? "alert-success" : ""}`}>{error || notice}</div>}
      <div className="room-layout">
        <section className="room-main">
          <div className="interviewer-card card"><div className="interviewer-top"><div className="ai-avatar large-ai-avatar"><span className="avatar-glow" /><Brain size={28} /></div><div><strong>Your AI interviewer</strong><span><i /> Here to help you practice</span></div><button className={`icon-btn speaker-button ${speaking ? "speaker-active" : ""}`} onClick={speakQuestion} title={speaking ? "Stop question audio" : "Read question aloud"} aria-label={speaking ? "Stop question audio" : "Read question aloud"}>{speaking ? <VolumeX size={18} /> : <Volume2 size={18} />}</button></div>
            <div className="interviewer-body"><span className="bubble-label">INTERVIEWER <span>· {formatDate(interview.created_at)}</span></span><h2>{completedQuestion ? "You’ve answered every question." : paused ? "Your interview is paused." : question?.question_text}</h2><p>{completedQuestion ? "We’re preparing your personal feedback now." : paused ? "Take your time. Resume whenever you’re ready." : "Take a moment to think it through. There’s no rush."}</p></div>
            <div className="audio-wave room-wave">{Array.from({ length: 44 }, (_, i) => <span key={i} style={{ "--i": i }} />)}</div>
            <div className="interviewer-footer"><span><span className="live-dot" /> {paused ? "Session paused" : "Listening when you’re ready"}</span><button className="repeat-button" onClick={speakQuestion}><RotateCcw size={13} /> Repeat question</button></div>
          </div>
          {!completedQuestion && <form className="answer-card card" onSubmit={submitAnswer}><div className="answer-head"><div><h3>Your answer</h3><p>Say it in your own words. You can edit your voice transcript too.</p></div><span className="answer-status">{listening ? <><i /> Listening</> : "Private to you"}</span></div><textarea value={answer} onChange={(event) => { setAnswer(event.target.value); answerRef.current = event.target.value; }} placeholder="Type your answer here, or use the microphone to speak…" disabled={paused || busy} rows={6} /><div className="answer-actions"><div className="answer-tools"><button type="button" className={`tool-button ${listening ? "tool-active" : ""}`} onClick={toggleVoice} disabled={paused || busy}><span className="tool-icon">{listening ? <MicOff size={16} /> : <Mic size={16} />}</span>{listening ? "Stop recording" : "Answer with voice"}</button><span className="keyboard-hint">Your answer is saved when submitted</span></div><button type="submit" className="primary-btn" disabled={paused || busy || !answer.trim()}>{busy ? <><span className="spinner spinner-light" /> Evaluating…</> : <>Submit answer <Send size={14} /></>}</button></div></form>}
          <div className="room-controls"><button className="secondary-btn" onClick={togglePause} disabled={busy}>{paused ? <Play size={15} /> : <Pause size={15} />}{paused ? "Resume session" : "Pause session"}</button><button className="end-button" onClick={endEarly} disabled={busy}><Square size={13} /> End interview</button></div>
        </section>
        <aside className="room-side">
          <div className="card room-side-card"><div className="section-heading"><div><h2>Session guide</h2><p>A couple things to keep in mind</p></div><span className="side-guide-icon"><MessageSquare size={16} /></span></div><div className="guide-tip"><span>01</span><p>Take a breath and think through your response.</p></div><div className="guide-tip"><span>02</span><p>Specific examples help show what you know.</p></div><div className="guide-tip"><span>03</span><p>You can pause at any point and come back.</p></div></div>
          <div className="card room-side-card question-list"><div className="section-heading"><div><h2>Questions</h2><p>{answers.length} of {questions.length} answered</p></div><Check size={16} className="question-check" /></div>{questions.map((item, index) => { const isAnswered = answers.some((submitted) => submitted.question_id === item.id); return <div className={`question-list-item ${index === current ? "current" : ""}`} key={item.id}><span>{isAnswered ? <Check size={12} /> : String(index + 1).padStart(2, "0")}</span><p>{item.question_text}</p></div>; })}</div>
          <div className="privacy-note"><span>🔒</span><p>Your answers and feedback are private to your account.</p></div>
        </aside>
      </div>
      {completedQuestion && <div className="complete-overlay"><div className="card complete-card"><span className="complete-icon"><Check size={24} /></span><h2>Interview complete</h2><p>Your feedback report is on its way.</p><span className="spinner" />{error && <button className="secondary-btn" onClick={() => finalize(answers)}>Retry report generation <ArrowRight size={14} /></button>}</div></div>}
    </div>
  );
}

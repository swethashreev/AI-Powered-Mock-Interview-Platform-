import { useState } from "react";
import { ArrowLeft, Brain, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase.js";

export default function AuthPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") || "login";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  function setMode(nextMode) {
    setError("");
    setNotice("");
    setParams(nextMode === "login" ? {} : { mode: nextMode });
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!supabase) throw new Error("Connect Supabase to enable accounts. Add your project URL and anon key to the .env file.");
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        if (data.session) navigate("/dashboard", { replace: true });
        else setNotice("Check your inbox to verify your email and finish creating your account.");
      } else if (mode === "reset") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth?mode=reset-password` });
        if (authError) throw authError;
        setNotice("If an account exists for that email, a password reset link is on its way.");
      } else if (mode === "reset-password") {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setNotice("Your password has been updated. You can now sign in.");
        setMode("login");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        navigate(location.state?.from || "/dashboard", { replace: true });
      }
    } catch (submitError) {
      setError(submitError.message || "Unable to complete that request.");
    } finally {
      setBusy(false);
    }
  }

  const isSignup = mode === "signup";
  const isReset = mode === "reset";
  const isResetPassword = mode === "reset-password";
  const heading = isSignup ? "Create your account" : isReset ? "Reset your password" : isResetPassword ? "Choose a new password" : "Welcome back";
  return (
    <div className="auth-page">
      <div className="auth-left">
        <Link to="/" className="landing-brand auth-brand"><span className="brand-mark"><Brain size={20} /></span><span>Interview<span className="brand-accent">IQ</span></span></Link>
        <div className="auth-hero"><span className="auth-kicker"><Sparkles size={14} /> YOUR NEXT INTERVIEW, YOUR BEST ONE</span><h1>Make room<br />for your <span>best answer.</span></h1><p>Practice with an AI interviewer that listens, adapts, and helps you get better—one answer at a time.</p><div className="auth-quote"><div className="quote-stars">★★★★★</div><p>“A little less guessing. A lot more feeling ready.”</p><span>InterviewIQ · Your personal practice space</span></div></div>
        <div className="auth-left-footer">A calm space to get interview-ready.</div>
        <div className="auth-orb orb-a" /><div className="auth-orb orb-b" />
      </div>
      <div className="auth-right">
        <Link to="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link>
        <div className="auth-form-wrap">
          <div className="auth-mobile-logo"><span className="brand-mark"><Brain size={20} /></span><strong>Interview<span className="brand-accent">IQ</span></strong></div>
          <span className="eyebrow">{isSignup ? "GET STARTED" : isReset ? "ACCOUNT RECOVERY" : "YOUR PRACTICE SPACE"}</span><h2>{heading}</h2><p className="auth-subtitle">{isSignup ? "Create an account to save your practice and progress." : isReset ? "We'll send you a secure password reset link." : isResetPassword ? "Enter a new password for your account." : "Sign in to pick up where you left off."}</p>
          {error && <div role="alert" className="alert">{error}</div>}
          {notice && <div role="status" className="alert alert-success"><CheckCircle2 size={16} /> {notice}</div>}
          <form onSubmit={submit} className="auth-form">
            {isSignup && <label>Full name<div className="field-wrap"><Sparkles size={16} /><input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required /></div></label>}
            {!isResetPassword && <label>Email address<div className="field-wrap"><Mail size={16} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></div></label>}
            {!isReset && <label>{isResetPassword ? "New password" : "Password"}<div className="field-wrap"><LockKeyhole size={16} /><input type={showPassword ? "text" : "password"} autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isResetPassword ? "At least 8 characters" : "Enter your password"} required /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>}
            {!isSignup && !isReset && !isResetPassword && <button type="button" className="forgot-link" onClick={() => setMode("reset")}>Forgot password?</button>}
            <button type="submit" className="primary-btn full-btn auth-submit" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Working…</> : isSignup ? "Create account" : isReset ? "Send reset link" : isResetPassword ? "Update password" : "Sign in"} {!busy && <ArrowLeft className="button-arrow" size={15} />}</button>
          </form>
          {!isReset && !isResetPassword && <div className="auth-switch">{isSignup ? "Already have an account?" : "New to InterviewIQ?"} <button type="button" onClick={() => setMode(isSignup ? "login" : "signup")}>{isSignup ? "Sign in" : "Create account"}</button></div>}
          {(isReset || isResetPassword) && <div className="auth-switch"><button type="button" onClick={() => setMode("login")}>Back to sign in</button></div>}
          <div className="auth-legal">By continuing, you agree to use InterviewIQ responsibly. Your answers are private to your account.</div>
        </div>
      </div>
    </div>
  );
}

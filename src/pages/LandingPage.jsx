import { ArrowRight, AudioLines, BarChart3, BriefcaseBusiness, Check, CirclePlay, FileText, MessageSquareText, Mic2, SearchCheck, Target, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const features = [
  { icon: BriefcaseBusiness, title: "Practice for your target role", text: "Get relevant questions for the job and interview type you’re preparing for.", color: "lavender" },
  { icon: AudioLines, title: "Practice your way", text: "Speak naturally or type your answer. Your browser's built-in voice tools do the rest.", color: "blue" },
  { icon: BarChart3, title: "Feedback you can use", text: "Review practical feedback on clarity, relevance, and role-specific knowledge.", color: "mint" },
];

export default function LandingPage() {
  const { user } = useAuth();
  const dashboardPath = user ? "/dashboard" : "/auth?mode=signup";
  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/" className="landing-brand"><span className="brand-mark"><BriefcaseBusiness size={19} /></span><span>Interview<span className="brand-accent">IQ</span></span></Link>
        <nav className="landing-links"><a href="#">Home</a><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#categories">Interview categories</a></nav>
        <div className="landing-nav-actions"><Link className="nav-login" to={user ? "/dashboard" : "/auth"}>{user ? "Dashboard" : "Log in"}</Link><Link className="primary-btn nav-signup" to={dashboardPath}>Sign up <ArrowRight size={15} /></Link></div>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-pill"><span className="live-dot" /> PRACTICAL INTERVIEW PREPARATION</div>
            <h1>Prepare Better.<br />Interview Smarter.<br /><span>Get Hired.</span></h1>
            <p className="hero-description">Practice real-world interviews, receive personalized feedback, and build the confidence to succeed in your career.</p>
            <div className="hero-actions"><Link to={dashboardPath} className="primary-btn hero-cta">Start mock interview <ArrowRight size={17} /></Link><a className="hero-secondary" href="#features"><CirclePlay size={18} /> Explore features</a></div>
            <div className="hero-proof"><div className="proof-avatars"><span>AK</span><span>JL</span><span>MR</span><span>+</span></div><div><strong>Built for your career journey</strong><small>Practice on your schedule, at your pace.</small></div></div>
          </div>
          <div className="hero-visual">
            <div className="ai-panel">
              <div className="ai-panel-top"><div className="interviewer-identity"><div className="ai-avatar"><BriefcaseBusiness size={20} /></div><div><strong>Interview practice</strong><span>Software engineering · Behavioral</span></div></div><span className="panel-more">•••</span></div>
              <div className="career-illustration"><div className="career-portrait"><span className="portrait-head" /><span className="portrait-body" /></div><div className="career-note"><span className="note-line note-line-short" /><span className="note-line" /><span className="note-line note-line-mid" /><span className="career-check"><Check size={14} /></span></div><div className="career-chart"><span /><span /><span /><span /><span /><span /></div></div>
              <div className="ai-welcome"><div className="ai-spark"><MessageSquareText size={15} /></div><div><span className="bubble-label">PRACTICE QUESTION · 01</span><p>Tell me about a project you’re proud of and the impact it made.</p></div></div>
              <div className="ai-panel-foot"><span><span className="live-dot" /> Your private practice session</span><span>Question 1 of 8</span></div>
            </div>
            <div className="floating-note note-feedback"><span className="note-icon"><SearchCheck size={16} /></span><div><strong>Personalized feedback</strong><small>Clear next steps after each answer.</small></div></div>
            <div className="floating-note note-progress"><BarChart3 className="trend-icon" size={18} /><div><strong>Your progress, at a glance</strong><small>Skills, patterns, and practice goals.</small></div></div>
          </div>
        </section>
        <section className="trust-strip"><span>BUILT FOR THE WAY YOU PREPARE</span><div><span><BriefcaseBusiness size={15} /> Role-specific practice</span><span><MessageSquareText size={15} /> Useful feedback</span><span><Mic2 size={15} /> Voice or text</span><span><FileText size={15} /> Your own progress</span></div></section>
        <section className="demo-stats" aria-label="Illustrative platform statistics"><div className="demo-stat-label">ILLUSTRATIVE DEMO DATA · NOT LIVE PLATFORM METRICS</div><div className="demo-stat-grid"><div><strong>12k+</strong><span>practice sessions</span></div><div><strong>4.8k</strong><span>learners preparing</span></div><div><strong>+28%</strong><span>sample improvement</span></div></div></section>
        <section className="landing-section features-section" id="features">
          <div className="section-kicker">A BETTER WAY TO GET READY</div><h2>Practice with purpose.<br /><span>Show up with confidence.</span></h2><p className="landing-section-intro">More than a list of questions. A focused practice partner that helps you find your next level.</p>
          <div className="feature-grid">{features.map(({ icon: Icon, title, text, color }) => <article className="feature-card" key={title}><span className={`feature-icon ${color}`}><Icon size={20} /></span><h3>{title}</h3><p>{text}</p><a href="#how-it-works">Explore feature <ArrowRight size={14} /></a></article>)}</div>
        </section>
        <section className="roles-section" id="categories"><div className="section-kicker">PRACTICE FOR WHAT’S NEXT</div><h2>One platform. Many career paths.</h2><p>Choose an interview format and role that matches your next opportunity.</p><div className="role-chip-list">{["Software Developer", "Frontend Developer", "Java Developer", "Python Developer", "Data Analyst", "Cybersecurity Analyst", "Product Manager", "UX/UI Designer", "DevOps Engineer"].map((role) => <span key={role}><BriefcaseBusiness size={14} />{role}</span>)}</div><div className="category-chip-list">{["Technical", "Behavioral", "HR", "Coding", "Resume-based", "Internship", "Placement preparation", "Company-specific"].map((category) => <span key={category}>{category}</span>)}</div></section>
        <section className="how-section" id="how-it-works"><div className="how-copy"><div className="section-kicker">SIMPLE BY DESIGN</div><h2>From “what if?”<br />to <span>“I've got this.”</span></h2><p>Thoughtful practice that fits into your day—and helps you walk into the room ready.</p><Link to={dashboardPath} className="primary-btn">Try a practice interview <ArrowRight size={15} /></Link></div><div className="steps-list"><div><span>01</span><div><strong>Make it yours</strong><p>Choose your role, experience, interview style, and difficulty.</p></div><Target size={18} /></div><div><span>02</span><div><strong>Get in the room</strong><p>Answer one question at a time by voice or text. Take a pause when you need one.</p></div><Mic2 size={18} /></div><div><span>03</span><div><strong>Learn from every answer</strong><p>See constructive feedback and a clear picture of where to focus next.</p></div><TrendingUp size={18} /></div></div></section>
        <section className="testimonial-section"><div className="section-kicker">A LITTLE PRACTICE GOES A LONG WAY</div><h2>Progress starts with showing up.</h2><p>Example feedback from a practice session</p><article className="testimonial-card"><div className="quote-mark">“</div><blockquote>“I had a good idea of what to say, but I wasn't getting to the point. The feedback helped me structure my examples so the important parts actually stood out.”</blockquote><div className="testimonial-person"><div className="avatar">JD</div><div><strong>Jordan D.</strong><span>Sample learner story · Illustrative content</span></div></div><div className="sample-tag">SAMPLE CONTENT</div></article></section>
        <section className="pricing-section" id="pricing"><div className="section-kicker">START AT YOUR OWN PACE</div><h2>Preparation that fits your goals.</h2><p>Start practicing for free. Upgrade options are coming soon.</p><div className="pricing-card"><span className="pricing-label">EARLY ACCESS</span><h3>Free practice</h3><p className="price">$0 <small>/ to get started</small></p><div className="price-features"><span><Check size={15} /> Personalized practice setup</span><span><Check size={15} /> AI-generated interview questions</span><span><Check size={15} /> Feedback after each answer</span><span><Check size={15} /> Interview history and results</span></div><Link to={dashboardPath} className="primary-btn full-btn">Get started free <ArrowRight size={15} /></Link><small className="pricing-disclaimer">AI features require a connected InterviewIQ account.</small></div></section>
        <section className="landing-cta"><div><span className="section-kicker">YOUR NEXT INTERVIEW IS A CHANCE</span><h2>Make the most of it.</h2><p>A few intentional practice sessions can make a real difference.</p></div><Link to={dashboardPath} className="primary-btn">Start practicing <ArrowRight size={16} /></Link></section>
      </main>
      <footer className="landing-footer"><Link to="/" className="landing-brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span><span>Interview<span className="brand-accent">IQ</span></span></Link><p>Practical preparation for your next career move.</p><div><a href="mailto:hello@interviewiq.app">Contact</a><a href="#features">Features</a><Link to="/auth">Sign in</Link><a href="#categories">Interview categories</a></div><small>© {new Date().getFullYear()} InterviewIQ. Interview practice, upgraded.</small></footer>
    </div>
  );
}

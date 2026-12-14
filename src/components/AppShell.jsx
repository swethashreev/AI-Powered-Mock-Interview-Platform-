import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Activity, BookOpenCheck, BriefcaseBusiness, ChartNoAxesCombined, ChevronLeft, ChevronRight, FileText, LayoutDashboard, LogOut, Map, Menu, Moon, Settings, Shield, Sun, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/interview/new", label: "Start interview", icon: BriefcaseBusiness },
  { to: "/dashboard#history", label: "My interviews", icon: Activity },
  { to: "/analytics", label: "Performance analytics", icon: ChartNoAxesCombined },
  { to: "/roadmap", label: "Learning roadmap", icon: Map },
  { to: "/questions", label: "Question bank", icon: BookOpenCheck },
  { to: "/resume", label: "Resume analyzer", icon: FileText },
];

export default function AppShell({ children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("interviewiq-theme") === "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("interviewiq-theme", next ? "dark" : "light");
  }

  async function handleSignOut() {
    const { error } = await signOut();
    if (error) {
      window.alert(error.message);
      return;
    }
    navigate("/");
  }

  const initials = (user?.user_metadata?.full_name || user?.email || "IQ").slice(0, 2).toUpperCase();
  return (
    <div className="app-shell" style={{ "--sidebar-width": collapsed ? "78px" : "252px" }}>
      {mobileOpen && <button aria-label="Close navigation" className="mobile-backdrop" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><BriefcaseBusiness size={19} /></div>
          {!collapsed && <span>Interview<span className="brand-accent">IQ</span></span>}
          <button className="icon-btn sidebar-collapse" aria-label="Collapse navigation" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
          <button className="icon-btn mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <div className="side-label">{!collapsed && "WORKSPACE"}</div>
        <nav className="side-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end title={collapsed ? label : undefined} className={() => {
              const targetHash = to.includes("#") ? `#${to.split("#")[1]}` : "";
              const active = location.pathname === to.split("#")[0] && (targetHash ? location.hash === targetHash : !location.hash);
              return `side-link ${active ? "side-link-active" : ""}`;
            }} onClick={() => setMobileOpen(false)}>
              <Icon size={19} /><span>{!collapsed && label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-label side-label-lower">{!collapsed && "PREFERENCES"}</div>
        <nav className="side-nav">
          <NavLink to="/settings" end className={({ isActive }) => `side-link ${isActive ? "side-link-active" : ""}`} title={collapsed ? "Settings" : undefined} onClick={() => setMobileOpen(false)}><Settings size={19} /><span>{!collapsed && "Settings"}</span></NavLink>
          <NavLink to="/admin" end className={({ isActive }) => `side-link ${isActive ? "side-link-active" : ""}`} title={collapsed ? "Admin" : undefined} onClick={() => setMobileOpen(false)}><Shield size={19} /><span>{!collapsed && "Admin"}</span></NavLink>
        </nav>
        <div className="sidebar-bottom">
          {!collapsed && <div className="upgrade-card"><span className="upgrade-icon"><BriefcaseBusiness size={16} /></span><strong>Build your interview skills</strong><p>Keep preparing for your next opportunity.</p><button className="upgrade-link" onClick={() => navigate("/interview/new")}>Start practicing <ChevronRight size={14} /></button></div>}
          <div className="profile-row">
            <div className="avatar">{initials}</div>
            {!collapsed && <><div className="profile-info"><strong>{user?.user_metadata?.full_name || "Your profile"}</strong><span>{user?.email}</span></div><button className="icon-btn logout-btn" onClick={handleSignOut} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button></>}
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{location.pathname.startsWith("/interview") ? location.pathname === "/interview/new" ? "Start interview" : "Interview room" : location.pathname.startsWith("/results") ? "Interview report" : location.pathname === "/settings" ? "Settings" : location.pathname === "/admin" ? "Admin dashboard" : location.pathname === "/questions" ? "Question bank" : location.pathname === "/resume" ? "Resume analyzer" : location.pathname === "/analytics" ? "Performance analytics" : location.pathname === "/roadmap" ? "Learning roadmap" : "Dashboard"}</strong></div>
          <div className="topbar-actions"><span className="topbar-date">{new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(new Date())}</span><button className="icon-btn theme-toggle" title={dark ? "Switch to light mode" : "Switch to dark mode"} aria-label="Toggle color theme" onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="topbar-avatar">{initials}</div></div>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}

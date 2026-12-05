import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, Bell, BookOpen, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, ClipboardList, Clock3, CloudUpload, Compass, FileAudio2, FileImage,
  Heart, Home, LogOut, Menu, MessageCircle, Mic2, Paperclip, Phone, Plus, Search,
  Send, Settings, Shield, ShieldAlert, ShieldCheck, Siren, Sparkles, Trash2, UsersRound, X,
} from "lucide-react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { BrandMark, Mekta } from "./Brand";
import {
  api, friendlyError, getAdminToken, getUserToken, setAdminToken, setUserToken,
  type Language, type User,
} from "./api";

type Contact = { id: string; name: string; phone?: string; linked: boolean };
type SosReport = {
  id: string;
  occurredAt: string;
  validity: string;
  police?: { name?: string; phone?: string; address?: string };
  traffic?: { name?: string; phone?: string; address?: string };
  deliveries?: Array<{ type: string; name?: string; phone?: string; status: string }>;
};
type Question = { id: string; category?: string; question?: string; understandThisQuestion?: string; statement?: string; answer?: boolean; explanation?: string };
type EvidenceItem = { id: string; kind: string; url: string; createdAt: string; lat?: number | null; lng?: number | null };
type Professional = { name: string; type: string; phone: string; address: string; subCity: string; sourceUrl: string };
type DriverReport = { id: string; platform: string; plateNumber: string; driverName: string; description: string; status: string; createdAt: string };

function ActionButton({
  children, type = "button", className = "", onClick, disabled,
}: {
  children: ReactNode; type?: "button" | "submit"; className?: string; onClick?: () => void; disabled?: boolean;
}) {
  return <button type={type} onClick={onClick} disabled={disabled} className={`action-button ${className}`}>{children}</button>;
}

function IconButton({ label, children, onClick, className = "" }: { label: string; children: ReactNode; onClick: () => void; className?: string }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className={`icon-button ${className}`}>{children}</button>;
}

function Field({
  label, value, onChange, type = "text", placeholder, required = false, autoComplete,
}: {
  label: string; value: string; onChange: (value: string) => void; type?: string;
  placeholder?: string; required?: boolean; autoComplete?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} autoComplete={autoComplete} />
    </label>
  );
}

function Notice({ children, tone = "info", onClose }: { children: ReactNode; tone?: "info" | "error" | "success"; onClose?: () => void }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`notice notice-${tone}`}>
      <span>{children}</span>
      {onClose && <button aria-label="Dismiss message" onClick={onClose}><X size={16} /></button>}
    </div>
  );
}

function PageTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function QuickExit() {
  return (
    <button className="quick-exit" onClick={() => window.location.replace("https://www.google.com")} title="Leave this page quickly">
      <ArrowRight size={14} /> Quick exit
    </button>
  );
}

function AuthPage({ onLogin }: { onLogin: (token: string, user: User, link?: string) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [faydaNumber, setFaydaNumber] = useState("");
  const [password, setPassword] = useState("");
  const [telegramUrl, setTelegramUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { phone, password } : { name, phone, faydaNumber, password };
      const result = await api<{ token: string; user: User; telegramLinkUrl?: string }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setTelegramUrl(result.telegramLinkUrl ?? "");
      onLogin(result.token, result.user, result.telegramLinkUrl);
      if (result.user.isBlocked) navigate("/blocked", { replace: true });
      else if (result.telegramLinkUrl) navigate("/telegram-link", { replace: true, state: { url: result.telegramLinkUrl } });
      else navigate("/home", { replace: true });
    } catch (requestError) {
      setError(friendlyError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-top"><Brand /><QuickExit /></div>
      <div className="auth-main">
        <section className="auth-story">
          <div className="eyebrow">A gentler kind of support</div>
          <h1>You deserve to feel <em>safe.</em></h1>
          <p>Find a little support, connect with people you trust, and keep helpful tools close by.</p>
          <div className="auth-creature"><Mekta /><span className="creature-sparkle sparkle-one">✦</span><span className="creature-sparkle sparkle-two">✧</span></div>
          <div className="privacy-chip"><ShieldCheck size={17} /> Your information stays private</div>
        </section>
        <section className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); }}>Log in</button>
            <button className={mode === "register" ? "selected" : ""} onClick={() => { setMode("register"); setError(""); }}>Create account</button>
          </div>
          <h2>{mode === "login" ? "Welcome back" : "A safe place starts here"}</h2>
          <p className="muted">{mode === "login" ? "Sign in to pick up where you left off." : "Create your private Lanchy Safe account."}</p>
          <form onSubmit={submit} className="form-stack">
            {mode === "register" && <Field label="Your name" value={name} onChange={setName} placeholder="How should we call you?" required autoComplete="name" />}
            <Field label="Phone number" value={phone} onChange={setPhone} placeholder="09…" required autoComplete="tel" />
            {mode === "register" && <Field label="Fayda number" value={faydaNumber} onChange={setFaydaNumber} placeholder="Your Fayda number" required />}
            <Field label="Password" value={password} onChange={setPassword} type="password" placeholder="At least 6 characters" required autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {error && <Notice tone="error">{error}</Notice>}
            <ActionButton type="submit" className="button-primary button-wide" disabled={busy}>{busy ? "One moment…" : mode === "login" ? "Log in safely" : "Create my account"} <ArrowRight size={17} /></ActionButton>
          </form>
          <div className="auth-help"><Shield size={16} /> We only save your login token in this browser.</div>
          {telegramUrl && <a className="text-link" href={telegramUrl}>Continue linking Telegram <ArrowRight size={15} /></a>}
        </section>
      </div>
      <p className="auth-foot">You are in control. You can leave this page at any time.</p>
    </main>
  );
}

function Brand() {
  return <Link className="brand" to="/home"><BrandMark /><span><b>Lanchy</b><small>SAFE</small></span></Link>;
}

const navigation = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/contacts", label: "Trusted people", icon: UsersRound },
  { to: "/mekta", label: "Talk to Mekta", icon: MessageCircle },
  { to: "/learn", label: "Learn & reflect", icon: BookOpen },
  { to: "/tools", label: "More tools", icon: Compass },
];

function Shell({ user, onLogout }: { user: User; onLogout: () => void }) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const active = navigation.find((item) => location.pathname.startsWith(item.to))?.to ?? "/home";
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand"><Brand /><IconButton label="Close menu" onClick={() => setMenuOpen(false)} className="mobile-only"><X size={19} /></IconButton></div>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav">
          {navigation.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} onClick={() => setMenuOpen(false)} className={active === to ? "nav-active" : ""}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>{label === "Talk to Mekta" && <span className="nav-spark">✦</span>}</Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-support"><div className="support-orb"><Heart size={17} /></div><b>Need a moment?</b><p>Take a breath. You are not alone.</p><Link to="/mekta">Talk with Mekta <ArrowRight size={14} /></Link></div>
          <Link to="/account" className="account-link"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="account-name"><b>{user.name}</b><small>My account</small></span><ChevronRight size={16} /></Link>
        </div>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <div className="main-column">
        <header className="topbar">
          <IconButton label="Open menu" onClick={() => setMenuOpen(true)} className="mobile-only"><Menu size={20} /></IconButton>
          <div className="breadcrumb">Lanchy Safe <ChevronRight size={14} /> <span>{navigation.find((item) => item.to === active)?.label ?? "Your space"}</span></div>
          <div className="topbar-actions"><div className="online-indicator"><i /> Here for you</div><QuickExit /><IconButton label="Log out" onClick={onLogout}><LogOut size={18} /></IconButton></div>
        </header>
        <main className="content"><Outlet /></main>
        <nav className="mobile-nav">
          {navigation.slice(0, 5).map(({ to, label, icon: Icon }) => <Link key={to} to={to} className={active === to ? "mobile-active" : ""}><Icon size={19} /><small>{label === "Trusted people" ? "People" : label === "Learn & reflect" ? "Learn" : label === "Talk to Mekta" ? "Mekta" : label}</small></Link>)}
        </nav>
      </div>
    </div>
  );
}

function RequireUser({ user, loading }: { user: User | null; loading: boolean }) {
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/" replace state={{ from: location.pathname }} />;
  if (user.isBlocked && location.pathname !== "/blocked") return <Navigate to="/blocked" replace />;
  return <Shell user={user} onLogout={() => { setUserToken(null); window.location.assign("/"); }} />;
}

function Loading() {
  return <div className="loading-screen"><div className="loading-mark"><BrandMark size={54} /></div><p>Getting your space ready…</p></div>;
}

function HomePage({ user }: { user: User }) {
  const [reports, setReports] = useState<SosReport[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [sosBusy, setSosBusy] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    void Promise.all([
      api<{ reports: SosReport[] }>("/api/sos/history").then((data) => setReports(data.reports)).catch(() => undefined),
      api<{ contacts: Contact[] }>("/api/contacts").then((data) => setContacts(data.contacts)).catch(() => undefined),
    ]);
  }, []);

  const startSos = async () => {
    setError("");
    setSuccess("");
    if (!user.telegramLinked) {
      setError("Link Telegram before sending an SOS. Use the Telegram link in your account to finish setup.");
      return;
    }
    if (!navigator.geolocation) {
      setError("Location is unavailable in this browser. You can still call one of your trusted people below.");
      return;
    }
    setSosBusy(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const result = await api<SosReport & { police?: SosReport["police"]; traffic?: SosReport["traffic"] }>("/api/sos", {
          method: "POST",
          body: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude }),
        });
        setReports((current) => [result, ...current]);
        const sent = result.deliveries?.filter((item) => item.status === "sent").length ?? 0;
        const attempted = result.deliveries?.length ?? 0;
        setSuccess(`Your SOS request was received.${attempted ? ` ${sent} of ${attempted} notifications sent.` : ""}${result.police?.phone ? ` Police contact: ${result.police.phone}.` : ""}`);
      } catch (requestError) {
        const message = friendlyError(requestError);
        setError(`${message} If you need immediate help, call a trusted person directly below or use your phone's emergency calling option.`);
      } finally {
        setSosBusy(false);
      }
    }, () => {
      setError("We couldn't get your location, so the SOS was not sent. Try again with location access, or call a trusted person below.");
      setSosBusy(false);
    }, { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 });
  };

  return (
    <div className="page-stack">
      <div className="welcome-row">
        <div><div className="eyebrow">YOUR SPACE · {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</div><h1>Hi, {user.name.split(" ")[0]} <span className="wave">✦</span></h1><p>Take things one step at a time. We’re here with you.</p></div>
        <div className="home-mark"><BrandMark size={50} /></div>
      </div>
      <section className="sos-panel">
        <div className="sos-copy"><div className="sos-label"><span className="sos-pulse" /> SAFETY, WHEN YOU NEED IT</div><h2>Need help right now?</h2><p>Share your location with your trusted people and nearby support services.</p><button className="sos-button" onClick={() => { setError(""); setSuccess(""); setShowConfirm(true); }} disabled={sosBusy}><Siren size={20} /> {sosBusy ? "Sending your SOS…" : "Send SOS"} <ArrowRight size={17} /></button><small>Your location is only shared when you choose SOS.</small></div>
        <div className="sos-art"><div className="sos-ring ring-a" /><div className="sos-ring ring-b" /><div className="sos-shield"><ShieldAlert size={58} strokeWidth={1.5} /></div><span className="sos-dot dot-a" /><span className="sos-dot dot-b" /><span className="sos-dot dot-c" /></div>
      </section>
      {error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}
      {success && <Notice tone="success" onClose={() => setSuccess("")}>{success}</Notice>}
      {(error || success) && contacts.length > 0 && <div className="inline-calls"><b>Call a trusted person</b>{contacts.filter((item) => item.phone).map((item) => <a key={item.id} href={`tel:${item.phone}`}><Phone size={15} /> {item.name} · {item.phone}</a>)}</div>}
      <div className="section-heading"><div><div className="eyebrow">A FEW THINGS FOR YOU</div><h2>Start where you are</h2></div><Link to="/tools" className="text-link">See all tools <ArrowRight size={15} /></Link></div>
      <div className="home-grid">
        <Link className="feature-card mekta-card" to="/mekta"><div className="feature-top"><span className="card-icon purple"><Sparkles size={18} /></span><span className="tag tag-lilac">HERE TO LISTEN</span></div><div><h3>Talk with Mekta</h3><p>A gentle, private space to share what’s on your mind.</p></div><div className="mekta-card-creature"><Mekta size="small" /></div><span className="card-arrow"><ArrowRight size={17} /></span></Link>
        <Link className="feature-card learn-card" to="/learn"><div className="feature-top"><span className="card-icon blue"><BookOpen size={18} /></span><span className="tag tag-blue">AT YOUR PACE</span></div><div><h3>Learn & reflect</h3><p>Explore healthy relationships and common warning signs.</p></div><span className="learn-sprig">✧</span><span className="card-arrow"><ArrowRight size={17} /></span></Link>
        <Link className="feature-card people-card" to="/contacts"><div className="feature-top"><span className="card-icon plum-bg"><UsersRound size={18} /></span><span className="tag tag-lilac">UP TO 5 PEOPLE</span></div><div><h3>Your trusted people</h3><p>{contacts.length ? `${contacts.length} ${contacts.length === 1 ? "person" : "people"} in your circle` : "Choose people who make you feel safe."}</p></div><div className="avatar-stack"><span>A</span><span>M</span><Plus size={14} /></div><span className="card-arrow"><ArrowRight size={17} /></span></Link>
      </div>
      <section className="recent-section">
        <div className="section-heading compact"><div><div className="eyebrow">YOUR ACTIVITY</div><h2>Recent SOS history</h2></div><Link to="/home/history" className="text-link">View history <ArrowRight size={15} /></Link></div>
        {reports.length ? <div className="history-list">{reports.slice(0, 3).map((report) => <HistoryRow key={report.id} report={report} />)}</div> : <div className="empty-row"><div className="empty-icon"><ShieldCheck size={20} /></div><span>No SOS activity yet. That's okay.</span><span className="muted">Your safety tools are here whenever you need them.</span></div>}
      </section>
      <AnimatePresence>{showConfirm && <Modal title="Send a safety alert?" onClose={() => setShowConfirm(false)}><p className="modal-copy">Your current location will be shared with your linked trusted people and nearby support services. You can choose to cancel.</p><div className="modal-actions"><ActionButton className="button-quiet" onClick={() => setShowConfirm(false)}>Not now</ActionButton><button className="sos-button modal-sos" onClick={() => { setShowConfirm(false); void startSos(); }}><Siren size={18} /> Send SOS</button></div></Modal>}</AnimatePresence>
    </div>
  );
}

function HistoryRow({ report }: { report: SosReport }) {
  return <div className="history-row"><div className="history-icon"><Clock3 size={18} /></div><div className="history-info"><b>Safety alert</b><small>{new Date(report.occurredAt).toLocaleString()}</small></div><span className={`status-pill status-${report.validity}`}>{report.validity}</span><ChevronRight size={16} className="muted" /></div>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><motion.section className="modal-card" initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}><IconButton label="Close dialog" onClick={onClose} className="modal-close"><X size={18} /></IconButton><h2>{title}</h2>{children}</motion.section></motion.div>;
}

function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const data = await api<{ contacts: Contact[] }>("/api/contacts");
    setContacts(data.contacts);
  }, []);
  useEffect(() => { void refresh().catch((err) => setError(friendlyError(err))); }, [refresh]);

  async function addContact(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api<{ contact: Contact; inviteLink: string }>("/api/contacts", { method: "POST", body: JSON.stringify({ name, phone: phone || undefined }) });
      setContacts((current) => [...current, result.contact]);
      setName(""); setPhone("");
      setNotice("Contact saved. Share their Telegram invitation so they can receive alerts.");
      window.open(result.inviteLink, "_blank", "noopener,noreferrer");
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  }
  async function inviteContact(contact: Contact) {
    try {
      const result = await api<{ inviteLink: string }>(`/api/contacts/${contact.id}/invite`, { method: "POST" });
      await navigator.clipboard.writeText(result.inviteLink);
      setNotice("Telegram invite copied. Send it to your trusted person.");
    } catch (err) { setError(friendlyError(err)); }
  }
  async function removeContact(contact: Contact) {
    if (!window.confirm(`Remove ${contact.name} from your trusted people?`)) return;
    try {
      await api(`/api/contacts/${contact.id}`, { method: "DELETE" });
      setContacts((current) => current.filter((item) => item.id !== contact.id));
    } catch (err) { setError(friendlyError(err)); }
  }

  return <div className="page-stack"><PageTitle eyebrow="YOUR CIRCLE" title="Trusted people" description="Choose up to five people you trust. They'll be contacted if you send an SOS." /><div className="two-column"><section className="surface-card"><div className="card-heading"><div className="card-icon purple"><UsersRound size={19} /></div><div><h3>Your circle</h3><p>{contacts.length} of 5 people</p></div></div>{contacts.length ? <div className="contact-list">{contacts.map((contact) => <div className="contact-row" key={contact.id}><span className="avatar avatar-lavender">{contact.name.slice(0, 1).toUpperCase()}</span><div className="contact-meta"><b>{contact.name}</b><small>{contact.phone || "Phone not added"}</small></div><span className={`linked-status ${contact.linked ? "linked" : ""}`}><i />{contact.linked ? "Linked" : "Not linked"}</span><IconButton label={`Invite ${contact.name} on Telegram`} onClick={() => void inviteContact(contact)}><Send size={16} /></IconButton><IconButton label={`Remove ${contact.name}`} onClick={() => void removeContact(contact)}><Trash2 size={16} /></IconButton></div>)}</div> : <div className="empty-block"><div className="empty-icon"><Heart size={21} /></div><b>Your circle starts with trust.</b><p>Add someone you feel safe with.</p></div>}</section><section className="surface-card form-card"><div className="card-heading"><div className="card-icon blue"><Plus size={18} /></div><div><h3>Add someone</h3><p>They can receive alerts through Telegram.</p></div></div><form className="form-stack" onSubmit={addContact}><Field label="Their name" value={name} onChange={setName} placeholder="Name" required /><Field label="Phone number (optional)" value={phone} onChange={setPhone} placeholder="09…" /><ActionButton type="submit" className="button-primary button-wide" disabled={busy || contacts.length >= 5}>{busy ? "Adding…" : "Add to my circle"} <ArrowRight size={16} /></ActionButton></form><div className="form-footnote"><ShieldCheck size={15} /> You can remove a contact any time.</div></section></div>{notice && <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice>}{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}</div>;
}

function TelegramPage({ user }: { user: User }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const location = useLocation();
  useEffect(() => {
    const stateUrl = (location.state as { url?: string } | null)?.url;
    if (stateUrl) { setUrl(stateUrl); return; }
    if (user.telegramLinked) return;
    setBusy(true);
    api<{ telegramLinkUrl: string }>("/api/auth/telegram-link", { method: "POST" })
      .then((result) => setUrl(result.telegramLinkUrl))
      .catch((err) => setError(friendlyError(err)))
      .finally(() => setBusy(false));
  }, [location.state, user.telegramLinked]);
  return <div className="page-stack narrow-page"><PageTitle eyebrow="ONE MORE STEP" title="Connect Telegram" description="Your trusted people can receive your safety alerts when your Telegram account is linked." /><section className="surface-card telegram-card"><div className="telegram-icon"><Send size={25} /></div><h2>{user.telegramLinked ? "Telegram is connected" : "Link your Telegram"}</h2><p>{user.telegramLinked ? "Your Telegram account is ready for safety alerts." : "Open the secure link below in Telegram to finish connecting your account."}</p>{error && <Notice tone="error">{error}</Notice>}{busy && <div className="loading-inline">Creating your secure link…</div>}{url && <><a href={url} target="_blank" rel="noreferrer" className="button-primary button-wide link-button">Open Telegram <ArrowRight size={16} /></a><button className="button-quiet button-wide" onClick={() => { void navigator.clipboard.writeText(url).then(() => setCopied(true)); }}>{copied ? <><Check size={15} /> Link copied</> : "Copy link"}</button></>}<div className="privacy-note"><ShieldCheck size={16} /> This link is single-use and expires after 24 hours.</div></section></div>;
}

type ChatMessage = { role: "user" | "assistant"; text: string };
function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<Language>("english");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sessionId, setSessionId] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);
  async function sendMessage(text = input) {
    const message = text.trim();
    if (!message || busy) return;
    setMessages((current) => [...current, { role: "user", text: message }]);
    setInput(""); setBusy(true); setError("");
    try {
      const result = await api<{ sessionId: string; reply: string }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message, sessionId, language }),
      });
      setSessionId(result.sessionId);
      setMessages((current) => [...current, { role: "assistant", text: result.reply }]);
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  const greeting = language === "amharic" ? "ሰላም፣ እኔ መክታ ነኝ። እዚህ ነኝ፣ እና በራስዎ ፍጥነት ማውራት ይችላሉ።" : "Hi, I’m Mekta. I’m here with you, and you can talk at your own pace.";
  return <div className="page-stack chat-page"><div className="chat-title"><div><div className="eyebrow">A PRIVATE MOMENT</div><h1>Talk with Mekta</h1><p>A gentle space to untangle what’s on your mind.</p></div><LanguageSelect value={language} onChange={setLanguage} /></div><section className="chat-panel"><div className="chat-scroll"><div className="chat-greeting"><div className="chat-character"><Mekta mood={busy ? "thinking" : messages.length ? "replying" : "idle"} /></div><div className="greeting-bubble"><span className="eyebrow">MEKTA · YOUR SUPPORT COMPANION</span><p>{greeting}</p></div></div>{messages.length === 0 && <div className="suggestion-wrap"><div className="suggestion-label">You can start with…</div><div className="suggestions">{(language === "amharic" ? ["ዛሬ ከባድ ነው", "ስለ ግንኙነቴ ማውራት እፈልጋለሁ", "ምን ማድረግ እችላለሁ?"] : ["I’ve had a hard day", "I want to talk about a relationship", "I’m not sure what to do"]).map((chip) => <button key={chip} onClick={() => void sendMessage(chip)}>{chip} <ArrowRight size={13} /></button>)}</div></div>}{messages.map((message, index) => <div key={`${index}-${message.role}`} className={`chat-message ${message.role === "user" ? "from-user" : "from-mekta"}`}>{message.role === "assistant" && <span className="mini-mekta"><Mekta size="small" mood="replying" /></span>}<p>{message.text}</p></div>)}{busy && <div className="chat-message from-mekta"><span className="mini-mekta"><Mekta size="small" mood="thinking" /></span><span className="typing-dots"><i /><i /><i /></span></div>}<div ref={endRef} /></div>{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}<form className="chat-compose" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}><button type="button" className="compose-plus" aria-label="Conversation tips" title="Your messages are private"><Plus size={20} /></button><input value={input} onChange={(event) => setInput(event.target.value)} placeholder={language === "amharic" ? "እዚህ በደህና ይጻፉ…" : "Write whatever feels okay…"} aria-label="Message Mekta" /><button className="send-button" type="submit" disabled={!input.trim() || busy} aria-label="Send message"><Send size={18} /></button></form><div className="chat-footnote"><ShieldCheck size={14} /> Mekta is not a therapist. If you’re in immediate danger, use SOS.</div></section></div>;
}

function LanguageSelect({ value, onChange }: { value: Language; onChange: (language: Language) => void }) {
  return <label className="language-control"><span>Language</span><select value={value} onChange={(event) => onChange(event.target.value as Language)}><option value="english">English</option><option value="amharic">አማርኛ · Amharic</option></select><ChevronDown size={14} /></label>;
}

function LearnPage() {
  const [module, setModule] = useState<"risk" | "myths">("risk");
  const [language, setLanguage] = useState<Language>("english");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<boolean | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [score, setScore] = useState(0);
  const [complete, setComplete] = useState(false);
  const isAmharic = language === "amharic";
  const loadQuestions = useCallback(async () => {
    setLoading(true); setError(""); setSelected(null); setShowExplanation(false); setIndex(0); setScore(0); setComplete(false);
    try {
      const data = await api<{ questions: Question[] }>(`/api/questionnaire/${module}?language=${language}`);
      setQuestions(data.questions);
    } catch (err) { setError(friendlyError(err)); }
    finally { setLoading(false); }
  }, [language, module]);
  useEffect(() => { void loadQuestions(); }, [loadQuestions]);
  const question = questions[index];
  const copy = isAmharic
    ? { eyebrow: "በራስዎ ፍጥነት", title: "አብረን እንማር", description: "ለእርስዎ ተስማሚ የሆነውን ይምረጡ። መቼም ማቆም ይችላሉ።", risk: "የደህንነት ግንዛቤ", myths: "እውነት ወይስ ሐሰት", true: "እውነት", false: "ሐሰት", skip: "ዝለል", next: "ቀጣይ", finish: "ጨርስ", restart: "እንደገና ጀምር", done: "ጥሩ ሥራ። ጊዜ ወስደው አሰቡበት።" }
    : { eyebrow: "GO AT YOUR OWN PACE", title: "Learn & reflect", description: "Choose what feels right for you. You can stop at any time.", risk: "Safety awareness", myths: "Myth or truth", true: "True", false: "False", skip: "Skip", next: "Next question", finish: "Finish", restart: "Start again", done: "Well done for taking time to reflect." };
  const answered = (answer: boolean) => {
    if (selected !== null) return;
    setSelected(answer);
    setShowExplanation(true);
    if (module === "myths" && answer === question?.answer) setScore((current) => current + 1);
  };
  const next = () => {
    if (index >= questions.length - 1) setComplete(true);
    else { setIndex((current) => current + 1); setSelected(null); setShowExplanation(false); }
  };
  return <div className="page-stack"><div className="learn-title"><PageTitle eyebrow={copy.eyebrow} title={copy.title} description={copy.description} /><LanguageSelect value={language} onChange={setLanguage} /></div><div className="quiz-tabs"><button className={module === "risk" ? "active" : ""} onClick={() => setModule("risk")}><ShieldCheck size={17} /> {copy.risk}</button><button className={module === "myths" ? "active" : ""} onClick={() => setModule("myths")}><CircleHelp size={17} /> {copy.myths}</button></div>{error && <Notice tone="error">{error}</Notice>}{loading ? <div className="surface-card quiz-loading"><div className="loading-mark"><BrandMark size={42} /></div><span>Preparing a thoughtful set of questions…</span></div> : complete ? <section className="surface-card completion-card"><div className="completion-star">✦</div><h2>{copy.done}</h2>{module === "myths" && <p>Your quiz score: <b>{score} / {questions.length}</b></p>}<ActionButton className="button-primary" onClick={() => void loadQuestions()}>{copy.restart} <ArrowRight size={15} /></ActionButton></section> : question ? <section className="surface-card quiz-card"><div className="quiz-progress"><span>{String(index + 1).padStart(2, "0")} <i>/</i> {String(questions.length).padStart(2, "0")}</span><div><span style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div><span className="quiz-kind">{module === "risk" ? question.category : "REFLECT"}</span></div><motion.div key={`${module}-${question.id}-${language}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="quiz-question"><div className="quiz-spark">✦</div><h2>{module === "risk" ? question.question : question.statement}</h2>{module === "risk" && <p className="quiz-understand">{question.understandThisQuestion}</p>}</motion.div>{module === "myths" ? <div className="answer-options"><button className={selected === true ? question.answer ? "correct" : "incorrect" : ""} disabled={selected !== null} onClick={() => answered(true)}><span className="answer-letter">T</span>{copy.true}</button><button className={selected === false ? question.answer === false ? "correct" : "incorrect" : ""} disabled={selected !== null} onClick={() => answered(false)}><span className="answer-letter">F</span>{copy.false}</button></div> : <div className="answer-options"><button className={selected === true ? "selected-answer" : ""} disabled={selected !== null} onClick={() => answered(true)}><span className="answer-letter">✓</span>{isAmharic ? "დიახ" : "Yes"}</button><button className={selected === false ? "selected-answer" : ""} disabled={selected !== null} onClick={() => answered(false)}><span className="answer-letter">—</span>{isAmharic ? "არ ვარ დარწმუნებული" : "I’m not sure"}</button></div>}{showExplanation && <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="explanation-box"><Sparkles size={17} /><p>{module === "myths" ? question.explanation : question.understandThisQuestion}</p></motion.div>}<div className="quiz-controls">{index > 0 && <button className="button-quiet" onClick={() => { setIndex((i) => i - 1); setSelected(null); setShowExplanation(false); }}><ChevronLeft size={16} /> Back</button>}<span>{selected !== null ? "Take your time. There’s no wrong pace." : "You can skip any question."}</span><ActionButton className="button-primary" onClick={next}>{selected === null && index < questions.length - 1 ? copy.skip : index === questions.length - 1 ? copy.finish : copy.next} <ArrowRight size={15} /></ActionButton></div></section> : <div className="surface-card empty-block">No questions are available right now.</div>}<p className="gentle-note"><Heart size={15} /> This is a reflection tool, not a diagnosis. You decide what feels useful.</p></div>;
}

function ToolsPage() {
  const { pathname } = useLocation();
  if (pathname.endsWith("/evidence")) return <EvidencePage />;
  if (pathname.endsWith("/professionals")) return <ProfessionalsPage />;
  if (pathname.endsWith("/drivers")) return <DriverReportsPage />;
  return <div className="page-stack"><PageTitle eyebrow="MORE SUPPORT" title="Your tools" description="Private, practical ways to keep support close." /><div className="tools-grid"><ToolCard to="/tools/evidence" icon={<FileImage size={20} />} title="My evidence" text="Save images and recordings to your private space." tint="purple" /><ToolCard to="/tools/professionals" icon={<Compass size={20} />} title="Find a professional" text="Explore mental health support in Addis Ababa." tint="blue" /><ToolCard to="/tools/drivers" icon={<ShieldCheck size={20} />} title="Driver reports" text="Share or search a safety report about a ride." tint="plum-bg" /><ToolCard to="/account" icon={<Settings size={20} />} title="Sharing settings" text="Choose what gets shared and with whom." tint="gold" /></div><div className="resource-banner"><div className="resource-icon"><Heart size={22} /></div><div><b>Need immediate help?</b><p>Use SOS to share your location with your trusted people.</p></div><Link to="/home" className="button-quiet">Go to safety tools <ArrowRight size={15} /></Link></div></div>;
}

function ToolCard({ to, icon, title, text, tint }: { to: string; icon: ReactNode; title: string; text: string; tint: string }) {
  return <Link to={to} className="tool-card surface-card"><div className={`card-icon ${tint}`}>{icon}</div><h3>{title}</h3><p>{text}</p><span className="tool-arrow"><ArrowRight size={17} /></span></Link>;
}

function EvidencePage() {
  const [images, setImages] = useState<EvidenceItem[]>([]);
  const [recordings, setRecordings] = useState<EvidenceItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<"image" | "recording">("image");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [settings, setSettings] = useState<{ evidenceSaveMode: "automatic" | "manual"; autoSendPolice: boolean; autoSendTraffic: boolean; autoSendContactIds: string[] }>();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const refresh = useCallback(async () => {
    const [imageData, recordingData, settingsData, contactData] = await Promise.all([
      api<{ images: EvidenceItem[] }>("/api/evidence/images"),
      api<{ recordings: EvidenceItem[] }>("/api/evidence/recordings"),
      api<typeof settings>("/api/settings"),
      api<{ contacts: Contact[] }>("/api/contacts"),
    ]);
    setImages(imageData.images); setRecordings(recordingData.recordings); setSettings(settingsData); setContacts(contactData.contacts);
  }, []);
  useEffect(() => { void refresh().catch((err) => setError(friendlyError(err))); }, [refresh]);
  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const body = new FormData(); body.append("file", file);
      const result = await api<{ id: string; kind: string }>("/api/evidence/" + (kind === "image" ? "images" : "recordings"), { method: "POST", body });
      setSuccess(`${kind === "image" ? "Image" : "Recording"} saved to your private evidence.`);
      setFile(null);
      const input = document.getElementById("evidence-file") as HTMLInputElement | null;
      if (input) input.value = "";
      setImages((current) => kind === "image" ? [{ ...result, url: "", createdAt: new Date().toISOString() }, ...current] : current);
      setRecordings((current) => kind === "recording" ? [{ ...result, url: "", createdAt: new Date().toISOString() }, ...current] : current);
      await refresh();
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  async function remove(item: EvidenceItem) {
    if (!window.confirm("Delete this saved evidence?")) return;
    try { await api(`/api/evidence/${item.id}`, { method: "DELETE" }); setImages((current) => current.filter((entry) => entry.id !== item.id)); setRecordings((current) => current.filter((entry) => entry.id !== item.id)); }
    catch (err) { setError(friendlyError(err)); }
  }
  async function saveSettings(patch: Partial<NonNullable<typeof settings>>) {
    if (!settings) return;
    const updated = { ...settings, ...patch };
    setSettings(updated);
    try { const result = await api<{ user: NonNullable<typeof settings> }>("/api/settings", { method: "PUT", body: JSON.stringify(updated) }); setSettings(result.user); }
    catch (err) { setError(friendlyError(err)); setSettings(settings); }
  }
  return <div className="page-stack"><PageTitle eyebrow="PRIVATE TOOLS" title="My evidence" description="Keep important images and recordings in your own private media space." /><div className="two-column evidence-layout"><section className="surface-card upload-card"><div className="card-heading"><div className="card-icon purple"><CloudUpload size={19} /></div><div><h3>Add a file</h3><p>Only you can view your saved evidence.</p></div></div><form className="form-stack" onSubmit={(event) => void upload(event)}><div className="segmented-control"><button type="button" className={kind === "image" ? "active" : ""} onClick={() => { setKind("image"); setFile(null); }}><FileImage size={16} /> Image</button><button type="button" className={kind === "recording" ? "active" : ""} onClick={() => { setKind("recording"); setFile(null); }}><FileAudio2 size={16} /> Recording</button></div><label className="upload-drop" htmlFor="evidence-file"><input id="evidence-file" type="file" accept={kind === "image" ? "image/*" : "audio/*"} onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><span className="upload-symbol"><Paperclip size={21} /></span><b>{file?.name ?? `Choose an ${kind === "image" ? "image" : "audio"} file`}</b><small>{kind === "image" ? "JPEG, PNG or WebP" : "Audio recordings"}</small></label><ActionButton type="submit" className="button-primary button-wide" disabled={!file || busy}>{busy ? "Saving…" : "Save privately"} <ArrowRight size={15} /></ActionButton></form><div className="form-footnote"><ShieldCheck size={15} /> Uploads use private, authenticated storage.</div></section><section className="surface-card sharing-settings"><div className="card-heading"><div className="card-icon blue"><Settings size={18} /></div><div><h3>Sharing preferences</h3><p>You're always in control.</p></div></div>{settings ? <div className="preference-list"><div className="preference-row"><div><b>Save & share automatically</b><small>Also send to the people selected below.</small></div><Toggle checked={settings.evidenceSaveMode === "automatic"} onChange={(checked) => void saveSettings({ evidenceSaveMode: checked ? "automatic" : "manual" })} /></div><div className="preference-row"><div><b>Share with police</b><small>Only when location is included.</small></div><Toggle checked={settings.autoSendPolice} onChange={(checked) => void saveSettings({ autoSendPolice: checked })} /></div><div className="preference-row"><div><b>Share with traffic police</b><small>Uses the same test safety rules.</small></div><Toggle checked={settings.autoSendTraffic} onChange={(checked) => void saveSettings({ autoSendTraffic: checked })} /></div><div className="contact-checkboxes"><b>Trusted people</b>{contacts.map((contact) => <label key={contact.id}><input type="checkbox" checked={settings.autoSendContactIds.includes(contact.id)} onChange={(event) => { const ids = event.target.checked ? [...settings.autoSendContactIds, contact.id] : settings.autoSendContactIds.filter((id) => id !== contact.id); void saveSettings({ autoSendContactIds: ids }); }} />{contact.name}</label>)}</div></div> : <div className="loading-inline">Loading your settings…</div>}</section></div>{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}{success && <Notice tone="success" onClose={() => setSuccess("")}>{success}</Notice>}<section className="surface-card saved-evidence"><div className="section-heading compact"><div><div className="eyebrow">YOUR PRIVATE SPACE</div><h2>Saved files</h2></div><span className="tag tag-lilac">{images.length + recordings.length} FILES</span></div>{images.length + recordings.length ? <div className="evidence-grid">{[...images.map((item) => ({ ...item, kind: "image" })), ...recordings.map((item) => ({ ...item, kind: "recording" }))].map((item) => <div key={item.id} className="evidence-item"><div className={`evidence-thumb ${item.kind === "recording" ? "audio-thumb" : ""}`}>{item.kind === "recording" ? <Mic2 size={25} /> : <FileImage size={25} />}</div><div><b>{item.kind === "recording" ? "Audio recording" : "Image"}</b><small>{new Date(item.createdAt).toLocaleDateString()}</small></div>{item.url && <a className="icon-button" href={item.url} target="_blank" rel="noreferrer" aria-label="View secure file"><ArrowDownToLine size={16} /></a>}<IconButton label="Delete evidence" onClick={() => void remove(item)}><Trash2 size={16} /></IconButton></div>)}</div> : <div className="empty-row"><div className="empty-icon"><FileImage size={20} /></div><span>No files saved yet.</span><span className="muted">Your evidence stays private to your account.</span></div>}</section></div>;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={checked} className={`toggle ${checked ? "toggle-on" : ""}`} onClick={() => onChange(!checked)}><span /></button>;
}

function ProfessionalsPage() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Professional[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function search(event?: FormEvent) {
    event?.preventDefault(); setBusy(true); setError("");
    try { const data = await api<{ professionals: Professional[] }>("/api/professionals/search", { method: "POST", body: JSON.stringify({ query: query || undefined, language: "english" }) }); setItems(data.professionals); }
    catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  return <div className="page-stack"><PageTitle eyebrow="SUPPORT IN ADDIS ABABA" title="Find a professional" description="Search for psychologists and psychiatrists. Check details with the provider before visiting." /><form className="search-bar surface-card" onSubmit={(event) => void search(event)}><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a neighborhood, like Bole" aria-label="Search professionals" /><ActionButton className="button-primary" type="submit" disabled={busy}>{busy ? "Searching…" : "Search"} <ArrowRight size={15} /></ActionButton></form>{error && <Notice tone="error">{error}</Notice>}<div className="source-note"><Sparkles size={15} /> Results are AI-assisted and based on public information. Always verify current details with the provider.</div>{items.length ? <div className="professional-list">{items.map((item, index) => <article key={`${item.name}-${index}`} className="surface-card professional-card"><div className="professional-avatar">{item.type.toLowerCase().includes("psychi") ? <Heart size={20} /> : <MessageCircle size={20} />}</div><div className="professional-details"><span className="tag tag-lilac">{item.type}</span><h3>{item.name}</h3><p>{[item.address, item.subCity].filter(Boolean).join(" · ") || "Addis Ababa"}</p>{item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noreferrer">View source <ArrowRight size={13} /></a>}</div><a className="call-professional" href={`tel:${item.phone}`}><Phone size={16} /> {item.phone}</a></article>)}</div> : <div className="surface-card empty-block"><div className="empty-icon"><Compass size={20} /></div><b>{busy ? "Looking for support…" : "A little help is a good place to start."}</b><p>{busy ? "This can take a moment." : "Search by neighborhood to find public listings."}</p></div>}</div>;
}

function DriverReportsPage() {
  const [plate, setPlate] = useState("");
  const [results, setResults] = useState<DriverReport[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function search(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await api<{ reports: DriverReport[] }>(`/api/driver-reports/search?plate=${encodeURIComponent(plate)}`); setResults(result.reports); }
    catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await api<DriverReport>("/api/driver-reports", { method: "POST", body: JSON.stringify({ platform: form.get("platform"), plateNumber: form.get("plateNumber"), driverName: form.get("driverName"), description: form.get("description") }) });
      setNotice(`Report submitted. Its status is ${result.status}.`);
      formElement.reset();
    } catch (err) { setError(friendlyError(err)); }
  }
  return <div className="page-stack"><PageTitle eyebrow="COMMUNITY SAFETY" title="Ride safety reports" description="Review approved reports by plate, or share a concern. Please keep reports factual." /><div className="two-column"><section className="surface-card"><div className="card-heading"><div className="card-icon blue"><Search size={18} /></div><div><h3>Search by plate</h3><p>Only approved reports are shown.</p></div></div><form className="search-form" onSubmit={(event) => void search(event)}><Field label="Plate number" value={plate} onChange={setPlate} placeholder="AA-12345" required /><ActionButton className="button-primary" type="submit" disabled={busy}>{busy ? "Searching…" : "Search"} <Search size={15} /></ActionButton></form>{results.map((item) => <div className="driver-result" key={item.id}><span className="tag tag-blue">{item.platform}</span><b>{item.plateNumber}</b><span>{item.driverName}</span><p>{item.description}</p></div>)}{results.length === 0 && <p className="muted small-text">{busy ? "Searching reports…" : "Search results will appear here."}</p>}</section>  <section className="surface-card"><div className="card-heading"><div className="card-icon purple"><Shield size={18} /></div><div><h3>Share a report</h3><p>Reports may be reviewed before publishing.</p></div></div><form className="form-stack" onSubmit={(event) => void submitReport(event)}><label className="field"><span>Platform</span><select name="platform" defaultValue="ride"><option value="ride">Ride</option><option value="yango">Yango</option><option value="feres">Feres</option><option value="other">Other</option></select></label><label className="field"><span>Plate number</span><input name="plateNumber" placeholder="AA-12345" required /></label><label className="field"><span>Driver name</span><input name="driverName" placeholder="Name, if known" required /></label><label className="field"><span>What happened?</span><textarea name="description" rows={3} placeholder="Share only what you know to be true." required /></label><ActionButton type="submit" className="button-primary button-wide">Submit for review <ArrowRight size={15} /></ActionButton></form></section></div>{error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}</div>;
}

function AccountPage({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [settings, setSettings] = useState<{ evidenceSaveMode: "automatic" | "manual"; autoSendPolice: boolean; autoSendTraffic: boolean; autoSendContactIds: string[] }>();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    const [preferences, people] = await Promise.all([
      api<NonNullable<typeof settings>>("/api/settings"),
      api<{ contacts: Contact[] }>("/api/contacts"),
    ]);
    setSettings(preferences); setContacts(people.contacts);
  }, []);
  useEffect(() => { void load().catch((err) => setError(friendlyError(err))); }, [load]);
  async function update(patch: Partial<NonNullable<typeof settings>>) {
    if (!settings) return;
    const before = settings;
    setSettings({ ...settings, ...patch });
    try {
      const result = await api<{ user: NonNullable<typeof settings> }>("/api/settings", { method: "PUT", body: JSON.stringify(patch) });
      setSettings(result.user); setNotice("Your sharing preferences are saved.");
    } catch (err) { setSettings(before); setError(friendlyError(err)); }
  }
  async function logoutAll() {
    try { await api("/api/auth/logout-all", { method: "POST" }); } catch { /* local sign-out remains available */ }
    onLogout();
  }
  return <div className="page-stack"><PageTitle eyebrow="YOUR ACCOUNT" title="Your account" description="Your information and sharing choices stay in your hands." /><div className="two-column"><section className="surface-card"><div className="profile-large"><span className="avatar avatar-xl">{user.name.slice(0, 1).toUpperCase()}</span><div><h2>{user.name}</h2><p>{user.phone}</p></div></div><div className="account-facts"><div><span>Telegram</span><b className={user.telegramLinked ? "text-success" : "text-muted"}>{user.telegramLinked ? "Connected" : "Not connected"}</b></div><div><span>Account status</span><b>{user.isBlocked ? "Limited" : "Active"}</b></div></div><Link to="/telegram-link" className="button-quiet button-wide">{user.telegramLinked ? "Telegram connection" : "Connect Telegram"} <ArrowRight size={15} /></Link><button className="button-quiet button-wide logout-action" onClick={() => void logoutAll()}><LogOut size={15} /> Sign out of all devices</button></section><section className="surface-card"><div className="card-heading"><div className="card-icon purple"><Settings size={18} /></div><div><h3>Sharing preferences</h3><p>Evidence sharing is optional and can be changed anytime.</p></div></div>{settings ? <div className="preference-list"><div className="preference-row"><div><b>Save & share evidence automatically</b><small>Files are also sent to selected recipients.</small></div><Toggle checked={settings.evidenceSaveMode === "automatic"} onChange={(checked) => void update({ evidenceSaveMode: checked ? "automatic" : "manual" })} /></div><div className="preference-row"><div><b>Police</b><small>Share evidence when location is included.</small></div><Toggle checked={settings.autoSendPolice} onChange={(checked) => void update({ autoSendPolice: checked })} /></div><div className="preference-row"><div><b>Traffic police</b><small>Shares with test-mode protections.</small></div><Toggle checked={settings.autoSendTraffic} onChange={(checked) => void update({ autoSendTraffic: checked })} /></div><div className="contact-checkboxes"><b>Trusted people</b>{contacts.length ? contacts.map((contact) => <label key={contact.id}><input type="checkbox" checked={settings.autoSendContactIds.includes(contact.id)} onChange={(event) => { const ids = event.target.checked ? [...settings.autoSendContactIds, contact.id] : settings.autoSendContactIds.filter((id) => id !== contact.id); void update({ autoSendContactIds: ids }); }} />{contact.name}</label>) : <small>Add trusted people first to select them here.</small>}</div></div> : <div className="loading-inline">Loading your preferences…</div>}</section></div>{error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}</div>;
}

function HistoryPage() {
  const [reports, setReports] = useState<SosReport[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { void api<{ reports: SosReport[] }>("/api/sos/history").then((data) => setReports(data.reports)).catch((err) => setError(friendlyError(err))); }, []);
  return <div className="page-stack"><PageTitle eyebrow="YOUR ACTIVITY" title="SOS history" description="A private record of the safety alerts sent from your account." /><section className="surface-card history-card">{error && <Notice tone="error">{error}</Notice>}{reports.length ? <div className="history-list">{reports.map((report) => <HistoryRow key={report.id} report={report} />)}</div> : <div className="empty-block"><div className="empty-icon"><ShieldCheck size={20} /></div><b>No SOS activity yet.</b><p>This record is private to your account.</p></div>}</section></div>;
}

function BlockedPage({ user }: { user: User }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function requestReview(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await api("/api/unblock-requests", { method: "POST", body: JSON.stringify({ message }) }); setSent(true); }
    catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  return <div className="blocked-page"><div className="blocked-brand"><Brand /><QuickExit /></div><section className="blocked-card surface-card"><div className="blocked-symbol"><ShieldAlert size={27} /></div><div className="eyebrow">ACCOUNT REVIEW</div><h1>Your account is temporarily limited</h1><p>You can still check your account status and request a review. A person on the support team will review your message.</p><div className="status-summary"><span>Account</span><b>{user.name}</b><span>Invalid report count</span><b>{user.invalidCount}</b></div>{sent ? <Notice tone="success">Your review request was sent. You can sign out or return later to check for updates.</Notice> : <form className="form-stack" onSubmit={(event) => void requestReview(event)}><label className="field"><span>What would you like the team to know?</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={4} minLength={1} required placeholder="Please explain why you are requesting a review." /></label>{error && <Notice tone="error">{error}</Notice>}<ActionButton type="submit" className="button-primary button-wide" disabled={busy}>{busy ? "Sending request…" : "Request a review"} <ArrowRight size={16} /></ActionButton></form>}<button className="button-quiet button-wide" onClick={() => { setUserToken(null); window.location.assign("/"); }}><LogOut size={15} /> Sign out</button></section></div>;
}

type AdminTab = "overview" | "users" | "reports" | "settings" | "papers" | "drivers" | "questionnaires" | "telegram" | "password";
const adminNav: Array<{ id: AdminTab; label: string; icon: typeof Home }> = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "users", label: "People", icon: UsersRound },
  { id: "reports", label: "SOS & reviews", icon: Siren },
  { id: "settings", label: "App settings", icon: Settings },
  { id: "papers", label: "Research papers", icon: BookOpen },
  { id: "drivers", label: "Driver reports", icon: ShieldCheck },
  { id: "questionnaires", label: "Questionnaires", icon: ClipboardList },
  { id: "telegram", label: "Telegram groups", icon: Send },
  { id: "password", label: "Password", icon: Shield },
];

function AdminApp() {
  const [adminToken, setAdminTokenState] = useState(getAdminToken());
  const [tab, setTab] = useState<AdminTab>("overview");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Record<string, unknown>>({});
  const [settings, setSettings] = useState<Record<string, string | number | boolean>>({});

  const loadTab = useCallback(async (selected: AdminTab) => {
    if (!adminToken) return;
    setError("");
    try {
      if (selected === "overview" || selected === "users") {
        const [users, reports, unblock, drivers] = await Promise.all([
          api<{ users: unknown[] }>("/api/admin/users", { admin: true }),
          api<{ reports: unknown[] }>("/api/admin/sos-reports", { admin: true }),
          api<{ requests: unknown[] }>("/api/admin/unblock-requests", { admin: true }),
          api<{ reports: unknown[] }>("/api/admin/driver-reports", { admin: true }),
        ]);
        setData((current) => ({ ...current, users: users.users, reports: reports.reports, requests: unblock.requests, drivers: drivers.reports }));
      } else if (selected === "reports") {
        const [reports, requests] = await Promise.all([
          api<{ reports: unknown[] }>("/api/admin/sos-reports", { admin: true }),
          api<{ requests: unknown[] }>("/api/admin/unblock-requests", { admin: true }),
        ]);
        setData((current) => ({ ...current, reports: reports.reports, requests: requests.requests }));
      } else if (selected === "settings") {
        const result = await api<Record<string, string | number | boolean>>("/api/admin/settings", { admin: true });
        setSettings(result);
      } else if (selected === "papers") {
        const result = await api<{ papers: unknown[] }>("/api/admin/papers", { admin: true });
        setData((current) => ({ ...current, papers: result.papers }));
      } else if (selected === "drivers") {
        const result = await api<{ reports: unknown[] }>("/api/admin/driver-reports", { admin: true });
        setData((current) => ({ ...current, drivers: result.reports }));
      }
    } catch (err) { setError(friendlyError(err)); }
  }, [adminToken]);
  useEffect(() => { void loadTab(tab); }, [tab, loadTab]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ token: string }>("/api/admin/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }), token: null });
      setAdminToken(result.token); setAdminTokenState(result.token);
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  async function mutate(path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) {
    setBusy(true); setError(""); setNotice("");
    try {
      if (method !== "GET") {
        await api(path, { method, body: body === undefined ? undefined : JSON.stringify(body), admin: true });
        setNotice("Update saved.");
      }
      await loadTab(tab);
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  function logout() { setAdminToken(null); setAdminTokenState(null); setData({}); }

  if (!adminToken) return <AdminLogin onSubmit={login} busy={busy} error={error} />;
  const list = (key: string) => Array.isArray(data[key]) ? data[key] as Array<Record<string, unknown>> : [];
  return <div className="admin-shell"><aside className="admin-sidebar"><div className="sidebar-brand"><Brand /><span className="admin-pill">ADMIN</span></div><div className="sidebar-label">MANAGEMENT</div><nav className="side-nav">{adminNav.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTab(id)} className={tab === id ? "nav-active" : ""}><Icon size={18} /><span>{label}</span></button>)}</nav><div className="sidebar-bottom"><button className="account-link admin-logout" onClick={logout}><LogOut size={17} />Sign out</button><Link className="button-quiet button-wide" to="/home"><ArrowLeft size={15} /> User app</Link></div></aside><main className="admin-main"><header className="admin-topbar"><div><div className="eyebrow">LANCHY SAFE · ADMIN</div><h1>{adminNav.find((item) => item.id === tab)?.label}</h1></div><QuickExit /></header><div className="admin-content">{error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice>}{tab === "overview" && <AdminOverview users={list("users")} reports={list("reports")} requests={list("requests")} drivers={list("drivers")} onSelect={setTab} />}{tab === "users" && <AdminUsers users={list("users")} onMutate={mutate} busy={busy} />}{tab === "reports" && <AdminReports reports={list("reports")} requests={list("requests")} onMutate={mutate} busy={busy} />}{tab === "settings" && <AdminSettings settings={settings} setSettings={setSettings} onSave={() => void mutate("/api/admin/settings", "PUT", settings)} busy={busy} />}{tab === "papers" && <AdminPapers papers={list("papers")} onMutate={mutate} busy={busy} />}{tab === "drivers" && <AdminDrivers reports={list("drivers")} onMutate={mutate} busy={busy} />}{tab === "questionnaires" && <AdminQuestionnaires onMutate={mutate} busy={busy} />}{tab === "telegram" && <AdminTelegram onMutate={mutate} busy={busy} />}{tab === "password" && <AdminPassword onMutate={mutate} busy={busy} />}</div></main></div>;
}

function AdminLogin({ onSubmit, busy, error }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; busy: boolean; error: string }) {
  return <main className="auth-page admin-login-page"><div className="auth-top"><Brand /><QuickExit /></div><section className="auth-card admin-login-card"><div className="card-icon purple"><Shield size={19} /></div><div className="eyebrow">RESTRICTED ACCESS</div><h1>Admin sign in</h1><p className="muted">Use your administrator account to continue.</p><form className="form-stack" onSubmit={onSubmit}><label className="field"><span>Email</span><input name="email" type="email" autoComplete="username" required /></label><label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>{error && <Notice tone="error">{error}</Notice>}<ActionButton type="submit" className="button-primary button-wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <ArrowRight size={15} /></ActionButton></form></section></main>;
}

function AdminOverview({ users, reports, requests, drivers, onSelect }: { users: Array<Record<string, unknown>>; reports: Array<Record<string, unknown>>; requests: Array<Record<string, unknown>>; drivers: Array<Record<string, unknown>>; onSelect: (tab: AdminTab) => void }) {
  return <div className="page-stack"><div className="admin-stat-grid">{[{ label: "People", count: users.length, icon: UsersRound }, { label: "SOS reports", count: reports.length, icon: Siren }, { label: "Review requests", count: requests.filter((item) => item.status === "pending").length, icon: Bell }, { label: "Driver reports", count: drivers.length, icon: ShieldCheck }].map(({ label, count, icon: Icon }) => <div className="surface-card admin-stat" key={label}><div className="card-icon purple"><Icon size={18} /></div><span>{label}</span><b>{count}</b></div>)}</div><section className="surface-card admin-welcome"><div className="card-icon blue"><ShieldCheck size={20} /></div><h2>Welcome to your safety dashboard</h2><p>Review reports and requests thoughtfully. Only access personal information needed for moderation.</p><button className="button-quiet" onClick={() => onSelect("reports")}>Review pending items <ArrowRight size={15} /></button></section></div>;
}

function AdminUsers({ users, onMutate, busy }: { users: Array<Record<string, unknown>>; onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  return <section className="surface-card admin-table-card"><h2>People</h2><p className="muted">Personal identifiers are limited to what is needed for account support.</p><div className="table-scroll"><table><thead><tr><th>Name</th><th>Phone</th><th>Telegram</th><th>Status</th><th>Invalid reports</th><th /></tr></thead><tbody>{users.map((user) => <tr key={String(user.id)}><td>{String(user.name)}</td><td>{String(user.phone)}</td><td>{user.telegramLinked ? "Linked" : "Not linked"}</td><td><span className={`status-pill status-${user.isBlocked ? "invalid" : "valid"}`}>{user.isBlocked ? "Limited" : "Active"}</span></td><td>{String(user.invalidCount)}</td><td><button className="table-action" disabled={busy} onClick={() => void onMutate(`/api/admin/users/${String(user.id)}/${user.isBlocked ? "unblock" : "block"}`, "PUT")}>{user.isBlocked ? "Unblock" : "Block"}</button></td></tr>)}</tbody></table></div></section>;
}

function AdminReports({ reports, requests, onMutate, busy }: { reports: Array<Record<string, unknown>>; requests: Array<Record<string, unknown>>; onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  return <div className="page-stack"><section className="surface-card admin-table-card"><h2>SOS reports</h2><p className="muted">Review alert validity and delivery status.</p><div className="table-scroll"><table><thead><tr><th>Person</th><th>Time</th><th>Validity</th><th>Delivery summary</th></tr></thead><tbody>{reports.map((report) => { const user = report.user as Record<string, unknown> | undefined; const deliveries = Array.isArray(report.deliveries) ? report.deliveries as Array<Record<string, unknown>> : []; return <tr key={String(report.id)}><td>{String(user?.name ?? "—")}</td><td>{report.time ? new Date(String(report.time)).toLocaleString() : "—"}</td><td><span className={`status-pill status-${String(report.validity)}`}>{String(report.validity)}</span></td><td>{deliveries.map((item) => `${String(item.type)}: ${String(item.status)}`).join(" · ") || "—"}</td></tr>; })}</tbody></table></div></section><section className="surface-card admin-table-card"><h2>Unblock requests</h2><p className="muted">Requests for review from blocked users.</p><div className="admin-request-list">{requests.filter((request) => request.status === "pending").map((request) => <article className="review-request" key={String(request.id)}><b>{String((request.user as Record<string, unknown> | undefined)?.name ?? "User")}</b><p>{String(request.message)}</p><div><ActionButton className="button-quiet" disabled={busy} onClick={() => void onMutate(`/api/admin/unblock-requests/${String(request.id)}`, "PUT", { action: "reject" })}>Reject</ActionButton><ActionButton className="button-primary" disabled={busy} onClick={() => void onMutate(`/api/admin/unblock-requests/${String(request.id)}`, "PUT", { action: "approve" })}>Approve</ActionButton></div></article>)}</div>{requests.filter((request) => request.status === "pending").length === 0 && <div className="empty-row"><span>No pending requests.</span></div>}</section></div>;
}

function AdminSettings({ settings, setSettings, onSave, busy }: { settings: Record<string, string | number | boolean>; setSettings: (value: Record<string, string | number | boolean>) => void; onSave: () => void; busy: boolean }) {
  const fields: Array<{ key: string; label: string; type: "number" | "text" | "checkbox"; min?: number; max?: number }> = [
    { key: "maxInvalidReports", label: "Maximum invalid reports", type: "number", min: 1, max: 100 },
    { key: "aiQuestionCount", label: "Risk questionnaire length", type: "number", min: 1, max: 20 },
    { key: "mythQuizCount", label: "Myth quiz length", type: "number", min: 1, max: 20 },
    { key: "driverReportsAutoPublish", label: "Auto-publish driver reports", type: "checkbox" },
    { key: "testMode", label: "Test mode (keeps authority messages away from real stations)", type: "checkbox" },
    { key: "testRecipientPhone", label: "Test recipient phone", type: "text" },
    { key: "fallbackPolicePhone", label: "Fallback police phone", type: "text" },
    { key: "fallbackTrafficPhone", label: "Fallback traffic phone", type: "text" },
  ];
  return <section className="surface-card admin-form-card"><h2>App settings</h2><p className="muted">These settings apply across the user app. Keep test mode on while validating integrations.</p><div className="admin-settings-grid">{fields.map((field) => <label className={field.type === "checkbox" ? "admin-setting-switch" : "field"} key={field.key}><span>{field.label}</span>{field.type === "checkbox" ? <Toggle checked={Boolean(settings[field.key])} onChange={(checked) => setSettings({ ...settings, [field.key]: checked })} /> : <input type={field.type} min={field.min} max={field.max} value={String(settings[field.key] ?? "")} onChange={(event) => setSettings({ ...settings, [field.key]: field.type === "number" ? Number(event.target.value) : event.target.value })} />}</label>)}</div><ActionButton className="button-primary" onClick={onSave} disabled={busy}>Save settings <Check size={15} /></ActionButton></section>;
}

function AdminPapers({ papers, onMutate, busy }: { papers: Array<Record<string, unknown>>; onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    try {
      if (file) { const body = new FormData(); body.append("file", file); if (title) body.append("title", title); await api("/api/admin/papers", { method: "POST", body, admin: true }); }
      else await api("/api/admin/papers", { method: "POST", body: JSON.stringify({ title, text }), admin: true });
      setTitle(""); setText(""); setFile(null); await onMutate("/api/admin/papers", "GET");
    } catch (err) { setError(friendlyError(err)); }
  }
  return <div className="page-stack"><section className="surface-card admin-form-card"><h2>Add research</h2><p className="muted">Text and PDFs provide source material for Mekta and questionnaires.</p><form className="form-stack" onSubmit={(event) => void submit(event)}><Field label="Paper title" value={title} onChange={setTitle} placeholder="Research title" /><label className="field"><span>Paste research text</span><textarea value={text} onChange={(event) => setText(event.target.value)} rows={5} placeholder="Paste text here, or choose a PDF below." /></label><label className="field"><span>Or choose PDF</span><input type="file" accept="application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label>{error && <Notice tone="error">{error}</Notice>}<ActionButton type="submit" className="button-primary" disabled={busy || (!text && !file)}>Upload research <ArrowRight size={15} /></ActionButton></form></section><section className="surface-card admin-table-card"><h2>Research library</h2>{papers.map((paper) => <div className="paper-row" key={String(paper.id)}><div className="card-icon blue"><BookOpen size={17} /></div><div><b>{String(paper.title)}</b><small>{String(paper.createdAt ?? "")}</small></div><IconButton label="Delete paper" onClick={() => void onMutate(`/api/admin/papers/${String(paper.id)}`, "DELETE")}><Trash2 size={16} /></IconButton></div>)}</section></div>;
}

function AdminDrivers({ reports, onMutate, busy }: { reports: Array<Record<string, unknown>>; onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  return <section className="surface-card admin-table-card"><h2>Driver reports</h2><p className="muted">Review reports before publishing them in the user app.</p><div className="table-scroll"><table><thead><tr><th>Plate</th><th>Driver</th><th>Platform</th><th>Description</th><th>Status</th></tr></thead><tbody>{reports.map((report) => <tr key={String(report.id)}><td>{String(report.plateNumber)}</td><td>{String(report.driverName)}</td><td>{String(report.platform)}</td><td className="table-description">{String(report.description)}</td><td><select disabled={busy} value={String(report.status)} onChange={(event) => void onMutate(`/api/admin/driver-reports/${String(report.id)}`, "PUT", { status: event.target.value })}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></td></tr>)}</tbody></table></div></section>;
}

function AdminQuestionnaires({ onMutate, busy }: { onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  return <section className="surface-card admin-form-card"><h2>Rebuild questionnaires</h2><p className="muted">Regenerate from the currently uploaded research and configured question count.</p><div className="admin-action-row"><ActionButton className="button-quiet" disabled={busy} onClick={() => void onMutate("/api/admin/questionnaires/regenerate", "POST", { module: "risk" })}><ShieldCheck size={16} /> Rebuild risk questionnaire</ActionButton><ActionButton className="button-primary" disabled={busy} onClick={() => void onMutate("/api/admin/questionnaires/regenerate", "POST", { module: "myths" })}><CircleHelp size={16} /> Rebuild myths quiz</ActionButton></div></section>;
}

function AdminTelegram({ onMutate, busy }: { onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  return <section className="surface-card admin-form-card"><h2>Link a Telegram group</h2><p className="muted">Add the bot to a group and use <code>/register</code>, then map the chat to a phone number here.</p><form className="form-stack" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); void onMutate("/api/admin/telegram-group-link", "POST", { phone: form.get("phone"), chatId: form.get("chatId") }); }}><label className="field"><span>Phone number</span><input name="phone" placeholder="09…" required /></label><label className="field"><span>Telegram group chat ID</span><input name="chatId" placeholder="-100…" required /></label><ActionButton type="submit" className="button-primary" disabled={busy}>Link group <Send size={15} /></ActionButton></form></section>;
}

function AdminPassword({ onMutate, busy }: { onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  return <section className="surface-card admin-form-card"><h2>Change admin password</h2><form className="form-stack" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); void onMutate("/api/admin/password", "PUT", { currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") }); event.currentTarget.reset(); }}><label className="field"><span>Current password</span><input name="currentPassword" type="password" required /></label><label className="field"><span>New password</span><input name="newPassword" type="password" minLength={6} maxLength={100} required /></label><ActionButton type="submit" className="button-primary" disabled={busy}>Update password <Check size={15} /></ActionButton></form></section>;
}

export default function App() {
  const [token, setToken] = useState(getUserToken());
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) { setUser(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    api<{ user: User }>("/api/auth/me")
      .then((result) => { if (active) setUser(result.user); })
      .catch(() => {
        if (active) {
          setUserToken(null);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const onLogin = (nextToken: string, nextUser: User) => {
    setUserToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  };
  const logout = () => {
    setUserToken(null);
    setToken(null);
    setUser(null);
  };

  return (
    <Routes>
      <Route path="/" element={loading ? <Loading /> : token ? <Navigate to={user?.isBlocked ? "/blocked" : "/home"} replace /> : <AuthPage onLogin={onLogin} />} />
      <Route path="/admin/*" element={<AdminApp />} />
      <Route element={<RequireUser user={user} loading={loading} />}>
        <Route path="/home" element={user ? <HomePage user={user} /> : <Loading />} />
        <Route path="/home/history" element={<HistoryPage />} />
        <Route path="/contacts" element={<ContactsPage />} />
        <Route path="/telegram-link" element={user ? <TelegramPage user={user} /> : <Loading />} />
        <Route path="/mekta" element={<ChatPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/tools/*" element={<ToolsPage />} />
        <Route path="/account" element={user ? <AccountPage user={user} onLogout={logout} /> : <Loading />} />
        <Route path="/blocked" element={user ? <BlockedPage user={user} /> : <Loading />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
  );
}

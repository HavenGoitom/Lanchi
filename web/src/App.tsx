import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, Bell, BookOpen, Check, ChevronLeft,
  ChevronRight, CircleHelp, ClipboardList, Clock3, CloudUpload, Compass, Copy, FileAudio2, FileImage,
  Heart, Home, LogOut, Menu, MessageCircle, Mic2, Paperclip, Phone, Plus, Search,
  Send, Settings, Shield, ShieldAlert, ShieldCheck, Siren, Sparkles, Trash2, UsersRound, X,
} from "lucide-react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { BrandMark, Mekta } from "./Brand";
import {
  api, friendlyError, getAdminToken, getUserToken, logoutSession, setAdminToken, setUserToken,
  type User,
} from "./api";
import { FloatingLanguageSwitcher, useLanguage } from "./i18n";

type Contact = { id: string; name: string; phone?: string; linked: boolean };
type SosResult = {
  kind: "test" | "place";
  category: string;
  name: string;
  label?: string | null;
  phone?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  sourceUrl?: string | null;
};
type SosSource = { title?: string; uri: string };
type SosReport = {
  id: string;
  occurredAt: string;
  validity: string;
  deliveryMode?: "test" | "real";
  police?: { name?: string; phone?: string; address?: string };
  traffic?: { name?: string; phone?: string; address?: string };
  results?: SosResult[];
  sources?: { police?: SosSource[]; traffic?: SosSource[] };
  deliveries?: Array<{ type: string; name?: string; phone?: string; status: string }>;
};
type EvidenceItem = { id: string; kind: string; url: string; createdAt: string; lat?: number | null; lng?: number | null };
type Professional = { name: string; type: string; phone: string; address: string; subCity: string; sourceUrl: string };
type DriverReport = { id: string; platform: string; plateNumber: string; driverName: string; description: string; status: string; createdAt: string };
type MentalHealthFacility = {
  id: string; facilityName: string; facilityCategory: string; description: string;
  city: string; subCity: string; specificLocation: string;
  phoneNumbers: string[]; services: string[]; sourceUrl: string;
  verificationStatus: string; lastVerifiedAt: string | null; createdAt: string; updatedAt: string;
};
const FACILITY_CATEGORY_KEYS = ["psychiatric_hospital", "psychiatry", "psychology", "counselling", "psychotherapy", "rehabilitation", "mental_health", "general_hospital"];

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
  label, value, onChange, type = "text", placeholder, required = false, autoComplete, maxLength, inputMode, hint,
}: {
  label: string; value: string; onChange: (value: string) => void; type?: string;
  placeholder?: string; required?: boolean; autoComplete?: string; maxLength?: number;
  inputMode?: "text" | "numeric" | "tel" | "email"; hint?: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} autoComplete={autoComplete} maxLength={maxLength} inputMode={inputMode} />
      {hint && <small className="field-hint">{hint}</small>}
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
  const { t } = useLanguage();
  return (
    <button className="quick-exit" onClick={() => window.location.replace("https://www.google.com")} title={t("quickExit")}>
      <ArrowRight size={14} /> {t("quickExit")}
    </button>
  );
}

const PASSWORD_RULES: Array<{ key: string; test: (value: string) => boolean }> = [
  { key: "pw.length", test: (value) => value.length >= 8 },
  { key: "pw.upper", test: (value) => /[A-Z]/.test(value) },
  { key: "pw.lower", test: (value) => /[a-z]/.test(value) },
  { key: "pw.number", test: (value) => /\d/.test(value) },
  { key: "pw.special", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

function AuthPage({ onLogin }: { onLogin: (token: string, user: User, link?: string) => void }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [faydaNumber, setFaydaNumber] = useState("");
  const [password, setPassword] = useState("");
  const [sosMode, setSosMode] = useState<"automatic" | "manual">("automatic");
  const [telegramUrl, setTelegramUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const isRegister = mode === "register";
  const faydaValid = /^\d{1,16}$/.test(faydaNumber);
  const passwordChecks = PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) }));
  const passwordValid = passwordChecks.every((rule) => rule.passed);
  const canSubmit = isRegister
    ? name.trim().length > 0 && phone.trim().length > 0 && faydaValid && passwordValid
    : phone.trim().length > 0 && password.length > 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!canSubmit) {
      setError(isRegister ? t("auth.invalidSubmit") : t("auth.emptyCredentials"));
      return;
    }
    setBusy(true);
    try {
      if (mode === "register" && !/^\d{16}$/.test(faydaNumber.trim())) {
        setError("Enter the 16-digit Fayda FAN number.");
        setBusy(false);
        return;
      }
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { phone, password } : { name, phone, faydaNumber, password, sosDefaultMode: sosMode };
      const result = await api<{ token: string; user: User; telegramLinkUrl?: string }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setTelegramUrl(result.telegramLinkUrl ?? "");
      onLogin(result.token, result.user, result.telegramLinkUrl);
      if (result.user.isBlocked) navigate("/blocked", { replace: true });
      else if (!result.user.telegramLinked) navigate("/telegram-link", { replace: true, state: { url: result.telegramLinkUrl } });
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
          <div className="eyebrow">{t("auth.storyEyebrow")}</div>
          <h1>{t("auth.storyTitle")}</h1>
          <p>{t("auth.storyBody")}</p>
          <div className="auth-creature"><Mekta /><span className="creature-sparkle sparkle-one">✦</span><span className="creature-sparkle sparkle-two">✧</span></div>
          <div className="privacy-chip"><ShieldCheck size={17} /> {t("auth.privacy")}</div>
        </section>
        <section className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); }}>{t("auth.login")}</button>
            <button className={mode === "register" ? "selected" : ""} onClick={() => { setMode("register"); setError(""); }}>{t("auth.register")}</button>
          </div>
          <h2>{mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}</h2>
          <p className="muted">{mode === "login" ? t("auth.loginSubtitle") : t("auth.registerSubtitle")}</p>
          <form onSubmit={submit} className="form-stack">
            {isRegister && <Field label={t("auth.name")} value={name} onChange={setName} placeholder={t("auth.namePlaceholder")} required autoComplete="name" />}
            <Field label={t("auth.phone")} value={phone} onChange={setPhone} placeholder={t("auth.phonePlaceholder")} required autoComplete="tel" />
            {isRegister && (
              <Field label={t("auth.fayda")} value={faydaNumber} onChange={(value) => setFaydaNumber(value.replace(/\D/g, "").slice(0, 16))} placeholder={t("auth.faydaPlaceholder")} required inputMode="numeric" maxLength={16} hint={t("auth.faydaHint")} />
            )}
            <Field label={t("auth.password")} value={password} onChange={setPassword} type="password" placeholder={t("auth.passwordPlaceholder")} required autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {isRegister && (
              <ul className="password-rules">
                {passwordChecks.map((rule) => (
                  <li key={rule.key} className={rule.passed ? "rule-passed" : "rule-pending"}>
                    {rule.passed ? <Check size={14} /> : <X size={14} />} {t(rule.key)}
                  </li>
                ))}
              </ul>
            )}
            {isRegister && (
              <div className="mode-choice">
                <span className="field-label">{t("auth.sosModeLabel")}</span>
                <div className="segmented-control">
                  <button type="button" className={sosMode === "automatic" ? "active" : ""} onClick={() => setSosMode("automatic")}>{t("auth.modeAutomatic")}</button>
                  <button type="button" className={sosMode === "manual" ? "active" : ""} onClick={() => setSosMode("manual")}>{t("auth.modeManual")}</button>
                </div>
                <small className="field-hint">{sosMode === "automatic" ? t("auth.modeAutomaticHint") : t("auth.modeManualHint")}</small>
              </div>
            )}
            {error && <Notice tone="error">{error}</Notice>}
            <ActionButton type="submit" className="button-primary button-wide" disabled={busy || !canSubmit}>{busy ? t("auth.busy") : mode === "login" ? t("auth.loginSubmit") : t("auth.registerSubmit")} <ArrowRight size={17} /></ActionButton>
          </form>
          <div className="auth-help"><Shield size={16} /> {t("auth.help")}</div>
          {telegramUrl && <a className="text-link" href={telegramUrl}>{t("auth.continueTelegram")} <ArrowRight size={15} /></a>}
        </section>
      </div>
      <p className="auth-foot">{t("auth.foot")}</p>
    </main>
  );
}

function Brand() {
  return <Link className="brand" to="/home"><BrandMark /><span><b>Lanchy</b><small>SAFE</small></span></Link>;
}

const navigation = [
  { to: "/home", labelKey: "nav.home", icon: Home },
  { to: "/contacts", labelKey: "nav.contacts", icon: UsersRound },
  { to: "/mekta", labelKey: "nav.mekta", icon: MessageCircle },
  { to: "/learn", labelKey: "nav.learn", icon: BookOpen },
  { to: "/tools", labelKey: "nav.tools", icon: Compass },
];

function Shell({ user, onLogout, onRefresh }: { user: User; onLogout: () => void; onRefresh: () => Promise<void> }) {
  const { t } = useLanguage();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const active = navigation.find((item) => location.pathname.startsWith(item.to))?.to ?? "/home";
  const labels: Record<string, string> = {};
  navigation.forEach((item) => { labels[item.to] = t(item.labelKey); });
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand"><Brand /><IconButton label="Close menu" onClick={() => setMenuOpen(false)} className="mobile-only"><X size={19} /></IconButton></div>
        <div className="sidebar-label">{t("shell.yourSpace")}</div>
        <nav className="side-nav">
          {navigation.map(({ to, labelKey, icon: Icon }) => (
            <Link key={to} to={to} onClick={() => setMenuOpen(false)} className={active === to ? "nav-active" : ""}><Icon size={19} strokeWidth={1.8} /><span>{t(labelKey)}</span>{labelKey === "nav.mekta" && <span className="nav-spark">✦</span>}</Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-support"><div className="support-orb"><Heart size={17} /></div><b>{t("shell.supportTitle")}</b><p>{t("shell.supportBody")}</p><Link to="/mekta">{t("shell.talkMekta")} <ArrowRight size={14} /></Link></div>
          <Link to="/account" className="account-link"><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="account-name"><b>{user.name}</b><small>{t("shell.myAccount")}</small></span><ChevronRight size={16} /></Link>
        </div>
      </aside>
      {menuOpen && <button className="sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <div className="main-column">
        <header className="topbar">
          <IconButton label="Open menu" onClick={() => setMenuOpen(true)} className="mobile-only"><Menu size={20} /></IconButton>
          <div className="breadcrumb">Lanchy Safe <ChevronRight size={14} /> <span>{labels[active] ?? t("shell.yourSpace")}</span></div>
          <div className="topbar-actions"><div className="online-indicator"><i /> {t("shell.online")}</div><QuickExit /><IconButton label={t("shell.logout")} onClick={onLogout}><LogOut size={18} /></IconButton></div>
        </header>
        <main className="content"><Outlet context={{ user, onRefresh }} /></main>
        <nav className="mobile-nav">
          {navigation.slice(0, 5).map(({ to, labelKey, icon: Icon }) => <Link key={to} to={to} className={active === to ? "mobile-active" : ""}><Icon size={19} /><small>{t(labelKey)}</small></Link>)}
        </nav>
      </div>
    </div>
  );
}

function RequireUser({ user, loading, onLogout, onRefresh }: { user: User | null; loading: boolean; onLogout: () => void; onRefresh: () => Promise<void> }) {
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/" replace state={{ from: location.pathname }} />;
  if (user.isBlocked && location.pathname !== "/blocked") return <Navigate to="/blocked" replace />;
  if (!user.telegramLinked && location.pathname !== "/telegram-link" && location.pathname !== "/account") {
    return <Navigate to="/telegram-link" replace />;
  }
  return <Shell user={user} onLogout={onLogout} onRefresh={onRefresh} />;
}

function Loading() {
  const { t } = useLanguage();
  return <div className="loading-screen"><div className="loading-mark"><BrandMark size={54} /></div><p>{t("loading")}</p></div>;
}

function HomePage({ user }: { user: User }) {
  const { t } = useLanguage();
  const [reports, setReports] = useState<SosReport[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [sosBusy, setSosBusy] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [latest, setLatest] = useState<SosReport | null>(null);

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
      setError(t("home.linkTelegramFirst"));
      return;
    }
    if (!navigator.geolocation) {
      setError(t("home.locationUnavailable"));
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
        setLatest(result);
        const sent = result.deliveries?.filter((item) => item.status === "sent").length ?? 0;
        const attempted = result.deliveries?.length ?? 0;
        setSuccess(
          t("home.sosReceived") +
            (attempted ? " " + t("home.sosSent", { sent, attempted }) : "") +
            (result.police?.phone ? " " + t("home.sosPolice", { phone: result.police.phone }) : "")
        );
        if ((user.sosDefaultMode ?? "automatic") === "automatic") {
          const first = result.results?.find((row) => row.phone);
          if (first?.phone) window.setTimeout(() => { window.location.href = `tel:${first.phone}`; }, 700);
        }
      } catch (requestError) {
        const message = friendlyError(requestError);
        setError(`${message} ${t("home.needImmediate")}`);
      } finally {
        setSosBusy(false);
      }
    }, () => {
      setError(t("home.noLocation"));
      setSosBusy(false);
    }, { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 });
  };

  const dial = (phone: string) => { window.location.href = `tel:${phone}`; };
  const messageRecipient = async (row: SosResult) => {
    if (!row.phone || !latest) return;
    try {
      await api(`/api/sos/${latest.id}/notify`, { method: "POST", body: JSON.stringify({ phone: row.phone }) });
    } catch { /* the SMS fallback below still works */ }
    if ((user.sosDefaultMode ?? "automatic") === "manual") {
      window.location.href = `sms:${row.phone}?body=${encodeURIComponent(t("home.smsBody"))}`;
    }
  };

  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase();
  return (
    <div className="page-stack">
      <div className="welcome-row">
        <div><div className="eyebrow">{t("home.today", { date: dateLabel })}</div><h1>{t("home.hello", { name: user.name.split(" ")[0] })} <span className="wave">✦</span></h1><p>{t("home.subtitle")}</p></div>
        <div className="home-mark"><BrandMark size={50} /></div>
      </div>
      <section className="sos-panel">
        <div className="sos-copy"><div className="sos-label"><span className="sos-pulse" /> {t("home.sosLabel")}</div><h2>{t("home.sosTitle")}</h2><p>{t("home.sosBody")}</p><button className="sos-button" onClick={() => { setError(""); setSuccess(""); setShowConfirm(true); }} disabled={sosBusy}><Siren size={20} /> {sosBusy ? t("home.sendingSos") : t("home.sendSos")} <ArrowRight size={17} /></button><small>{t("home.locationOnlyShared")}</small></div>
        <div className="sos-art"><div className="sos-ring ring-a" /><div className="sos-ring ring-b" /><div className="sos-shield"><ShieldAlert size={58} strokeWidth={1.5} /></div><span className="sos-dot dot-a" /><span className="sos-dot dot-b" /><span className="sos-dot dot-c" /></div>
      </section>
      {error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}
      {success && <Notice tone="success" onClose={() => setSuccess("")}>{success}</Notice>}
      {(error || success) && contacts.length > 0 && <div className="inline-calls"><b>{t("home.callTrusted")}</b>{contacts.filter((item) => item.phone).map((item) => <a key={item.id} href={`tel:${item.phone}`}><Phone size={15} /> {item.name} · {item.phone}</a>)}</div>}
      {latest?.results?.length ? (
        <section className="surface-card sos-results-card">
          <div className="card-heading"><div className="card-icon plum-bg"><ShieldCheck size={18} /></div><div><h3>{t("home.nearbySupport")}</h3><p>{latest.deliveryMode === "test" ? t("home.nearbyTestNote") : t("home.nearbySourcedNote")}</p></div></div>
          <div className="sos-results">
            {latest.results.map((row, index) => (
              <div key={`${row.kind}-${row.name}-${index}`} className={`sos-result${row.kind === "test" ? " sos-result-test" : ""}`}>
                <span className="sos-result-badge">{row.label ?? row.category}</span>
                <div className="sos-result-meta"><b>{row.name}</b>{row.phone && <small>{row.phone}</small>}{row.address && <small>{row.address}</small>}</div>
                {row.phone && (
                  <div className="sos-result-actions">
                    <button type="button" className="sos-action" onClick={() => dial(row.phone as string)}><Phone size={14} /> {t("home.call")}</button>
                    <button type="button" className="sos-action" onClick={() => void messageRecipient(row)}><MessageCircle size={14} /> {t("home.message")}</button>
                  </div>
                )}
                {row.sourceUrl && <a className="sos-result-source" href={row.sourceUrl} target="_blank" rel="noreferrer">{t("home.source")}</a>}
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <div className="section-heading"><div><div className="eyebrow">{t("home.sectionEyebrow")}</div><h2>{t("home.sectionTitle")}</h2></div><Link to="/tools" className="text-link">{t("home.seeAllTools")} <ArrowRight size={15} /></Link></div>
      <div className="home-grid">
        <Link className="feature-card mekta-card" to="/mekta"><div className="feature-top"><span className="card-icon purple"><Sparkles size={18} /></span><span className="tag tag-lilac">{t("home.mektaTag")}</span></div><div><h3>{t("home.mektaTitle")}</h3><p>{t("home.mektaBody")}</p></div><div className="mekta-card-creature"><Mekta size="small" /></div><span className="card-arrow"><ArrowRight size={17} /></span></Link>
        <Link className="feature-card learn-card" to="/learn"><div className="feature-top"><span className="card-icon blue"><BookOpen size={18} /></span><span className="tag tag-blue">{t("home.learnTag")}</span></div><div><h3>{t("home.learnTitle")}</h3><p>{t("home.learnBody")}</p></div><span className="learn-sprig">✧</span><span className="card-arrow"><ArrowRight size={17} /></span></Link>
        <Link className="feature-card people-card" to="/contacts"><div className="feature-top"><span className="card-icon plum-bg"><UsersRound size={18} /></span><span className="tag tag-lilac">{t("home.peopleTag")}</span></div><div><h3>{t("home.peopleTitle")}</h3><p>{contacts.length ? `${contacts.length} ${contacts.length === 1 ? t("home.peopleSingular") : t("home.peoplePlural")}` : t("home.peopleEmpty")}</p></div><div className="avatar-stack"><span>A</span><span>M</span><Plus size={14} /></div><span className="card-arrow"><ArrowRight size={17} /></span></Link>
      </div>
      <section className="recent-section">
        <div className="section-heading compact"><div><div className="eyebrow">{t("home.activity")}</div><h2>{t("home.recentTitle")}</h2></div><Link to="/home/history" className="text-link">{t("home.viewHistory")} <ArrowRight size={15} /></Link></div>
        {reports.length ? <div className="history-list">{reports.slice(0, 3).map((report) => <HistoryRow key={report.id} report={report} />)}</div> : <div className="empty-row"><div className="empty-icon"><ShieldCheck size={20} /></div><span>{t("home.noSosYet")}</span><span className="muted">{t("home.noSosSub")}</span></div>}
      </section>
      <AnimatePresence>{showConfirm && <Modal title={t("home.sosConfirmTitle")} onClose={() => setShowConfirm(false)}><p className="modal-copy">{t("home.sosConfirmBody")}</p><div className="modal-actions"><ActionButton className="button-quiet" onClick={() => setShowConfirm(false)}>{t("home.notNow")}</ActionButton><button className="sos-button modal-sos" onClick={() => { setShowConfirm(false); void startSos(); }}><Siren size={18} /> {t("home.sendSos")}</button></div></Modal>}</AnimatePresence>
    </div>
  );
}

function HistoryRow({ report }: { report: SosReport }) {
  const { t } = useLanguage();
  return <div className="history-row"><div className="history-icon"><Clock3 size={18} /></div><div className="history-info"><b>{t("history.safetyAlert")}</b><small>{new Date(report.occurredAt).toLocaleString()}</small></div><span className={`status-pill status-${report.validity}`}>{report.validity}</span><ChevronRight size={16} className="muted" /></div>;
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><motion.section className="modal-card" initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}><IconButton label="Close dialog" onClick={onClose} className="modal-close"><X size={18} /></IconButton><h2>{title}</h2>{children}</motion.section></motion.div>;
}

function ContactsPage() {
  const { t } = useLanguage();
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
      setNotice(t("contacts.savedNotice"));
      window.open(result.inviteLink, "_blank", "noopener,noreferrer");
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  }
  async function inviteContact(contact: Contact) {
    try {
      const result = await api<{ inviteLink: string }>(`/api/contacts/${contact.id}/invite`, { method: "POST" });
      await navigator.clipboard.writeText(result.inviteLink);
      setNotice(t("contacts.inviteCopied"));
    } catch (err) { setError(friendlyError(err)); }
  }
  async function removeContact(contact: Contact) {
    if (!window.confirm(t("contacts.removeConfirm", { name: contact.name }))) return;
    try {
      await api(`/api/contacts/${contact.id}`, { method: "DELETE" });
      setContacts((current) => current.filter((item) => item.id !== contact.id));
    } catch (err) { setError(friendlyError(err)); }
  }

  return <div className="page-stack"><PageTitle eyebrow={t("contacts.eyebrow")} title={t("contacts.title")} description={t("contacts.description")} /><div className="two-column"><section className="surface-card"><div className="card-heading"><div className="card-icon purple"><UsersRound size={19} /></div><div><h3>{t("contacts.circleTitle")}</h3><p>{t("contacts.ofFive", { count: contacts.length })}</p></div></div>{contacts.length ? <div className="contact-list">{contacts.map((contact) => <div className="contact-row" key={contact.id}><span className="avatar avatar-lavender">{contact.name.slice(0, 1).toUpperCase()}</span><div className="contact-meta"><b>{contact.name}</b><small>{contact.phone || t("contacts.phoneNotAdded")}</small></div><span className={`linked-status ${contact.linked ? "linked" : ""}`}><i />{contact.linked ? t("contacts.linked") : t("contacts.notLinked")}</span><IconButton label={t("contacts.invite")} onClick={() => void inviteContact(contact)}><Send size={16} /></IconButton><IconButton label={t("contacts.remove")} onClick={() => void removeContact(contact)}><Trash2 size={16} /></IconButton></div>)}</div> : <div className="empty-block"><div className="empty-icon"><Heart size={21} /></div><b>{t("contacts.emptyTitle")}</b><p>{t("contacts.emptyBody")}</p></div>}</section><section className="surface-card form-card"><div className="card-heading"><div className="card-icon blue"><Plus size={18} /></div><div><h3>{t("contacts.addTitle")}</h3><p>{t("contacts.addBody")}</p></div></div><form className="form-stack" onSubmit={addContact}><Field label={t("contacts.theirName")} value={name} onChange={setName} placeholder={t("contacts.namePlaceholder")} required /><Field label={t("contacts.phoneOptional")} value={phone} onChange={setPhone} placeholder={t("auth.phonePlaceholder")} /><ActionButton type="submit" className="button-primary button-wide" disabled={busy || contacts.length >= 5}>{busy ? t("contacts.adding") : t("contacts.addSubmit")} <ArrowRight size={16} /></ActionButton></form><div className="form-footnote"><ShieldCheck size={15} /> {t("contacts.footnote")}</div></section></div>{notice && <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice>}{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}</div>;
}

function TelegramPage({ user }: { user: User }) {
  const { t } = useLanguage();
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const location = useLocation();
  const { onRefresh } = useOutletContext<{ user: User; onRefresh: () => Promise<void> }>();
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
  useEffect(() => {
    if (user.telegramLinked) return;
    const timer = setInterval(() => { void onRefresh().catch(() => undefined); }, 4000);
    return () => clearInterval(timer);
  }, [user.telegramLinked, onRefresh]);
  return <div className="page-stack narrow-page"><PageTitle eyebrow={t("telegram.eyebrow")} title={t("telegram.title")} description={t("telegram.description")} /><section className="surface-card telegram-card"><div className="telegram-icon"><Send size={25} /></div><h2>{user.telegramLinked ? t("telegram.connectedTitle") : t("telegram.linkTitle")}</h2><p>{user.telegramLinked ? t("telegram.connectedBody") : t("telegram.linkBody")}</p>{error && <Notice tone="error">{error}</Notice>}{busy && <div className="loading-inline">{t("telegram.creating")}</div>}{url && <><a href={url} target="_blank" rel="noreferrer" className="button-primary button-wide link-button">{t("telegram.open")} <ArrowRight size={16} /></a><button className="button-quiet button-wide" onClick={() => { void navigator.clipboard.writeText(url).then(() => setCopied(true)); }}>{copied ? <><Check size={15} /> {t("telegram.copied")}</> : t("telegram.copy")}</button></>}<div className="privacy-note"><ShieldCheck size={16} /> {t("telegram.note")}</div></section></div>;
}

type ChatMessage = { role: "user" | "assistant"; text: string };
function ChatPage() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const seed = (location.state as { sessionId?: string; intro?: string } | null) ?? null;
  const [messages, setMessages] = useState<ChatMessage[]>(seed?.intro ? [{ role: "assistant", text: seed.intro }] : []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sessionId, setSessionId] = useState<string | undefined>(seed?.sessionId);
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
  const chatSuffix = { english: "En", amharic: "Am", oromo: "Om", tigrinya: "Ti", somali: "So", afar: "Aa" }[language];
  const greeting = t(`chat.greeting${chatSuffix}`);
  const suggestions = [
    t(`chat.suggestion1${chatSuffix}`),
    t(`chat.suggestion2${chatSuffix}`),
    t(`chat.suggestion3${chatSuffix}`),
  ];
  return <div className="page-stack chat-page"><div className="chat-title"><div><div className="eyebrow">{t("chat.eyebrow")}</div><h1>{t("chat.title")}</h1><p>{t("chat.subtitle")}</p></div></div><section className="chat-panel"><div className="chat-scroll"><div className="chat-greeting"><div className="chat-character"><Mekta mood={busy ? "thinking" : messages.length ? "replying" : "idle"} /></div><div className="greeting-bubble"><span className="eyebrow">{t("chat.companionLabel")}</span><p>{greeting}</p></div></div>{messages.length === 0 && <div className="suggestion-wrap"><div className="suggestion-label">{t("chat.startLabel")}</div><div className="suggestions">{suggestions.map((chip) => <button key={chip} onClick={() => void sendMessage(chip)}>{chip} <ArrowRight size={13} /></button>)}</div></div>}{messages.map((message, index) => <div key={`${index}-${message.role}`} className={`chat-message ${message.role === "user" ? "from-user" : "from-mekta"}`}>{message.role === "assistant" && <span className="mini-mekta"><Mekta size="small" mood="replying" /></span>}<p>{message.text}</p></div>)}{busy && <div className="chat-message from-mekta"><span className="mini-mekta"><Mekta size="small" mood="thinking" /></span><span className="typing-dots"><i /><i /><i /></span></div>}<div ref={endRef} /></div>{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}<form className="chat-compose" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}><button type="button" className="compose-plus" aria-label={t("chat.composeTitle")} title={t("chat.composeTitle")}><Plus size={20} /></button><input value={input} onChange={(event) => setInput(event.target.value)} placeholder={t(`chat.placeholder${chatSuffix}`)} aria-label={t("chat.sendAria")} /><button className="send-button" type="submit" disabled={!input.trim() || busy} aria-label={t("chat.sendAria")}><Send size={18} /></button></form><div className="chat-footnote"><ShieldCheck size={14} /> {t("chat.footnote")}</div></section></div>;
}

type AssessmentQuestion = { id: string; cat: string; text: string };
type AssessmentResult = {
  overall: number;
  level: string;
  hitsTotal: number | null;
  hitsPositive: boolean;
  categories: Record<string, number>;
  levels: Record<string, string>;
  danger: boolean;
  highRisk: boolean;
};
const ASSESSMENT_CATEGORIES = ["physical", "emotional", "threats", "control", "sexual", "fear", "safety"];
function assessmentLevelKey(level: string): "none" | "some" | "clear" | "strong" {
  if (level === "No clear signs") return "none";
  if (level === "Some signs") return "some";
  if (level === "Clear signs") return "clear";
  return "strong";
}

function LearnPage() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  // Risk-awareness check (35 questions) state
  const [assessQuestions, setAssessQuestions] = useState<AssessmentQuestion[]>([]);
  const [assessIndex, setAssessIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [assessLoading, setAssessLoading] = useState(true);
  const [assessBusy, setAssessBusy] = useState(false);
  const [assessResult, setAssessResult] = useState<AssessmentResult | null>(null);
  const [assessReply, setAssessReply] = useState("");
  const [assessSessionId, setAssessSessionId] = useState<string>();
  const [assessStarted, setAssessStarted] = useState(false);
  const [selectedCats, setSelectedCats] = useState<string[]>([...ASSESSMENT_CATEGORIES]);

  const loadAssessment = useCallback(async () => {
    setAssessLoading(true); setError("");
    try {
      const data = await api<{ questions: AssessmentQuestion[] }>(`/api/questionnaire/assessment?language=${language}`);
      setAssessQuestions(data.questions);
      setAssessIndex(0); setAnswers({}); setAssessResult(null); setAssessReply(""); setAssessSessionId(undefined);
      setAssessStarted(false); setSelectedCats([...ASSESSMENT_CATEGORIES]);
    } catch (err) { setError(friendlyError(err)); }
    finally { setAssessLoading(false); }
  }, [language]);

  useEffect(() => { void loadAssessment(); }, [loadAssessment]);

  const copy = { eyebrow: t("learn.eyebrow"), title: t("learn.title"), description: t("learn.description"), next: t("learn.next"), finish: t("learn.finish"), restart: t("learn.restart") };

  // Only the categories the person ticked before starting.
  const activeQuestions = assessQuestions.filter((question) => selectedCats.includes(question.cat));
  const toggleCategory = (cat: string) => {
    setSelectedCats((current) => current.includes(cat) ? current.filter((item) => item !== cat) : [...current, cat]);
  };
  const startCheck = () => {
    setAssessIndex(0); setAnswers({}); setAssessStarted(true);
  };

  const assessQuestion = activeQuestions[assessIndex];
  const isLastAssess = assessIndex >= activeQuestions.length - 1;
  const answeredCount = Object.keys(answers).length;
  const chooseAnswer = (value: number) => {
    if (!assessQuestion) return;
    setAnswers((current) => ({ ...current, [assessQuestion.id]: value }));
  };
  const submitAssessment = async () => {
    setAssessBusy(true); setError("");
    try {
      const data = await api<{ result: AssessmentResult; sessionId: string; reply: string }>("/api/questionnaire/assessment", {
        method: "POST",
        body: JSON.stringify({ answers, language }),
      });
      setAssessResult(data.result); setAssessReply(data.reply); setAssessSessionId(data.sessionId);
    } catch (err) { setError(friendlyError(err)); }
    finally { setAssessBusy(false); }
  };

  const assessmentBody = assessLoading ? (
    <div className="surface-card quiz-loading"><div className="loading-mark"><BrandMark size={42} /></div><span>{t("learn.assessLoading")}</span></div>
  ) : assessResult ? (
    <section className="surface-card quiz-card">
      <div className="assess-result-head"><div className="assess-overall"><div className="assess-score">{assessResult.overall.toFixed(1)} <small>/ 5</small></div><span className={`level-pill ${assessmentLevelKey(assessResult.level)}`}>{t(`learn.level.${assessmentLevelKey(assessResult.level)}`)}</span></div></div>
      {assessResult.danger && <div className="danger-banner"><Siren size={16} /><p>{t("learn.dangerNotice")}</p></div>}
      <div className="result-rows">{ASSESSMENT_CATEGORIES.filter((cat) => assessResult.levels[cat]).map((cat) => <div className="result-row" key={cat}><b>{t(`learn.cat.${cat}`)}</b><span className={`level-pill ${assessmentLevelKey(assessResult.levels[cat])}`}>{t(`learn.level.${assessmentLevelKey(assessResult.levels[cat])}`)}</span></div>)}</div>
      {assessReply && <div className="assess-reply">{assessReply}</div>}
      <div className="assess-actions"><button className="button-primary" onClick={() => navigate("/mekta", { state: { sessionId: assessSessionId, intro: assessReply } })}>{t("learn.keepTalking")} <ArrowRight size={15} /></button><button className="button-quiet" onClick={() => void loadAssessment()}>{copy.restart}</button></div>
      <p className="gentle-note assess-note"><Heart size={15} /> {t("learn.assessSelfCheckNote")}</p>
    </section>
  ) : !assessStarted ? (
    <section className="surface-card quiz-card">
      <div className="quiz-question category-intro"><div className="quiz-spark">✦</div><h2>{t("learn.pickTitle")}</h2><p className="quiz-understand">{t("learn.pickHint")}</p></div>
      <div className="category-picker">{ASSESSMENT_CATEGORIES.map((cat) => <button key={cat} type="button" className={selectedCats.includes(cat) ? "selected-answer" : ""} aria-pressed={selectedCats.includes(cat)} onClick={() => toggleCategory(cat)}><span className="category-check">{selectedCats.includes(cat) && <Check size={14} />}</span>{t(`learn.cat.${cat}`)}</button>)}</div>
      <div className="quiz-controls category-controls"><span>{selectedCats.length}/{ASSESSMENT_CATEGORIES.length}</span><ActionButton className="button-primary" disabled={selectedCats.length === 0} onClick={startCheck}>{t("learn.start")} <ArrowRight size={15} /></ActionButton></div>
    </section>
  ) : assessQuestion ? (
    <section className="surface-card quiz-card">
      <div className="quiz-progress"><span>{String(assessIndex + 1).padStart(2, "0")} <i>/</i> {String(activeQuestions.length).padStart(2, "0")}</span><div><span style={{ width: `${((assessIndex + 1) / activeQuestions.length) * 100}%` }} /></div><span className="quiz-kind">{t(`learn.cat.${assessQuestion.cat}`)}</span></div>
      <motion.div key={`assess-${assessQuestion.id}-${language}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="quiz-question"><div className="quiz-spark">✦</div><h2>{assessQuestion.text}</h2><p className="quiz-understand">{t("learn.scaleHint")}</p></motion.div>
      <div className="scale-options">{[1, 2, 3, 4, 5].map((value) => <button key={value} className={answers[assessQuestion.id] === value ? "selected-answer" : ""} onClick={() => chooseAnswer(value)}><span>{t(`learn.scale.${value}`)}</span><span className="scale-dots">{[1, 2, 3, 4, 5].map((dot) => <i key={dot} className={dot <= value ? "on" : ""} />)}</span></button>)}</div>
      <div className="quiz-controls">{assessIndex > 0 && <button className="button-quiet" onClick={() => setAssessIndex((current) => current - 1)}><ChevronLeft size={16} /> {t("learn.back")}</button>}<span>{answeredCount}/{activeQuestions.length}</span>{isLastAssess ? <ActionButton className="button-primary" disabled={assessBusy || answers[assessQuestion.id] === undefined} onClick={() => void submitAssessment()}>{assessBusy ? t("auth.busy") : copy.finish} <ArrowRight size={15} /></ActionButton> : <ActionButton className="button-primary" disabled={answers[assessQuestion.id] === undefined} onClick={() => setAssessIndex((current) => current + 1)}>{copy.next} <ArrowRight size={15} /></ActionButton>}</div>
    </section>
  ) : <div className="surface-card empty-block">{t("learn.noQuestions")}</div>;

  return <div className="page-stack"><div className="learn-title"><PageTitle eyebrow={copy.eyebrow} title={copy.title} description={copy.description} /><span className="tag tag-lilac">{t("learn.risk")}</span></div>{error && <Notice tone="error">{error}</Notice>}{assessmentBody}<p className="gentle-note"><Heart size={15} /> {t("learn.disclaimer")}</p></div>;
}

function ToolsPage() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  if (pathname.endsWith("/evidence")) return <EvidencePage />;
  if (pathname.endsWith("/professionals")) return <ProfessionalsPage />;
  if (pathname.endsWith("/directory")) return <DirectoryPage />;
  if (pathname.endsWith("/drivers")) return <DriverReportsPage />;
  return <div className="page-stack"><PageTitle eyebrow={t("tools.eyebrow")} title={t("tools.title")} description={t("tools.description")} /><div className="tools-grid"><ToolCard to="/tools/evidence" icon={<FileImage size={20} />} title={t("tools.evidenceTitle")} text={t("tools.evidenceText")} tint="purple" /><ToolCard to="/tools/professionals" icon={<Compass size={20} />} title={t("tools.profTitle")} text={t("tools.profText")} tint="blue" /><ToolCard to="/tools/directory" icon={<Heart size={20} />} title={t("tools.directoryTitle")} text={t("tools.directoryText")} tint="purple" /><ToolCard to="/tools/drivers" icon={<ShieldCheck size={20} />} title={t("tools.driversTitle")} text={t("tools.driversText")} tint="plum-bg" /><ToolCard to="/account" icon={<Settings size={20} />} title={t("tools.settingsTitle")} text={t("tools.settingsText")} tint="gold" /></div><div className="resource-banner"><div className="resource-icon"><Heart size={22} /></div><div><b>{t("tools.bannerTitle")}</b><p>{t("tools.bannerBody")}</p></div><Link to="/home" className="button-quiet">{t("tools.bannerCta")} <ArrowRight size={15} /></Link></div></div>;
}

function ToolCard({ to, icon, title, text, tint }: { to: string; icon: ReactNode; title: string; text: string; tint: string }) {
  return <Link to={to} className="tool-card surface-card"><div className={`card-icon ${tint}`}>{icon}</div><h3>{title}</h3><p>{text}</p><span className="tool-arrow"><ArrowRight size={17} /></span></Link>;
}

function EvidencePage() {
  const { t } = useLanguage();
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
      setSuccess(kind === "image" ? t("evidence.imageSaved") : t("evidence.recordingSaved"));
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
    if (!window.confirm(t("evidence.confirmDelete"))) return;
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
  return <div className="page-stack"><PageTitle eyebrow={t("evidence.eyebrow")} title={t("evidence.title")} description={t("evidence.description")} /><div className="two-column evidence-layout"><section className="surface-card upload-card"><div className="card-heading"><div className="card-icon purple"><CloudUpload size={19} /></div><div><h3>{t("evidence.addFile")}</h3><p>{t("evidence.privateNote")}</p></div></div><form className="form-stack" onSubmit={(event) => void upload(event)}><div className="segmented-control"><button type="button" className={kind === "image" ? "active" : ""} onClick={() => { setKind("image"); setFile(null); }}><FileImage size={16} /> {t("evidence.image")}</button><button type="button" className={kind === "recording" ? "active" : ""} onClick={() => { setKind("recording"); setFile(null); }}><FileAudio2 size={16} /> {t("evidence.recording")}</button></div><label className="upload-drop" htmlFor="evidence-file"><input id="evidence-file" type="file" accept={kind === "image" ? "image/*" : "audio/*"} onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><span className="upload-symbol"><Paperclip size={21} /></span><b>{file?.name ?? (kind === "image" ? t("evidence.chooseImage") : t("evidence.chooseAudio"))}</b><small>{kind === "image" ? t("evidence.imageTypes") : t("evidence.audioTypes")}</small></label><ActionButton type="submit" className="button-primary button-wide" disabled={!file || busy}>{busy ? t("evidence.saving") : t("evidence.savePrivately")} <ArrowRight size={15} /></ActionButton></form><div className="form-footnote"><ShieldCheck size={15} /> {t("evidence.uploadPrivacy")}</div></section><section className="surface-card sharing-settings"><div className="card-heading"><div className="card-icon blue"><Settings size={18} /></div><div><h3>{t("evidence.sharingTitle")}</h3><p>{t("evidence.inControl")}</p></div></div>{settings ? <div className="preference-list"><div className="preference-row"><div><b>{t("evidence.autoSave")}</b><small>{t("evidence.autoSaveHint")}</small></div><Toggle checked={settings.evidenceSaveMode === "automatic"} onChange={(checked) => void saveSettings({ evidenceSaveMode: checked ? "automatic" : "manual" })} /></div><div className="preference-row"><div><b>{t("evidence.sharePolice")}</b><small>{t("evidence.sharePoliceHint")}</small></div><Toggle checked={settings.autoSendPolice} onChange={(checked) => void saveSettings({ autoSendPolice: checked })} /></div><div className="preference-row"><div><b>{t("evidence.shareTraffic")}</b><small>{t("evidence.shareTrafficHint")}</small></div><Toggle checked={settings.autoSendTraffic} onChange={(checked) => void saveSettings({ autoSendTraffic: checked })} /></div><div className="contact-checkboxes"><b>{t("evidence.trusted")}</b>{contacts.map((contact) => <label key={contact.id}><input type="checkbox" checked={settings.autoSendContactIds.includes(contact.id)} onChange={(event) => { const ids = event.target.checked ? [...settings.autoSendContactIds, contact.id] : settings.autoSendContactIds.filter((id) => id !== contact.id); void saveSettings({ autoSendContactIds: ids }); }} />{contact.name}</label>)}</div></div> : <div className="loading-inline">{t("evidence.loadingSettings")}</div>}</section></div>{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}{success && <Notice tone="success" onClose={() => setSuccess("")}>{success}</Notice>}<section className="surface-card saved-evidence"><div className="section-heading compact"><div><div className="eyebrow">{t("evidence.privateSpace")}</div><h2>{t("evidence.savedFiles")}</h2></div><span className="tag tag-lilac">{t("evidence.fileCount", { count: images.length + recordings.length })}</span></div>{images.length + recordings.length ? <div className="evidence-grid">{[...images.map((item) => ({ ...item, kind: "image" })), ...recordings.map((item) => ({ ...item, kind: "recording" }))].map((item) => <div key={item.id} className="evidence-item"><div className={`evidence-thumb ${item.kind === "recording" ? "audio-thumb" : ""}`}>{item.kind === "recording" ? <Mic2 size={25} /> : <FileImage size={25} />}</div><div><b>{item.kind === "recording" ? t("evidence.audioRecording") : t("evidence.image")}</b><small>{new Date(item.createdAt).toLocaleDateString()}</small></div>{item.url && <a className="icon-button" href={item.url} target="_blank" rel="noreferrer" aria-label={t("evidence.viewSecure")}><ArrowDownToLine size={16} /></a>}<IconButton label={t("evidence.delete")} onClick={() => void remove(item)}><Trash2 size={16} /></IconButton></div>)}</div> : <div className="empty-row"><div className="empty-icon"><FileImage size={20} /></div><span>{t("evidence.noFiles")}</span><span className="muted">{t("evidence.staysPrivate")}</span></div>}</section></div>;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={checked} className={`toggle ${checked ? "toggle-on" : ""}`} onClick={() => onChange(!checked)}><span /></button>;
}

function ProfessionalsPage() {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Professional[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function search(event?: FormEvent) {
    event?.preventDefault(); setBusy(true); setError("");
    try { const data = await api<{ professionals: Professional[] }>("/api/professionals/search", { method: "POST", body: JSON.stringify({ query: query || undefined, language }) }); setItems(data.professionals); }
    catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }
  return <div className="page-stack"><PageTitle eyebrow={t("prof.eyebrow")} title={t("prof.title")} description={t("prof.description")} /><form className="search-bar surface-card" onSubmit={(event) => void search(event)}><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("prof.placeholder")} aria-label={t("prof.searchAria")} /><ActionButton className="button-primary" type="submit" disabled={busy}>{busy ? t("prof.searching") : t("prof.search")} <ArrowRight size={15} /></ActionButton></form>{error && <Notice tone="error">{error}</Notice>}<div className="source-note"><Sparkles size={15} /> {t("prof.sourceNote")}</div>{items.length ? <div className="professional-list">{items.map((item, index) => <article key={`${item.name}-${index}`} className="surface-card professional-card"><div className="professional-avatar">{item.type.toLowerCase().includes("psychi") ? <Heart size={20} /> : <MessageCircle size={20} />}</div><div className="professional-details"><span className="tag tag-lilac">{item.type}</span><h3>{item.name}</h3><p>{[item.address, item.subCity].filter(Boolean).join(" · ") || t("prof.defaultLocation")}</p>{item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noreferrer">{t("prof.viewSource")} <ArrowRight size={13} /></a>}</div><a className="call-professional" href={`tel:${item.phone}`}><Phone size={16} /> {item.phone}</a></article>)}</div> : <div className="surface-card empty-block"><div className="empty-icon"><Compass size={20} /></div><b>{busy ? t("prof.looking") : t("prof.emptyTitle")}</b><p>{busy ? t("prof.moment") : t("prof.emptyBody")}</p></div>}</div>;
}

function DirectoryPage() {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<MentalHealthFacility[]>([]);
  const [busy, setBusy] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async (nextQuery: string, nextCategory: string) => {
    setBusy(true); setError("");
    try {
      const params = new URLSearchParams();
      if (nextQuery) params.set("q", nextQuery);
      if (nextCategory) params.set("category", nextCategory);
      const suffix = params.toString();
      const data = await api<{ facilities: MentalHealthFacility[] }>(`/api/mental-health${suffix ? `?${suffix}` : ""}`);
      setItems(data.facilities);
      setLoaded(true);
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { void load("", ""); }, [load]);
  return <div className="page-stack"><PageTitle eyebrow={t("mh.eyebrow")} title={t("mh.title")} description={t("mh.description")} /><form className="search-bar surface-card directory-filters" onSubmit={(event) => { event.preventDefault(); void load(query, category); }}><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("mh.searchPlaceholder")} aria-label={t("mh.searchAria")} /><select value={category} onChange={(event) => { setCategory(event.target.value); void load(query, event.target.value); }} aria-label={t("mh.allCategories")}><option value="">{t("mh.allCategories")}</option>{FACILITY_CATEGORY_KEYS.map((key) => <option key={key} value={key}>{t(`mh.cat.${key}`)}</option>)}</select><ActionButton className="button-primary" type="submit" disabled={busy}>{busy ? t("mh.searching") : t("mh.search")} <ArrowRight size={15} /></ActionButton></form>{error && <Notice tone="error" onClose={() => setError("")}>{error}</Notice>}<div className="source-note"><Sparkles size={15} /> {t("mh.privacyNote")}</div>{busy && !loaded ? <div className="surface-card empty-block"><div className="empty-icon"><Heart size={20} /></div><b>{t("mh.loading")}</b></div> : items.length ? <><span className="tag tag-lilac">{t("mh.count", { count: items.length })}</span><div className="professional-list">{items.map((facility) => <FacilityCard key={facility.id} facility={facility} />)}</div></> : <div className="surface-card empty-block"><div className="empty-icon"><Compass size={20} /></div><b>{t("mh.noResults")}</b><p>{t("mh.noResultsBody")}</p></div>}<div className="notice notice-info"><Heart size={16} /><span><b>{t("mh.emergencyTitle")}</b> {t("mh.emergencyBody")}</span></div></div>;
}

function FacilityCard({ facility }: { facility: MentalHealthFacility }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const isPsychiatry = facility.facilityCategory === "psychiatric_hospital" || facility.facilityCategory === "psychiatry";
  const location = [facility.specificLocation, facility.subCity, facility.city].filter(Boolean).join(" · ");
  async function copyNumber(phone: string) {
    try { await navigator.clipboard.writeText(phone); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    catch { /* clipboard may be unavailable; the number stays visible */ }
  }
  return <article className="surface-card professional-card facility-card"><div className="professional-avatar">{isPsychiatry ? <Heart size={20} /> : <MessageCircle size={20} />}</div><div className="facility-details"><div className="facility-tags"><span className="tag tag-lilac">{t(`mh.cat.${facility.facilityCategory}`)}</span><span className={`tag ${facility.verificationStatus === "verified" ? "tag-blue" : "tag-muted"}`}>{facility.verificationStatus === "verified" ? t("mh.verified") : t("mh.unverified")}</span></div><h3>{facility.facilityName}</h3>{location && <p className="facility-location">{location}</p>}{facility.description && <p className="facility-description">{facility.description}</p>}{facility.services.length > 0 && <div className="facility-services"><span>{t("mh.services")}</span>{facility.services.map((service) => <span className="service-chip" key={service}>{service}</span>)}</div>}{facility.sourceUrl && <a href={facility.sourceUrl} target="_blank" rel="noreferrer">{t("mh.viewSource")} <ArrowRight size={13} /></a>}</div><div className="facility-contact">{facility.phoneNumbers.length ? facility.phoneNumbers.map((phone) => <a className="call-professional" href={`tel:${phone}`} key={phone}><Phone size={16} /> {phone}</a>) : <span className="muted small-text">—</span>}{facility.phoneNumbers.length > 0 && <button type="button" className="copy-number" onClick={() => void copyNumber(facility.phoneNumbers[0])}><Copy size={13} /> {copied ? t("mh.copied") : t("mh.copy")}</button>}</div></article>;
}

function DriverReportsPage() {
  const { t } = useLanguage();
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
      setNotice(t("drivers.submitted", { status: result.status }));
      formElement.reset();
    } catch (err) { setError(friendlyError(err)); }
  }
  return <div className="page-stack"><PageTitle eyebrow={t("drivers.eyebrow")} title={t("drivers.title")} description={t("drivers.description")} /><div className="two-column"><section className="surface-card"><div className="card-heading"><div className="card-icon blue"><Search size={18} /></div><div><h3>{t("drivers.searchTitle")}</h3><p>{t("drivers.searchHint")}</p></div></div><form className="search-form" onSubmit={(event) => void search(event)}><Field label={t("drivers.plateLabel")} value={plate} onChange={setPlate} placeholder="AA-12345" required /><ActionButton className="button-primary" type="submit" disabled={busy}>{busy ? t("drivers.searching") : t("drivers.search")} <Search size={15} /></ActionButton></form>{results.map((item) => <div className="driver-result" key={item.id}><span className="tag tag-blue">{item.platform}</span><b>{item.plateNumber}</b><span>{item.driverName}</span><p>{item.description}</p></div>)}{results.length === 0 && <p className="muted small-text">{busy ? t("drivers.searchingResults") : t("drivers.noResults")}</p>}</section>  <section className="surface-card"><div className="card-heading"><div className="card-icon purple"><Shield size={18} /></div><div><h3>{t("drivers.shareTitle")}</h3><p>{t("drivers.shareHint")}</p></div></div><form className="form-stack" onSubmit={(event) => void submitReport(event)}><label className="field"><span>{t("drivers.platform")}</span><select name="platform" defaultValue="ride"><option value="ride">{t("drivers.platformRide")}</option><option value="yango">Yango</option><option value="feres">Feres</option><option value="other">{t("drivers.platformOther")}</option></select></label><label className="field"><span>{t("drivers.plateLabel")}</span><input name="plateNumber" placeholder="AA-12345" required /></label><label className="field"><span>{t("drivers.driverName")}</span><input name="driverName" placeholder={t("drivers.driverNamePlaceholder")} required /></label><label className="field"><span>{t("drivers.whatHappened")}</span><textarea name="description" rows={3} placeholder={t("drivers.whatHappenedPlaceholder")} required /></label><ActionButton type="submit" className="button-primary button-wide">{t("drivers.submit")} <ArrowRight size={15} /></ActionButton></form></section></div>{error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}</div>;
}

function AccountPage({ user, onLogout }: { user: User; onLogout: () => void }) {
  const { t } = useLanguage();
  const [settings, setSettings] = useState<{ evidenceSaveMode: "automatic" | "manual"; sosDefaultMode: "automatic" | "manual"; autoSendPolice: boolean; autoSendTraffic: boolean; autoSendContactIds: string[] }>();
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
      setSettings(result.user); setNotice(t("account.saved"));
    } catch (err) { setSettings(before); setError(friendlyError(err)); }
  }
  async function logoutAll() {
    try { await api("/api/auth/logout-all", { method: "POST" }); } catch { /* local sign-out remains available */ }
    onLogout();
  }
  return <div className="page-stack"><PageTitle eyebrow={t("account.eyebrow")} title={t("account.title")} description={t("account.description")} /><div className="two-column"><section className="surface-card"><div className="profile-large"><span className="avatar avatar-xl">{user.name.slice(0, 1).toUpperCase()}</span><div><h2>{user.name}</h2><p>{user.phone}</p></div></div><div className="account-facts"><div><span>{t("account.telegram")}</span><b className={user.telegramLinked ? "text-success" : "text-muted"}>{user.telegramLinked ? t("account.connected") : t("account.notConnected")}</b></div><div><span>{t("account.status")}</span><b>{user.isBlocked ? t("account.limited") : t("account.active")}</b></div></div><Link to="/telegram-link" className="button-quiet button-wide">{user.telegramLinked ? t("account.telegramConnection") : t("account.connectTelegram")} <ArrowRight size={15} /></Link><button className="button-quiet button-wide logout-action" onClick={() => void logoutAll()}><LogOut size={15} /> {t("account.signOutAll")}</button></section><section className="surface-card"><div className="card-heading"><div className="card-icon purple"><Settings size={18} /></div><div><h3>{t("account.sharingTitle")}</h3><p>{t("account.sharingHint")}</p></div></div>{settings ? <div className="preference-list"><div className="preference-row"><div><b>{t("account.sosMode")}</b><small>{settings.sosDefaultMode === "automatic" ? t("account.sosModeAutoHint") : t("account.sosModeManualHint")}</small></div><div className="segmented-control compact"><button type="button" className={settings.sosDefaultMode === "automatic" ? "active" : ""} onClick={() => void update({ sosDefaultMode: "automatic" })}>{t("auth.modeAutomatic")}</button><button type="button" className={settings.sosDefaultMode === "manual" ? "active" : ""} onClick={() => void update({ sosDefaultMode: "manual" })}>{t("auth.modeManual")}</button></div></div><div className="preference-row"><div><b>{t("account.autoSave")}</b><small>{t("account.autoSaveHint")}</small></div><Toggle checked={settings.evidenceSaveMode === "automatic"} onChange={(checked) => void update({ evidenceSaveMode: checked ? "automatic" : "manual" })} /></div><div className="preference-row"><div><b>{t("account.police")}</b><small>{t("account.policeHint")}</small></div><Toggle checked={settings.autoSendPolice} onChange={(checked) => void update({ autoSendPolice: checked })} /></div><div className="preference-row"><div><b>{t("account.traffic")}</b><small>{t("account.trafficHint")}</small></div><Toggle checked={settings.autoSendTraffic} onChange={(checked) => void update({ autoSendTraffic: checked })} /></div><div className="contact-checkboxes"><b>{t("account.trusted")}</b>{contacts.length ? contacts.map((contact) => <label key={contact.id}><input type="checkbox" checked={settings.autoSendContactIds.includes(contact.id)} onChange={(event) => { const ids = event.target.checked ? [...settings.autoSendContactIds, contact.id] : settings.autoSendContactIds.filter((id) => id !== contact.id); void update({ autoSendContactIds: ids }); }} />{contact.name}</label>) : <small>{t("account.addTrustedHint")}</small>}</div></div> : <div className="loading-inline">{t("account.loadingPrefs")}</div>}</section></div>{error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}</div>;
}

function HistoryPage() {
  const { t } = useLanguage();
  const [reports, setReports] = useState<SosReport[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { void api<{ reports: SosReport[] }>("/api/sos/history").then((data) => setReports(data.reports)).catch((err) => setError(friendlyError(err))); }, []);
  return <div className="page-stack"><PageTitle eyebrow={t("history.eyebrow")} title={t("history.title")} description={t("history.description")} /><section className="surface-card history-card">{error && <Notice tone="error">{error}</Notice>}{reports.length ? <div className="history-list">{reports.map((report) => <HistoryRow key={report.id} report={report} />)}</div> : <div className="empty-block"><div className="empty-icon"><ShieldCheck size={20} /></div><b>{t("history.none")}</b><p>{t("history.noneBody")}</p></div>}</section></div>;
}

function BlockedPage({ user }: { user: User }) {
  const { t } = useLanguage();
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
  return <div className="blocked-page"><div className="blocked-brand"><Brand /><QuickExit /></div><section className="blocked-card surface-card"><div className="blocked-symbol"><ShieldAlert size={27} /></div><div className="eyebrow">{t("blocked.eyebrow")}</div><h1>{t("blocked.title")}</h1><p>{t("blocked.body")}</p><div className="status-summary"><span>{t("blocked.account")}</span><b>{user.name}</b><span>{t("blocked.invalidCount")}</span><b>{user.invalidCount}</b></div>{sent ? <Notice tone="success">{t("blocked.sent")}</Notice> : <form className="form-stack" onSubmit={(event) => void requestReview(event)}><label className="field"><span>{t("blocked.whatLabel")}</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={4} minLength={1} required placeholder={t("blocked.whatPlaceholder")} /></label>{error && <Notice tone="error">{error}</Notice>}<ActionButton type="submit" className="button-primary button-wide" disabled={busy}>{busy ? t("blocked.sending") : t("blocked.request")} <ArrowRight size={16} /></ActionButton></form>}<button className="button-quiet button-wide" onClick={() => { setUserToken(null); window.location.assign("/"); }}><LogOut size={15} /> {t("blocked.signOut")}</button></section></div>;
}

type AdminTab = "overview" | "users" | "reports" | "settings" | "papers" | "drivers" | "facilities" | "questionnaires" | "telegram" | "password";
const adminNav: Array<{ id: AdminTab; labelKey: string; icon: typeof Home }> = [
  { id: "overview", labelKey: "admin.overview", icon: Home },
  { id: "users", labelKey: "admin.people", icon: UsersRound },
  { id: "reports", labelKey: "admin.sosReviews", icon: Siren },
  { id: "settings", labelKey: "admin.appSettings", icon: Settings },
  { id: "papers", labelKey: "admin.researchPapers", icon: BookOpen },
  { id: "drivers", labelKey: "admin.driverReports", icon: ShieldCheck },
  { id: "facilities", labelKey: "admin.facilities", icon: Heart },
  { id: "questionnaires", labelKey: "admin.questionnaires", icon: ClipboardList },
  { id: "telegram", labelKey: "admin.telegramGroups", icon: Send },
  { id: "password", labelKey: "admin.password", icon: Shield },
];

function AdminApp() {
  const { t } = useLanguage();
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
      } else if (selected === "facilities") {
        const result = await api<{ facilities: unknown[] }>("/api/admin/facilities", { admin: true });
        setData((current) => ({ ...current, facilities: result.facilities }));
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
  return <div className="admin-shell"><aside className="admin-sidebar"><div className="sidebar-brand"><Brand /><span className="admin-pill">ADMIN</span></div><div className="sidebar-label">MANAGEMENT</div><nav className="side-nav">{adminNav.map(({ id, labelKey, icon: Icon }) => <button key={id} onClick={() => setTab(id)} className={tab === id ? "nav-active" : ""}><Icon size={18} /><span>{t(labelKey)}</span></button>)}</nav><div className="sidebar-bottom"><button className="account-link admin-logout" onClick={logout}><LogOut size={17} />Sign out</button><Link className="button-quiet button-wide" to="/home"><ArrowLeft size={15} /> User app</Link></div></aside><main className="admin-main"><header className="admin-topbar"><div><div className="eyebrow">LANCHY SAFE · ADMIN</div><h1>{t(adminNav.find((item) => item.id === tab)?.labelKey ?? "admin.overview")}</h1></div><QuickExit /></header><div className="admin-content">{error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice>}{tab === "overview" && <AdminOverview users={list("users")} reports={list("reports")} requests={list("requests")} drivers={list("drivers")} onSelect={setTab} />}{tab === "users" && <AdminUsers users={list("users")} onMutate={mutate} busy={busy} />}{tab === "reports" && <AdminReports reports={list("reports")} requests={list("requests")} onMutate={mutate} busy={busy} />}{tab === "settings" && <AdminSettings settings={settings} setSettings={setSettings} onSave={() => void mutate("/api/admin/settings", "PUT", settings)} busy={busy} />}{tab === "papers" && <AdminPapers papers={list("papers")} onMutate={mutate} busy={busy} />}{tab === "drivers" && <AdminDrivers reports={list("drivers")} onMutate={mutate} busy={busy} />}{tab === "facilities" && <AdminFacilities facilities={list("facilities")} onMutate={mutate} busy={busy} />}{tab === "questionnaires" && <AdminQuestionnaires onMutate={mutate} busy={busy} />}{tab === "telegram" && <AdminTelegram onMutate={mutate} busy={busy} />}{tab === "password" && <AdminPassword onMutate={mutate} busy={busy} />}</div></main></div>;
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

function AdminFacilities({ facilities, onMutate, busy }: { facilities: Array<Record<string, unknown>>; onMutate: (path: string, method: "GET" | "PUT" | "POST" | "DELETE", body?: unknown) => Promise<void>; busy: boolean }) {
  const blank = { facilityName: "", facilityCategory: "psychiatry", description: "", city: "", subCity: "", specificLocation: "", phoneNumbers: "", services: "", sourceUrl: "", verificationStatus: "unverified" };
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  function set(key: keyof typeof blank, value: string) { setForm((current) => ({ ...current, [key]: value })); }
  function reset() { setEditingId(null); setForm(blank); setError(""); }
  function startEdit(item: Record<string, unknown>) {
    setEditingId(String(item.id));
    setError("");
    setForm({
      facilityName: String(item.facilityName ?? ""),
      facilityCategory: String(item.facilityCategory ?? "psychiatry"),
      description: String(item.description ?? ""),
      city: String(item.city ?? ""),
      subCity: String(item.subCity ?? ""),
      specificLocation: String(item.specificLocation ?? ""),
      phoneNumbers: Array.isArray(item.phoneNumbers) ? (item.phoneNumbers as string[]).join(", ") : "",
      services: Array.isArray(item.services) ? (item.services as string[]).join(", ") : "",
      sourceUrl: String(item.sourceUrl ?? ""),
      verificationStatus: String(item.verificationStatus ?? "unverified"),
    });
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    const payload = {
      facilityName: form.facilityName.trim(),
      facilityCategory: form.facilityCategory,
      description: form.description.trim() || undefined,
      city: form.city.trim() || undefined,
      subCity: form.subCity.trim() || undefined,
      specificLocation: form.specificLocation.trim() || undefined,
      phoneNumbers: form.phoneNumbers.split(",").map((value) => value.trim()).filter(Boolean),
      services: form.services.split(",").map((value) => value.trim()).filter(Boolean),
      sourceUrl: form.sourceUrl.trim() || undefined,
      verificationStatus: form.verificationStatus,
    };
    try {
      if (editingId) await api(`/api/admin/facilities/${editingId}`, { method: "PUT", body: JSON.stringify(payload), admin: true });
      else await api("/api/admin/facilities", { method: "POST", body: JSON.stringify(payload), admin: true });
      reset();
      await onMutate("/api/admin/facilities", "GET");
    } catch (err) { setError(friendlyError(err)); }
  }
  return <div className="page-stack"><section className="surface-card admin-form-card"><h2>{editingId ? "Edit facility" : "Add a facility"}</h2><p className="muted">Add psychiatrists, hospitals and counselling centres manually. Only mark an entry verified once you have confirmed its details.</p><form className="form-stack" onSubmit={(event) => void submit(event)}><Field label="Facility name" value={form.facilityName} onChange={(value) => set("facilityName", value)} placeholder="e.g. Amanuel Mental Specialized Hospital" required /><label className="field"><span>Category</span><select value={form.facilityCategory} onChange={(event) => set("facilityCategory", event.target.value)}>{FACILITY_CATEGORY_KEYS.map((key) => <option key={key} value={key}>{key.replace(/_/g, " ")}</option>)}</select></label><label className="field"><span>Description</span><textarea value={form.description} onChange={(event) => set("description", event.target.value)} rows={3} placeholder="Services, focus areas or notes" /></label><div className="admin-settings-grid"><Field label="City / region" value={form.city} onChange={(value) => set("city", value)} placeholder="Addis Ababa" /><Field label="Sub-city / zone" value={form.subCity} onChange={(value) => set("subCity", value)} placeholder="Kolfe Keranyo" /></div><Field label="Specific location" value={form.specificLocation} onChange={(value) => set("specificLocation", value)} placeholder="Street, building or landmark" /><Field label="Phone numbers (comma separated)" value={form.phoneNumbers} onChange={(value) => set("phoneNumbers", value)} placeholder="+251 11 …" /><Field label="Services (comma separated)" value={form.services} onChange={(value) => set("services", value)} placeholder="Outpatient, Counselling" /><Field label="Source link" value={form.sourceUrl} onChange={(value) => set("sourceUrl", value)} placeholder="https://" /><label className="field"><span>Verification</span><select value={form.verificationStatus} onChange={(event) => set("verificationStatus", event.target.value)}><option value="unverified">Not yet verified</option><option value="verified">Verified</option></select></label>{error && <Notice tone="error">{error}</Notice>}<div className="admin-action-row"><ActionButton type="submit" className="button-primary" disabled={busy || form.facilityName.trim().length < 2}>{editingId ? "Save changes" : "Add facility"} <Plus size={15} /></ActionButton>{editingId && <ActionButton className="button-quiet" onClick={reset} disabled={busy}>Cancel</ActionButton>}</div></form></section><section className="surface-card admin-table-card"><h2>Directory facilities</h2><p className="muted">Manage what appears in the public mental health directory.</p><div className="table-scroll"><table><thead><tr><th>Name</th><th>Category</th><th>Location</th><th>Phones</th><th>Verification</th><th /></tr></thead><tbody>{facilities.map((item) => <tr key={String(item.id)}><td>{String(item.facilityName)}</td><td>{String(item.facilityCategory).replace(/_/g, " ")}</td><td>{[item.subCity, item.city].filter(Boolean).join(", ") || "—"}</td><td>{Array.isArray(item.phoneNumbers) && (item.phoneNumbers as string[]).length ? (item.phoneNumbers as string[]).join(", ") : "—"}</td><td><select disabled={busy} value={String(item.verificationStatus)} onChange={(event) => void onMutate(`/api/admin/facilities/${String(item.id)}`, "PUT", { verificationStatus: event.target.value })}><option value="unverified">Not yet verified</option><option value="verified">Verified</option></select></td><td><div className="admin-row-actions"><button className="table-action" disabled={busy} onClick={() => startEdit(item)}>Edit</button><button className="table-action" disabled={busy} onClick={() => void onMutate(`/api/admin/facilities/${String(item.id)}`, "DELETE")}>Delete</button></div></td></tr>)}</tbody></table></div>{facilities.length === 0 && <div className="empty-row"><span>No facilities yet. Add one above.</span></div>}</section></div>;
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
  const [loading, setLoading] = useState(true);

  // Restore a persistent session on start: the HttpOnly refresh cookie renews a lapsed access token.
  useEffect(() => {
    let active = true;
    api<{ user: User }>("/api/auth/me")
      .then((result) => {
        if (!active) return;
        setUser(result.user);
        setToken(getUserToken());
      })
      .catch(() => {
        if (!active) return;
        setUserToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const onLogin = useCallback((nextToken: string, nextUser: User) => {
    setUserToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    void logoutSession();
    setToken(null);
    setUser(null);
  }, []);
  const refreshUser = useCallback(async () => {
    const result = await api<{ user: User }>("/api/auth/me");
    setUser(result.user);
  }, []);

  return (
    <>
      <Routes>
        <Route path="/" element={loading ? <Loading /> : token ? <Navigate to={user?.isBlocked ? "/blocked" : "/home"} replace /> : <AuthPage onLogin={onLogin} />} />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route element={<RequireUser user={user} loading={loading} onLogout={logout} onRefresh={refreshUser} />}>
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
      <FloatingLanguageSwitcher />
    </>
  );
}

import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, ClipboardCheck, ClipboardList, GraduationCap,
  Home, LayoutDashboard, LogOut, Menu, Plus, Printer, Search, Settings2,
  ShieldCheck, School, Users, UserRound, X, AlertCircle, Bell, FileText,
  BookMarked, UserPlus, Layers3, SlidersHorizontal, RefreshCw, Save, Eye,
  Building2, ChartNoAxesCombined, LockKeyhole, Mail, Phone, MapPin, Clock3,
  CalendarCheck, CircleHelp, ExternalLink, Trash2, Pencil, Download, Filter,
  Image as ImageIcon, UploadCloud, Globe, Palette, Settings,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { friendlyError, getProfile, isPlatformAdmin, loadMemberships } from './lib/api';
import { demoClasses, demoComponents, demoLevels, demoRole as initialDemoRole, demoSchool, demoScores, demoSections, demoStudents, demoSubjects } from './lib/demo';
import type { AppRole, AssessmentComponent, Classroom, GradeLevel, ResultLookup, RoleMembership, School as SchoolType, Section, Student, Subject, TeacherAssignment } from './lib/types';
import { ROLE_LABELS } from './lib/types';
import { AcademicToolsPage } from './components/AcademicToolsPage';
import { SectionPortalsPage } from './components/SectionPortalsPage';
import './styles.css';

type Notice = { kind: 'success' | 'error' | 'info'; text: string };
type AppPage = 'home' | 'login' | 'platform-login' | 'result' | 'workspace' | 'demo-roles' | 'school' | 'set-password';
const DEFAULT_PLATFORM_CONFIG = { platform_name: 'SchoolOS', tagline: 'School management & learning', description: 'A connected workspace for school leaders, teachers and parents.', announcement_text: '', home_eyebrow: 'ONE PLATFORM. EVERY SCHOOL JOURNEY.', home_title: 'Better school operations.', home_highlight: 'Better learning.', support_email: '', support_phone: '', primary_color: '#173b32', accent_color: '#a8792f', logo_url: '', favicon_url: '', footer_text: 'Secure, connected and ready to grow with your school.', maintenance_mode: false };
function navFromPath(path: string): string {
  const match = path.match(/^\/app\/([a-z-]+)$/);
  return match?.[1] || 'overview';
}
function routeFromPath(path: string): AppPage {
  if (path === '/platform/login') return 'platform-login';
  if (path === '/login' || path === '/signin') return 'login';
  if (path === '/results' || path === '/result') return 'result';
  if (path === '/demo') return 'demo-roles';
  if (path.startsWith('/s/')) return 'school';
  if (path === '/app' || path.startsWith('/app/')) return 'workspace';
  return 'home';
}

type Profile = { id: string; full_name: string; email: string; phone?: string | null };
type NavItem = { id: string; label: string; icon: typeof Home };

const NAV: Record<AppRole, NavItem[]> = {
  platform_admin: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'schools', label: 'Registered schools', icon: School },
    { id: 'settings', label: 'Platform settings', icon: Settings },
  ],
  school_admin: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'section-portals', label: 'Section portals', icon: Building2 },
    { id: 'structure', label: 'Academic structure', icon: Layers3 },
    { id: 'staff', label: 'Staff & roles', icon: Users },
    { id: 'assignments', label: 'Class & subjects', icon: BookOpen },
    { id: 'students', label: 'Students & approvals', icon: GraduationCap },
    { id: 'bulk-import', label: 'Bulk student import', icon: UploadCloud },
    { id: 'subject-enrolments', label: 'Subject enrolments', icon: BookOpen },
    { id: 'assessment', label: 'Assessment setup', icon: SlidersHorizontal },
    { id: 'publication', label: 'Publish results', icon: ClipboardCheck },
    { id: 'reports', label: 'Academic reports', icon: ChartNoAxesCombined },
    { id: 'school-profile', label: 'School profile', icon: Settings2 },
    { id: 'website-media', label: 'Website & media', icon: ImageIcon },
  ],
  director: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'section-portals', label: 'Section oversight', icon: Building2 },
    { id: 'performance', label: 'Academic performance', icon: ChartNoAxesCombined },
    { id: 'staff', label: 'Staff directory', icon: Users },
    { id: 'classes', label: 'Classes & students', icon: GraduationCap },
    { id: 'reports', label: 'Academic reports', icon: FileText },
  ],
  principal: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'section-portals', label: 'Section oversight', icon: Building2 },
    { id: 'performance', label: 'Academic performance', icon: ChartNoAxesCombined },
    { id: 'staff', label: 'Staff directory', icon: Users },
    { id: 'classes', label: 'Classes & students', icon: GraduationCap },
    { id: 'reports', label: 'Academic reports', icon: FileText },
    { id: 'publication', label: 'Publish results', icon: ClipboardCheck },
  ],
  vice_principal: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'section-portals', label: 'Section portals', icon: Building2 },
    { id: 'assignments', label: 'Teacher assignments', icon: BookOpen },
    { id: 'classes', label: 'Classes & students', icon: GraduationCap },
    { id: 'staff', label: 'Teachers', icon: Users },
    { id: 'reports', label: 'Academic reports', icon: FileText },
  ],
  teacher: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'section-portals', label: 'My section portals', icon: Building2 },
    { id: 'my-classes', label: 'My classes', icon: GraduationCap },
    { id: 'my-subjects', label: 'My subjects', icon: BookOpen },
    { id: 'results', label: 'Results', icon: ClipboardCheck },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'registration', label: 'Student registration', icon: UserPlus },
  ],
  parent: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'section-portals', label: 'My children’s sections', icon: Building2 },
    { id: 'children', label: 'My children', icon: Users },
    { id: 'parent-results', label: 'Results & reports', icon: FileText },
  ],
};

function App() {
  const [inviteMode, setInviteMode] = useState(() => /type=(invite|recovery)/i.test(window.location.hash));
  const [page, setPage] = useState<AppPage>(() => /type=(invite|recovery)/i.test(window.location.hash) ? 'set-password' : routeFromPath(window.location.pathname));
  const [schoolSlug, setSchoolSlug] = useState(() => window.location.pathname.startsWith('/s/') ? decodeURIComponent(window.location.pathname.split('/')[2] || '') : 'greenfield-academy');
  const [platformConfig, setPlatformConfig] = useState<any>(DEFAULT_PLATFORM_CONFIG);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [memberships, setMemberships] = useState<RoleMembership[]>([]);
  const [platformAdmin, setPlatformAdmin] = useState(false);
  const [membership, setMembership] = useState<RoleMembership | null>(null);
  const [demo, setDemo] = useState(!isSupabaseConfigured);
  const [demoRole, setDemoRole] = useState<AppRole>(initialDemoRole);
  const [activeNav, setActiveNav] = useState(() => navFromPath(window.location.pathname));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const role: AppRole | null = demo ? demoRole : platformAdmin ? 'platform_admin' : membership?.role ?? null;
  const schoolId = demo ? demoSchool.id : membership?.school_id ?? null;
  const schoolName = demo ? demoSchool.name : membership?.schools?.name ?? 'Your school';
  const name = profile?.full_name || (demo ? 'Demo User' : 'User');
  const showNotice = useCallback((kind: Notice['kind'], text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 4200);
  }, []);

  const navigatePage = useCallback((next: AppPage, slug?: string) => {
    if (next === 'school' && slug) setSchoolSlug(slug);
    setPage(next);
    const path = next === 'home' ? '/' : next === 'login' ? '/login' : next === 'platform-login' ? '/platform/login' : next === 'result' ? '/results' : next === 'demo-roles' ? '/demo' : next === 'school' ? `/s/${encodeURIComponent(slug || schoolSlug)}` : next === 'workspace' ? (window.location.pathname.startsWith('/app/') ? window.location.pathname : '/app') : window.location.pathname;
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
  }, [schoolSlug]);

  useEffect(() => {
    const handlePopState = () => {
      const nextPage = routeFromPath(window.location.pathname);
      if (nextPage === 'school') setSchoolSlug(decodeURIComponent(window.location.pathname.split('/')[2] || ''));
      setPage(nextPage);
      setActiveNav(navFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    // Public branding is optional at boot. A denied settings request must not
    // reject an unobserved promise or prevent the login routes from rendering.
    // Supabase query builders implement PromiseLike rather than Promise, so use
    // an async function with try/catch instead of chaining .catch() on the builder.
    const client = supabase;
    void (async () => {
      try {
        const { data, error } = await client
          .from('platform_settings')
          .select('*')
          .eq('id', true)
          .maybeSingle();
        if (error) {
          console.warn('[SchoolOS] Public platform settings could not be loaded:', error.message);
          return;
        }
        if (data) setPlatformConfig({ ...DEFAULT_PLATFORM_CONFIG, ...data });
      } catch (error: unknown) {
        console.warn('[SchoolOS] Public platform settings request failed:', error);
      }
    })();
  }, []);
  useEffect(() => {
    const onSettingsUpdated = (event: Event) => setPlatformConfig({ ...DEFAULT_PLATFORM_CONFIG, ...((event as CustomEvent).detail ?? {}) });
    window.addEventListener('schoolos-platform-settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('schoolos-platform-settings-updated', onSettingsUpdated);
  }, []);
  useEffect(() => {
    if (platformConfig.favicon_url) {
      let icon = document.querySelector<HTMLLinkElement>('link[rel=\"icon\"]');
      if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); }
      icon.href = platformConfig.favicon_url;
    }
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (theme) theme.content = platformConfig.primary_color || '#173b32';
    document.title = `${platformConfig.platform_name || 'SchoolOS'} — School Management & Learning`;
  }, [platformConfig]);

  const loadUserContext = useCallback(async (id: string) => {
    if (!supabase) return;
    try {
      // Resolve the platform role first. A Platform Super Admin is not required
      // to have a school_memberships row, so do not query that table for them.
      const pa = await isPlatformAdmin(id);

      // A user who entered through the dedicated platform-admin route must not
      // fall through into a school workspace if they lack platform privileges.
      if (window.location.pathname === '/platform/login' && !pa) {
        showNotice('error', 'This account is not authorised for Platform Super Admin access.');
        await supabase.auth.signOut();
        return;
      }

      const p = await getProfile(id);
      const m = pa ? [] : await loadMemberships(id);
      setProfile(p);
      setMemberships(m);
      setMembership(m[0] ?? null);
      setPlatformAdmin(pa);
      if (pa) setActiveNav('overview');
      navigatePage(inviteMode ? 'set-password' : 'workspace');
    } catch (err) {
      showNotice('error', `We could not load your account permissions. ${friendlyError(err)}`);
    }
  }, [showNotice, inviteMode, navigatePage]);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (data.session?.user) {
        setUserId(data.session.user.id);
        void loadUserContext(data.session.user.id);
      }
      if (!data.session?.user && window.location.pathname.startsWith('/app')) { window.history.replaceState({}, '', '/login'); setPage('login'); }
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      if (session?.user) {
        setUserId(session.user.id);
        void loadUserContext(session.user.id);
      } else {
        setUserId(null);
        setProfile(null);
        setMemberships([]);
        setMembership(null);
        setPlatformAdmin(false);
        navigatePage('home');
      }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [loadUserContext, navigatePage]);

  const enterDemo = (selectedRole: AppRole) => {
    setDemo(true);
    setDemoRole(selectedRole);
    navigatePage('workspace');
    setMembership(null);
    setActiveNav('overview');
  };

  const signOut = async () => {
    if (demo) {
      navigatePage('home');
      setDemo(false);
      setDemoRole('school_admin');
      return;
    }
    await supabase?.auth.signOut();
  };

  if (!authReady) return <div className="boot-screen"><div className="brand-mark"><GraduationCap size={23} /></div><p>Preparing your school workspace…</p></div>;

  if (page === 'home') return <PublicHome settings={platformConfig} onLogin={() => navigatePage('login')} onPlatformLogin={() => navigatePage('platform-login')} onResults={() => navigatePage('result')} onDemo={() => navigatePage('demo-roles')} onSchoolWebsite={() => navigatePage('school', 'greenfield-academy')} />;
  if (page === 'school') return <PublicSchoolHome slug={schoolSlug} onBack={() => navigatePage('home')} onLogin={() => navigatePage('login')} onResults={() => navigatePage('result')} />;
  if (page === 'login' || page === 'platform-login') return <LoginPage platformName={platformConfig.platform_name} logoUrl={platformConfig.logo_url} primaryColor={platformConfig.primary_color} accentColor={platformConfig.accent_color} adminOnly={page === 'platform-login'} onBack={() => navigatePage('home')} onSuccess={(id) => { setUserId(id); }} onNotice={showNotice} />;
  if (page === 'set-password') return <PasswordSetupPage onNotice={showNotice} onComplete={() => { setInviteMode(false); navigatePage('workspace'); window.history.replaceState(null, '', window.location.pathname + window.location.search); }} />;
  if (page === 'result') return <ResultPortal onBack={() => navigatePage('home')} demo={demo} onNotice={showNotice} />;
  if (page === 'demo-roles') return <DemoRolePicker onBack={() => navigatePage('home')} onChoose={enterDemo} />;

  if (!role) return <AccessPending onSignOut={signOut} />;

  const navItems = NAV[role];
  const currentPage = navItems.some((item) => item.id === activeNav) ? activeNav : 'overview';
  const isDirectorRole = ['director', 'principal'].includes(role);

  return (
    <div className="app-shell" style={{ ['--green' as any]: platformConfig.primary_color || '#173b32', ['--green-2' as any]: platformConfig.primary_color || '#245848', ['--gold' as any]: platformConfig.accent_color || '#a8792f' }}>
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">{platformConfig.logo_url ? <img src={platformConfig.logo_url} alt="Platform logo" /> : <GraduationCap size={22} />}</div>
          <div><strong>{platformConfig.platform_name || 'SchoolOS'}</strong><span>{platformConfig.tagline || 'Learning & management'}</span></div>
          <button className="icon-btn sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="school-switcher">
          <div className="school-avatar"><School size={18} /></div>
          <div className="school-switcher-copy"><strong>{role === 'platform_admin' ? 'Platform workspace' : schoolName}</strong><span>{role === 'platform_admin' ? 'All institutions' : 'Institution portal'}</span></div>
          {memberships.length > 1 && !demo && <select aria-label="Switch school" value={membership?.id ?? ''} onChange={(e) => { const next = memberships.find((m) => m.id === e.target.value); setMembership(next ?? null); setActiveNav('overview'); }}><option value="">Switch</option>{memberships.map((m) => <option key={m.id} value={m.id}>{m.schools?.name}</option>)}</select>}
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return <button key={item.id} className={`nav-link ${currentPage === item.id ? 'active' : ''}`} onClick={() => { setActiveNav(item.id); setMobileNavOpen(false); const nextPath = `/app/${item.id}`; if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath); }}><Icon size={18} /><span>{item.label}</span>{currentPage === item.id && <span className="nav-active-dot" />}</button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          {demo && <div className="demo-pill"><span className="pulse-dot" /> DEMO PREVIEW</div>}
          <div className="sidebar-user"><div className="avatar">{name.slice(0, 1).toUpperCase()}</div><div className="sidebar-user-copy"><strong>{name}</strong><span>{ROLE_LABELS[role]}</span></div><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={17} /></button></div>
        </div>
      </aside>
      {mobileNavOpen && <button className="mobile-scrim" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" />}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-btn mobile-menu" onClick={() => setMobileNavOpen(true)} aria-label="Open menu"><Menu size={20} /></button><div><div className="breadcrumb">{role === 'platform_admin' ? 'Platform' : schoolName}<ChevronRight size={13} /> <span>{navItems.find((item) => item.id === currentPage)?.label ?? 'Overview'}</span></div><div className="topbar-mobile-title">{navItems.find((item) => item.id === currentPage)?.label ?? 'Overview'}</div></div></div>
          <div className="topbar-actions"><span className="term-chip"><CalendarDays size={14} /> Current academic period</span><button className="icon-btn notification-btn" aria-label="Notifications"><Bell size={18} /><i /></button><div className="topbar-profile"><div className="avatar avatar-small">{name.slice(0, 1).toUpperCase()}</div><span>{name.split(' ')[0]}</span><ChevronDown size={14} /></div></div>
        </header>
        {demo && <div className="demo-banner"><AlertCircle size={15} /> Preview environment: changes here are illustrative and will not be stored. Connect Supabase to enable real accounts and records.</div>}
        <div className="page-content">
          {currentPage === 'section-portals' && role !== 'platform_admin' && schoolId && <SectionPortalsPage schoolId={schoolId} userId={userId} role={role} demo={demo} onNotice={showNotice} onNavigate={(next) => { setActiveNav(next); const nextPath = `/app/${next}`; if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath); }} />}
          {role === 'platform_admin' && <PlatformAdminPage page={currentPage} demo={demo} onNotice={showNotice} />}
          {role === 'school_admin' && currentPage !== 'section-portals' && <SchoolAdminPage page={currentPage} schoolId={schoolId!} userId={userId} demo={demo} onNotice={showNotice} />}
          {isDirectorRole && currentPage !== 'section-portals' && <LeadershipPage page={currentPage} role={role} schoolId={schoolId!} demo={demo} onNotice={showNotice} onNavigate={setActiveNav} />}
          {role === 'vice_principal' && currentPage !== 'section-portals' && <VicePrincipalPage page={currentPage} schoolId={schoolId!} demo={demo} onNotice={showNotice} />}
          {role === 'teacher' && currentPage !== 'section-portals' && <TeacherPage page={currentPage} schoolId={schoolId!} userId={userId} demo={demo} onNotice={showNotice} onNavigate={setActiveNav} />}
          {role === 'parent' && currentPage !== 'section-portals' && <ParentPage page={currentPage} schoolId={schoolId!} demo={demo} onNotice={showNotice} onNavigate={setActiveNav} />}
        </div>
        <footer className="app-footer"><span>© {new Date().getFullYear()} {platformConfig.platform_name || 'SchoolOS'}</span><span>{platformConfig.footer_text || 'Secure school operations · Mobile-first learning'}</span></footer>
      </main>
      {notice && <div className={`toast toast-${notice.kind}`}><span>{notice.kind === 'success' ? <CheckCircle2 size={18} /> : notice.kind === 'error' ? <AlertCircle size={18} /> : <Bell size={18} />}</span>{notice.text}<button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15} /></button></div>}
    </div>
  );
}

function PublicHome({ settings, onLogin, onPlatformLogin, onResults, onDemo, onSchoolWebsite }: { settings: any; onLogin: () => void; onPlatformLogin: () => void; onResults: () => void; onDemo: () => void; onSchoolWebsite: () => void }) {
  const platformName = settings.platform_name || 'SchoolOS';
  const primary = settings.primary_color || '#173b32';
  const accent = settings.accent_color || '#a8792f';
  return <div className="public-page" style={{ ['--green' as any]: primary, ['--green-2' as any]: primary, ['--gold' as any]: accent }}> 
    {settings.maintenance_mode && <div className="platform-maintenance-banner"><AlertCircle size={15}/> The platform is undergoing scheduled maintenance. Some services may be temporarily unavailable.</div>}
    {settings.announcement_text && <div className="platform-announcement-banner"><Bell size={14}/>{settings.announcement_text}</div>}
    <header className="public-header"><a className="public-brand" href="#top"><span className="brand-mark">{settings.logo_url ? <img src={settings.logo_url} alt={`${platformName} logo`} /> : <GraduationCap size={22} />}</span><span><strong>{platformName}</strong><small>{settings.tagline || 'School management & learning'}</small></span></a><nav><a href="#platform">Platform</a><a href="#portals">Portals</a><a href="#features">Features</a></nav><div className="public-actions"><button className="btn btn-quiet" onClick={onSchoolWebsite}>School website</button><button className="btn btn-quiet" onClick={onResults}>Check result</button><button className="btn btn-quiet platform-admin-link" onClick={onPlatformLogin}>Platform admin</button><button className="btn btn-primary" onClick={onLogin}>Sign in <ArrowRight size={16} /></button></div><button className="mobile-public-login" onClick={onLogin}><Menu size={21} /></button></header>
    <section className="public-hero" id="top"><div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" /> {settings.home_eyebrow || DEFAULT_PLATFORM_CONFIG.home_eyebrow}</span><h1>{settings.home_title || 'Better school operations.'} <em>{settings.home_highlight || 'Better learning.'}</em></h1><p>{settings.description || DEFAULT_PLATFORM_CONFIG.description}</p><div className="hero-buttons"><button className="btn btn-primary btn-large" onClick={onLogin}>Access your portal <ArrowRight size={17} /></button><button className="btn btn-outline btn-large" onClick={onDemo}>Explore live preview</button></div><div className="hero-proof"><span><ShieldCheck size={16} /> Role-based access</span><span><SmartphoneIcon /> Mobile-first</span><span><Layers3 size={16} /> Flexible school structure</span></div></div><div className="hero-visual"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="dashboard-preview"><div className="preview-top"><span className="preview-logo"><GraduationCap size={15} /></span><span>School overview</span><span className="preview-live">● Live</span></div><div className="preview-welcome"><div><small>INSTITUTIONAL OVERVIEW</small><strong>Good morning, Principal</strong><span>Here is your school at a glance.</span></div><div className="preview-user">PA</div></div><div className="preview-stats"><div><span>Students</span><b>1,248</b><small>Across all sections</small></div><div><span>Teachers</span><b>68</b><small>Active staff</small></div><div><span>Attendance</span><b>94.6%</b><small>Today</small></div></div><div className="preview-chart"><div className="preview-chart-title"><strong>Academic engagement</strong><span>This term</span></div><div className="chart-bars">{[34, 50, 42, 66, 54, 74, 63, 85, 72, 91, 77, 95].map((v, i) => <i key={i} style={{ height: `${v}%` }} />)}</div><div className="chart-labels"><span>Week 1</span><span>Week 6</span><span>Week 12</span></div></div><div className="preview-bottom"><span><span className="small-avatar avatar-green">AM</span> Amina Musa</span><span className="preview-score">92% <small>Academic progress</small></span></div></div><div className="float-note float-note-one"><span className="float-icon"><ClipboardCheck size={17} /></span><span><b>Results ready</b><small>Term reports published</small></span><CheckCircle2 size={17} className="float-check" /></div><div className="float-note float-note-two"><span className="float-icon float-purple"><CalendarCheck size={17} /></span><span><b>Attendance tracked</b><small>Daily classroom register</small></span></div></div></section>
    <section className="trust-strip"><span>ONE CONNECTED SCHOOL COMMUNITY</span><div><span><School size={18} /> School leadership</span><span><Users size={18} /> Teachers & staff</span><span><UserRound size={18} /> Parents</span><span><GraduationCap size={18} /> Students</span></div></section>
    <section className="public-section" id="platform"><div className="section-intro"><span className="eyebrow">BUILT AROUND YOUR SCHOOL</span><h2>Your school. Your structure. <em>One source of truth.</em></h2><p>Each institution configures its own sections, levels, classes, subjects and academic calendar. No fixed class list or one-size-fits-all setup.</p></div><div className="public-grid" id="portals"><div className="public-feature-card"><span className="feature-icon"><Building2 size={21} /></span><h3>School administration</h3><p>Manage institutional details, academic structure, staff, roles, admissions and school-wide settings.</p><a onClick={onLogin}>School admin portal <ArrowRight size={15} /></a></div><div className="public-feature-card"><span className="feature-icon feature-blue"><BookOpen size={21} /></span><h3>Teacher workspace</h3><p>See assigned classes and subjects, take attendance, manage lesson notes and enter assessment scores.</p><a onClick={onLogin}>Teacher portal <ArrowRight size={15} /></a></div><div className="public-feature-card"><span className="feature-icon feature-gold"><Users size={21} /></span><h3>Parent access</h3><p>Follow each child's term performance, attendance and published report cards from any device.</p><a onClick={onLogin}>Parent portal <ArrowRight size={15} /></a></div><div className="public-feature-card"><span className="feature-icon feature-lilac"><ClipboardList size={21} /></span><h3>Result checking</h3><p>Students and guardians can securely retrieve published results with student ID, PIN and class.</p><a onClick={onResults}>Open result portal <ArrowRight size={15} /></a></div></div></section>
    <section className="public-cta" id="features"><div><span className="eyebrow eyebrow-light">DESIGNED FOR EVERY SCREEN</span><h2>From the school office to a parent's phone.</h2><p>One consistent experience for administrators, teachers and families — with access shaped by each person's responsibilities.</p></div><button className="btn btn-white" onClick={onLogin}>Enter SchoolOS <ArrowRight size={16} /></button></section>
    <footer className="public-footer"><a className="public-brand" href="#top"><span className="brand-mark">{settings.logo_url ? <img src={settings.logo_url} alt={`${platformName} logo`} /> : <GraduationCap size={20} />}</span><span><strong>{platformName}</strong><small>{settings.tagline || 'School management & learning'}</small></span></a><span>{settings.footer_text || DEFAULT_PLATFORM_CONFIG.footer_text}</span><span>{settings.support_email ? `Support: ${settings.support_email}` : ''}{settings.support_phone ? ` · ${settings.support_phone}` : ''}</span><button className="public-footer-admin" onClick={onPlatformLogin}>Platform administration</button><span>© {new Date().getFullYear()} {platformName}</span></footer>
  </div>;
}
function PublicSchoolHome({ slug, onBack, onLogin, onResults }: { slug: string; onBack: () => void; onLogin: () => void; onResults: () => void }) {
  const [site, setSite] = useState<any>({
    display_name: demoSchool.name,
    motto: demoSchool.motto,
    description: demoSchool.description,
    background: 'We believe every child deserves a safe, supportive and challenging environment in which to grow academically, socially and emotionally.',
    values_text: 'Integrity · Curiosity · Respect · Excellence · Service',
    address: demoSchool.address,
    public_email: demoSchool.email,
    public_phone: demoSchool.phone,
    admissions_open: true,
    admission_message: 'Applications are open for the new academic session. Contact the admissions office to begin.',
    services: ['Early childhood learning', 'Primary education', 'Junior and senior secondary education', 'Academic guidance and pastoral care'],
    facilities: ['Well-equipped classrooms', 'Library and reading hub', 'ICT and digital learning centre', 'Science practical spaces', 'Sports and recreation facilities'],
    subject_highlights: ['Literacy and Languages', 'Mathematics and Numeracy', 'Science and Technology', 'Humanities and Creative Arts'],
    staff_highlights: ['Qualified and experienced educators', 'Continuous professional development', 'Student-centred teaching approach'],
    student_highlights: ['Learner leadership opportunities', 'Clubs, sports and creative activities', 'Academic mentoring and support'],
    public_statistics: { students: '1,200+', staff: '60+', years: '15+' },
    published: true,
  });
  const [missing, setMissing] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<any[]>([]);
  useEffect(() => {
    if (!supabase) return;
    supabase.from('school_public_sites').select('*').eq('slug', slug).eq('published', true).maybeSingle().then(async ({ data, error }) => {
      if (error || !data) setMissing(true); else {
        setSite(data);
        const { data: media } = await supabase!.from('school_media_assets').select('id,title,category,public_url,section_id,sections(name)').eq('school_id', data.school_id).eq('is_published', true).in('category', ['feature', 'section', 'facility']).order('sort_order').order('created_at', { ascending: false });
        setMediaAssets(media ?? []);
      }
    });
  }, [slug]);
  if (missing) return <div className="auth-page"><div className="auth-card pending-card"><span className="pending-icon"><School size={28} /></span><h1>School website unavailable</h1><p>This school's public homepage has not been published or the web address is incorrect.</p><button className="btn btn-primary btn-full" onClick={onBack}>Return to SchoolOS</button></div></div>;
  const items = (value: unknown, fallback: string[]) => Array.isArray(value) ? value.map((x) => typeof x === 'string' ? x : String((x as any).name ?? '')) : fallback;
  const stats = site.public_statistics ?? {};
  const services = items(site.services, []);
  const facilities = items(site.facilities, []);
  const subjects = items(site.subject_highlights, []);
  const staff = items(site.staff_highlights, []);
  const students = items(site.student_highlights, []);
  return <div className="school-public-page">
    <header className="school-public-header"><button className="public-brand school-public-brand" onClick={onBack}><span className="brand-mark">{site.logo_url ? <img src={site.logo_url} alt={`${site.display_name} logo`} /> : <GraduationCap size={22} />}</span><span><strong>{site.display_name}</strong><small>{site.motto || 'School website'}</small></span></button><nav><a href="#about">About</a><a href="#learning">Learning</a><a href="#facilities">Facilities</a><a href="#contact">Contact</a></nav><div className="public-actions"><button className="btn btn-quiet" onClick={onResults}>Check result</button><button className="btn btn-primary" onClick={onLogin}>Portal sign in <ArrowRight size={15} /></button></div><button className="mobile-public-login" onClick={onLogin}><Menu size={21} /></button></header>
    <section className="school-public-hero" style={site.hero_image_url ? { backgroundImage: `linear-gradient(90deg,rgba(15,38,28,.9),rgba(15,38,28,.45)),url(${site.hero_image_url})` } : undefined}>
      <div className="school-public-hero-copy"><span className="eyebrow eyebrow-light">WELCOME TO {String(site.display_name).toUpperCase()}</span><h1>{site.motto || 'A place to learn, belong and thrive.'}</h1><p>{site.description}</p><div className="hero-buttons"><button className="btn btn-white btn-large" onClick={onLogin}>School portal <ArrowRight size={16} /></button><a className="btn btn-glass btn-large" href="#admissions">Explore admissions</a></div>{site.admissions_open && <div className="admissions-open"><span /> Admissions are currently open</div>}</div>
      <div className="school-hero-card"><span className="school-hero-icon"><School size={24} /></span><small>OUR COMMITMENT</small><b>Every learner known. Every learner supported.</b><p>Building knowledge, confidence and character through purposeful education.</p><div className="school-mini-stats"><div><b>{stats.students ?? '—'}</b><small>Learners</small></div><div><b>{stats.staff ?? '—'}</b><small>Staff members</small></div><div><b>{stats.years ?? '—'}</b><small>Years of service</small></div></div></div>
    </section>
    <section className="school-about" id="about"><div><span className="eyebrow">OUR INSTITUTION</span><h2>Education built on strong foundations.</h2></div><p>{site.background || site.description}</p><div className="school-values"><span>OUR VALUES</span><b>{site.values_text || 'Integrity · Curiosity · Respect · Excellence'}</b></div></section>
    <section className="school-public-section" id="learning"><div className="school-public-section-head"><span className="eyebrow">LEARNING PATHWAYS</span><h2>Education for every stage.</h2><p>Learning opportunities designed to support each child's development and readiness for the next stage.</p></div><div className="school-info-grid">{services.map((item, i) => <div className="school-info-card" key={item}><span>{['01','02','03','04','05'][i % 5]}</span><h3>{item}</h3><p>Structured learning, caring guidance and a focus on each learner's progress.</p></div>)}</div><div className="school-subject-strip"><div><small>SUBJECT AREAS</small><b>Broad knowledge. Practical skills.</b></div><div className="subject-chip-list">{subjects.map((x) => <span key={x}>{x}</span>)}</div></div></section>
    <section className="school-public-section facilities-section" id="facilities"><div className="school-public-section-head"><span className="eyebrow">OUR ENVIRONMENT</span><h2>Spaces that support learning.</h2><p>Facilities and student support services that make the school day purposeful and engaging.</p></div><div className="facility-list">{facilities.map((x, i) => <div key={x}><span className="facility-icon">{i % 2 ? <BookOpen size={19} /> : <Building2 size={19} />}</span><b>{x}</b><CheckCircle2 size={17} /></div>)}</div></section>
    {mediaAssets.length > 0 && <section className="school-media-gallery"><div className="school-public-section-head"><span className="eyebrow">SCHOOL LIFE & LEARNING SPACES</span><h2>A closer look at our community.</h2><p>Selected images from the school's facilities, programmes and academic sections.</p></div><div className="school-media-grid">{mediaAssets.map((asset) => <article className="school-media-card" key={asset.id}><img src={asset.public_url} alt={asset.title || 'School activity'} loading="lazy"/><div><b>{asset.title || 'School image'}</b><small>{asset.category === 'facility' ? 'School facility' : asset.category === 'section' ? `Academic section${asset.sections?.name ? ` · ${asset.sections.name}` : ''}` : asset.category === 'feature' ? 'School feature' : asset.category}</small></div></article>)}</div></section>}
    <section className="school-community-section"><div className="school-community-card"><span className="eyebrow eyebrow-light">OUR EDUCATORS</span><h2>Committed people. Meaningful teaching.</h2><p>Our staff focus on subject knowledge, student wellbeing, consistent feedback and professional growth.</p><ul>{staff.map((x) => <li key={x}><Check size={15} /> {x}</li>)}</ul></div><div className="school-community-card community-light"><span className="eyebrow">STUDENT LIFE</span><h2>Confident learners, active citizens.</h2><p>Students are encouraged to explore their interests, collaborate and contribute to their community.</p><ul>{students.map((x) => <li key={x}><Check size={15} /> {x}</li>)}</ul></div></section>
    <section className="school-admissions" id="admissions"><div><span className="eyebrow eyebrow-light">ADMISSIONS</span><h2>{site.admissions_open ? 'Start your child’s next chapter.' : 'Plan your next school visit.'}</h2><p>{site.admission_message || 'Contact the school for admissions information, entry requirements and available places.'}</p></div><div className="admission-status"><span className={site.admissions_open ? 'admission-dot' : 'admission-dot closed'} />{site.admissions_open ? 'Applications open' : 'Admissions information'}</div></section>
    <footer className="school-public-footer" id="contact"><div><div className="public-brand"><span className="brand-mark">{site.logo_url ? <img src={site.logo_url} alt={`${site.display_name} logo`} /> : <GraduationCap size={20} />}</span><span><strong>{site.display_name}</strong><small>{site.motto}</small></span></div><p>{site.description}</p></div><div><b>Contact information</b><span><MapPin size={14} /> {site.address || 'School address'}</span><span><Mail size={14} /> {site.public_email || 'Email not provided'}</span><span><Phone size={14} /> {site.public_phone || 'Phone not provided'}</span></div><div><b>Quick links</b><button onClick={onLogin}>Staff & parent portals <ArrowRight size={14} /></button><button onClick={onResults}>Student result portal <ArrowRight size={14} /></button><button onClick={onBack}>SchoolOS platform <ArrowRight size={14} /></button></div><small className="school-copyright">© {new Date().getFullYear()} {site.display_name}. All rights reserved.</small></footer>
  </div>;
}

function SmartphoneIcon() { return <span className="inline-smartphone">▯</span>; }

function LoginPage({ platformName, logoUrl, primaryColor, accentColor, adminOnly, onBack, onSuccess, onNotice }: { platformName: string; logoUrl?: string; primaryColor?: string; accentColor?: string; adminOnly?: boolean; onBack: () => void; onSuccess: (id: string) => void; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) { onNotice('info', 'Connect your Supabase project to sign in with real accounts.'); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        onNotice('error', error.message);
        return;
      }
      if (data.user) {
        // The global Supabase auth listener loads the account context and checks
        // the platform role. Avoid a second, racing permission lookup here.
        onSuccess(data.user.id);
      } else {
        onNotice('error', 'Authentication completed without returning a user. Please try again.');
      }
    } catch (error) {
      onNotice('error', `Sign-in could not be completed. ${friendlyError(error)}`);
    } finally {
      setBusy(false);
    }
  };
  const sendReset = async () => {
    if (!supabase) { onNotice('info', 'Password recovery becomes available after connecting Supabase.'); return; }
    if (!email.trim()) { onNotice('info', 'Enter your account email address first.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
    setBusy(false);
    if (error) onNotice('error', error.message); else onNotice('success', 'Password recovery instructions have been sent, if the account exists.');
  };
  return <div className="auth-page" style={{ ['--green' as any]: primaryColor || '#173b32', ['--green-2' as any]: primaryColor || '#245848', ['--gold' as any]: accentColor || '#a8792f' }}><button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Back to homepage</button><div className="auth-card"><div className="auth-logo"><span className="brand-mark">{logoUrl ? <img src={logoUrl} alt="Platform logo" /> : <GraduationCap size={25} />}</span></div><span className="eyebrow">{adminOnly ? 'PLATFORM ADMINISTRATION' : 'WELCOME BACK'}</span><h1>{adminOnly ? 'Platform administrator sign in' : 'Sign in to your portal'}</h1><p>{adminOnly ? `Authorised administrators only · ${platformName}` : 'Use the account details provided by your school administrator.'}</p>{!isSupabaseConfigured && <div className="setup-alert"><AlertCircle size={17} /><span>Backend not connected yet. The demo workspace is available from the homepage.</span></div>}<form onSubmit={submit}><label>Email address</label><div className="input-with-icon"><Mail size={17} /><input type="email" autoComplete="username" required placeholder="you@school.edu" value={email} onChange={(e) => setEmail(e.target.value)} /></div><label>Password</label><div className="input-with-icon"><LockKeyhole size={17} /><input type="password" autoComplete="current-password" required placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} /></div><button className="btn btn-primary btn-full" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'} <ArrowRight size={16} /></button></form><button className="text-btn auth-reset" onClick={() => void sendReset()} disabled={busy}>Forgot password?</button><div className="auth-foot"><ShieldCheck size={15} /> Access is protected by your school's assigned role.</div></div><span className="auth-copyright">© {new Date().getFullYear()} {platformName}</span></div>;
}

function PasswordSetupPage({ onNotice, onComplete }: { onNotice: (kind: Notice['kind'], text: string) => void; onComplete: () => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) { onNotice('error', 'The account service is not connected.'); return; }
    if (password.length < 10) { onNotice('error', 'Use at least 10 characters for your password.'); return; }
    if (password !== confirm) { onNotice('error', 'The passwords do not match.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) onNotice('error', error.message); else { onNotice('success', 'Your password has been set. Welcome to your school portal.'); onComplete(); }
  };
  return <div className="auth-page"><div className="auth-card"><div className="auth-logo"><span className="brand-mark"><GraduationCap size={25} /></span></div><span className="eyebrow">ACCOUNT SECURITY</span><h1>Set your password</h1><p>Create a secure password to finish activating your school account.</p><form onSubmit={submit}><label>New password</label><div className="input-with-icon"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" minLength={10} required placeholder="At least 10 characters" value={password} onChange={(e) => setPassword(e.target.value)} /></div><label>Confirm password</label><div className="input-with-icon"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" minLength={10} required placeholder="Enter it again" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div><button className="btn btn-primary btn-full" type="submit" disabled={busy}>{busy ? 'Saving password…' : 'Save password and continue'} <ArrowRight size={16} /></button></form><div className="auth-foot"><ShieldCheck size={15} /> Never share your password or result PIN.</div></div></div>;
}

function DemoRolePicker({ onBack, onChoose }: { onBack: () => void; onChoose: (role: AppRole) => void }) {
  const roles: Array<{ role: AppRole; description: string; icon: typeof School }> = [
    { role: 'platform_admin', description: 'Register and oversee multiple schools', icon: ShieldCheck },
    { role: 'school_admin', description: 'Configure the school and manage accounts', icon: School },
    { role: 'director', description: 'View institutional performance and oversight', icon: ChartNoAxesCombined },
    { role: 'principal', description: 'Supervise academic delivery and staff', icon: GraduationCap },
    { role: 'vice_principal', description: 'Coordinate teachers, classes and subjects', icon: Users },
    { role: 'teacher', description: 'Manage classwork, attendance and results', icon: BookOpen },
    { role: 'parent', description: "Follow children's academic progress", icon: UserRound },
  ];
  return <div className="role-picker-page"><button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Back</button><div className="role-picker-head"><span className="eyebrow">INTERACTIVE PREVIEW</span><h1>Choose a portal to explore</h1><p>Preview the different workspaces. Demo data is illustrative and not saved.</p></div><div className="role-picker-grid">{roles.map(({ role, description, icon: Icon }) => <button className="role-choice" key={role} onClick={() => onChoose(role)}><span className="role-choice-icon"><Icon size={21} /></span><span><b>{ROLE_LABELS[role]}</b><small>{description}</small></span><ArrowRight size={18} /></button>)}</div></div>;
}

function AccessPending({ onSignOut }: { onSignOut: () => void }) {
  return <div className="auth-page"><div className="auth-card pending-card"><span className="pending-icon"><ShieldCheck size={28} /></span><h1>Access is not assigned yet</h1><p>Your account is signed in, but it is not linked to an active school role. Ask your school's central administrator to assign your portal access.</p><button className="btn btn-outline btn-full" onClick={onSignOut}>Sign out</button></div></div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}
function StatCard({ label, value, change, icon: Icon, tone = 'green', onClick }: { label: string; value: string; change?: string; icon: typeof Users; tone?: string; onClick?: () => void }) {
  return <button className={`stat-card tone-${tone} ${onClick ? 'stat-clickable' : ''}`} onClick={onClick}><span className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18} /></span></span><strong>{value}</strong>{change && <small>{change}</small>}</button>;
}
function Panel({ title, subtitle, action, children, className = '' }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`panel ${className}`}><div className="panel-head"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
function EmptyState({ title, detail }: { title: string; detail: string }) { return <div className="empty-state"><span><ClipboardList size={21} /></span><b>{title}</b><p>{detail}</p></div>; }
function FormField({ label, children }: { label: string; children: React.ReactNode }) { return <label className="form-field"><span>{label}</span>{children}</label>; }

function PlatformAdminPage({ page, demo, onNotice }: { page: string; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [schools, setSchools] = useState<SchoolType[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', owner_name: '', owner_email: '' });
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (demo || !supabase) { setSchools([{ id: 'd1', name: 'Greenfield Academy', slug: 'greenfield-academy', status: 'active' }, { id: 'd2', name: 'Bright Future School', slug: 'bright-future', status: 'pending' }]); return; }
    const { data, error } = await supabase.from('schools').select('id,name,slug,status,created_at').order('created_at', { ascending: false });
    if (error) onNotice('error', error.message); else setSchools(data ?? []);
  }, [demo, onNotice]);
  useEffect(() => { if (page !== 'settings') void load(); }, [load, page]);
  if (page === 'settings') return <PlatformSettingsPage demo={demo} onNotice={onNotice} />;
  const changeSchoolStatus = async (school: SchoolType) => {
    const nextStatus = school.status === 'active' ? 'suspended' : 'active';
    if (demo || !supabase) { onNotice('info', 'Demo preview: school status changes are not saved.'); return; }
    setStatusSaving(school.id);
    const { error } = await supabase.from('schools').update({ status: nextStatus }).eq('id', school.id);
    setStatusSaving(null);
    if (error) onNotice('error', error.message); else { onNotice('success', `${school.name} is now ${nextStatus}.`); void load(); }
  };
  const createSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demo) { onNotice('info', 'Demo preview: school registration is enabled after connecting Supabase.'); setShowForm(false); return; }
    if (!supabase) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-school', { body: form });
      if (error) {
        let message = error.message || 'School registration failed.';
        const response = (error as { context?: unknown }).context;
        if (response instanceof Response) {
          try {
            const payload = await response.clone().json() as { error?: string; message?: string; code?: string };
            message = payload.error || payload.message || message;
            if (payload.code) message = `${message} (code: ${payload.code})`;
          } catch {
            // Keep the SDK error message if the function did not return JSON.
          }
        }
        onNotice('error', message);
        return;
      }
      onNotice('success', data?.message || `School registration started for ${form.name}.`);
      setShowForm(false);
      setForm({ name: '', slug: '', owner_name: '', owner_email: '' });
      void load();
    } catch (error) {
      onNotice('error', error instanceof Error ? error.message : 'School registration failed. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };
  return <>
    <PageHeading eyebrow="PLATFORM CONTROL CENTRE" title="Good morning, administrator" description="Manage school registrations and platform-wide activity." action={<button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Register a school</button>} />
    <div className="stat-grid"><StatCard label="Registered schools" value={demo ? '02' : String(schools.length).padStart(2, '0')} change="Across the platform" icon={School} /><StatCard label="Active institutions" value={demo ? '01' : String(schools.filter((s) => s.status === 'active').length).padStart(2, '0')} change="Currently enabled" icon={CheckCircle2} tone="blue" /><StatCard label="Pending review" value={demo ? '01' : String(schools.filter((s) => s.status === 'pending').length).padStart(2, '0')} change="Awaiting activation" icon={Clock3} tone="gold" /><StatCard label="Platform health" value="Good" change="No critical alerts" icon={Activity} tone="purple" /></div>
    <Panel title="School directory" subtitle="Institutions registered on this platform" action={<button className="btn btn-small btn-outline" onClick={() => void load()}><RefreshCw size={14} /> Refresh</button>}>
      <div className="table-wrap"><table><thead><tr><th>School</th><th>School ID</th><th>Status</th><th>Created</th><th /></tr></thead><tbody>{schools.map((school) => <tr key={school.id}><td><div className="table-person"><span className="table-avatar"><School size={16} /></span><b>{school.name}</b></div></td><td className="mono-text">{school.slug}</td><td><StatusPill value={school.status} /></td><td>{school.created_at ? new Date(school.created_at).toLocaleDateString() : 'Demo record'}</td><td><button className="btn btn-small btn-outline" disabled={statusSaving === school.id} onClick={() => void changeSchoolStatus(school)}>{statusSaving === school.id ? 'Saving…' : school.status === 'active' ? 'Suspend' : 'Activate'}</button></td></tr>)}</tbody></table></div>
      {!schools.length && <EmptyState title="No schools registered" detail="Register the first school to start building its workspace." />}
    </Panel>
    {showForm && <Modal title="Register a new school" subtitle="A school workspace and its first administrator will be created." onClose={() => setShowForm(false)}><form className="stack-form" onSubmit={createSchool}><FormField label="Official school name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.slug || slugify(e.target.value) })} placeholder="e.g. Greenfield Academy" /></FormField><FormField label="School web address / slug"><input required pattern="^[a-z0-9]+(-[a-z0-9]+)*$" minLength={3} maxLength={80} value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} placeholder="greenfield-academy" /></FormField><div className="form-divider">FIRST SCHOOL ADMINISTRATOR</div><FormField label="Administrator's full name"><input required value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} placeholder="Full name" /></FormField><FormField label="Administrator's email"><input required type="email" value={form.owner_email} onChange={(e) => setForm({ ...form, owner_email: e.target.value })} placeholder="admin@school.edu" /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create school'} <ArrowRight size={15} /></button></div></form></Modal>}
  </>;
}


function PlatformSettingsPage({ demo, onNotice }: { demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [form, setForm] = useState<any>(DEFAULT_PLATFORM_CONFIG);
  const [loading, setLoading] = useState(!demo);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (demo || !supabase) { setForm({ ...DEFAULT_PLATFORM_CONFIG }); setLoading(false); return; }
    supabase.from('platform_settings').select('*').eq('id', true).maybeSingle().then(({ data, error }) => {
      if (error) onNotice('error', error.message);
      if (data) setForm({ ...DEFAULT_PLATFORM_CONFIG, ...data });
      setLoading(false);
    });
  }, [demo, onNotice]);
  const update = (key: string, value: any) => setForm((current: any) => ({ ...current, [key]: value }));
  const uploadLogo = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { onNotice('error', 'Choose a valid image file.'); return; }
    if (file.size > 3 * 1024 * 1024) { onNotice('error', 'Platform logo must be 3 MB or smaller.'); return; }
    if (demo || !supabase) { onNotice('info', 'Logo upload is available after connecting Supabase Storage.'); return; }
    setUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `branding/platform-logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('platform-branding').upload(path, file, { upsert: true, contentType: file.type });
    if (error) onNotice('error', error.message);
    else { const { data } = supabase.storage.from('platform-branding').getPublicUrl(path); update('logo_url', data.publicUrl); onNotice('success', 'Platform logo uploaded. Save settings to publish it.'); }
    setUploading(false);
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (demo || !supabase) { onNotice('info', 'Demo preview: platform settings are not persisted.'); return; }
    setSaving(true);
    const payload = { ...form, id: true, updated_at: new Date().toISOString() };
    const { error } = await supabase.from('platform_settings').upsert(payload, { onConflict: 'id' });
    setSaving(false);
    if (error) onNotice('error', error.message); else { window.dispatchEvent(new CustomEvent('schoolos-platform-settings-updated', { detail: payload })); onNotice('success', 'Platform settings saved and applied across the platform.'); }
  };
  if (loading) return <div className="boot-screen"><p>Loading platform settings…</p></div>;
  return <>
    <PageHeading eyebrow="PLATFORM CONFIGURATION" title="Platform settings" description="Control the platform identity, public homepage, support details and visual theme." />
    <form className="platform-settings-layout" onSubmit={save}>
      <Panel title="Platform identity" subtitle="These details appear across the public site, sign-in pages and dashboards.">
        <div className="settings-brand-preview"><span className="brand-mark">{form.logo_url ? <img src={form.logo_url} alt="Platform logo preview" /> : <GraduationCap size={25} />}</span><div><b>{form.platform_name || 'Your platform name'}</b><small>{form.tagline}</small></div></div>
        <div className="form-grid"><FormField label="Platform name"><input required maxLength={80} value={form.platform_name} onChange={(e) => update('platform_name', e.target.value)} /></FormField><FormField label="Short tagline"><input maxLength={120} value={form.tagline} onChange={(e) => update('tagline', e.target.value)} /></FormField><FormField label="Support email"><input type="email" value={form.support_email} onChange={(e) => update('support_email', e.target.value)} /></FormField><FormField label="Support phone"><input value={form.support_phone} onChange={(e) => update('support_phone', e.target.value)} /></FormField></div>
        <div className="upload-inline"><FormField label="Upload platform logo (PNG, JPG, WebP; max 3 MB)"><input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={uploading} onChange={(e) => { void uploadLogo(e.target.files?.[0]); e.currentTarget.value = ''; }} /></FormField><FormField label="Or logo image URL"><input type="url" placeholder="https://…" value={form.logo_url || ''} onChange={(e) => update('logo_url', e.target.value)} /></FormField></div>
      </Panel>
      <Panel title="Visual theme" subtitle="Set the primary and accent colours used by the public platform interface.">
        <div className="form-grid"><FormField label="Primary colour"><div className="colour-field"><input type="color" value={form.primary_color || '#173b32'} onChange={(e) => update('primary_color', e.target.value)} /><input value={form.primary_color || ''} onChange={(e) => update('primary_color', e.target.value)} pattern="^#[0-9A-Fa-f]{6}$" /></div></FormField><FormField label="Accent colour"><div className="colour-field"><input type="color" value={form.accent_color || '#a8792f'} onChange={(e) => update('accent_color', e.target.value)} /><input value={form.accent_color || ''} onChange={(e) => update('accent_color', e.target.value)} pattern="^#[0-9A-Fa-f]{6}$" /></div></FormField><FormField label="Favicon URL"><input type="url" value={form.favicon_url || ''} onChange={(e) => update('favicon_url', e.target.value)} placeholder="https://…" /></FormField></div>
      </Panel>
      <Panel title="Public homepage content" subtitle="Edit the main platform landing page without changing application source code.">
        <div className="form-grid"><FormField label="Hero eyebrow"><input maxLength={100} value={form.home_eyebrow || ''} onChange={(e) => update('home_eyebrow', e.target.value)} /></FormField><FormField label="Hero title"><input maxLength={120} value={form.home_title || ''} onChange={(e) => update('home_title', e.target.value)} /></FormField><FormField label="Highlighted title"><input maxLength={120} value={form.home_highlight || ''} onChange={(e) => update('home_highlight', e.target.value)} /></FormField></div>
        <FormField label="Homepage description"><textarea rows={3} value={form.description || ''} onChange={(e) => update('description', e.target.value)} /></FormField><FormField label="Public announcement (optional)"><input maxLength={200} value={form.announcement_text || ''} onChange={(e) => update('announcement_text', e.target.value)} placeholder="e.g. New school registration is open" /></FormField><FormField label="Footer message"><input maxLength={180} value={form.footer_text || ''} onChange={(e) => update('footer_text', e.target.value)} /></FormField>
      </Panel>
      <Panel title="Platform operations" subtitle="Public, non-secret controls for the platform owner.">
        <label className="settings-toggle"><span><b>Maintenance notice</b><small>Display a maintenance notice on the public homepage. This flag does not itself block authenticated API access.</small></span><input type="checkbox" checked={Boolean(form.maintenance_mode)} onChange={(e) => update('maintenance_mode', e.target.checked)} /></label>
      </Panel>
      <div className="settings-save-row"><span>Changes are stored in the platform settings table and can be changed without redeploying.</span><button className="btn btn-primary" type="submit" disabled={saving || uploading}><Save size={16} /> {saving ? 'Saving…' : 'Save platform settings'}</button></div>
    </form>
  </>;
}

function SchoolMediaPage({ schoolId, demo, onNotice }: { schoolId: string; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [category, setCategory] = useState('feature');
  const [sectionId, setSectionId] = useState('');
  const [title, setTitle] = useState('');
  const [altText, setAltText] = useState('');
  const [publish, setPublish] = useState(true);
  const [sections, setSections] = useState<Array<{ id: string; name: string }>>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(!demo);
  const [uploading, setUploading] = useState(false);
  const refresh = async () => {
    if (demo || !supabase) { setSections([{ id: 'demo-nursery', name: 'Nursery' }, { id: 'demo-primary', name: 'Primary' }, { id: 'demo-basic', name: 'Junior Secondary' }, { id: 'demo-upper', name: 'Senior Secondary' }]); setAssets([]); setLoading(false); return; }
    const [sec, media] = await Promise.all([
      supabase.from('sections').select('id,name').eq('school_id', schoolId).eq('is_active', true).order('sort_order'),
      supabase.from('school_media_assets').select('id,title,category,section_id,public_url,alt_text,is_published,created_at,storage_path,sections(name)').eq('school_id', schoolId).order('created_at', { ascending: false }),
    ]);
    if (sec.error) onNotice('error', sec.error.message); else setSections(sec.data ?? []);
    if (media.error) onNotice('error', media.error.message); else setAssets(media.data ?? []);
    setLoading(false);
  };
  useEffect(() => { void refresh(); }, [schoolId, demo]);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    if (['logo', 'hero'].includes(category) && files.length > 1) { onNotice('info', 'Upload one logo or hero image at a time.'); return; }
    if (demo || !supabase) { onNotice('info', 'Connect Supabase and run the Release 1.1 migration to enable image uploads.'); return; }
    setUploading(true);
    let uploaded = 0;
    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { onNotice('error', `${file.name}: use JPG, PNG or WebP.`); continue; }
      if (file.size > 8 * 1024 * 1024) { onNotice('error', `${file.name}: maximum image size is 8 MB.`); continue; }
      const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-90);
      const path = `${schoolId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
      const { error: storeError } = await supabase.storage.from('school-media').upload(path, file, { upsert: false, contentType: file.type });
      if (storeError) { onNotice('error', `${file.name}: ${storeError.message}`); continue; }
      const { data: publicData } = supabase.storage.from('school-media').getPublicUrl(path);
      const row = { school_id: schoolId, category, section_id: category === 'section' && sectionId ? sectionId : null, title: title.trim() || file.name.replace(/\.[^.]+$/, ''), alt_text: altText.trim() || title.trim() || file.name, storage_path: path, public_url: publicData.publicUrl, is_published: publish };
      const { data, error: rowError } = await supabase.from('school_media_assets').insert(row).select('id').single();
      if (rowError) { await supabase.storage.from('school-media').remove([path]); onNotice('error', `${file.name}: ${rowError.message}`); continue; }
      if ((category === 'logo' || category === 'hero') && publish) {
        const field = category === 'logo' ? 'logo_url' : 'hero_image_url';
        const { error: siteError } = await supabase.from('school_public_sites').update({ [field]: publicData.publicUrl, updated_at: new Date().toISOString() }).eq('school_id', schoolId);
        if (siteError) onNotice('error', `Image uploaded, but the school homepage field could not be updated: ${siteError.message}`);
      }
      uploaded += 1;
    }
    setUploading(false);
    if (uploaded) { onNotice('success', `${uploaded} image${uploaded === 1 ? '' : 's'} uploaded successfully.`); setTitle(''); setAltText(''); await refresh(); }
  };
  const changeVisibility = async (asset: any) => {
    if (!supabase || demo) return;
    const nextPublished = !asset.is_published;
    const { error } = await supabase.from('school_media_assets').update({ is_published: nextPublished }).eq('id', asset.id).eq('school_id', schoolId);
    if (error) onNotice('error', error.message); else {
      if (asset.category === 'logo' || asset.category === 'hero') { const field = asset.category === 'logo' ? 'logo_url' : 'hero_image_url'; await supabase.from('school_public_sites').update({ [field]: nextPublished ? asset.public_url : null, updated_at: new Date().toISOString() }).eq('school_id', schoolId); }
      onNotice('success', nextPublished ? 'Image published.' : 'Image moved to draft.'); void refresh();
    }
  };
  const removeAsset = async (asset: any) => {
    if (!supabase || demo) return;
    if (!window.confirm(`Delete “${asset.title}”? This will remove the image file.`)) return;
    if (asset.category === 'logo' || asset.category === 'hero') {
      const { data: site } = await supabase.from('school_public_sites').select('logo_url,hero_image_url').eq('school_id', schoolId).maybeSingle();
      const field = asset.category === 'logo' ? 'logo_url' : 'hero_image_url';
      if (site && site[field] === asset.public_url) await supabase.from('school_public_sites').update({ [field]: null, updated_at: new Date().toISOString() }).eq('school_id', schoolId);
    }
    const { error: storageError } = await supabase.storage.from('school-media').remove([asset.storage_path]);
    if (storageError) { onNotice('error', storageError.message); return; }
    const { error } = await supabase.from('school_media_assets').delete().eq('id', asset.id).eq('school_id', schoolId);
    if (error) onNotice('error', error.message); else { onNotice('success', 'Image deleted.'); void refresh(); }
  };
  return <>
    <PageHeading eyebrow="SCHOOL WEBSITE MANAGEMENT" title="Website & media library" description="Upload the school logo, homepage features, section images and facility photographs. Section assignment is optional." />
    <div className="media-manager-grid">
      <Panel title="Upload school images" subtitle="Only upload public institutional images. Do not upload private student records here.">
        <div className="media-upload-form"><FormField label="Image category"><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="logo">School logo</option><option value="hero">Homepage hero / banner</option><option value="feature">Homepage feature image</option><option value="section">Academic section image</option><option value="facility">Facilities gallery</option></select></FormField>
          {category === 'section' && <FormField label="Academic section (optional)"><select value={sectionId} onChange={(e) => setSectionId(e.target.value)}><option value="">No section association</option>{sections.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></FormField>}
          <FormField label="Image title"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Our science laboratory" /></FormField><FormField label="Alt text / image description"><input value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Describe the image for accessibility" /></FormField>
          <label className="settings-toggle"><span><b>Publish immediately</b><small>Published images appear in the public school website gallery.</small></span><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /></label>
          <label className="file-drop-zone"><UploadCloud size={25}/><b>{uploading ? 'Uploading images…' : 'Choose image files'}</b><small>JPG, PNG or WebP · up to 8 MB each · multiple files supported</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} onChange={(e) => { void upload(e.target.files); e.currentTarget.value = ''; }} /></label>
        </div>
      </Panel>
      <Panel title="Media library" subtitle={`${assets.length} saved image${assets.length === 1 ? '' : 's'}`} action={<button className="btn btn-small btn-outline" onClick={() => void refresh()}><RefreshCw size={14}/> Refresh</button>}>
        {loading ? <div className="empty-state">Loading media library…</div> : assets.length ? <div className="media-asset-grid">{assets.map((asset) => <article className="media-asset-card" key={asset.id}><img src={asset.public_url} alt={asset.alt_text || asset.title} loading="lazy"/><div className="media-asset-copy"><b>{asset.title}</b><small>{asset.category} {asset.sections?.name ? `· ${asset.sections.name}` : ''}</small><span className={`media-status ${asset.is_published ? 'published' : ''}`}>{asset.is_published ? 'Published' : 'Draft'}</span><div><button className="btn btn-small btn-outline" onClick={() => void changeVisibility(asset)}>{asset.is_published ? 'Unpublish' : 'Publish'}</button><button className="icon-btn" aria-label="Delete image" onClick={() => void removeAsset(asset)}><Trash2 size={15}/></button></div></div></article>)}</div> : <EmptyState title="No images uploaded yet" detail="Upload your school's logo, homepage images or section photographs to populate the media library." />}
      </Panel>
    </div>
    <div className="info-callout"><ShieldCheck size={19}/><div><b>Privacy and storage boundary</b><p>The school-media bucket is publicly readable at the file-URL level. Marking an image as Draft hides it from the website gallery, but does not make its storage URL private. Upload only approved public institutional images; do not upload identifiable child photographs without the necessary approvals or any confidential student records.</p></div></div>
  </>;
}

function SchoolAdminPage({ page, schoolId, userId, demo, onNotice }: { page: string; schoolId: string; userId: string | null; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [sections, setSections] = useState<Section[]>([]);
  const [levels, setLevels] = useState<GradeLevel[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Array<{ user_id: string; full_name: string; email: string }>>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<Array<{ student: any; classroom_id: string }>>([]);
  const [publicationClass, setPublicationClass] = useState('');
  const [pinStudentId, setPinStudentId] = useState('');
  const [newPin, setNewPin] = useState('');
  const [publicationStatus, setPublicationStatus] = useState<any[]>([]);
  const [showSection, setShowSection] = useState(false);
  const [showLevel, setShowLevel] = useState(false);
  const [showClass, setShowClass] = useState(false);
  const [showSubject, setShowSubject] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [studentForm, setStudentForm] = useState({ first_name: '', last_name: '', other_names: '', gender: 'Female', classroom_id: '', date_of_birth: '' });
  const [sectionName, setSectionName] = useState('');
  const [levelForm, setLevelForm] = useState({ section_id: '', name: '', code: '' });
  const [classForm, setClassForm] = useState({ grade_level_id: '', name: '' });
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '' });
  const [inviteForm, setInviteForm] = useState({ full_name: '', email: '', role: 'teacher' as string, phone: '', student_ids: [] as string[] });
  const [saving, setSaving] = useState(false);
  const [assessmentTerm, setAssessmentTerm] = useState('');
  const [assessmentLevel, setAssessmentLevel] = useState('');
  const [caps, setCaps] = useState({ CA1: 10, CA2: 10, EXAM: 80 });
  const [maxScores, setMaxScores] = useState({ CA1: 10, CA2: 10, EXAM: 80 });
  const [terms, setTerms] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [showSession, setShowSession] = useState(false);
  const [showTerm, setShowTerm] = useState(false);
  const [sessionForm, setSessionForm] = useState({ name: '2026 / 2027', start_date: '', end_date: '' });
  const [termForm, setTermForm] = useState({ session_id: '', name: 'First Term', start_date: '', end_date: '' });
  const [profileForm, setProfileForm] = useState({ display_name: demoSchool.name, motto: demoSchool.motto, description: demoSchool.description, background: 'We believe every child deserves a safe and supportive environment.', values_text: 'Integrity · Curiosity · Respect · Excellence', admission_message: 'Applications are open for the new academic session.', services_text: 'Early childhood learning\nPrimary education\nSecondary education', facilities_text: 'Library\nICT learning centre\nScience practical spaces', subject_highlights_text: 'Literacy and Languages\nMathematics and Numeracy\nScience and Technology', staff_highlights_text: 'Qualified and experienced educators\nContinuous professional development', student_highlights_text: 'Learner leadership opportunities\nClubs and sports', students_stat: '1,200+', staff_stat: '60+', years_stat: '15+', address: demoSchool.address, email: demoSchool.email, phone: demoSchool.phone, admission_open: true, published: false });

  const load = useCallback(async () => {
    if (demo || !supabase) {
      setSections(demoSections); setLevels(demoLevels); setClasses(demoClasses); setSubjects(demoSubjects);
      setTeachers([{ user_id: 'teach-demo', full_name: 'Maryam Ibrahim', email: 'maryam@greenfield.example' }, { user_id: 'teach-demo2', full_name: 'Abdullahi Bello', email: 'abdullahi@greenfield.example' }]);
      setRequests([{ id: 'req1', first_name: 'Hassan', last_name: 'Sule', requested_class: 'Basic 4A', status: 'pending', created_at: new Date().toISOString() }]);
      setEnrolledStudents(demoStudents.map((student) => ({ student, classroom_id: demoClasses[0].id })));
      setPublicationStatus([{ id: 'pub-demo', classroom_id: demoClasses[0].id, term_id: 'term-demo', is_published: false }]);
      setTerms([{ id: 'term-demo', name: 'First Term', session_id: 'session-demo', is_current: true }]);
      setSessions([{ id: 'session-demo', name: '2026 / 2027', is_current: true }]);
      setAssessmentTerm('term-demo'); setAssessmentLevel('lvl-b4'); return;
    }
    const [s, l, c, sub, tm, se, req, staff, enr, pubs, site] = await Promise.all([
      supabase.from('sections').select('*').eq('school_id', schoolId).order('sort_order'),
      supabase.from('grade_levels').select('*,sections(name)').eq('school_id', schoolId).order('sort_order'),
      supabase.from('classrooms').select('*,grade_levels(name,sections(name))').eq('school_id', schoolId).order('name'),
      supabase.from('subjects').select('*').eq('school_id', schoolId).order('name'),
      supabase.from('terms').select('*').eq('school_id', schoolId).order('sort_order'),
      supabase.from('academic_sessions').select('*').eq('school_id', schoolId).order('start_date', { ascending: false }),
      supabase.from('student_registration_requests').select('*,classrooms(name)').eq('school_id', schoolId).eq('status', 'pending').order('created_at', { ascending: false }),
      supabase.from('school_memberships').select('user_id,profiles(full_name,email)').eq('school_id', schoolId).eq('role', 'teacher').eq('status', 'active'),
      supabase.from('student_enrollments').select('classroom_id,students(id,student_id,first_name,last_name)').eq('school_id', schoolId).eq('status', 'active'),
      supabase.from('result_publications').select('*').eq('school_id', schoolId),
      supabase.from('school_public_sites').select('*').eq('school_id', schoolId).maybeSingle(),
    ]);
    for (const result of [s, l, c, sub, tm, se, req, staff, enr, pubs, site]) if (result.error) { onNotice('error', result.error.message); return; }
    setSections(s.data ?? []); setLevels(l.data ?? []); setClasses(c.data ?? []); setSubjects(sub.data ?? []); setTerms(tm.data ?? []); setSessions(se.data ?? []); setRequests(req.data ?? []);
    setTeachers((staff.data ?? []).map((row: any) => ({ user_id: row.user_id, full_name: row.profiles?.full_name ?? 'Teacher', email: row.profiles?.email ?? '' })));
    setEnrolledStudents((enr.data ?? []).map((row: any) => ({ student: row.students, classroom_id: row.classroom_id })).filter((row: any) => row.student));
    setPublicationStatus(pubs.data ?? []);
    if (site.data) setProfileForm({ display_name: site.data.display_name ?? '', motto: site.data.motto ?? '', description: site.data.description ?? '', background: site.data.background ?? '', values_text: site.data.values_text ?? '', admission_message: site.data.admission_message ?? '', services_text: (site.data.services ?? []).map((x: any) => typeof x === 'string' ? x : x.name).join('\n'), facilities_text: (site.data.facilities ?? []).map((x: any) => typeof x === 'string' ? x : x.name).join('\n'), subject_highlights_text: (site.data.subject_highlights ?? []).map((x: any) => typeof x === 'string' ? x : x.name).join('\n'), staff_highlights_text: (site.data.staff_highlights ?? []).map((x: any) => typeof x === 'string' ? x : x.name).join('\n'), student_highlights_text: (site.data.student_highlights ?? []).map((x: any) => typeof x === 'string' ? x : x.name).join('\n'), students_stat: site.data.public_statistics?.students ?? '', staff_stat: site.data.public_statistics?.staff ?? '', years_stat: site.data.public_statistics?.years ?? '', address: site.data.address ?? '', email: site.data.public_email ?? '', phone: site.data.public_phone ?? '', admission_open: Boolean(site.data.admissions_open), published: Boolean(site.data.published) });
    if (tm.data?.length) setAssessmentTerm(tm.data.find((t: any) => t.is_current)?.id ?? tm.data[0].id);
    if (l.data?.length) setAssessmentLevel(l.data[0].id);
  }, [demo, schoolId, onNotice]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const client = supabase;
    if (demo || !client || !assessmentTerm || !assessmentLevel) return;
    let cancelled = false;
    const loadScheme = async () => {
      const { data: scheme } = await client.from('assessment_schemes').select('id')
        .eq('school_id', schoolId).eq('term_id', assessmentTerm).eq('grade_level_id', assessmentLevel).maybeSingle();
      if (cancelled) return;
      if (!scheme) { setCaps({ CA1: 10, CA2: 10, EXAM: 80 }); setMaxScores({ CA1: 10, CA2: 10, EXAM: 80 }); return; }
      const { data: rows } = await client.from('assessment_components').select('code,max_score,weight_percent')
        .eq('school_id', schoolId).eq('scheme_id', scheme.id);
      if (cancelled || !rows?.length) return;
      const nextCaps = { CA1: 10, CA2: 10, EXAM: 80 };
      const nextMax = { CA1: 10, CA2: 10, EXAM: 80 };
      rows.forEach((row: any) => { if (row.code in nextCaps) { nextCaps[row.code as keyof typeof nextCaps] = Number(row.weight_percent); nextMax[row.code as keyof typeof nextMax] = Number(row.max_score); } });
      setCaps(nextCaps); setMaxScores(nextMax);
    };
    void loadScheme();
    return () => { cancelled = true; };
  }, [assessmentTerm, assessmentLevel, demo, schoolId]);

  const save = async (operation: () => PromiseLike<{ error: any }>, done: string) => {
    if (demo) { onNotice('info', 'Demo preview: connect the database to save permanent records.'); return; }
    setSaving(true); const { error } = await operation(); setSaving(false);
    if (error) onNotice('error', error.message); else { onNotice('success', done); void load(); }
  };

  const addSection = (e: React.FormEvent) => { e.preventDefault(); void save(() => supabase!.from('sections').insert({ school_id: schoolId, name: sectionName.trim(), sort_order: sections.length + 1 }), 'Section created.'); setShowSection(false); setSectionName(''); };
  const addLevel = (e: React.FormEvent) => { e.preventDefault(); void save(() => supabase!.from('grade_levels').insert({ school_id: schoolId, ...levelForm, sort_order: levels.filter((l) => l.section_id === levelForm.section_id).length + 1 }), 'Class level created.'); setShowLevel(false); setLevelForm({ section_id: '', name: '', code: '' }); };
  const addClass = async (e: React.FormEvent) => { e.preventDefault(); if (demo) { onNotice('info', 'Demo preview: class groups are illustrative.'); setShowClass(false); return; } const current = sessions.find((s) => s.is_current) ?? sessions[0]; if (!current) { onNotice('error', 'Create an academic session first.'); return; } await save(() => supabase!.from('classrooms').insert({ school_id: schoolId, grade_level_id: classForm.grade_level_id, name: classForm.name.trim(), academic_session_id: current.id }), 'Class group created.'); setShowClass(false); };
  const addSubject = (e: React.FormEvent) => { e.preventDefault(); void save(() => supabase!.from('subjects').insert({ school_id: schoolId, ...subjectForm, is_active: true }), 'Subject added.'); setShowSubject(false); setSubjectForm({ name: '', code: '' }); };
  const invite = async (e: React.FormEvent) => { e.preventDefault(); if (demo) { onNotice('info', 'Demo preview: invitations are sent after Supabase is connected.'); setShowInvite(false); return; } setSaving(true); const { error } = await supabase!.functions.invoke('invite-member', { body: { school_id: schoolId, ...inviteForm } }); setSaving(false); if (error) onNotice('error', error.message); else { onNotice('success', `Invitation sent to ${inviteForm.email}.`); setShowInvite(false); setInviteForm({ full_name: '', email: '', role: 'teacher', phone: '', student_ids: [] }); void load(); } };
  const registerDirectStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.classroom_id) { onNotice('error', 'Select a class group for this student.'); return; }
    if (demo) { onNotice('info', 'Demo preview: direct student registration is not saved.'); setShowStudentForm(false); return; }
    setSaving(true);
    const { data, error } = await supabase!.rpc('register_student_direct', {
      p_classroom_id: studentForm.classroom_id,
      p_first_name: studentForm.first_name,
      p_last_name: studentForm.last_name,
      p_other_names: studentForm.other_names || null,
      p_gender: studentForm.gender,
      p_date_of_birth: studentForm.date_of_birth || null,
    });
    setSaving(false);
    if (error) onNotice('error', error.message);
    else { onNotice('success', `Student registered. ID: ${data?.student_id ?? 'created'}`); setShowStudentForm(false); setStudentForm({ first_name: '', last_name: '', other_names: '', gender: 'Female', classroom_id: '', date_of_birth: '' }); void load(); }
  };
  const saveScheme = async () => {
    const total = caps.CA1 + caps.CA2 + caps.EXAM;
    if (total !== 100) { onNotice('error', `Assessment components must add up to 100%. Current total: ${total}%.`); return; }
    if (demo) { onNotice('info', 'Demo preview: assessment caps are illustrative.'); return; }
    setSaving(true);
    const { data: scheme, error: schemeError } = await supabase!.from('assessment_schemes').upsert({ school_id: schoolId, term_id: assessmentTerm, grade_level_id: assessmentLevel, total_weight: 100 }, { onConflict: 'term_id,grade_level_id' }).select('id').single();
    if (schemeError || !scheme) { setSaving(false); onNotice('error', schemeError?.message ?? 'Could not save scheme.'); return; }
    const components = (['CA1', 'CA2', 'EXAM'] as const).map((code, index) => ({ school_id: schoolId, scheme_id: scheme.id, code, label: code === 'EXAM' ? 'Examination' : `Continuous Assessment ${code.slice(-1)}`, max_score: maxScores[code], weight_percent: caps[code], sort_order: index + 1, is_active: true }));
    const { error } = await supabase!.from('assessment_components').upsert(components, { onConflict: 'scheme_id,code' });
    setSaving(false); onNotice(error ? 'error' : 'success', error?.message ?? 'Assessment scheme saved.');
  };
  const addSession = (e: React.FormEvent) => { e.preventDefault(); void save(() => supabase!.from('academic_sessions').insert({ school_id: schoolId, ...sessionForm, is_current: sessions.length === 0 }), 'Academic session created.'); setShowSession(false); };
  const addTerm = (e: React.FormEvent) => { e.preventDefault(); void save(() => supabase!.from('terms').insert({ school_id: schoolId, ...termForm, sort_order: terms.length + 1, is_current: terms.length === 0 }), 'Term created.'); setShowTerm(false); };
  const setCurrentSession = async (sessionId: string) => {
    if (demo || !supabase) { onNotice('info', 'Demo preview: academic calendar changes are not saved.'); return; }
    const { error } = await supabase.rpc('set_current_session', { p_session_id: sessionId });
    if (error) onNotice('error', error.message); else { onNotice('success', 'Current academic session updated. Select a current term for result entry.'); void load(); }
  };
  const setCurrentTerm = async (termId: string) => {
    if (demo || !supabase) { onNotice('info', 'Demo preview: academic calendar changes are not saved.'); return; }
    const { error } = await supabase.rpc('set_current_term', { p_term_id: termId });
    if (error) onNotice('error', error.message); else { onNotice('success', 'Current academic term updated.'); void load(); }
  };
  const reviewRequest = async (requestId: string, approve: boolean) => {
    if (demo) { onNotice('info', 'Demo preview: student approval is available with a connected database.'); return; }
    const { error } = await supabase!.rpc(approve ? 'approve_student_registration' : 'reject_student_registration', { p_request_id: requestId });
    if (error) onNotice('error', error.message); else { onNotice('success', approve ? 'Student registration approved and enrolled.' : 'Registration request rejected.'); void load(); }
  };
  const publishClass = async () => {
    if (!assessmentTerm || !publicationClass) { onNotice('error', 'Select an academic term and class.'); return; }
    if (demo) { onNotice('info', 'Demo preview: result publication is not saved.'); return; }
    const { error } = await supabase!.rpc('publish_class_results', { p_term_id: assessmentTerm, p_classroom_id: publicationClass });
    if (error) onNotice('error', error.message); else { onNotice('success', 'Results published. Parents and the result portal can now access the report.'); void load(); }
  };
  const unpublishClass = async () => {
    if (!assessmentTerm || !publicationClass) return;
    if (demo) { onNotice('info', 'Demo preview: result publication is not saved.'); return; }
    const { error } = await supabase!.rpc('unpublish_class_results', { p_term_id: assessmentTerm, p_classroom_id: publicationClass });
    if (error) onNotice('error', error.message); else { onNotice('success', 'Published result access has been withdrawn.'); void load(); }
  };
  const saveResultPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const studentId = enrolledStudents.find((row) => row.student?.id === pinStudentId)?.student?.id;
    if (!studentId || !/^\d{4,12}$/.test(newPin)) { onNotice('error', 'Choose a student and enter a 4–12 digit PIN.'); return; }
    if (demo) { onNotice('info', 'Demo preview: PIN setup is not saved.'); return; }
    const { error } = await supabase!.rpc('set_student_result_pin', { p_student_id: studentId, p_pin: newPin });
    if (error) onNotice('error', error.message); else { onNotice('success', 'Result PIN created or reset. Share it privately with the parent/student.'); setNewPin(''); }
  };

  if (['subject-enrolments', 'bulk-import', 'reports'].includes(page)) return <AcademicToolsPage page={page} schoolId={schoolId} demo={demo} onNotice={onNotice} />;

  if (page === 'overview') return <>
    <PageHeading eyebrow="SCHOOL CENTRAL ADMIN" title="Your school at a glance" description="Manage the systems, people and academic records that keep your school running." action={<button className="btn btn-primary" onClick={() => setShowInvite(true)}><UserPlus size={16} /> Invite staff</button>} />
    <div className="stat-grid"><StatCard label="Sections" value={String(sections.length).padStart(2, '0')} change="Configured school sections" icon={Layers3} /><StatCard label="Class levels" value={String(levels.length).padStart(2, '0')} change="Across all sections" icon={GraduationCap} tone="blue" /><StatCard label="Class groups" value={String(classes.length).padStart(2, '0')} change="In the current setup" icon={Users} tone="gold" /><StatCard label="Subjects" value={String(subjects.length).padStart(2, '0')} change="Available for assignment" icon={BookOpen} tone="purple" /></div>
    <div className="dashboard-columns"><Panel title="Academic structure" subtitle="Your configured learning pathways" action={<button className="text-button" onClick={() => onNotice('info', 'Open Academic structure from the side navigation.')}>Manage <ArrowRight size={14} /></button>}><div className="structure-list">{sections.map((s) => <div className="structure-row" key={s.id}><span className="structure-dot" /><div><b>{s.name}</b><small>{levels.filter((l) => l.section_id === s.id).map((l) => l.name).join(' · ') || 'No levels created yet'}</small></div><span className="structure-count">{levels.filter((l) => l.section_id === s.id).length} levels</span></div>)}</div></Panel><Panel title="Pending student registrations" subtitle="Teacher-submitted records awaiting approval"><div className="pending-preview">{requests.length ? requests.slice(0, 3).map((r) => <div className="pending-row" key={r.id}><span className="pending-avatar">{String(r.first_name ?? 'S').slice(0, 1)}{String(r.last_name ?? '').slice(0, 1)}</span><div><b>{r.first_name} {r.last_name}</b><small>{r.requested_class ?? 'Class not specified'}</small></div><StatusPill value="pending" /></div>) : <EmptyState title="No pending approvals" detail="New teacher-submitted student registrations will appear here." />}</div><button className="btn btn-outline btn-small btn-block" onClick={() => onNotice('info', 'Open Students & approvals from the side navigation.')}>Review registrations <ArrowRight size={14} /></button></Panel></div>
    <Panel title="Quick actions" subtitle="Common school administration tasks"><div className="quick-actions"><button onClick={() => setShowSection(true)}><Plus size={17} /><span><b>Add a section</b><small>Create a school division</small></span><ChevronRight size={16} /></button><button onClick={() => setShowLevel(true)}><Layers3 size={17} /><span><b>Add a class level</b><small>Configure a learning level</small></span><ChevronRight size={16} /></button><button onClick={() => setShowClass(true)}><GraduationCap size={17} /><span><b>Create a class group</b><small>Open a classroom stream</small></span><ChevronRight size={16} /></button><button onClick={() => setShowSubject(true)}><BookOpen size={17} /><span><b>Add a subject</b><small>Build the subject catalogue</small></span><ChevronRight size={16} /></button></div></Panel>
    {modals()}
  </>;

  if (page === 'structure') return <>
    <PageHeading eyebrow="ACADEMIC CONFIGURATION" title="Academic structure" description="Create and maintain sections, levels, class groups and academic calendars." action={<div className="action-pair"><button className="btn btn-outline" onClick={() => setShowSection(true)}><Plus size={15} /> Section</button><button className="btn btn-primary" onClick={() => setShowLevel(true)}><Plus size={15} /> Class level</button></div>} />
    <div className="structure-admin-grid"><Panel title="School sections" subtitle="Institutional divisions"><div className="admin-list">{sections.map((s) => <div className="admin-list-row" key={s.id}><span className="row-icon"><Layers3 size={17} /></span><div><b>{s.name}</b><small>{levels.filter((l) => l.section_id === s.id).length} levels</small></div><StatusPill value={s.is_active ? 'active' : 'inactive'} /></div>)}</div><button className="btn btn-outline btn-block" onClick={() => setShowSection(true)}><Plus size={15} /> Add section</button></Panel><Panel title="Class levels" subtitle="Levels defined within each section"><div className="table-wrap"><table><thead><tr><th>Level</th><th>Section</th><th>Code</th></tr></thead><tbody>{levels.map((l) => <tr key={l.id}><td><b>{l.name}</b></td><td>{l.sections?.name ?? sections.find((s) => s.id === l.section_id)?.name ?? '—'}</td><td className="mono-text">{l.code}</td></tr>)}</tbody></table></div></Panel></div>
    <Panel title="Class groups" subtitle="Class streams under each level" action={<button className="btn btn-primary btn-small" onClick={() => setShowClass(true)}><Plus size={14} /> Create class group</button>}><div className="classroom-grid">{classes.map((c) => <div className="classroom-card" key={c.id}><span className="classroom-icon"><GraduationCap size={19} /></span><b>{c.name}</b><small>{c.grade_levels?.sections?.name ?? 'Section'} / {c.grade_levels?.name ?? 'Class level'}</small><span className="classroom-meta">Current session</span></div>)}</div>{!classes.length && <EmptyState title="No class groups" detail="Create a class group under an existing level." />}</Panel>
    <div className="dashboard-columns"><Panel title="Academic sessions" subtitle="School years and date ranges" action={<button className="btn btn-outline btn-small" onClick={() => setShowSession(true)}><Plus size={14} /> Add session</button>}><div className="admin-list">{sessions.map((s) => <div className="admin-list-row" key={s.id}><span className="row-icon"><CalendarDays size={17} /></span><div><b>{s.name}</b><small>{s.start_date ?? 'Start date not set'} — {s.end_date ?? 'End date not set'}</small></div>{s.is_current ? <StatusPill value="current" /> : <button className="text-button" onClick={() => void setCurrentSession(s.id)}>Set current <ArrowRight size={13} /></button>}</div>)}</div></Panel><Panel title="Academic terms" subtitle="Terms within each academic session" action={<button className="btn btn-outline btn-small" onClick={() => setShowTerm(true)}><Plus size={14} /> Add term</button>}><div className="admin-list">{terms.map((t) => <div className="admin-list-row" key={t.id}><span className="row-icon"><CalendarCheck size={17} /></span><div><b>{t.name}</b><small>{sessions.find((s) => s.id === t.session_id)?.name ?? 'Academic session'}</small></div>{t.is_current ? <StatusPill value="current" /> : <button className="text-button" onClick={() => void setCurrentTerm(t.id)}>Set current <ArrowRight size={13} /></button>}</div>)}</div></Panel></div>
    {modals()}
  </>;

  if (page === 'staff') return <>
    <PageHeading eyebrow="PEOPLE & PERMISSIONS" title="Staff and roles" description="Invite school personnel and give each person the correct level of access." action={<button className="btn btn-primary" onClick={() => setShowInvite(true)}><UserPlus size={16} /> Invite a person</button>} />
    <div className="stat-grid"><StatCard label="Teachers" value={String(teachers.length).padStart(2, '0')} change="Active teaching staff" icon={Users} /><StatCard label="School roles" value="6" change="Role-based permissions" icon={ShieldCheck} tone="blue" /><StatCard label="Invitations" value="—" change="Tracked by account status" icon={Mail} tone="gold" /><StatCard label="Access control" value="Enabled" change="School-level data boundaries" icon={LockKeyhole} tone="purple" /></div>
    <Panel title="Teaching staff" subtitle="People with an active teacher role" action={<button className="btn btn-outline btn-small" onClick={() => void load()}><RefreshCw size={14} /> Refresh</button>}><div className="table-wrap"><table><thead><tr><th>Teacher</th><th>Email</th><th>Portal role</th><th>Status</th></tr></thead><tbody>{teachers.map((t) => <tr key={t.user_id}><td><div className="table-person"><span className="table-avatar">{t.full_name.slice(0, 1)}</span><b>{t.full_name}</b></div></td><td>{t.email}</td><td>Teacher</td><td><StatusPill value="active" /></td></tr>)}</tbody></table></div>{!teachers.length && <EmptyState title="No teachers added" detail="Invite teachers to give them access to their classes and subjects." />}</Panel>
    <Panel title="Available school roles" subtitle="Assign only the access each person needs"><div className="role-cards">{(['school_admin', 'director', 'principal', 'vice_principal', 'teacher', 'parent'] as const).map((r) => <div className="role-card" key={r}><span className="role-card-icon"><ShieldCheck size={17} /></span><div><b>{ROLE_LABELS[r]}</b><small>{roleDescription(r)}</small></div></div>)}</div></Panel>
    {modals()}
  </>;

  if (page === 'assignments') return <>
    <PageHeading eyebrow="ACADEMIC OPERATIONS" title="Classes and subjects" description="Create the catalogue and allocate teachers to class and subject responsibilities." action={<div className="action-pair"><button className="btn btn-outline" onClick={() => setShowSubject(true)}><Plus size={15} /> Subject</button><button className="btn btn-primary" onClick={() => setShowInvite(true)}><UserPlus size={15} /> Invite teacher</button></div>} />
    <div className="dashboard-columns"><Panel title="Subject catalogue" subtitle={`${subjects.length} subjects available`}><div className="subject-list">{subjects.map((s) => <div className="subject-row" key={s.id}><span className="subject-symbol"><BookOpen size={16} /></span><div><b>{s.name}</b><small>{s.code}</small></div><StatusPill value={s.is_active ? 'active' : 'inactive'} /></div>)}</div><button className="btn btn-outline btn-block" onClick={() => setShowSubject(true)}><Plus size={15} /> Add subject</button></Panel><Panel title="Teacher assignment workflow" subtitle="Allocate class teachers and subject teachers"><div className="workflow-steps"><div><span>1</span><div><b>Create the classroom</b><small>Set its level and academic session.</small></div></div><div><span>2</span><div><b>Assign a class teacher</b><small>They manage the class register and student attendance.</small></div></div><div><span>3</span><div><b>Assign subject teachers</b><small>Allocate subject, classroom and teacher together.</small></div></div><div><span>4</span><div><b>Configure assessment caps</b><small>Define CA1, CA2 and exam contribution before result entry.</small></div></div></div><button className="btn btn-primary btn-block" onClick={() => onNotice('info', 'Use the Vice Principal workspace to manage teacher allocations.')}>Open assignment workspace <ArrowRight size={15} /></button></Panel></div>
    {modals()}
  </>;

  if (page === 'students') return <>
    <PageHeading eyebrow="STUDENT RECORDS" title="Students and approvals" description="Register students directly or review teacher-submitted applications before enrolment." action={<button className="btn btn-primary" onClick={() => setShowStudentForm(true)}><UserPlus size={15} /> Register student</button>} />
    <div className="stat-grid"><StatCard label="Class levels" value={String(levels.length)} change="Available for enrolment" icon={GraduationCap} /><StatCard label="Class groups" value={String(classes.length)} change="Current school structure" icon={Users} tone="blue" /><StatCard label="Pending requests" value={String(requests.length)} change="Awaiting central approval" icon={Clock3} tone="gold" /><StatCard label="Approval rule" value="Required" change="No direct teacher enrolment" icon={ShieldCheck} tone="purple" /></div>
    <Panel title="Pending registration requests" subtitle="Review each proposed student before creating the official record" action={<button className="btn btn-outline btn-small" onClick={() => void load()}><RefreshCw size={14} /> Refresh</button>}><div className="table-wrap"><table><thead><tr><th>Student</th><th>Requested class</th><th>Submitted</th><th>Status</th><th>Review</th></tr></thead><tbody>{requests.map((r) => <tr key={r.id}><td><b>{r.first_name} {r.last_name}</b></td><td>{r.classrooms?.name ?? '—'}</td><td>{r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Demo'}</td><td><StatusPill value={r.status} /></td><td><div className="table-actions"><button className="btn btn-small btn-primary" onClick={() => void reviewRequest(r.id, true)}><Check size={13} /> Approve</button><button className="btn btn-small btn-outline" onClick={() => void reviewRequest(r.id, false)}>Reject</button></div></td></tr>)}</tbody></table></div>{!requests.length && <EmptyState title="Nothing to review" detail="Teacher-submitted student registrations will appear in this queue." />}</Panel>
    <Panel title="Student record policy" subtitle="A controlled registration process protects academic records"><div className="info-callout"><ShieldCheck size={20} /><div><b>Teacher registration requires central approval</b><p>Teachers submit student details and select the intended class. The school administrator reviews the details, approves the request and creates the official student ID and enrolment record.</p></div></div></Panel>
    {modals()}
  </>;

  if (page === 'assessment') return <>
    <PageHeading eyebrow="RESULTS GOVERNANCE" title="Assessment configuration" description="Set score caps and weighting before teachers can enter CA and examination results." />
    <div className="assessment-config-layout"><Panel title="Configure assessment scheme" subtitle="Each component has a maximum score and contribution to the final 100%." className="assessment-config-panel"><div className="form-grid"><FormField label="Academic term"><select value={assessmentTerm} onChange={(e) => setAssessmentTerm(e.target.value)}><option value="">Select term</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></FormField><FormField label="Class level"><select value={assessmentLevel} onChange={(e) => setAssessmentLevel(e.target.value)}><option value="">Select level</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></FormField></div><div className="assessment-lines">{(['CA1', 'CA2', 'EXAM'] as const).map((c) => <div className="assessment-line" key={c}><div><b>{c === 'EXAM' ? 'Examination' : `Continuous Assessment ${c.slice(-1)}`}</b><small>{c} score entry cap</small></div><FormField label="Maximum score"><input type="number" min="1" max="100" value={maxScores[c]} onChange={(e) => setMaxScores({ ...maxScores, [c]: Number(e.target.value) })} /></FormField><FormField label="Contribution (%)"><input type="number" min="0" max="100" value={caps[c]} onChange={(e) => setCaps({ ...caps, [c]: Number(e.target.value) })} /></FormField></div>)}</div><div className={`weight-total ${caps.CA1 + caps.CA2 + caps.EXAM === 100 ? 'valid' : 'invalid'}`}><span>Total contribution</span><strong>{caps.CA1 + caps.CA2 + caps.EXAM}%</strong><small>{caps.CA1 + caps.CA2 + caps.EXAM === 100 ? 'Valid: total equals 100%' : 'The total must equal 100%'}</small></div><button className="btn btn-primary" onClick={() => void saveScheme()} disabled={saving || !assessmentTerm || !assessmentLevel}><Save size={15} /> {saving ? 'Saving…' : 'Save assessment rules'}</button></Panel><Panel title="Assessment rules" subtitle="How teachers will enter student scores"><div className="rule-list"><div><CheckCircle2 size={18} /><span><b>Score validation</b><small>Teachers cannot enter a score above the configured maximum.</small></span></div><div><CheckCircle2 size={18} /><span><b>Weighted final score</b><small>Each component contributes according to the configured percentage.</small></span></div><div><CheckCircle2 size={18} /><span><b>Published results</b><small>Parents and the result portal see results only after publication.</small></span></div><div><CheckCircle2 size={18} /><span><b>Audit trail</b><small>Score changes retain who made the update and when.</small></span></div></div></Panel></div>
  </>;

  if (page === 'publication') return <>
    <PageHeading eyebrow="RESULT RELEASE CONTROL" title="Publish term results" description="Review class assessment completion, publish approved reports and manage student result PINs." />
    <Panel title="Class result publication" subtitle="Publication controls whether parents and the public result portal can retrieve results.">
      <div className="selection-bar"><FormField label="Term"><select value={assessmentTerm} onChange={(e) => setAssessmentTerm(e.target.value)}><option value="">Select term</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></FormField><FormField label="Class group"><select value={publicationClass} onChange={(e) => setPublicationClass(e.target.value)}><option value="">Select class</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField><div className="publication-actions"><button className="btn btn-primary" onClick={() => void publishClass()}><CheckCircle2 size={15} /> Publish results</button><button className="btn btn-outline" onClick={() => void unpublishClass()}>Withdraw</button></div></div>
      <div className="table-wrap"><table><thead><tr><th>Class</th><th>Term</th><th>Publication status</th><th>Enrolled</th></tr></thead><tbody>{classes.map((c) => { const pub = publicationStatus.find((p) => p.classroom_id === c.id && p.term_id === assessmentTerm); return <tr key={c.id}><td><b>{c.name}</b></td><td>{terms.find((t) => t.id === assessmentTerm)?.name ?? 'Select term'}</td><td><StatusPill value={pub?.is_published ? 'published' : 'not published'} /></td><td>{enrolledStudents.filter((r) => r.classroom_id === c.id).length}</td></tr>; })}</tbody></table></div>
      <div className="info-callout"><ShieldCheck size={19} /><div><b>Publication checks are enforced by the database</b><p>The publish action requires the assessment scheme to total 100% and checks that the assigned subjects have CA1, CA2 and examination records for the class roster. A report is not exposed through the PIN portal until publication succeeds.</p></div></div>
    </Panel>
    <Panel title="Student result PINs" subtitle="Create or reset a private PIN for result verification.">
      <form className="pin-form" onSubmit={saveResultPin}><FormField label="Student"><select required value={pinStudentId} onChange={(e) => setPinStudentId(e.target.value)}><option value="">Select student</option>{enrolledStudents.filter((row) => !publicationClass || row.classroom_id === publicationClass).map((row) => <option key={row.student?.id} value={row.student?.id}>{row.student?.first_name} {row.student?.last_name} · {row.student?.student_id}</option>)}</select></FormField><FormField label="New result PIN"><input required inputMode="numeric" minLength={4} maxLength={12} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 12))} placeholder="4–12 digits" /></FormField><button type="submit" className="btn btn-primary"><LockKeyhole size={15} /> Save PIN</button></form>
      <p className="form-help">PINs are stored as password hashes. Staff cannot retrieve an existing PIN; they can only set a new one.</p>
    </Panel>
  </>;

  if (page === 'website-media') return <SchoolMediaPage schoolId={schoolId} demo={demo} onNotice={onNotice} />;

  if (page === 'school-profile') return <>
    <PageHeading eyebrow="INSTITUTIONAL IDENTITY" title="School profile" description="Maintain the public-facing details that appear on the school's homepage and reports." />
    <Panel title="Institutional information" subtitle="Details shown to prospective families and the school community"><form className="stack-form" onSubmit={async (e) => { e.preventDefault(); if (demo) { onNotice('info', 'Demo preview: public profile changes are not saved.'); return; } const payload = { display_name: profileForm.display_name, motto: profileForm.motto, description: profileForm.description, background: profileForm.background, values_text: profileForm.values_text, admission_message: profileForm.admission_message, services: profileForm.services_text.split('\n').map((x) => x.trim()).filter(Boolean), facilities: profileForm.facilities_text.split('\n').map((x) => x.trim()).filter(Boolean), subject_highlights: profileForm.subject_highlights_text.split('\n').map((x) => x.trim()).filter(Boolean), staff_highlights: profileForm.staff_highlights_text.split('\n').map((x) => x.trim()).filter(Boolean), student_highlights: profileForm.student_highlights_text.split('\n').map((x) => x.trim()).filter(Boolean), public_statistics: { students: profileForm.students_stat, staff: profileForm.staff_stat, years: profileForm.years_stat }, address: profileForm.address, public_email: profileForm.email, public_phone: profileForm.phone, admissions_open: profileForm.admission_open, published: profileForm.published, updated_at: new Date().toISOString() }; const { error } = await supabase!.from('school_public_sites').update(payload).eq('school_id', schoolId); if (error) onNotice('error', error.message); else onNotice('success', 'School profile saved.'); }}><FormField label="Public school name"><input required value={profileForm.display_name} onChange={(e) => setProfileForm({ ...profileForm, display_name: e.target.value })} /></FormField><FormField label="School motto"><input value={profileForm.motto} onChange={(e) => setProfileForm({ ...profileForm, motto: e.target.value })} /></FormField><FormField label="School description"><textarea rows={3} value={profileForm.description} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} /></FormField><FormField label="Institutional background"><textarea rows={3} value={profileForm.background} onChange={(e) => setProfileForm({ ...profileForm, background: e.target.value })} /></FormField><FormField label="Values / ethos"><input value={profileForm.values_text} onChange={(e) => setProfileForm({ ...profileForm, values_text: e.target.value })} /></FormField><div className="form-grid"><FormField label="Address"><input value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} /></FormField><FormField label="Public email"><input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} /></FormField><FormField label="Phone number"><input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></FormField><FormField label="Admissions"><select value={profileForm.admission_open ? 'open' : 'closed'} onChange={(e) => setProfileForm({ ...profileForm, admission_open: e.target.value === 'open' })}><option value="open">Admissions open</option><option value="closed">Admissions closed</option></select></FormField><FormField label="Admissions message"><input value={profileForm.admission_message} onChange={(e) => setProfileForm({ ...profileForm, admission_message: e.target.value })} /></FormField><FormField label="Homepage published"><select value={profileForm.published ? 'yes' : 'no'} onChange={(e) => setProfileForm({ ...profileForm, published: e.target.value === 'yes' })}><option value="no">Draft / hidden</option><option value="yes">Published / public</option></select></FormField></div><div className="form-grid"><FormField label="Services (one per line)"><textarea rows={4} value={profileForm.services_text} onChange={(e) => setProfileForm({ ...profileForm, services_text: e.target.value })} /></FormField><FormField label="Facilities (one per line)"><textarea rows={4} value={profileForm.facilities_text} onChange={(e) => setProfileForm({ ...profileForm, facilities_text: e.target.value })} /></FormField><FormField label="Subject highlights (one per line)"><textarea rows={4} value={profileForm.subject_highlights_text} onChange={(e) => setProfileForm({ ...profileForm, subject_highlights_text: e.target.value })} /></FormField><FormField label="Staff highlights (one per line)"><textarea rows={4} value={profileForm.staff_highlights_text} onChange={(e) => setProfileForm({ ...profileForm, staff_highlights_text: e.target.value })} /></FormField><FormField label="Student life highlights (one per line)"><textarea rows={4} value={profileForm.student_highlights_text} onChange={(e) => setProfileForm({ ...profileForm, student_highlights_text: e.target.value })} /></FormField></div><div className="form-grid"><FormField label="Student count label"><input value={profileForm.students_stat} onChange={(e) => setProfileForm({ ...profileForm, students_stat: e.target.value })} /></FormField><FormField label="Staff count label"><input value={profileForm.staff_stat} onChange={(e) => setProfileForm({ ...profileForm, staff_stat: e.target.value })} /></FormField><FormField label="Years of service"><input value={profileForm.years_stat} onChange={(e) => setProfileForm({ ...profileForm, years_stat: e.target.value })} /></FormField></div><button className="btn btn-primary" type="submit"><Save size={15} /> Save school homepage</button></form></Panel>
  </>;

  return <EmptyState title="Page not found" detail="Choose a page from the navigation." />;

  function modals() {
    return <>
      {showSection && <Modal title="Add school section" subtitle="Sections are created as school data and can be changed later." onClose={() => setShowSection(false)}><form className="stack-form" onSubmit={addSection}><FormField label="Section name"><input required autoFocus value={sectionName} onChange={(e) => setSectionName(e.target.value)} placeholder="e.g. Primary" /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowSection(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>Create section</button></div></form></Modal>}
      {showLevel && <Modal title="Add class level" subtitle="Choose the section this level belongs to." onClose={() => setShowLevel(false)}><form className="stack-form" onSubmit={addLevel}><FormField label="School section"><select required value={levelForm.section_id} onChange={(e) => setLevelForm({ ...levelForm, section_id: e.target.value })}><option value="">Select section</option>{sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></FormField><FormField label="Level name"><input required value={levelForm.name} onChange={(e) => setLevelForm({ ...levelForm, name: e.target.value })} placeholder="e.g. Basic 6" /></FormField><FormField label="Short code"><input required maxLength={8} value={levelForm.code} onChange={(e) => setLevelForm({ ...levelForm, code: e.target.value.toUpperCase() })} placeholder="e.g. B6" /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowLevel(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving || !levelForm.section_id}>Create level</button></div></form></Modal>}
      {showClass && <Modal title="Create class group" subtitle="A class group is a teaching stream within a class level." onClose={() => setShowClass(false)}><form className="stack-form" onSubmit={addClass}><FormField label="Class level"><select required value={classForm.grade_level_id} onChange={(e) => setClassForm({ ...classForm, grade_level_id: e.target.value })}><option value="">Select level</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></FormField><FormField label="Class group name"><input required value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} placeholder="e.g. Basic 4A" /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowClass(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>Create class group</button></div></form></Modal>}
      {showSubject && <Modal title="Add subject" subtitle="Add a subject to the school's catalogue." onClose={() => setShowSubject(false)}><form className="stack-form" onSubmit={addSubject}><FormField label="Subject name"><input required value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} placeholder="e.g. English Language" /></FormField><FormField label="Subject code"><input required maxLength={8} value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })} placeholder="e.g. ENG" /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowSubject(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>Add subject</button></div></form></Modal>}
      {showInvite && <Modal title="Invite a school user" subtitle="An invitation will be emailed; the user receives only the selected role." onClose={() => setShowInvite(false)}><form className="stack-form" onSubmit={invite}><FormField label="Full name"><input required value={inviteForm.full_name} onChange={(e) => setInviteForm({ ...inviteForm, full_name: e.target.value })} /></FormField><FormField label="Email address"><input type="email" required value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} /></FormField><FormField label="Phone number (optional)"><input value={inviteForm.phone} onChange={(e) => setInviteForm({ ...inviteForm, phone: e.target.value })} /></FormField><FormField label="Role"><select value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value, student_ids: e.target.value === 'parent' ? inviteForm.student_ids : [] })}>{(['school_admin', 'director', 'principal', 'vice_principal', 'teacher', 'parent'] as const).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></FormField>{inviteForm.role === 'parent' && <div className="form-field"><span>Link children to this parent account</span><div className="resource-checklist">{enrolledStudents.map((row) => <label key={row.student.id}><input type="checkbox" checked={inviteForm.student_ids.includes(row.student.id)} onChange={(e) => setInviteForm({ ...inviteForm, student_ids: e.target.checked ? [...inviteForm.student_ids, row.student.id] : inviteForm.student_ids.filter((id) => id !== row.student.id) })} /><span>{row.student.first_name} {row.student.last_name}<small>{row.student.student_id} · {classes.find((c) => c.id === row.classroom_id)?.name ?? 'Class'}</small></span></label>)}{!enrolledStudents.length && <small>No enrolled students are available to link yet.</small>}</div></div>}<div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowInvite(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Sending…' : 'Send invitation'} <ArrowRight size={15} /></button></div></form></Modal>}
      {showStudentForm && <Modal title="Register a student" subtitle="Create an official student record and enrolment directly as school administration." onClose={() => setShowStudentForm(false)}><form className="stack-form" onSubmit={registerDirectStudent}><div className="form-grid"><FormField label="First name"><input required value={studentForm.first_name} onChange={(e) => setStudentForm({ ...studentForm, first_name: e.target.value })} /></FormField><FormField label="Last name"><input required value={studentForm.last_name} onChange={(e) => setStudentForm({ ...studentForm, last_name: e.target.value })} /></FormField><FormField label="Other names"><input value={studentForm.other_names} onChange={(e) => setStudentForm({ ...studentForm, other_names: e.target.value })} /></FormField><FormField label="Gender"><select value={studentForm.gender} onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value })}><option>Female</option><option>Male</option><option>Prefer not to say</option></select></FormField><FormField label="Date of birth"><input type="date" value={studentForm.date_of_birth} onChange={(e) => setStudentForm({ ...studentForm, date_of_birth: e.target.value })} /></FormField><FormField label="Class group"><select required value={studentForm.classroom_id} onChange={(e) => setStudentForm({ ...studentForm, classroom_id: e.target.value })}><option value="">Select class</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField></div><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowStudentForm(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Registering…' : 'Register student'} <ArrowRight size={15} /></button></div></form></Modal>}
      {showSession && <Modal title="Create academic session" onClose={() => setShowSession(false)}><form className="stack-form" onSubmit={addSession}><FormField label="Session name"><input required value={sessionForm.name} onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })} /></FormField><div className="form-grid"><FormField label="Start date"><input type="date" value={sessionForm.start_date} onChange={(e) => setSessionForm({ ...sessionForm, start_date: e.target.value })} /></FormField><FormField label="End date"><input type="date" value={sessionForm.end_date} onChange={(e) => setSessionForm({ ...sessionForm, end_date: e.target.value })} /></FormField></div><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowSession(false)}>Cancel</button><button className="btn btn-primary" type="submit">Create session</button></div></form></Modal>}
      {showTerm && <Modal title="Create academic term" onClose={() => setShowTerm(false)}><form className="stack-form" onSubmit={addTerm}><FormField label="Academic session"><select required value={termForm.session_id} onChange={(e) => setTermForm({ ...termForm, session_id: e.target.value })}><option value="">Select session</option>{sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></FormField><FormField label="Term name"><input required value={termForm.name} onChange={(e) => setTermForm({ ...termForm, name: e.target.value })} /></FormField><div className="form-grid"><FormField label="Start date"><input type="date" value={termForm.start_date} onChange={(e) => setTermForm({ ...termForm, start_date: e.target.value })} /></FormField><FormField label="End date"><input type="date" value={termForm.end_date} onChange={(e) => setTermForm({ ...termForm, end_date: e.target.value })} /></FormField></div><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowTerm(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={!termForm.session_id}>Create term</button></div></form></Modal>}
    </>;
  }
}

function LeadershipPage({ page, role, schoolId, demo, onNotice, onNavigate }: { page: string; role: AppRole; schoolId: string; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void; onNavigate: (page: string) => void }) {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [sections, setSections] = useState<Array<{ id: string; name: string }>>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [terms, setTerms] = useState<any[]>([]);
  const [publications, setPublications] = useState<any[]>([]);
  const [summary, setSummary] = useState({ students: null as number | null, attendance: '—', subjects: null as number | null, average: '—', assessed: 0 });
  const [selectedTerm, setSelectedTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [showTeacherInvite, setShowTeacherInvite] = useState(false);
  const [teacherInvite, setTeacherInvite] = useState({ full_name: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    if (demo) {
      setClasses(demoClasses);
      setSections(demoSections.map((item) => ({ id: item.id, name: item.name })));
      setTeachers([{ user_id: 't1', full_name: 'Maryam Ibrahim', email: 'maryam@school.example', role: 'teacher' }, { user_id: 't2', full_name: 'Abdullahi Bello', email: 'abdullahi@school.example', role: 'teacher' }, { user_id: 't3', full_name: 'Aisha Yusuf', email: 'aisha@school.example', role: 'teacher' }]);
      setTerms([{ id: 'term-demo', name: 'First Term', session_id: 'session-demo', is_current: true }]);
      setPublications([{ id: 'publication-demo', classroom_id: demoClasses[0].id, term_id: 'term-demo', is_published: false }]);
      setSummary({ students: 1248, attendance: '94.6%', subjects: 4, average: '72.4%', assessed: 1102 });
      setSelectedTerm('term-demo');
      return;
    }
    if (!supabase) return;
    const [c, sec, t, tm, pubs, currentSession, sub] = await Promise.all([
      supabase.from('classrooms').select('*,grade_levels(name,sections(name))').eq('school_id', schoolId),
      supabase.from('sections').select('id,name').eq('school_id', schoolId).order('sort_order'),
      supabase.from('school_memberships').select('user_id,role,profiles(full_name,email,phone)').eq('school_id', schoolId).eq('status', 'active'),
      supabase.from('terms').select('id,name,session_id,is_current').eq('school_id', schoolId).order('sort_order'),
      supabase.from('result_publications').select('id,classroom_id,term_id,is_published').eq('school_id', schoolId),
      supabase.from('academic_sessions').select('id').eq('school_id', schoolId).eq('is_current', true).maybeSingle(),
      supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('school_id', schoolId).eq('is_active', true),
    ]);
    for (const item of [c, sec, t, tm, pubs, currentSession, sub]) if (item.error) { onNotice('error', item.error.message); return; }
    setClasses(c.data ?? []);
    setSections(sec.data ?? []);
    setTeachers((t.data ?? []).map((row: any) => ({ user_id: row.user_id, role: row.role, full_name: row.profiles?.full_name ?? 'School member', email: row.profiles?.email ?? '', phone: row.profiles?.phone ?? '' })));
    setTerms(tm.data ?? []);
    setPublications(pubs.data ?? []);
    const currentTerm = (tm.data ?? []).find((item: any) => item.is_current);
    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const [enrolments, attendanceRows, scoreRows] = await Promise.all([
      currentSession.data?.id
        ? supabase.from('student_enrollments').select('student_id', { count: 'exact', head: true }).eq('school_id', schoolId).eq('academic_session_id', currentSession.data.id).eq('status', 'active')
        : Promise.resolve({ count: 0, error: null } as any),
      supabase.from('attendance_records').select('status').eq('school_id', schoolId).eq('attendance_date', todayString).eq('session_type', 'class'),
      currentTerm?.id
        ? supabase.from('student_scores').select('student_id,subject_id,score,assessment_components(max_score,weight_percent)').eq('school_id', schoolId).eq('term_id', currentTerm.id)
        : Promise.resolve({ data: [], error: null } as any),
    ]);
    for (const item of [enrolments, attendanceRows, scoreRows]) if (item.error) { onNotice('error', item.error.message); return; }
    const attendanceList = attendanceRows.data ?? [];
    const attendancePresent = attendanceList.filter((row: any) => row.status === 'present' || row.status === 'late').length;
    const scoreTotals = new Map<string, number>();
    const assessedStudents = new Set<string>();
    (scoreRows.data ?? []).forEach((row: any) => {
      const component = row.assessment_components;
      const maxScore = Number(component?.max_score ?? 0);
      if (maxScore <= 0) return;
      const key = `${row.student_id}:${row.subject_id}`;
      scoreTotals.set(key, (scoreTotals.get(key) ?? 0) + (Number(row.score) / maxScore) * Number(component?.weight_percent ?? 0));
      assessedStudents.add(row.student_id);
    });
    const averages = Array.from(scoreTotals.values());
    setSummary({
      students: enrolments.count ?? 0,
      attendance: attendanceList.length ? `${Math.round((attendancePresent / attendanceList.length) * 100)}%` : '—',
      subjects: sub.count ?? 0,
      average: averages.length ? `${(averages.reduce((sum, value) => sum + value, 0) / averages.length).toFixed(1)}%` : '—',
      assessed: assessedStudents.size,
    });
    if (tm.data?.length) setSelectedTerm((current) => current || currentTerm?.id || tm.data[0].id);
  }, [demo, schoolId, onNotice]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!selectedClass && classes.length) setSelectedClass(classes[0].id);
    if (!selectedTerm && terms.length) setSelectedTerm(terms.find((item) => item.is_current)?.id ?? terms[0].id);
  }, [classes, terms, selectedClass, selectedTerm]);
  const inviteTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demo) { onNotice('info', 'Demo preview: teacher invitations are not sent.'); setShowTeacherInvite(false); return; }
    setSaving(true);
    const { error } = await supabase!.functions.invoke('invite-member', { body: { school_id: schoolId, ...teacherInvite, role: 'teacher' } });
    setSaving(false);
    if (error) onNotice('error', error.message);
    else { onNotice('success', `Teacher invitation sent to ${teacherInvite.email}.`); setShowTeacherInvite(false); setTeacherInvite({ full_name: '', email: '', phone: '' }); void load(); }
  };
  const publishResults = async (publish: boolean) => {
    if (!selectedTerm || !selectedClass) { onNotice('error', 'Select a term and class group.'); return; }
    if (demo) { onNotice('info', 'Demo preview: result publication is illustrative.'); return; }
    const { error } = await supabase!.rpc(publish ? 'publish_class_results' : 'unpublish_class_results', { p_term_id: selectedTerm, p_classroom_id: selectedClass });
    if (error) onNotice('error', error.message); else { onNotice('success', publish ? 'Class results published.' : 'Published results withdrawn.'); void load(); }
  };
  const isDirector = role === 'director';
  if (page === 'reports') return <AcademicToolsPage page="reports" schoolId={schoolId} demo={demo} onNotice={onNotice} />;
  if (page === 'overview') return <>
    <PageHeading eyebrow={isDirector ? 'DIRECTOR DASHBOARD' : 'PRINCIPAL DASHBOARD'} title={`Welcome to your ${isDirector ? 'oversight' : 'academic'} dashboard`} description={isDirector ? 'A consolidated view of school performance, operations and institutional priorities.' : 'Monitor teaching, learning, attendance and academic delivery across the school.'} />
    <div className="stat-grid">
      <StatCard label="Enrolled students" value={summary.students === null ? '—' : summary.students.toLocaleString()} change="Current academic session" icon={GraduationCap} onClick={() => onNavigate('classes')} />
      <StatCard label="Teaching staff" value={String(teachers.filter((t) => t.role === 'teacher').length).padStart(2, '0')} change="Active teacher accounts" icon={Users} tone="blue" onClick={() => onNavigate('staff')} />
      <StatCard label="Class groups" value={String(classes.length)} change="In the school structure" icon={School} tone="gold" onClick={() => onNavigate('classes')} />
      <StatCard label="Attendance today" value={summary.attendance} change="Class register attendance" icon={CalendarCheck} tone="purple" onClick={() => onNavigate('reports')} />
    </div>
    <div className="dashboard-columns">
      <Panel title="School sections" subtitle="Configured academic divisions">{sections.map((section) => <div className="section-summary" key={section.id}><div><b>{section.name}</b><small>{classes.filter((item) => item.grade_levels?.sections?.name === section.name).length} class groups</small></div><span>{classes.filter((item) => item.grade_levels?.sections?.name === section.name).length}</span></div>)}{!sections.length && <EmptyState title="No sections configured" detail="The school central administrator can configure its sections and levels." />}</Panel>
      <Panel title="Leadership priorities" subtitle="Suggested areas to review"><div className="priority-list"><div><span className="priority-icon"><ClipboardCheck size={17} /></span><span><b>Academic progress</b><small>Review subject-level achievement and term trends.</small></span><ChevronRight size={16} /></div><div><span className="priority-icon priority-blue"><CalendarCheck size={17} /></span><span><b>Attendance patterns</b><small>Identify classes with persistent absences.</small></span><ChevronRight size={16} /></div><div><span className="priority-icon priority-gold"><Users size={17} /></span><span><b>Staff allocation</b><small>Confirm every class and subject is covered.</small></span><ChevronRight size={16} /></div></div></Panel>
    </div>
  </>;
  if (page === 'performance') return <><PageHeading eyebrow="ACADEMIC OVERSIGHT" title="Academic performance" description="Review the school-wide academic picture and identify where support is needed." /><div className="stat-grid"><StatCard label="Average score" value={summary.average} change="Recorded current-term subject scores" icon={ChartNoAxesCombined} /><StatCard label="Subjects tracked" value={summary.subjects === null ? '—' : String(summary.subjects).padStart(2, '0')} change="Active subject catalogue" icon={BookOpen} tone="blue" /><StatCard label="Students assessed" value={String(summary.assessed)} change="Current-term score records" icon={GraduationCap} tone="gold" /><StatCard label="Results published" value={`${publications.filter((item) => item.is_published && item.term_id === selectedTerm).length}/${classes.length}`} change="Published class reports for selected term" icon={CheckCircle2} tone="purple" onClick={() => role === 'principal' ? onNavigate('publication') : onNotice('info', 'Ask the Principal to review the result publication register.')} /></div><Panel title="Academic performance report" subtitle="Current-term scores are summarised from the school's recorded subject assessments"><p className="form-help">Average score is the mean of the weighted totals currently recorded per student and subject. The school should publish only after every assigned subject is complete.</p></Panel></>;
  if (page === 'staff') return <><PageHeading eyebrow="SCHOOL PEOPLE" title="Staff directory" description="Review school personnel, responsibilities and contact details." /><Panel title="School personnel" subtitle={`${teachers.length} people loaded`}><div className="table-wrap"><table><thead><tr><th>Staff member</th><th>Role</th><th>Contact</th><th>Status</th></tr></thead><tbody>{teachers.map((t) => <tr key={t.user_id}><td><div className="table-person"><span className="table-avatar">{(t.full_name ?? 'S').slice(0, 1)}</span><b>{t.full_name ?? 'Staff member'}</b></div></td><td>{ROLE_LABELS[t.role as AppRole] ?? t.role}</td><td>{t.email ?? '—'}</td><td><StatusPill value="active" /></td></tr>)}</tbody></table></div></Panel></>;
  if (page === 'classes') return <><PageHeading eyebrow="STUDENT OVERSIGHT" title="Classes and students" description="Review the school class structure. Student details remain visible according to your assigned access." /><Panel title="Class groups" subtitle={`${classes.length} classes in the current view`}><div className="classroom-grid">{classes.map((c) => <div key={c.id} className="classroom-card"><span className="classroom-icon"><GraduationCap size={19} /></span><b>{c.name}</b><small>{c.grade_levels?.sections?.name} · {c.grade_levels?.name}</small><span className="classroom-meta">Open class details <ArrowRight size={13} /></span></div>)}</div></Panel></>;
  if (page === 'publication' && role === 'principal') {
    const currentPublication = publications.find((item) => item.term_id === selectedTerm && item.classroom_id === selectedClass);
    return <>
      <PageHeading eyebrow="RESULTS CONTROL" title="Publish class results" description="Review result readiness, then release or withdraw a class report for parent and student access." />
      <div className="selection-bar">
        <FormField label="Academic term"><select value={selectedTerm} onChange={(e) => setSelectedTerm(e.target.value)}><option value="">Select term</option>{terms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
        <FormField label="Class group"><select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}><option value="">Select class</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
      </div>
      <Panel title="Publication status" subtitle="The database checks assessment weights and that every enrolled student has CA1, CA2 and examination scores for each assigned subject." action={<StatusPill value={currentPublication?.is_published ? 'published' : 'not published'} />}>
        <div className="publication-actions"><button className="btn btn-primary" disabled={!selectedClass || !selectedTerm || saving || Boolean(currentPublication?.is_published)} onClick={() => void publishResults(true)}><CheckCircle2 size={15} /> Publish results</button><button className="btn btn-outline" disabled={!selectedClass || !selectedTerm || saving || !currentPublication?.is_published} onClick={() => void publishResults(false)}>Withdraw publication</button></div>
        <p className="form-help">Publishing makes the approved report visible in parent accounts and the public result portal. Teachers cannot publish results.</p>
      </Panel>
      <Panel title="Class publication register" subtitle="Publication status by class and selected term"><div className="admin-list">{classes.map((item) => { const record = publications.find((pub) => pub.classroom_id === item.id && pub.term_id === selectedTerm); return <div className="admin-list-row" key={item.id}><span className="row-icon"><GraduationCap size={17} /></span><div><b>{item.name}</b><small>{item.grade_levels?.sections?.name ?? 'Section'} · {item.grade_levels?.name ?? 'Level'}</small></div><StatusPill value={record?.is_published ? 'published' : 'not published'} /><button className="text-button" onClick={() => setSelectedClass(item.id)}>Select <ArrowRight size={14} /></button></div>; })}{!classes.length && <EmptyState title="No class groups" detail="Create classes and enrol students before publishing results." />}</div></Panel>
    </>;
  }
  return <EmptyState title="Page not found" detail="Select an item from the navigation." />;
}

function VicePrincipalPage({ page, schoolId, demo, onNotice }: { page: string; schoolId: string; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [levels, setLevels] = useState<GradeLevel[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Array<{ user_id: string; full_name: string; email: string }>>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [form, setForm] = useState({ teacher_user_id: '', classroom_id: '', subject_id: '', assignment_type: 'class' as 'class' | 'subject' });
  const [saving, setSaving] = useState(false);
  const [showTeacherInvite, setShowTeacherInvite] = useState(false);
  const [teacherInvite, setTeacherInvite] = useState({ full_name: '', email: '', phone: '' });
  const load = useCallback(async () => {
    if (demo || !supabase) { setClasses(demoClasses); setLevels(demoLevels); setSubjects(demoSubjects); setTeachers([{ user_id: 'teach-demo', full_name: 'Maryam Ibrahim', email: 'maryam@greenfield.example' }, { user_id: 'teach-demo2', full_name: 'Abdullahi Bello', email: 'abdullahi@greenfield.example' }]); setAssignments([{ id: 'a1', teacher_user_id: 'teach-demo', classroom_id: 'class-basic4a', subject_id: null, assignment_type: 'class', profiles: { full_name: 'Maryam Ibrahim', email: 'maryam@greenfield.example' }, classrooms: demoClasses[0] }, { id: 'a2', teacher_user_id: 'teach-demo', classroom_id: 'class-basic4a', subject_id: 'sub-eng', assignment_type: 'subject', profiles: { full_name: 'Maryam Ibrahim', email: 'maryam@greenfield.example' }, classrooms: demoClasses[0], subjects: demoSubjects[0] }]); return; }
    const [c, l, s, t, a] = await Promise.all([
      supabase.from('classrooms').select('*,grade_levels(name,sections(name))').eq('school_id', schoolId),
      supabase.from('grade_levels').select('*').eq('school_id', schoolId),
      supabase.from('subjects').select('*').eq('school_id', schoolId).eq('is_active', true),
      supabase.from('school_memberships').select('user_id,profiles(full_name,email)').eq('school_id', schoolId).eq('role', 'teacher').eq('status', 'active'),
      supabase.from('teacher_assignments').select('*,profiles:profiles!teacher_assignments_teacher_user_id_fkey(full_name,email),classrooms(name),subjects(name)').eq('school_id', schoolId),
    ]);
    for (const x of [c, l, s, t, a]) if (x.error) { onNotice('error', x.error.message); return; }
    setClasses(c.data ?? []); setLevels(l.data ?? []); setSubjects(s.data ?? []); setTeachers((t.data ?? []).map((r: any) => ({ user_id: r.user_id, full_name: r.profiles?.full_name ?? 'Teacher', email: r.profiles?.email ?? '' }))); setAssignments(a.data ?? []);
  }, [demo, schoolId, onNotice]);
  useEffect(() => { void load(); }, [load]);
  if (page === 'reports') return <AcademicToolsPage page="reports" schoolId={schoolId} demo={demo} onNotice={onNotice} />;
  const inviteTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (demo) { onNotice('info', 'Demo preview: teacher invitations are not sent.'); setShowTeacherInvite(false); return; }
    setSaving(true);
    const { error } = await supabase!.functions.invoke('invite-member', { body: { school_id: schoolId, ...teacherInvite, role: 'teacher' } });
    setSaving(false);
    if (error) onNotice('error', error.message); else { onNotice('success', `Teacher invitation sent to ${teacherInvite.email}.`); setShowTeacherInvite(false); setTeacherInvite({ full_name: '', email: '', phone: '' }); void load(); }
  };
  const addAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.assignment_type === 'subject' && !form.subject_id) { onNotice('error', 'Select a subject for a subject-teacher assignment.'); return; }
    if (demo) { onNotice('info', 'Demo preview: teacher allocation is not saved.'); return; }
    setSaving(true);
    const selectedRoom = classes.find((c) => c.id === form.classroom_id);
    if (!selectedRoom?.academic_session_id) { setSaving(false); onNotice('error', 'The selected class must be attached to an academic session.'); return; }
    const { error } = await supabase!.from('teacher_assignments').upsert({ school_id: schoolId, ...form, academic_session_id: selectedRoom.academic_session_id, subject_id: form.assignment_type === 'class' ? null : form.subject_id }, { onConflict: 'teacher_user_id,classroom_id,academic_session_id,assignment_type,subject_id' });
    setSaving(false);
    if (error) onNotice('error', error.message); else { onNotice('success', 'Teacher assignment saved.'); setForm({ ...form, teacher_user_id: '', classroom_id: '', subject_id: '' }); void load(); }
  };
  if (page === 'overview') return <><PageHeading eyebrow="VICE PRINCIPAL" title="Academic operations" description="Coordinate teaching resources, class supervision and subject coverage." /><div className="stat-grid"><StatCard label="Teachers" value={String(teachers.length).padStart(2, '0')} change="Available teaching staff" icon={Users} /><StatCard label="Class groups" value={String(classes.length).padStart(2, '0')} change="Configured classrooms" icon={GraduationCap} tone="blue" /><StatCard label="Subjects" value={String(subjects.length).padStart(2, '0')} change="Active subject catalogue" icon={BookOpen} tone="gold" /><StatCard label="Assignments" value={String(assignments.length).padStart(2, '0')} change="Teacher allocations" icon={ClipboardCheck} tone="purple" /></div><div className="dashboard-columns"><Panel title="Allocation coverage" subtitle="Review staff and academic distribution"><div className="coverage-row"><div><b>{assignments.filter((a) => a.assignment_type === 'class').length}</b><small>Class teacher assignments</small></div><div><b>{assignments.filter((a) => a.assignment_type === 'subject').length}</b><small>Subject allocations</small></div></div></Panel><Panel title="Operational reminder" subtitle="Before the term begins"><div className="rule-list"><div><CheckCircle2 size={18} /><span><b>Every class has a class teacher</b><small>Needed for the official class register.</small></span></div><div><CheckCircle2 size={18} /><span><b>Every taught subject has an owner</b><small>Teachers can only record scores for their assignments.</small></span></div></div></Panel></div></>;
  if (page === 'assignments') return <><PageHeading eyebrow="TEACHER ALLOCATION" title="Teacher assignments" description="Assign a class teacher or allocate a teacher to a subject and classroom." /><div className="assignment-layout"><Panel title="New allocation" subtitle="Choose the teacher, classroom and responsibility"><form className="stack-form" onSubmit={addAssignment}><FormField label="Assignment type"><select value={form.assignment_type} onChange={(e) => setForm({ ...form, assignment_type: e.target.value as 'class' | 'subject', subject_id: '' })}><option value="class">Class teacher</option><option value="subject">Subject teacher</option></select></FormField><FormField label="Teacher"><select required value={form.teacher_user_id} onChange={(e) => setForm({ ...form, teacher_user_id: e.target.value })}><option value="">Select teacher</option>{teachers.map((t) => <option key={t.user_id} value={t.user_id}>{t.full_name}</option>)}</select></FormField><FormField label="Class group"><select required value={form.classroom_id} onChange={(e) => setForm({ ...form, classroom_id: e.target.value })}><option value="">Select class</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField>{form.assignment_type === 'subject' && <FormField label="Subject"><select required value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })}><option value="">Select subject</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></FormField>}<button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save assignment'} <ArrowRight size={15} /></button></form></Panel><Panel title="Current allocations" subtitle={`${assignments.length} assignments`}><div className="admin-list">{assignments.map((a) => <div className="admin-list-row" key={a.id}><span className="row-icon"><UserRound size={17} /></span><div><b>{a.profiles?.full_name ?? teachers.find((t) => t.user_id === a.teacher_user_id)?.full_name ?? 'Teacher'}</b><small>{a.assignment_type === 'class' ? 'Class teacher' : a.subjects?.name ?? subjects.find((s) => s.id === a.subject_id)?.name} · {a.classrooms?.name ?? classes.find((c) => c.id === a.classroom_id)?.name}</small></div><StatusPill value="active" /></div>)}{!assignments.length && <EmptyState title="No assignments yet" detail="Create the first teacher allocation." />}</div></Panel></div></>;
  if (page === 'classes') return <><PageHeading eyebrow="CLASS SUPERVISION" title="Classes and students" description="Review configured classes and their assigned level." /><Panel title="Available class groups" subtitle={`${classes.length} class groups`}><div className="classroom-grid">{classes.map((c) => <div className="classroom-card" key={c.id}><span className="classroom-icon"><GraduationCap size={19} /></span><b>{c.name}</b><small>{c.grade_levels?.sections?.name} · {c.grade_levels?.name}</small><span className="classroom-meta">{assignments.filter((a) => a.classroom_id === c.id).length} teacher allocations</span></div>)}</div></Panel></>;
  if (page === 'staff') return <><PageHeading eyebrow="TEACHING STAFF" title="Teacher directory" description="Invite teaching staff and review their current classroom allocations." action={<button className="btn btn-primary" onClick={() => setShowTeacherInvite(true)}><UserPlus size={15} /> Register teacher</button>} /><Panel title="Teachers" subtitle={`${teachers.length} available teachers`}><div className="table-wrap"><table><thead><tr><th>Teacher</th><th>Email</th><th>Assignments</th></tr></thead><tbody>{teachers.map((t) => <tr key={t.user_id}><td><b>{t.full_name}</b></td><td>{t.email}</td><td>{assignments.filter((a) => a.teacher_user_id === t.user_id).length}</td></tr>)}</tbody></table></div></Panel>{showTeacherInvite && <Modal title="Register a teacher" subtitle="An invitation will be sent to the teacher's email address." onClose={() => setShowTeacherInvite(false)}><form className="stack-form" onSubmit={inviteTeacher}><FormField label="Teacher full name"><input required value={teacherInvite.full_name} onChange={(e) => setTeacherInvite({ ...teacherInvite, full_name: e.target.value })} /></FormField><FormField label="Email address"><input type="email" required value={teacherInvite.email} onChange={(e) => setTeacherInvite({ ...teacherInvite, email: e.target.value })} /></FormField><FormField label="Phone number"><input value={teacherInvite.phone} onChange={(e) => setTeacherInvite({ ...teacherInvite, phone: e.target.value })} /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowTeacherInvite(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Sending…' : 'Send teacher invitation'}</button></div></form></Modal>}</>;
  return <EmptyState title="Page not found" detail="Select a page from the navigation." />;
}

function TeacherPage({ page, schoolId, userId, demo, onNotice, onNavigate }: { page: string; schoolId: string; userId: string | null; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void; onNavigate: (page: string) => void }) {
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjectStudentIds, setSubjectStudentIds] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTab, setSelectedTab] = useState<'attendance' | 'ca' | 'exam'>('attendance');
  const [selectedComponent, setSelectedComponent] = useState<'CA1' | 'CA2'>('CA1');
  const [components, setComponents] = useState<AssessmentComponent[]>(demoComponents);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [term, setTerm] = useState<any>(null);
  const [schemeId, setSchemeId] = useState<string | null>(null);
  const [registration, setRegistration] = useState({ first_name: '', last_name: '', other_names: '', gender: 'Female', requested_classroom_id: '' });
  const [classAttendance, setClassAttendance] = useState<Record<string, string>>({});
  const [resources, setResources] = useState<any[]>([]);
  const [showResourceForm, setShowResourceForm] = useState(false);
  const [resourceForm, setResourceForm] = useState({ title: '', resource_type: 'lesson_note', content: '', lesson_date: new Date().toISOString().slice(0, 10), status: 'draft' });

  const loadAssignments = useCallback(async () => {
    if (demo || !supabase || !userId) {
      const arr: TeacherAssignment[] = [
        { id: 'demo-assignment-class', teacher_user_id: 'teach-demo', classroom_id: demoClasses[0].id, subject_id: null, assignment_type: 'class', classrooms: demoClasses[0] },
        { id: 'demo-assignment-eng', teacher_user_id: 'teach-demo', classroom_id: demoClasses[0].id, subject_id: demoSubjects[0].id, assignment_type: 'subject', classrooms: demoClasses[0], subjects: demoSubjects[0] },
        { id: 'demo-assignment-math', teacher_user_id: 'teach-demo', classroom_id: demoClasses[0].id, subject_id: demoSubjects[1].id, assignment_type: 'subject', classrooms: demoClasses[0], subjects: demoSubjects[1] },
        { id: 'demo-assignment-basic7', teacher_user_id: 'teach-demo', classroom_id: demoClasses[1].id, subject_id: demoSubjects[2].id, assignment_type: 'subject', classrooms: demoClasses[1], subjects: demoSubjects[2] },
      ];
      setAssignments(arr); setSelectedClass((v) => v || demoClasses[0].id); setSelectedSubject((v) => v || demoSubjects[0].id); setStudents(demoStudents); setTerm({ id: 'term-demo', name: 'First Term' }); return;
    }
    const [{ data: a, error: ae }, { data: t, error: te }] = await Promise.all([
      supabase.from('teacher_assignments').select('*,classrooms(*,grade_levels(name,sections(name))),subjects(id,name,code)').eq('school_id', schoolId).eq('teacher_user_id', userId),
      supabase.from('terms').select('*,academic_sessions(name)').eq('school_id', schoolId).eq('is_current', true).maybeSingle(),
    ]);
    if (ae || te) { onNotice('error', (ae ?? te)?.message ?? 'Could not load teacher data.'); return; }
    setAssignments(a ?? []); setTerm(t);
    const first = (a ?? []).find((x: any) => x.assignment_type === 'subject');
    if (first) { setSelectedClass((v) => v || first.classroom_id); setSelectedSubject((v) => v || first.subject_id); }
  }, [demo, schoolId, userId, onNotice]);
  useEffect(() => { void loadAssignments(); }, [loadAssignments]);

  const activeClass = assignments.find((a) => a.classroom_id === selectedClass)?.classrooms;
  const subjectAssignments = assignments.filter((a) => a.assignment_type === 'subject');
  const availableClasses = Array.from(new Map(assignments.filter((a) => Boolean(a.classrooms)).map((a) => [a.classroom_id, a.classrooms!] as const)).values());
  const availableSubjects = subjectAssignments.filter((a) => a.classroom_id === selectedClass).map((a) => ({ id: a.subject_id!, name: a.subjects?.name ?? 'Subject' }));
  const classTeacherAssignment = assignments.find((a) => a.classroom_id === selectedClass && a.assignment_type === 'class');
  const teacherOwnsClass = Boolean(classTeacherAssignment);

  const loadRoster = useCallback(async () => {
    if (!selectedClass) return;
    if (demo || !supabase) { setStudents(demoStudents); return; }
    const { data, error } = await supabase.from('student_enrollments').select('student_id,students(*)').eq('school_id', schoolId).eq('classroom_id', selectedClass).eq('status', 'active');
    if (error) { onNotice('error', error.message); return; }
    setStudents((data ?? []).map((row: any) => row.students).filter(Boolean));
  }, [selectedClass, schoolId, demo, onNotice]);
  useEffect(() => { void loadRoster(); }, [loadRoster]);

  const loadSubjectRoster = useCallback(async () => {
    if (!selectedClass || !selectedSubject) { setSubjectStudentIds([]); return; }
    if (demo || !supabase) { setSubjectStudentIds(demoStudents.map((student) => student.id)); return; }
    setSubjectStudentIds([]);
    const { data, error } = await supabase.from('subject_enrollments')
      .select('student_id')
      .eq('school_id', schoolId).eq('classroom_id', selectedClass)
      .eq('subject_id', selectedSubject).eq('status', 'active');
    if (error) { setSubjectStudentIds([]); onNotice('error', error.message); return; }
    setSubjectStudentIds((data ?? []).map((row: any) => row.student_id));
  }, [selectedClass, selectedSubject, schoolId, demo, onNotice]);
  useEffect(() => { void loadSubjectRoster(); }, [loadSubjectRoster]);
  useEffect(() => { setSelectedIds([]); setSearch(''); }, [selectedClass, selectedSubject]);

  const loadTermAndScheme = useCallback(async () => {
    if (!selectedClass || !activeClass?.grade_level_id) return;
    if (demo || !supabase) { setComponents(demoComponents); setSchemeId('demo-scheme'); return; }
    const { data: currentTerm } = await supabase.from('terms').select('*').eq('school_id', schoolId).eq('is_current', true).maybeSingle();
    if (!currentTerm) { setTerm(null); setComponents([]); setSchemeId(null); return; }
    setTerm(currentTerm);
    const { data: scheme } = await supabase.from('assessment_schemes').select('id').eq('school_id', schoolId).eq('term_id', currentTerm.id).eq('grade_level_id', activeClass.grade_level_id).maybeSingle();
    setSchemeId(scheme?.id ?? null);
    if (scheme) {
      const { data: comp } = await supabase.from('assessment_components').select('*').eq('scheme_id', scheme.id).eq('is_active', true).order('sort_order');
      setComponents(comp ?? []);
    } else setComponents([]);
  }, [selectedClass, activeClass?.grade_level_id, schoolId, demo]);
  useEffect(() => { void loadTermAndScheme(); }, [loadTermAndScheme]);

  const loadScores = useCallback(async () => {
    if (!selectedClass || !selectedSubject || !term?.id) return;
    if (demo || !supabase) { const demoCode = selectedTab === 'exam' ? 'EXAM' : selectedComponent; setScores(Object.fromEntries(demoStudents.map((s) => [s.id, String(demoScores[s.id]?.[demoCode] ?? '')]))); return; }
    const { data: scoreData, error } = await supabase.from('student_scores').select('student_id,component_id,score,assessment_components(code)').eq('school_id', schoolId).eq('term_id', term.id).eq('subject_id', selectedSubject);
    if (error) { onNotice('error', error.message); return; }
    const codeToScore = new Map<string, Record<string, string>>();
    (scoreData ?? []).forEach((row: any) => { const obj = codeToScore.get(row.student_id) ?? {}; obj[row.assessment_components?.code] = String(row.score); codeToScore.set(row.student_id, obj); });
    setScores(Object.fromEntries(Array.from(codeToScore.entries()).map(([id, v]) => [id, v[selectedTab === 'exam' ? 'EXAM' : selectedComponent] ?? ''])));
  }, [selectedClass, selectedSubject, term?.id, selectedComponent, selectedTab, demo, schoolId, onNotice]);
  useEffect(() => { if (selectedTab !== 'attendance') void loadScores(); }, [loadScores, selectedTab]);

  const loadAttendance = useCallback(async () => {
    if (!selectedClass) return;
    if (demo || !supabase) { setAttendance(Object.fromEntries(demoStudents.map((s, i) => [s.id, i === 3 ? 'absent' : 'present']))); setClassAttendance(Object.fromEntries(demoStudents.map((s, i) => [s.id, i === 3 ? 'absent' : 'present']))); return; }
    const [classRows, subjectRows] = await Promise.all([
      supabase.from('attendance_records').select('student_id,status').eq('school_id', schoolId).eq('classroom_id', selectedClass).eq('attendance_date', date).eq('session_type', 'class'),
      selectedSubject ? supabase.from('attendance_records').select('student_id,status').eq('school_id', schoolId).eq('classroom_id', selectedClass).eq('attendance_date', date).eq('session_type', 'subject').eq('subject_id', selectedSubject) : Promise.resolve({ data: [], error: null } as any),
    ]);
    if (classRows.error || subjectRows.error) { onNotice('error', (classRows.error ?? subjectRows.error)?.message ?? 'Could not load attendance.'); return; }
    setClassAttendance(Object.fromEntries((classRows.data ?? []).map((row: any) => [row.student_id, row.status])));
    setAttendance(Object.fromEntries((subjectRows.data ?? []).map((row: any) => [row.student_id, row.status])));
  }, [selectedClass, selectedSubject, schoolId, date, demo, onNotice]);
  useEffect(() => { if (selectedTab === 'attendance' || page === 'attendance') void loadAttendance(); }, [loadAttendance, selectedTab, page]);

  const loadResources = useCallback(async () => {
    if (!selectedSubject) { setResources([]); return; }
    if (demo || !supabase) {
      setResources([{ id: 'resource-demo-1', title: 'Introduction and learning objectives', resource_type: 'curriculum', content: 'Review the term learning objectives and the expected competencies for this topic.', lesson_date: new Date().toISOString().slice(0, 10), status: 'published', created_by: userId }]);
      return;
    }
    const { data, error } = await supabase.from('subject_resources').select('*')
      .eq('school_id', schoolId).eq('subject_id', selectedSubject).order('lesson_date', { ascending: false });
    if (error) onNotice('error', error.message); else setResources(data ?? []);
  }, [selectedSubject, schoolId, demo, userId, onNotice]);
  useEffect(() => { if (page === 'my-subjects') void loadResources(); }, [page, loadResources]);

  const saveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject || !activeClass?.grade_level_id) { onNotice('error', 'Select an assigned class and subject first.'); return; }
    if (demo) { onNotice('success', 'Demo lesson note prepared. It is not stored.'); setShowResourceForm(false); return; }
    setSaving(true);
    const { error } = await supabase!.from('subject_resources').insert({
      school_id: schoolId, subject_id: selectedSubject, grade_level_id: activeClass.grade_level_id,
      title: resourceForm.title.trim(), resource_type: resourceForm.resource_type, content: resourceForm.content,
      lesson_date: resourceForm.lesson_date || null, status: resourceForm.status, created_by: userId,
    });
    setSaving(false);
    if (error) onNotice('error', error.message); else { onNotice('success', 'Teaching resource saved.'); setShowResourceForm(false); setResourceForm({ title: '', resource_type: 'lesson_note', content: '', lesson_date: new Date().toISOString().slice(0, 10), status: 'draft' }); void loadResources(); }
  };
  const removeResource = async (resourceId: string) => {
    if (demo || !supabase) { onNotice('info', 'Demo resource removal is not persisted.'); return; }
    const { error } = await supabase.from('subject_resources').delete().eq('school_id', schoolId).eq('id', resourceId);
    if (error) onNotice('error', error.message); else { onNotice('success', 'Resource removed.'); void loadResources(); }
  };

  const filteredStudents = students.filter((s) => `${s.first_name} ${s.last_name} ${s.student_id}`.toLowerCase().includes(search.toLowerCase()));
  const filteredSubjectStudents = filteredStudents.filter((student) => subjectStudentIds.includes(student.id));
  const currentCode = selectedTab === 'exam' ? 'EXAM' : selectedComponent;
  const currentComponent = components.find((c) => c.code === currentCode);
  const cap = currentComponent?.max_score ?? 0;
  const updateScore = (studentId: string, value: string) => {
    if (value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > cap)) return;
    setScores((prev) => ({ ...prev, [studentId]: value }));
  };
  const selectAll = () => setSelectedIds(selectedIds.length === filteredSubjectStudents.length ? [] : filteredSubjectStudents.map((s) => s.id));
  const saveScores = async (onlySelected = false) => {
    if (!currentComponent || !term?.id || !selectedSubject) { onNotice('error', 'Assessment setup is missing. Ask the central administrator to configure the term and score caps.'); return; }
    const allowedIds = new Set(filteredSubjectStudents.map((student) => student.id));
    const studentIds = (onlySelected ? selectedIds : filteredSubjectStudents.map((s) => s.id)).filter((id) => allowedIds.has(id));
    const payload = studentIds.filter((id) => scores[id] !== undefined && scores[id] !== '').map((student_id) => ({ school_id: schoolId, term_id: term.id, subject_id: selectedSubject, student_id, component_id: currentComponent.id, score: Number(scores[student_id]), recorded_by: userId }));
    if (!payload.length) { onNotice('info', 'No scores to save.'); return; }
    if (demo) { onNotice('success', `${payload.length} demo score ${payload.length === 1 ? 'record' : 'records'} prepared. They will not persist in preview mode.`); return; }
    setSaving(true); const { error } = await supabase!.from('student_scores').upsert(payload, { onConflict: 'term_id,subject_id,student_id,component_id' }); setSaving(false);
    if (error) onNotice('error', error.message); else { onNotice('success', `${payload.length} score records saved.`); setSelectedIds([]); }
  };
  const importScoresCsv = async (file?: File) => {
    if (!file) return;
    if (file.size > 1024 * 1024) { onNotice('error', 'Score CSV must be 1 MB or smaller.'); return; }
    const rows = parseSimpleCsv(await file.text());
    if (rows.length < 2) { onNotice('error', 'The score CSV must contain a header and at least one student row.'); return; }
    const headers = rows[0].map((header) => header.trim().toLowerCase().replace(/\s+/g, '_'));
    const idIndex = headers.indexOf('student_id');
    const scoreIndex = headers.indexOf('score');
    if (idIndex < 0 || scoreIndex < 0) { onNotice('error', 'Score CSV headers must include student_id and score.'); return; }
    const rosterByCode = new Map(filteredSubjectStudents.map((student) => [student.student_id.toLowerCase(), student.id]));
    const nextScores: Record<string, string> = {};
    let matched = 0; let invalid = 0; let notEnrolled = 0; let blank = 0;
    const seenStudents = new Set<string>();
    for (const row of rows.slice(1)) {
      const code = (row[idIndex] ?? '').trim().toLowerCase();
      const rawScore = (row[scoreIndex] ?? '').trim();
      if (!code && !rawScore) continue;
      if (!rawScore && code) { blank += 1; continue; }
      if (!code || !Number.isFinite(Number(rawScore)) || Number(rawScore) < 0 || Number(rawScore) > cap) { invalid += 1; continue; }
      const studentUuid = rosterByCode.get(code);
      if (!studentUuid) { notEnrolled += 1; continue; }
      if (seenStudents.has(studentUuid)) { invalid += 1; continue; }
      seenStudents.add(studentUuid); nextScores[studentUuid] = rawScore; matched += 1;
    }
    setScores((current) => ({ ...current, ...nextScores }));
    setSelectedIds((current) => Array.from(new Set([...current, ...Object.keys(nextScores)])));
    onNotice(matched ? 'success' : 'info', `${matched} score(s) loaded; ${blank} blank score row(s) ignored, ${invalid} invalid row(s), ${notEnrolled} student(s) not on this subject roster. Review and save the scores.`);
  };

  const downloadScoreTemplate = () => {
    const csvRows = [['student_id', 'student_name', 'score'], ...filteredSubjectStudents.map((student) => [student.student_id, `${student.first_name} ${student.last_name}`, ''])];
    const csv = csvRows.map((row) => row.map((value) => /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value).join(',')).join('\r\n') + '\r\n';
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'schoolos-score-entry-template.csv'; anchor.click();
    URL.revokeObjectURL(url);
  };

  const saveAttendance = async (kind: 'class' | 'subject') => {
    if (!date || !selectedClass) return;
    const statuses = kind === 'class' ? classAttendance : attendance;
    const allowedSubjectIds = new Set(subjectStudentIds);
    const payload = Object.entries(statuses)
      .filter(([student_id, status]) => ['present', 'absent', 'late', 'excused'].includes(status) && (kind === 'class' || allowedSubjectIds.has(student_id)))
      .map(([student_id, status]) => ({ school_id: schoolId, classroom_id: selectedClass, student_id, attendance_date: date, session_type: kind, subject_id: kind === 'subject' ? selectedSubject : null, status, recorded_by: userId }));
    if (!payload.length) { onNotice('info', 'No attendance entries to save.'); return; }
    if (demo) { onNotice('success', `${payload.length} attendance entries prepared in preview.`); return; }
    setSaving(true); const { error } = await supabase!.from('attendance_records').upsert(payload, { onConflict: 'school_id,classroom_id,student_id,attendance_date,session_type,subject_id' }); setSaving(false);
    if (error) onNotice('error', error.message); else onNotice('success', 'Attendance saved.');
  };
  const updateAttendanceStatus = (id: string, status: string, kind: 'class' | 'subject') => { if (kind === 'class') setClassAttendance((p) => ({ ...p, [id]: status })); else setAttendance((p) => ({ ...p, [id]: status })); };
  const registerStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registration.requested_classroom_id) { onNotice('error', 'Choose the intended class.'); return; }
    if (demo) { onNotice('success', 'Demo registration request prepared. It requires central admin approval.'); setRegistration({ first_name: '', last_name: '', other_names: '', gender: 'Female', requested_classroom_id: '' }); return; }
    setSaving(true); const { error } = await supabase!.from('student_registration_requests').insert({ school_id: schoolId, requested_classroom_id: registration.requested_classroom_id, first_name: registration.first_name, last_name: registration.last_name, other_names: registration.other_names || null, gender: registration.gender, submitted_by: userId, status: 'pending' }); setSaving(false);
    if (error) onNotice('error', error.message); else { onNotice('success', 'Student registration submitted for central approval.'); setRegistration({ first_name: '', last_name: '', other_names: '', gender: 'Female', requested_classroom_id: '' }); }
  };

  if (page === 'overview') return <><PageHeading eyebrow="TEACHER WORKSPACE" title="Your teaching day" description="Everything assigned to you — classes, subjects, attendance and student assessment." /><div className="stat-grid"><StatCard label="My classes" value={String(availableClasses.length).padStart(2, '0')} change="Assigned class groups" icon={GraduationCap} /><StatCard label="My subjects" value={String(subjectAssignments.length).padStart(2, '0')} change="Across your assigned classes" icon={BookOpen} tone="blue" /><StatCard label="Students" value={demo ? '05' : String(students.length).padStart(2, '0')} change="Selected class roster" icon={Users} tone="gold" /><StatCard label="Class teacher" value={teacherOwnsClass ? 'Yes' : 'No'} change="For selected class" icon={ClipboardCheck} tone="purple" /></div><div className="dashboard-columns"><Panel title="My classes" subtitle="Classes assigned to you"><div className="admin-list">{availableClasses.map((c) => <div className="admin-list-row" key={c.id}><span className="row-icon"><GraduationCap size={17} /></span><div><b>{c.name}</b><small>{c.grade_levels?.sections?.name} · {c.grade_levels?.name}</small></div><button className="text-button" onClick={() => { setSelectedClass(c.id); onNotice('info', `Selected ${c.name}.`); }}>Open <ChevronRight size={14} /></button></div>)}</div></Panel><Panel title="Teaching checklist" subtitle="Keep classroom records current"><div className="checklist"><div><CheckCircle2 size={17} /><span>Take the class register</span></div><div><CheckCircle2 size={17} /><span>Record subject attendance</span></div><div><CheckCircle2 size={17} /><span>Update CA1 and CA2 scores</span></div><div><CheckCircle2 size={17} /><span>Enter examination results</span></div></div></Panel></div></>;

  if (page === 'my-classes') return <><PageHeading eyebrow="CLASSROOMS" title="My classes" description="Open a class to review its students, performance and attendance." /><div className="classroom-grid roomy">{availableClasses.map((c) => <button className={`classroom-card classroom-button ${selectedClass === c.id ? 'selected' : ''}`} key={c.id} onClick={() => setSelectedClass(c.id)}><span className="classroom-icon"><GraduationCap size={19} /></span><b>{c.name}</b><small>{c.grade_levels?.sections?.name} · {c.grade_levels?.name}</small><span className="classroom-meta">{selectedClass === c.id ? 'Selected class' : 'View class'} <ArrowRight size={13} /></span></button>)}</div><Panel title={activeClass?.name ?? 'Class roster'} subtitle="Student list and current academic status" action={<button className="btn btn-outline btn-small" onClick={() => void loadRoster()}><RefreshCw size={14} /> Refresh</button>}><div className="panel-toolbar"><div className="search-box"><Search size={16} /><input placeholder="Search student name or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div><span className="toolbar-count">{filteredStudents.length} students</span></div><div className="student-list">{filteredStudents.map((s) => <div className="student-row" key={s.id}><span className="student-avatar">{s.first_name.slice(0, 1)}{s.last_name.slice(0, 1)}</span><div><b>{s.first_name} {s.last_name}</b><small>{s.student_id} · {s.gender ?? '—'}</small></div><StatusPill value={s.status} /><span className="student-progress">Enrolled</span></div>)}</div>{!filteredStudents.length && <EmptyState title="No students in this class" detail="Approved student enrolments will appear here." />}</Panel></>;

  if (page === 'my-subjects') return <><PageHeading eyebrow="SUBJECT DELIVERY" title="My subjects" description="See your subject allocations, the classes you teach, student rosters and teaching resources." /><div className="subject-cards">{subjectAssignments.map((a) => <div className="subject-card" key={a.id}><span className="subject-card-icon"><BookMarked size={20} /></span><div><b>{a.subjects?.name ?? 'Subject'}</b><small>{a.classrooms?.name ?? 'Class'} · {a.classrooms?.grade_levels?.name ?? ''}</small><span>{students.length} students in selected roster</span></div><button className="btn btn-outline btn-small" onClick={() => { setSelectedClass(a.classroom_id); setSelectedSubject(a.subject_id ?? ''); void loadResources(); }}>Open resources <ArrowRight size={14} /></button></div>)}</div><Panel title="Curriculum and lesson notes" subtitle="Create and maintain teaching resources for your assigned subject and class." action={<button className="btn btn-primary btn-small" onClick={() => setShowResourceForm(true)} disabled={!selectedSubject}><Plus size={14} /> Add resource</button>}><div className="form-grid"><FormField label="Assigned class and subject"><select value={subjectAssignments.find((a) => a.classroom_id === selectedClass && a.subject_id === selectedSubject)?.id ?? ''} onChange={(e) => { const picked = subjectAssignments.find((a) => a.id === e.target.value); if (picked) { setSelectedClass(picked.classroom_id); setSelectedSubject(picked.subject_id ?? ''); } }}><option value="">Select subject allocation</option>{subjectAssignments.map((a) => <option key={a.id} value={a.id}>{a.classrooms?.name} · {a.subjects?.name}</option>)}</select></FormField><div className="form-help">Resources are scoped to the allocated subject and its class level. Drafts are visible to you and school academic managers; published resources are visible to school members.</div></div><div className="resource-list">{resources.map((r) => <article className="resource-item" key={r.id}><span className="resource-type-icon"><BookOpen size={17} /></span><div className="resource-main"><b>{r.title}</b><small>{r.resource_type.replace('_', ' ')} · {r.lesson_date ?? 'No date'}</small><p>{r.content}</p></div><StatusPill value={r.status} />{(demo || r.created_by === userId) && <button className="icon-btn" aria-label="Delete resource" onClick={() => void removeResource(r.id)}><Trash2 size={16} /></button>}</article>)}{!resources.length && <EmptyState title="No teaching resources yet" detail="Add a curriculum outline, lesson note, worksheet or reference for this subject." />}</div></Panel>{showResourceForm && <Modal title="Add curriculum or lesson resource" subtitle="Save a text-based teaching resource for your assigned subject." onClose={() => setShowResourceForm(false)}><form className="stack-form" onSubmit={saveResource}><FormField label="Resource title"><input required value={resourceForm.title} onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })} placeholder="e.g. Week 1 lesson note" /></FormField><div className="form-grid"><FormField label="Resource type"><select value={resourceForm.resource_type} onChange={(e) => setResourceForm({ ...resourceForm, resource_type: e.target.value })}><option value="curriculum">Teaching curriculum</option><option value="lesson_note">Lesson note</option><option value="worksheet">Worksheet</option><option value="reference">Reference</option></select></FormField><FormField label="Lesson date"><input type="date" value={resourceForm.lesson_date} onChange={(e) => setResourceForm({ ...resourceForm, lesson_date: e.target.value })} /></FormField><FormField label="Visibility"><select value={resourceForm.status} onChange={(e) => setResourceForm({ ...resourceForm, status: e.target.value })}><option value="draft">Draft</option><option value="published">Publish to school members</option></select></FormField></div><FormField label="Teaching content"><textarea rows={7} required value={resourceForm.content} onChange={(e) => setResourceForm({ ...resourceForm, content: e.target.value })} placeholder="Learning objectives, lesson steps, activities, assessment and homework…" /></FormField><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setShowResourceForm(false)}>Cancel</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save resource'}</button></div></form></Modal>}</>;

  if (page === 'results') return <><PageHeading eyebrow="ACADEMIC RECORDS" title="Enter and manage results" description="Choose your assigned class and subject, then record attendance, continuous assessment and examination scores." /><div className="selection-bar"><FormField label="Class"><select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); const firstSubject = subjectAssignments.find((a) => a.classroom_id === e.target.value); setSelectedSubject(firstSubject?.subject_id ?? ''); }}><option value="">Select class</option>{availableClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField><FormField label="Subject"><select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}><option value="">Select subject</option>{availableSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></FormField><FormField label="Assessment term"><input readOnly value={term?.name ?? (demo ? 'First Term' : 'No active term')} /></FormField></div><div className="result-tabbar"><button className={selectedTab === 'attendance' ? 'active' : ''} onClick={() => setSelectedTab('attendance')}><CalendarCheck size={16} /> Attendance <span>Class register</span></button><button className={selectedTab === 'ca' ? 'active' : ''} onClick={() => setSelectedTab('ca')}><ClipboardList size={16} /> CA <span>CA1 & CA2</span></button><button className={selectedTab === 'exam' ? 'active' : ''} onClick={() => setSelectedTab('exam')}><FileText size={16} /> Exams <span>Final assessment</span></button></div>
      {selectedTab === 'attendance' ? <Panel title="Official class attendance" subtitle="Read-only register pulled from the class teacher's attendance records" action={<FormField label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></FormField>}><div className="attendance-summary"><div><b>{Object.values(classAttendance).filter((v) => v === 'present').length}</b><small>Present</small></div><div><b>{Object.values(classAttendance).filter((v) => v === 'absent').length}</b><small>Absent</small></div><div><b>{Object.values(classAttendance).filter((v) => v === 'late').length}</b><small>Late</small></div><div><b>{students.length}</b><small>Students</small></div></div><div className="table-wrap"><table><thead><tr><th>Student</th><th>Student ID</th><th>Class attendance</th></tr></thead><tbody>{filteredStudents.map((s) => <tr key={s.id}><td><b>{s.first_name} {s.last_name}</b></td><td className="mono-text">{s.student_id}</td><td><AttendancePill value={classAttendance[s.id] ?? 'not recorded'} /></td></tr>)}</tbody></table></div>{!students.length && <EmptyState title="No class roster" detail="Select one of your assigned classes." />}</Panel> : <Panel title={selectedTab === 'ca' ? 'Continuous assessment scores' : 'Examination scores'} subtitle={`Enter scores up to the configured maximum${currentComponent ? ` of ${currentComponent.max_score}` : ''}.`} action={<span className="cap-badge">CAP: {currentComponent?.max_score ?? 'Not configured'}</span>}>
        {selectedTab === 'ca' && <div className="component-switch"><button className={selectedComponent === 'CA1' ? 'active' : ''} onClick={() => setSelectedComponent('CA1')}>CA 1 <small>{components.find((c) => c.code === 'CA1')?.weight_percent ?? '—'}% weight</small></button><button className={selectedComponent === 'CA2' ? 'active' : ''} onClick={() => setSelectedComponent('CA2')}>CA 2 <small>{components.find((c) => c.code === 'CA2')?.weight_percent ?? '—'}% weight</small></button></div>}
        {!components.length && !demo && <div className="setup-alert"><AlertCircle size={17} /><span>The central administrator has not configured assessment caps for this class level and term.</span></div>}
        <div className="panel-toolbar score-import-toolbar"><div className="search-box"><Search size={16} /><input placeholder="Search student name or ID" value={search} onChange={(e) => setSearch(e.target.value)} /></div><button type="button" className="btn btn-small btn-outline" onClick={downloadScoreTemplate}><Download size={14} /> CSV template</button><label className="btn btn-small btn-outline score-file-label"><UploadCloud size={14} /> Import scores<input type="file" accept=".csv,text/csv" onChange={(e) => { void importScoresCsv(e.target.files?.[0]); e.currentTarget.value = ''; }} /></label><button className="btn btn-small btn-outline" onClick={selectAll}>{selectedIds.length === filteredSubjectStudents.length && filteredSubjectStudents.length ? 'Deselect all' : 'Select all'}</button><span className="toolbar-count">{selectedIds.length} selected</span></div>
        <div className="score-table-wrap"><table className="score-table"><thead><tr><th><input type="checkbox" checked={filteredSubjectStudents.length > 0 && selectedIds.length === filteredSubjectStudents.length} onChange={selectAll} aria-label="Select all" /></th><th>Student</th><th>Student ID</th><th>Score <small>/ {currentComponent?.max_score ?? 0}</small></th><th>Status</th></tr></thead><tbody>{filteredSubjectStudents.map((s) => <tr key={s.id}><td><input type="checkbox" checked={selectedIds.includes(s.id)} onChange={(e) => setSelectedIds((p) => e.target.checked ? [...p, s.id] : p.filter((id) => id !== s.id))} aria-label={`Select ${s.first_name}`} /></td><td><div className="score-student"><span className="student-avatar">{s.first_name[0]}{s.last_name[0]}</span><b>{s.first_name} {s.last_name}</b></div></td><td className="mono-text">{s.student_id}</td><td><div className="score-input-wrap"><input type="number" min="0" max={currentComponent?.max_score ?? 0} step="0.5" value={scores[s.id] ?? ''} disabled={!currentComponent} onChange={(e) => updateScore(s.id, e.target.value)} placeholder="—" /><span>/ {currentComponent?.max_score ?? 0}</span></div></td><td><span className={`score-status ${scores[s.id] !== undefined && scores[s.id] !== '' ? 'score-entered' : ''}`}>{scores[s.id] !== undefined && scores[s.id] !== '' ? 'Entered' : 'Pending'}</span></td></tr>)}</tbody></table></div>{!filteredSubjectStudents.length && <div className="academic-empty">No active students are enrolled in this subject for the selected class.</div>}
        <div className="score-footer"><span>{filteredSubjectStudents.length} enrolled students · Scores are capped at {currentComponent?.max_score ?? 0}</span><div><button className="btn btn-outline" onClick={() => void saveScores(true)} disabled={saving || !selectedIds.length}>Save selected</button><button className="btn btn-primary" onClick={() => void saveScores(false)} disabled={saving || !filteredSubjectStudents.length}><Save size={15} /> {saving ? 'Saving…' : 'Save all scores'}</button></div></div>
      </Panel>}
    </>;

  if (page === 'attendance') return <><PageHeading eyebrow="DAILY REGISTER" title="Take attendance" description="Record class attendance as the class teacher, or subject attendance for a specific lesson." /><div className="selection-bar"><FormField label="Class"><select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); const firstSubject = subjectAssignments.find((a) => a.classroom_id === e.target.value); setSelectedSubject(firstSubject?.subject_id ?? ''); }}><option value="">Select class</option>{availableClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField><FormField label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></FormField><FormField label="Subject (for subject attendance)"><select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}><option value="">Select subject</option>{availableSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></FormField></div><div className="dashboard-columns"><Panel title="Class register" subtitle={teacherOwnsClass ? 'You are the assigned class teacher.' : 'Class attendance can only be edited by its assigned class teacher.'} action={<span className="cap-badge">Daily</span>}><AttendanceEditor students={filteredStudents} values={classAttendance} onChange={(id, value) => updateAttendanceStatus(id, value, 'class')} disabled={!teacherOwnsClass} /><button className="btn btn-primary btn-block" disabled={!teacherOwnsClass || saving} onClick={() => void saveAttendance('class')}><Save size={15} /> Save class attendance</button></Panel><Panel title="Subject attendance" subtitle="Attendance for an individual teaching period"><AttendanceEditor students={filteredSubjectStudents} values={attendance} onChange={(id, value) => updateAttendanceStatus(id, value, 'subject')} disabled={!selectedSubject || !availableSubjects.some((s) => s.id === selectedSubject)} /><button className="btn btn-outline btn-block" disabled={!selectedSubject || saving} onClick={() => void saveAttendance('subject')}><Save size={15} /> Save subject attendance</button></Panel></div></>;

  if (page === 'registration') return <><PageHeading eyebrow="STUDENT INTAKE" title="Propose a student registration" description="Submit a new student record for central administrator review. Students are not enrolled until approved." /><div className="registration-layout"><Panel title="New student request" subtitle="The school administrator assigns the official student ID after approval"><form className="stack-form" onSubmit={registerStudent}><div className="form-grid"><FormField label="First name"><input required value={registration.first_name} onChange={(e) => setRegistration({ ...registration, first_name: e.target.value })} /></FormField><FormField label="Last name"><input required value={registration.last_name} onChange={(e) => setRegistration({ ...registration, last_name: e.target.value })} /></FormField><FormField label="Other names"><input value={registration.other_names} onChange={(e) => setRegistration({ ...registration, other_names: e.target.value })} /></FormField><FormField label="Gender"><select value={registration.gender} onChange={(e) => setRegistration({ ...registration, gender: e.target.value })}><option>Female</option><option>Male</option><option>Prefer not to say</option></select></FormField></div><FormField label="Requested class"><select required value={registration.requested_classroom_id} onChange={(e) => setRegistration({ ...registration, requested_classroom_id: e.target.value })}><option value="">Select class</option>{availableClasses.filter((c) => assignments.some((a) => a.classroom_id === c.id && a.assignment_type === 'class')).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField><div className="info-callout"><ShieldCheck size={19} /><div><b>Approval required</b><p>This request is sent to the school central admin. The student is not added to the official register until approved.</p></div></div><button className="btn btn-primary" type="submit" disabled={saving}><UserPlus size={15} /> {saving ? 'Submitting…' : 'Submit for approval'}</button></form></Panel><Panel title="Registration workflow" subtitle="What happens after submission"><div className="workflow-steps"><div><span>1</span><div><b>Teacher submits details</b><small>Enter student identity and intended class.</small></div></div><div><span>2</span><div><b>Central admin reviews</b><small>Check student details and supporting information.</small></div></div><div><span>3</span><div><b>Official record is created</b><small>Generate student ID and admission number.</small></div></div><div><span>4</span><div><b>Student is enrolled</b><small>The student appears in the approved class roster.</small></div></div></div></Panel></div></>;

  return <EmptyState title="Page not found" detail="Select a page from the navigation." />;
}

function AttendanceEditor({ students, values, onChange, disabled }: { students: Student[]; values: Record<string, string>; onChange: (id: string, status: string) => void; disabled?: boolean }) {
  return <div className="attendance-editor">{students.map((s) => <div className="attendance-edit-row" key={s.id}><span className="student-avatar">{s.first_name[0]}{s.last_name[0]}</span><div><b>{s.first_name} {s.last_name}</b><small>{s.student_id}</small></div><select disabled={disabled} aria-label={`Attendance for ${s.first_name}`} value={values[s.id] ?? ''} onChange={(e) => onChange(s.id, e.target.value)}><option value="">Not marked</option><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></div>)}</div>;
}

function parseSimpleCsv(input: string): string[][] {
  input = input.replace(/^\uFEFF/, '');
  const output: string[][] = []; let row: string[] = []; let cell = ''; let quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (char === '"') {
      if (quoted && input[i + 1] === '"') { cell += '"'; i += 1; } else quoted = !quoted;
    } else if (char === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && input[i + 1] === '\n') i += 1;
      row.push(cell); cell = ''; if (row.some((value) => value.trim())) output.push(row); row = [];
    } else cell += char;
  }
  row.push(cell); if (row.some((value) => value.trim())) output.push(row);
  return output;
}

function ParentPage({ page, schoolId, demo, onNotice, onNavigate }: { page: string; schoolId: string; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void; onNavigate: (page: string) => void }) {
  const [children, setChildren] = useState<any[]>([]);
  const [selectedReportChildId, setSelectedReportChildId] = useState<string | null>(null);
  useEffect(() => {
    if (demo) {
      setChildren([
        { id: 'stu-1', student_id: 'GFA-2026-001', admission_number: 'ADM-001', first_name: 'Amina', last_name: 'Yusuf', classroom: 'Basic 4A', average: 83, attendance: '96%', term: 'First Term', session: '2026 / 2027', school: { name: demoSchool.name }, attendance_counts: { present: 54, absent: 2, late: 1, total: 57 }, subjects: [
          { subject: 'English Language', components: [{ code: 'CA1', score: 8, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 9, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 66, max_score: 80, weight_percent: 80 }], total: 83, grade: 'A', remark: 'Excellent' },
          { subject: 'Mathematics', components: [{ code: 'CA1', score: 7, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 8, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 61, max_score: 80, weight_percent: 80 }], total: 76, grade: 'B', remark: 'Very Good' },
        ] },
        { id: 'stu-3', student_id: 'GFA-2026-003', admission_number: 'ADM-003', first_name: 'Maryam', last_name: 'Sani', classroom: 'Basic 7A', average: 88, attendance: '98%', term: 'First Term', session: '2026 / 2027', school: { name: demoSchool.name }, attendance_counts: { present: 56, absent: 1, late: 0, total: 57 }, subjects: [
          { subject: 'Basic Science', components: [{ code: 'CA1', score: 9, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 10, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 70, max_score: 80, weight_percent: 80 }], total: 89, grade: 'A', remark: 'Excellent' },
          { subject: 'Civic Education', components: [{ code: 'CA1', score: 8, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 9, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 68, max_score: 80, weight_percent: 80 }], total: 85, grade: 'A', remark: 'Excellent' },
        ] },
      ]);
      return;
    }
    if (!supabase) return;
    supabase.rpc('get_my_children_progress').then(({ data, error }) => { if (error) onNotice('error', error.message); else setChildren((data ?? []).map((row: any) => ({ ...row, average: row.average ?? null, attendance: row.attendance ?? '—' }))); });
  }, [demo, schoolId, onNotice]);
  const reportsAvailable = children.filter((child) => child.result_published).length;
  const attendanceValues = children.map((child) => Number.parseFloat(String(child.attendance ?? '').replace('%', ''))).filter((value) => Number.isFinite(value));
  const averageAttendance = attendanceValues.length ? `${Math.round(attendanceValues.reduce((sum, value) => sum + value, 0) / attendanceValues.length)}%` : '—';
  if (page === 'overview' || page === 'children') return <><PageHeading eyebrow="PARENT PORTAL" title="Your children's learning journey" description="Follow attendance, assessment and published term reports from one place." /><div className="stat-grid"><StatCard label="Linked children" value={String(children.length).padStart(2, '0')} change="Children connected to your account" icon={Users} /><StatCard label="Results available" value={String(reportsAvailable).padStart(2, '0')} change="Published term reports" icon={FileText} tone="blue" /><StatCard label="Attendance" value={averageAttendance} change="Average across linked children" icon={CalendarCheck} tone="gold" /><StatCard label="School messages" value="—" change="Communication centre" icon={Bell} tone="purple" /></div><Panel title="My children" subtitle="Select a child to review their academic information"><div className="children-grid">{children.map((c) => <div className="child-card" key={c.id}><div className="child-card-top"><span className="child-avatar">{c.first_name?.[0]}{c.last_name?.[0]}</span><span className="child-status"><CheckCircle2 size={14} /> Active</span></div><h3>{c.first_name} {c.last_name}</h3><p>{c.classroom ?? 'Class not available'}</p><div className="child-metrics"><div><b>{c.average ? `${c.average}%` : '—'}</b><small>Term average</small></div><div><b>{c.attendance ?? '—'}</b><small>Attendance</small></div></div><button className="btn btn-outline btn-block" onClick={() => { setSelectedReportChildId(c.id); onNavigate('parent-results'); }}>View progress <ArrowRight size={14} /></button></div>)}</div>{!children.length && <EmptyState title="No children linked yet" detail="Contact your school administrator and ask them to link your parent account to your child's record." />}</Panel></>;
  if (page === 'parent-results') {
    const child = children.find((c) => c.id === selectedReportChildId);
    const report = child?.result_published ? ({
      student: { student_id: child.student_id, full_name: `${child.first_name} ${child.last_name}`, admission_number: child.admission_number ?? child.student_id },
      school: child.school ?? { name: 'School' }, class: child.classroom, session: child.session ?? '', term: child.term ?? '',
      subjects: child.subjects ?? [], attendance: child.attendance_counts ?? { present: 0, absent: 0, late: 0, total: 0 },
    } as ResultLookup) : null;
    return <><PageHeading eyebrow="TERM PERFORMANCE" title="Results and reports" description="View published subject scores and print your children's report cards." /><Panel title="Available result reports" subtitle="Only published results for children linked to your parent account are displayed"><div className="table-wrap"><table><thead><tr><th>Student</th><th>Class</th><th>Term</th><th>Average</th><th>Attendance</th><th>Report</th></tr></thead><tbody>{children.map((c) => <tr key={c.id}><td><b>{c.first_name} {c.last_name}</b><small className="sub-cell">{c.student_id}</small></td><td>{c.classroom}</td><td>{c.result_published ? c.term ?? '—' : 'Not published'}</td><td><b>{c.result_published && c.average !== null && c.average !== undefined ? `${c.average}%` : '—'}</b></td><td>{c.attendance ?? '—'}</td><td>{c.result_published ? <button className="text-button" onClick={() => setSelectedReportChildId(c.id)}><Eye size={14} /> View report</button> : <StatusPill value="not published" />}</td></tr>)}</tbody></table></div>{!children.length && <EmptyState title="No children linked yet" detail="Ask the school administrator to link your parent account to your child's student record." />}</Panel>{report && <Panel title={`${report.student.full_name} · ${report.term}`} subtitle="Published report card" action={<button className="btn btn-outline btn-small" onClick={() => setSelectedReportChildId(null)}>Close report</button>}><ResultCard result={report} /></Panel>}{child && !child.result_published && <Panel title={`${child.first_name} ${child.last_name}`} subtitle="No result has been published for this child yet"><p className="form-help">The school has linked this child to your account. Attendance and future published term reports will appear here when available.</p></Panel>}</>;
  }
  return <EmptyState title="Page not found" detail="Select a page from the navigation." />;
}

function ResultPortal({ onBack, demo, onNotice }: { onBack: () => void; demo: boolean; onNotice: (kind: Notice['kind'], text: string) => void }) {
  const [studentId, setStudentId] = useState(demo ? 'GFA-2026-001' : '');
  const [pin, setPin] = useState(demo ? '123456' : '');
  const [className, setClassName] = useState(demo ? 'Basic 4A' : '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResultLookup | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setResult(null);
    if (demo || !supabase) {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      setResult({ student: { student_id: studentId, full_name: 'Amina Yusuf', admission_number: 'ADM-001' }, school: { name: demoSchool.name }, class: className, session: '2026 / 2027', term: 'First Term', subjects: [{ subject: 'English Language', components: [{ code: 'CA1', score: 8, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 9, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 66, max_score: 80, weight_percent: 80 }], total: 83, grade: 'A', remark: 'Excellent' }, { subject: 'Mathematics', components: [{ code: 'CA1', score: 7, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 8, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 61, max_score: 80, weight_percent: 80 }], total: 76, grade: 'B', remark: 'Very Good' }, { subject: 'Basic Science', components: [{ code: 'CA1', score: 9, max_score: 10, weight_percent: 10 }, { code: 'CA2', score: 10, max_score: 10, weight_percent: 10 }, { code: 'EXAM', score: 70, max_score: 80, weight_percent: 80 }], total: 89, grade: 'A', remark: 'Excellent' }], attendance: { present: 54, absent: 2, late: 1, total: 57 } }); setLoading(false); return;
    }
    const { data, error } = await supabase.functions.invoke('lookup-student-results', { body: { student_id: studentId.trim(), pin: pin.trim(), class_name: className.trim() } });
    setLoading(false);
    const lookupError = (data as { error?: string } | null)?.error;
    if (error || !data || lookupError) onNotice('error', error?.message ?? lookupError ?? 'No published result matched these details.'); else setResult(data as ResultLookup);
  };
  return <div className="result-page"><header className="result-header"><button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Home</button><a className="public-brand" href="#result"><span className="brand-mark"><GraduationCap size={20} /></span><span><strong>SchoolOS</strong><small>Student result portal</small></span></a><span className="secure-label"><LockKeyhole size={14} /> Secure result access</span></header><div className="result-content"><div className="result-intro"><span className="eyebrow">STUDENT & PARENT ACCESS</span><h1>Check your academic result</h1><p>Enter the student ID, result PIN and class supplied by the school.</p></div><div className="result-layout"><form className="result-form" onSubmit={submit}><div className="result-form-icon"><FileText size={22} /></div><h2>Result verification</h2><p>Your details are checked against the school's published result records.</p><FormField label="Student ID"><input required value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="Enter student ID" /></FormField><FormField label="Result PIN"><input required inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Enter your PIN" /></FormField><FormField label="Class"><input required value={className} onChange={(e) => setClassName(e.target.value)} placeholder="e.g. Basic 4A" /></FormField><button className="btn btn-primary btn-full" type="submit" disabled={loading}>{loading ? 'Verifying…' : 'View result'} <ArrowRight size={16} /></button><div className="result-privacy"><ShieldCheck size={15} /> Your PIN is never displayed in the report.</div></form>{result ? <ResultCard result={result} /> : <div className="result-placeholder"><span><GraduationCap size={30} /></span><h3>Your report will appear here</h3><p>After verification, you can review subject scores, attendance and print the published report.</p><div className="placeholder-lines"><i /><i /><i /></div></div>}</div></div><footer className="public-footer result-footer"><span>© {new Date().getFullYear()} SchoolOS</span><span>For result access assistance, contact your school.</span></footer></div>;
}

function ResultCard({ result }: { result: ResultLookup }) {
  const average = result.subjects.length ? result.subjects.reduce((n, s) => n + s.total, 0) / result.subjects.length : 0;
  return <div className="result-report" id="print-result"><div className="report-heading"><span className="report-crest"><GraduationCap size={26} /></span><div><small>OFFICIAL ACADEMIC REPORT</small><h2>{result.school.name}</h2><p>{result.session} · {result.term}</p></div></div><div className="report-student"><div><small>STUDENT NAME</small><b>{result.student.full_name}</b></div><div><small>STUDENT ID</small><b>{result.student.student_id}</b></div><div><small>CLASS</small><b>{result.class}</b></div></div><div className="report-summary"><div><b>{average.toFixed(1)}%</b><small>Overall average</small></div><div><b>{result.subjects.length}</b><small>Subjects</small></div><div><b>{result.attendance.present}/{result.attendance.total}</b><small>Days present</small></div></div><div className="report-subjects"><h3>Subject performance</h3><table><thead><tr><th>Subject</th><th>CA1</th><th>CA2</th><th>Exam</th><th>Total</th><th>Grade</th></tr></thead><tbody>{result.subjects.map((s) => <tr key={s.subject}><td><b>{s.subject}</b></td><td>{s.components.find((c) => c.code === 'CA1')?.score ?? '—'}</td><td>{s.components.find((c) => c.code === 'CA2')?.score ?? '—'}</td><td>{s.components.find((c) => c.code === 'EXAM')?.score ?? '—'}</td><td><b>{s.total.toFixed(1)}</b></td><td><span className="grade-pill">{s.grade}</span></td></tr>)}</tbody></table></div><div className="report-attendance"><div><b>Attendance summary</b><span>Present: {result.attendance.present} · Absent: {result.attendance.absent} · Late: {result.attendance.late}</span></div><div className="attendance-rate">{result.attendance.total ? `${Math.round((result.attendance.present / result.attendance.total) * 100)}%` : '—'}</div></div><div className="report-footer-note">This is an electronically generated report. Contact the school for any correction or clarification.</div><button className="btn btn-primary btn-full no-print" onClick={() => window.print()}><Printer size={15} /> Print result</button></div>;
}

function Modal({ title, subtitle, children, onClose }: { title: string; subtitle?: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="modal-card" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{children}</div></div>;
}
function StatusPill({ value }: { value: string }) { return <span className={`status-pill status-${value.toLowerCase().replace(/\s/g, '-')}`}>{value}</span>; }
function AttendancePill({ value }: { value: string }) { return <span className={`attendance-pill attendance-${value}`}>{value}</span>; }
function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function roleDescription(role: AppRole) {
  const descriptions: Partial<Record<AppRole, string>> = {
    school_admin: 'Institutional setup, accounts, academic settings and approvals.',
    director: 'Strategic oversight and school-wide reporting.',
    principal: 'Academic supervision, staff performance and school results.',
    vice_principal: 'Teacher allocation, classes, subjects and daily operations.',
    teacher: 'Assigned classes, subjects, attendance and academic records.',
    parent: 'Linked children, published results and attendance.',
  };
  return descriptions[role] ?? 'Platform-wide access.';
}

export default App;

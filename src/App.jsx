import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowUpLeft, AudioLines, BadgeCheck, Banknote, Check,
  CheckCircle2, ChevronDown, CircleHelp, Clock3, Copy, FileText, Gauge,
  Image as ImageIcon, Inbox, LockKeyhole, LogOut, Menu, Mic, Play, Radio,
  RefreshCw, ShieldAlert, ShieldCheck, Square, TriangleAlert, Upload, User,
  Wallet, Wrench, X, XCircle
} from 'lucide-react';
import { dashboardWarnings, faults } from './data/faults.js';

const categories = [
  ['all', 'كل الأنظمة'], ['engine', 'المحرك'], ['brakes', 'الفرامل'],
  ['suspension', 'التعليق والعجلات'], ['transmission', 'ناقل الحركة'],
  ['starting', 'التشغيل'], ['cooling', 'التبريد']
];
const categoryIcons = { engine: Wrench, brakes: ShieldAlert, suspension: Activity, transmission: Gauge, starting: Radio, cooling: Activity };
const formatMoney = (value) => `${Number(value).toLocaleString('ar-DZ')} دج`;

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || 'تعذر إتمام الطلب.');
  return data;
}

async function getAuthClient() {
  return (await import('./lib/auth-client.js')).authClient;
}

function Logo({ small = false }) {
  return <span className={`brand-mark${small ? ' brand-mark-small' : ''}`} aria-hidden="true"><Gauge size={small ? 20 : 23} strokeWidth={2.4} /></span>;
}

function Pill({ children, tone = 'neutral' }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function App() {
  const [path, setPath] = useState(window.location.pathname);
  const reportId = path.match(/^\/report\/([0-9a-f-]{20,40})$/i)?.[1] || null;
  const [session, setSession] = useState(null);
  const [account, setAccount] = useState(null);
  const [setup, setSetup] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [draft, setDraft] = useState({ mode: 'describe', category: 'all', description: '', warningId: '' });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [loginSent, setLoginSent] = useState(false);
  const [report, setReport] = useState(null);
  const [paymentPlan, setPaymentPlan] = useState('single');
  const [paymentNotice, setPaymentNotice] = useState('');
  const [paymentList, setPaymentList] = useState([]);
  const [paymentInstructions, setPaymentInstructions] = useState(null);
  const [adminPayments, setAdminPayments] = useState([]);
  const [adminError, setAdminError] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [transferReference, setTransferReference] = useState('');
  const [confirmReceipt, setConfirmReceipt] = useState(false);
  const [lampImageUrl, setLampImageUrl] = useState('');
  const [lampImageFile, setLampImageFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioFile, setAudioFile] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const [copied, setCopied] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState('all');
  const [libraryQuery, setLibraryQuery] = useState('');
  const recorderRef = useRef(null);
  const recordRef = useRef(null);
  const audioStreamRef = useRef(null);
  const lampInputRef = useRef(null);
  const receiptInputRef = useRef(null);

  const navigate = useCallback((nextPath) => {
    if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath);
    setPath(nextPath);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadSession = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/get-session', { credentials: 'include' });
      const data = await response.json().catch(() => null);
      const nextSession = response.ok && data?.user ? data : null;
      setSession(nextSession);
      if (nextSession) {
        try {
          const [nextAccount, nextPayments] = await Promise.all([
            readJson(await fetch('/api/account', { credentials: 'include' })),
            readJson(await fetch('/api/payments', { credentials: 'include' }))
          ]);
          setAccount(nextAccount);
          setPaymentList(nextPayments.payments || []);
        } catch {
          setAccount(null);
          setPaymentList([]);
        }
      } else {
        setAccount(null);
        setPaymentList([]);
        setPaymentInstructions(null);
      }
    } catch {
      setSession(null);
      setAccount(null);
      setPaymentInstructions(null);
    }
  }, []);

  useEffect(() => {
    const onPop = () => { setPath(window.location.pathname); setMobileMenu(false); };
    window.addEventListener('popstate', onPop);
    loadSession();
    return () => window.removeEventListener('popstate', onPop);
  }, [loadSession]);

  useEffect(() => {
    if (path !== '/login' && path !== '/admin') return undefined;
    let active = true;
    fetch('/api/setup-status')
      .then((response) => response.json())
      .then((data) => { if (active) setSetup(data); })
      .catch(() => { if (active) setSetup({}); });
    return () => { active = false; };
  }, [path]);

  useEffect(() => {
    if (!reportId) {
      setReport(null);
      return;
    }
    let active = true;
    setReport(null);
    if (session) {
      fetch(`/api/diagnoses/${encodeURIComponent(reportId)}`, { credentials: 'include' })
        .then(readJson)
        .then((data) => {
          if (active && data.diagnosis?.diagnosisId === reportId) setReport(data.diagnosis);
        })
        .catch((error) => { if (active) setToast(error.message); });
    }
    return () => { active = false; };
  }, [reportId, session?.user?.id]);

  useEffect(() => {
    if (path === '/admin' && session) loadAdminPayments();
    if (path === '/payments' && session) {
      refreshAccount();
      loadPaymentInstructions();
    }
  }, [path, session]);

  useEffect(() => () => {
    if (lampImageUrl) URL.revokeObjectURL(lampImageUrl);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, [lampImageUrl, audioUrl]);

  const isReportPath = /^\/report\/[0-9a-f-]{20,40}$/i.test(path);
  const page = useMemo(() => {
    if (path === '/login') return 'login';
    if (path === '/diagnose') return 'diagnose';
    if (path === '/library') return 'library';
    if (path === '/payments') return 'payments';
    if (path === '/admin') return 'admin';
    if (isReportPath) return 'report';
    if (path === '/app') return 'home';
    return 'landing';
  }, [path, isReportPath]);

  async function loadPaymentList() {
    try { const data = await readJson(await fetch('/api/payments', { credentials: 'include' })); setPaymentList(data.payments || []); }
    catch (error) { setToast(error.message); }
  }

  async function loadPaymentInstructions() {
    try {
      const data = await readJson(await fetch('/api/payment-instructions', { credentials: 'include' }));
      setPaymentInstructions(data);
    } catch (error) { setToast(error.message); }
  }

  async function loadAdminPayments() {
    try {
      const data = await readJson(await fetch('/api/admin/payments', { credentials: 'include' }));
      setAdminPayments(data.payments || []);
      setAdminError('');
    } catch (error) { setAdminPayments([]); setAdminError(error.message); }
  }

  async function refreshAccount() {
    if (!session) return;
    try {
      const [nextAccount, nextPayments] = await Promise.all([
        readJson(await fetch('/api/account', { credentials: 'include' })),
        readJson(await fetch('/api/payments', { credentials: 'include' }))
      ]);
      setAccount(nextAccount);
      setPaymentList(nextPayments.payments || []);
    } catch (error) { setToast(error.message); }
  }

  function openDiagnosis(mode) {
    setDraft((old) => ({ ...old, mode, category: old.category || 'all' }));
    setReport(null);
    navigate('/diagnose');
  }

  async function sendCode(event) {
    event.preventDefault();
    setBusy(true);
    setToast('');
    try {
      const authClient = await getAuthClient();
      const result = await authClient.emailOtp.sendVerificationOtp({ email: loginEmail.trim(), type: 'sign-in' });
      if (result.error) throw new Error(result.error.message || 'تعذر إرسال الرمز.');
      setLoginSent(true);
      setToast('أرسلنا رمز تحقق صالحًا لمدة 10 دقائق إلى بريدك الإلكتروني.');
    } catch (error) { setToast(error.message || 'تعذر إرسال الرمز.'); }
    finally { setBusy(false); }
  }

  async function verifyCode(event) {
    event.preventDefault();
    setBusy(true);
    setToast('');
    try {
      const authClient = await getAuthClient();
      const result = await authClient.signIn.emailOtp({ email: loginEmail.trim(), otp: loginCode.trim() });
      if (result.error) throw new Error(result.error.message || 'الرمز غير صحيح أو انتهت صلاحيته.');
      await loadSession();
      setToast('تم تسجيل الدخول بنجاح.');
      navigate('/app');
    } catch (error) { setToast(error.message || 'تعذر التحقق من الرمز.'); }
    finally { setBusy(false); }
  }

  async function signOut() {
    try {
      const authClient = await getAuthClient();
      await authClient.signOut().catch(() => {});
    } catch {}
    setSession(null);
    setAccount(null);
    setPaymentInstructions(null);
    setReport(null);
    navigate('/');
  }

  async function createReport(event) {
    event.preventDefault();
    setToast('');
    if (!session) {
      setToast('سجّل الدخول ببريدك أولًا؛ سنحتفظ بوصفك في الصفحة الحالية.');
      navigate('/login');
      return;
    }
    if (account && !account.entitlement.canDiagnose) {
      navigate('/payments');
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append('description', draft.description);
      form.append('category', draft.category);
      form.append('warningId', draft.warningId);
      if (lampImageFile) form.append('image', lampImageFile);
      if (audioFile) form.append('audio', audioFile);
      const data = await readJson(await fetch('/api/diagnoses', { method: 'POST', credentials: 'include', body: form }));
      setReport(data.diagnosis);
      await refreshAccount();
      navigate(`/report/${data.diagnosis.diagnosisId}`);
    } catch (error) {
      if (error.message.includes('صلاحية') || error.message.includes('دفع')) navigate('/payments');
      else setToast(error.message);
    } finally { setBusy(false); }
  }

  async function beginRecording() {
    setRecordingError('');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('تسجيل الصوت غير مدعوم في هذا المتصفح. يمكنك اختيار ملف صوت محفوظ أو وصف الصوت كتابةً.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const file = new File([blob], 'recording.webm', { type: (recorder.mimeType || 'audio/webm').split(';')[0] });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioFile(file);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      window.setTimeout(() => {
        if (recorder.state === 'recording') { recorder.stop(); setRecording(false); }
      }, 15000);
    } catch {
      setRecordingError('لم يسمح المتصفح باستخدام الميكروفون. تحقق من إذن الميكروفون أو اختر ملفًا صوتيًا.');
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    setRecording(false);
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (!session) { navigate('/login'); return; }
    if (!receiptFile || !confirmReceipt) return;
    setBusy(true);
    setPaymentNotice('');
    const form = new FormData();
    form.append('planId', paymentPlan);
    form.append('transferReference', transferReference);
    form.append('receipt', receiptFile);
    try {
      const data = await readJson(await fetch('/api/payments', { method: 'POST', credentials: 'include', body: form }));
      setPaymentNotice(data.message || 'وصل طلب الدفع للمراجعة.');
      setReceiptFile(null);
      setTransferReference('');
      setConfirmReceipt(false);
      if (receiptInputRef.current) receiptInputRef.current.value = '';
      await loadPaymentList();
      await refreshAccount();
    } catch (error) { setPaymentNotice(error.message); }
    finally { setBusy(false); }
  }

  async function reviewPayment(paymentId, decision) {
    if (!window.confirm(decision === 'approve' ? 'اعتماد هذا التحويل وفتح الاستحقاق المقابل؟' : 'رفض طلب الدفع؟ لن تُفتح التقارير.')) return;
    setBusy(true);
    try {
      await readJson(await fetch(`/api/admin/payments/${paymentId}/review`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision })
      }));
      await loadAdminPayments();
      setToast(decision === 'approve' ? 'تم اعتماد الدفع وفتح الاستحقاق.' : 'تم رفض الطلب، ولم يُفتح أي تقرير مدفوع.');
    } catch (error) { setAdminError(error.message); }
    finally { setBusy(false); }
  }

  async function copyRip() {
    try {
      await navigator.clipboard.writeText(paymentInstructions?.rip || '');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1700);
    } catch { setToast('تعذر النسخ تلقائيًا؛ يمكنك تحديد الرقم ونسخه يدويًا.'); }
  }

  const Header = () => <header className="site-header">
    <button className="brand" onClick={() => navigate('/')} aria-label="الصفحة الرئيسية"><Logo /><span><strong>كاشف العطل</strong><small>لا يُضحك عليك</small></span></button>
    <nav className={`main-nav${mobileMenu ? ' main-nav-open' : ''}`} aria-label="التنقل الرئيسي">
      <button className={path === '/library' ? 'nav-active' : ''} onClick={() => navigate('/library')}>مرجع الأعطال</button>
      <button className={path === '/payments' ? 'nav-active' : ''} onClick={() => navigate('/payments')}>الباقات والدفع</button>
      {session && <button onClick={() => navigate('/app')}>حسابي</button>}
    </nav>
    <div className="header-actions">
      {session ? <><button className="header-user" onClick={() => navigate('/app')}><User size={16} /> <span>{session.user?.name || session.user?.email}</span></button><button className="icon-button logout-button" onClick={signOut} aria-label="تسجيل الخروج"><LogOut size={17} /></button></> : <button className="button button-outline button-small" onClick={() => navigate('/login')}>دخول بالبريد <ArrowUpLeft size={16} /></button>}
    </div>
    <button className="mobile-menu-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="فتح القائمة">{mobileMenu ? <X /> : <Menu />}</button>
  </header>;

  const Footer = () => <footer className="site-footer"><div className="footer-brand"><Logo small /><span>معلومة موثقة قبل الورشة</span></div><p>التقرير إرشادي ولا يغني عن فحص الميكانيكي. الأسعار المعروضة مرتبطة بالمصدر والتوافق المذكور، وقد تتغير.</p><div className="footer-links"><button onClick={() => navigate('/library')}>مرجع الأعطال</button><button onClick={() => navigate('/payments')}>الدفع والمراجعة</button></div></footer>;

  function LandingPage() {
    return <>
      <section className="hero container">
        <div className="hero-copy">
          <Pill tone="teal"><ShieldCheck size={14} /> دليل واضح قبل ما تروح للميكانيكي</Pill>
          <h1>اعرف العطل.<br /><span>واسأل عن سعره بثقة.</span></h1>
          <p className="hero-lede">وصف مبسط لأصوات السيارة ولمباتها، مع أسعار جزائرية موثقة عندما تتوفر — حتى تدخل للورشة وأنت فاهم.</p>
          <div className="hero-actions"><button className="button button-primary" onClick={() => openDiagnosis('describe')}>ابدأ التشخيص المجاني <ArrowLeft size={18} /></button><button className="button button-quiet" onClick={() => navigate('/library')}>تصفّح مرجع الأعطال <ArrowUpLeft size={16} /></button></div>
          <div className="hero-proof"><span><CheckCircle2 size={16} /> أول تقرير مجاني</span><span><CheckCircle2 size={16} /> الأسعار مع المصدر</span><span><CheckCircle2 size={16} /> لا نفتح المدفوع قبل التحقق</span></div>
        </div>
        <div className="hero-visual">
          <div className="hero-illustration" aria-hidden="true"><Activity size={86} strokeWidth={1.2} /></div>
          <div className="image-overlay"></div>
          <div className="visual-note"><span className="visual-note-icon"><Activity size={19} /></span><span><strong>المعلومة قبل الإصلاح</strong><small>اسأل عن القطعة والأجرة كلًّا على حدة</small></span></div>
          <div className="visual-status"><i></i> تشخيص مبدئي · ليس بديلًا عن الفحص</div>
        </div>
      </section>
      <section className="how-section container">
        <div className="section-heading"><div><span className="eyebrow">ثلاث طرق للبدء</span><h2>ما الذي لاحظته في سيارتك؟</h2></div><p>اختر ما يناسبك. سنوضح لك ما نعرفه وما لا نستطيع تأكيده.</p></div>
        <div className="start-cards">
          <button className="start-card" onClick={() => openDiagnosis('warning')}><span className="start-card-icon icon-amber"><TriangleAlert /></span><span className="start-card-body"><strong>ظهرت لمبة تحذير</strong><small>اختر العلامة على لوحة القيادة</small></span><ArrowLeft className="start-arrow" size={18} /></button>
          <button className="start-card" onClick={() => openDiagnosis('sound')}><span className="start-card-icon icon-blue"><AudioLines /></span><span className="start-card-body"><strong>سمعت صوتًا غريبًا</strong><small>صف الصوت أو سجل مقطعًا قصيرًا</small></span><ArrowLeft className="start-arrow" size={18} /></button>
          <button className="start-card" onClick={() => openDiagnosis('describe')}><span className="start-card-icon icon-teal"><FileText /></span><span className="start-card-body"><strong>أريد وصف المشكلة</strong><small>اكتب ما يحدث ومتى يظهر</small></span><ArrowLeft className="start-arrow" size={18} /></button>
        </div>
      </section>
      <section className="trust-band"><div className="container trust-inner"><div><ShieldCheck /><span><strong>لا نختلق أسعارًا</strong><small>إذا لم نجد سعرًا مناسبًا، نقول ذلك بوضوح.</small></span></div><div><Wallet /><span><strong>الدفع عند الحاجة فقط</strong><small>500 دج للتقرير، بعد مراجعة إثبات التحويل.</small></span></div><div><LockKeyhole /><span><strong>إيصالاتك خاصة</strong><small>لا يطّلع عليها إلا مالك المنصة للمراجعة.</small></span></div></div></section>
      <section className="pricing-preview container"><div><span className="eyebrow">واضحة من البداية</span><h2>تجربة أولى مجانية.<br />والباقات بسعر معروف.</h2><p>تقرير واحد، أو اشتراك شهري/سنوي. لا يُفتح أي تقرير مدفوع حتى يعتمد المالك التحويل يدويًا.</p></div><div className="mini-prices"><div><span>تقرير واحد</span><strong>500 <small>دج</small></strong></div><div><span>شهري · 30 يومًا</span><strong>2,500 <small>دج</small></strong></div><div><span>سنوي · 365 يومًا</span><strong>5,000 <small>دج</small></strong></div><button className="button button-dark" onClick={() => navigate('/payments')}>تفاصيل الدفع <ArrowLeft size={17} /></button></div></section>
      <Footer />
    </>;
  }

  function LoginPage() {
    const ready = Boolean(setup?.authConfigured && setup?.emailOtpConfigured);
    return <main className="container page-shell narrow-shell">
      <button className="back-link" onClick={() => navigate('/')}> <ArrowLeft size={16} /> العودة للرئيسية</button>
      <section className="panel login-panel">
        <div className="login-emblem"><LockKeyhole /></div>
        <span className="eyebrow">دخول آمن برمز مؤقت</span><h1>ادخل ببريدك الإلكتروني</h1><p>نرسل رمزًا لمرة واحدة إلى بريدك. لا نستخدم كلمة مرور. صلاحية الرمز 10 دقائق.</p>
        {!ready && <div className="setup-alert"><CircleHelp size={18} /><span>تسجيل الدخول بالبريد لم يُفعّل بعد؛ يلزم إعداد مفتاح إرسال موثّق. لن نستخدم رمزًا تجريبيًا.</span></div>}
        {!loginSent ? <form className="form-stack" onSubmit={sendCode}><label htmlFor="email">البريد الإلكتروني</label><input id="email" type="email" autoComplete="email" required value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} placeholder="name@example.com" /><button className="button button-primary button-wide" disabled={busy || !ready}>{busy ? 'جارٍ الإرسال…' : 'أرسل رمز التحقق'} <ArrowLeft size={17} /></button></form> : <form className="form-stack" onSubmit={verifyCode}><label htmlFor="otp">رمز التحقق</label><input id="otp" inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={6} value={loginCode} onChange={(event) => setLoginCode(event.target.value.replace(/\D/g, ''))} placeholder="••••••" /><button className="button button-primary button-wide" disabled={busy || !ready}>{busy ? 'جارٍ التحقق…' : 'تأكيد الدخول'} <Check size={17} /></button><button type="button" className="text-button" onClick={() => { setLoginSent(false); setLoginCode(''); }}>إرسال رمز جديد</button></form>}
        <div className="login-note"><CheckCircle2 size={16} /> أول تقرير تشخيصي مجاني لكل حساب.</div>
        {toast && <p className="form-message" role="status">{toast}</p>}
      </section>
    </main>;
  }

  function AccountHome() {
    return <main className="container page-shell">
      <div className="page-title-row"><div><span className="eyebrow">مساحة حسابك</span><h1>مرحبًا {session?.user?.name || 'بك'}</h1><p>ابدأ من جديد أو راجع استحقاقك وطلبات الدفع.</p></div><Pill tone={account?.entitlement?.canDiagnose ? 'teal' : 'amber'}>{account?.entitlement?.freeAvailable ? 'التقرير المجاني متاح' : account?.entitlement?.activeSubscription ? 'الاشتراك فعّال' : account?.entitlement?.reportCredits ? `رصيد التقارير: ${account.entitlement.reportCredits}` : 'لا يوجد تقرير متاح'}</Pill></div>
      <div className="dashboard-summary"><div><small>الرصيد المجاني</small><strong>{account?.entitlement?.freeAvailable ? 'متاح' : 'مستخدم'}</strong></div><div><small>تقارير منفردة</small><strong>{account?.entitlement?.reportCredits ?? '—'}</strong></div><div><small>الاشتراك</small><strong>{account?.entitlement?.activeSubscription ? 'فعّال' : 'غير فعّال'}</strong></div></div>
      {!account?.entitlement?.canDiagnose && <div className="setup-alert"><LockKeyhole size={18} /><span>استهلكت تجربتك المجانية. اختر تقريرًا أو اشتراكًا، ثم ارفع إيصال التحويل وانتظر اعتماد المالك.</span><button className="text-button" onClick={() => navigate('/payments')}>عرض الباقات</button></div>}
      <div className="section-heading compact-heading"><div><span className="eyebrow">ابدأ الآن</span><h2>ما الذي لاحظته؟</h2></div></div>
      <div className="start-cards"><button className="start-card" onClick={() => openDiagnosis('warning')}><span className="start-card-icon icon-amber"><TriangleAlert /></span><span className="start-card-body"><strong>لمبة تحذير</strong><small>اختر العلامة الظاهرة</small></span><ArrowLeft className="start-arrow" /></button><button className="start-card" onClick={() => openDiagnosis('sound')}><span className="start-card-icon icon-blue"><AudioLines /></span><span className="start-card-body"><strong>صوت غير معتاد</strong><small>وصف أو تسجيل محلي</small></span><ArrowLeft className="start-arrow" /></button><button className="start-card" onClick={() => openDiagnosis('describe')}><span className="start-card-icon icon-teal"><FileText /></span><span className="start-card-body"><strong>وصف سريع</strong><small>اكتب الأعراض</small></span><ArrowLeft className="start-arrow" /></button></div>
      <div className="section-heading compact-heading"><div><span className="eyebrow">حسابك</span><h2>طلبات الدفع الأخيرة</h2></div><button className="text-button" onClick={() => navigate('/payments')}>عرض الكل <ArrowLeft size={15} /></button></div>
      <PaymentStatusList rows={paymentList.slice(0, 3)} />
    </main>;
  }

  function DiagnosePage() {
    const chosenWarning = dashboardWarnings.find((item) => item.id === draft.warningId);
    const modes = { warning: 'لمبة لوحة القيادة', sound: 'صوت العطل', describe: 'وصف الأعراض' };
    const onImage = (file) => {
      if (lampImageUrl) URL.revokeObjectURL(lampImageUrl);
      setLampImageFile(file || null);
      setLampImageUrl(file ? URL.createObjectURL(file) : '');
    };
    return <main className="container page-shell">
      <button className="back-link" onClick={() => navigate(session ? '/app' : '/')}> <ArrowLeft size={16} /> رجوع</button>
      <div className="page-title-row"><div><span className="eyebrow">تشخيص مبدئي · {modes[draft.mode]}</span><h1>ابدأ بما تعرفه عن المشكلة</h1><p>كلما كان الوصف أدق، كانت نتيجة المرجع أوضح. التقرير لا يفحص السيارة فعليًا.</p></div><Pill tone="teal"><ShieldCheck size={14} /> {account?.entitlement?.freeAvailable ? 'أول تقرير مجاني' : session ? 'يحتاج إلى استحقاق' : 'يتطلب تسجيل الدخول'}</Pill></div>
      <div className="diagnose-layout"><form className="panel diagnose-form" onSubmit={createReport}>
        <div className="field-group"><label>أي جزء من السيارة؟</label><div className="category-list">{categories.map(([id, label]) => <button key={id} type="button" className={`category-chip${draft.category === id ? ' category-selected' : ''}`} onClick={() => setDraft({ ...draft, category: id })}>{id !== 'all' && (() => { const Icon = categoryIcons[id]; return <Icon size={15} />; })()}{label}</button>)}</div></div>
        {(draft.mode === 'warning' || draft.warningId) && <div className="field-group"><label>اختر لمبة التحذير <span className="optional">(اختياري)</span></label><div className="warning-grid">{dashboardWarnings.map((item) => <button type="button" key={item.id} onClick={() => setDraft({ ...draft, warningId: draft.warningId === item.id ? '' : item.id })} className={`warning-option${draft.warningId === item.id ? ' warning-selected' : ''} ${item.danger_level === 'stop' ? 'warning-danger' : ''}`}><span className="warning-symbol">{item.symbol}</span><span>{item.label}</span></button>)}</div>
          {chosenWarning && <p className={`safety-inline ${chosenWarning.danger_level === 'stop' ? 'safety-stop' : ''}`}><TriangleAlert size={16} /> {chosenWarning.text}</p>}</div>}
        <div className="field-group"><label>صورة للمساعدة في الفهم <span className="optional">(اختياري · حتى 8 ميغابايت)</span></label><button type="button" className="upload-trigger" onClick={() => lampInputRef.current?.click()}><ImageIcon size={17} /> {lampImageUrl ? 'تغيير الصورة' : 'اختر صورة لمبة أو جزءًا من السيارة'} <span>JPG / PNG / WebP</span></button><input ref={lampInputRef} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onImage(e.target.files?.[0])} />{lampImageUrl && <div className="local-preview"><img src={lampImageUrl} alt="معاينة الصورة المرفقة" /><span>ستُرسل الصورة لتحليل إرشادي بعد التحقق من صلاحية تقريرك.</span><button type="button" className="icon-button" onClick={() => onImage(null)} aria-label="حذف الصورة"><X size={15} /></button></div>}<p className="field-help">تحليل الصورة آلي واحتمالي، والملف لا يُحفظ في معرض عام.</p></div>
        {draft.mode === 'sound' && <div className="field-group"><label>مقطع الصوت <span className="optional">(يُرسل للتفريغ والتحليل)</span></label><div className="record-box"><button type="button" className={`record-button${recording ? ' recording-active' : ''}`} onClick={recording ? stopRecording : beginRecording}>{recording ? <Square size={16} fill="currentColor" /> : <Mic size={17} />}{recording ? 'إيقاف التسجيل' : 'سجل حتى 15 ثانية'}</button><span>{recording ? 'جارٍ التسجيل…' : audioUrl ? 'تم تجهيز التسجيل للاستماع' : 'أو اختر مقطعًا محفوظًا'}</span><input className="visually-hidden" ref={recordRef} type="file" accept="audio/webm,audio/mpeg,audio/wav,audio/ogg,audio/mp4,video/mp4" onChange={(event) => { const file = event.target.files?.[0]; if (file) { if (audioUrl) URL.revokeObjectURL(audioUrl); setAudioFile(file); setAudioUrl(URL.createObjectURL(file)); } }} /></div><button className="text-button audio-file-button" type="button" onClick={() => recordRef.current?.click()}><Upload size={15} /> اختيار ملف صوتي</button>{audioUrl && <audio className="audio-player" controls src={audioUrl} />}{recordingError && <p className="form-error">{recordingError}</p>}<p className="field-help">يفرّغ النظام التسجيل آليًا ثم يستخدم النص في تحليل إرشادي. الحد 20 ميغابايت؛ تجنّب تسجيل كلام أو بيانات شخصية غير لازمة.</p></div>}
        <div className="field-group"><label htmlFor="symptoms">صف ما تسمعه أو تلاحظه</label><textarea id="symptoms" required={!lampImageFile && !audioFile && !(draft.mode === 'warning' && draft.warningId)} minLength={lampImageFile || audioFile || (draft.mode === 'warning' && draft.warningId) ? 0 : 3} maxLength={1200} rows={5} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder={draft.mode === 'sound' ? 'مثال: صفير حاد عند الضغط على الفرامل، يظهر أكثر عندما تكون السيارة باردة…' : 'مثال: متى يبدأ الصوت؟ هل يظهر عند السرعة أو الانعطاف أو ضغط الفرامل؟'} /><div className="textarea-footer"><span>لا تكتب معلومات شخصية أو بيانات تسجيل السيارة.</span><span>{draft.description.length}/1200</span></div></div>
        {toast && <p className="form-message" role="status">{toast}</p>}
        {account?.entitlement?.canDiagnose === false && <div className="locked-note"><LockKeyhole size={17} /> لقد استهلكت التقرير المجاني. لن يُنشأ التقرير إلا بعد اعتماد الدفع. <button type="button" onClick={() => navigate('/payments')}>اختر باقة</button></div>}
        <button className="button button-primary button-wide" disabled={busy || (Boolean(session) && account?.entitlement?.canDiagnose === false)}>{busy ? 'جارٍ إعداد التقرير…' : 'اعرض التقرير المبدئي'} <ArrowLeft size={18} /></button>
        <p className="form-disclaimer"><ShieldCheck size={15} /> أول تقرير مجاني لكل حساب. بعده يلزم استحقاق فعّال واعتماد التحويل.</p>
      </form>
      <aside className="diagnose-aside"><div className="aside-card aside-dark"><span className="aside-icon"><ShieldCheck /></span><h3>نقول ما نعرفه فقط</h3><p>الأسعار التي تظهر مرتبطة بالموديل والقطعة والمصدر. لا يوجد سعر موثّق؟ سنخبرك بدل التخمين.</p></div><div className="aside-card"><span className="eyebrow">ملاحظة أمان</span><p>إذا ظهرت لمبة الزيت أو ارتفعت حرارة المحرك أو ضعف الكبح، توقف بمكان آمن واطلب فحصًا مختصًا.</p><button className="text-button" onClick={() => navigate('/library')}>اقرأ دليل الأعطال <ArrowLeft size={15} /></button></div></aside>
      </div>
    </main>;
  }

  function PriceReferences({ prices = [] }) {
    if (!prices.length) return <div className="price-empty"><CircleHelp size={17} /><span>لا يوجد سعر سوقي موثّق لهذا الطراز. اطلب عرضًا مطابقًا لرقم القطعة والسيارة.</span></div>;
    return <div className="price-list">{prices.map((price, index) => <div className="price-ref" key={`${price.url}-${index}`}><div className="price-ref-top"><strong>{price.label}</strong><b>{price.amount != null ? formatMoney(price.amount) : `${formatMoney(price.min)}–${formatMoney(price.max)}`}</b></div><div className="price-meta"><span>{price.unit}</span><span>{price.fitment}</span></div><p>{price.condition}</p><a href={price.url} target="_blank" rel="noreferrer">افتح المصدر الخارجي <ArrowUpLeft size={13} /></a></div>)}</div>;
  }

  function DiagnosisReport() {
    if (!report) return <main className="container page-shell"><div className="loading-card">{session ? <><RefreshCw className="spin" /> جارٍ تحميل التقرير…</> : <>سجّل الدخول لعرض التقرير. <button className="text-button" onClick={() => navigate('/login')}>تسجيل الدخول</button></>}</div></main>;
    const warning = report.result?.warning;
    const matches = report.result?.matches || [];
    const tone = warning?.danger_level === 'stop' || matches.some((x) => x.danger_level === 'stop') ? 'danger' : 'amber';
    if (report.accessSource === 'free') return <main className="container page-shell">
      <div className="page-title-row"><div><span className="eyebrow">معاينة مجانية · {new Date(report.createdAt || report.result?.createdAt).toLocaleDateString('ar-DZ')}</span><h1>هذه أقرب الاحتمالات</h1><p>المعاينة المجانية تُظهر الاسم والخطر فقط. لا تعرض سعرًا أو توصية إصلاح غير مدفوعة.</p></div><button className="button button-outline" onClick={() => openDiagnosis('describe')}>تشخيص جديد <RefreshCw size={16} /></button></div>
      {report.result?.safetyNotice ? <div className="safety-banner safety-danger"><div className="safety-banner-icon"><TriangleAlert /></div><div><strong>تنبيه سلامة مهم</strong><p>{report.result.safetyNotice}</p></div></div> : warning && <div className={`safety-banner safety-${tone}`}><div className="safety-banner-icon"><TriangleAlert /></div><div><strong>{warning.label} · انتبه</strong><p>{warning.text}</p></div></div>}
      <div className="report-layout"><section className="report-main">
        {report.result?.mediaSummary && <article className="panel fault-report-card"><h2>ملاحظات من الوسائط المرفقة</h2><p>{report.result.mediaSummary}</p></article>}
        <div className="locked-note"><LockKeyhole size={17} /> تفاصيل العطل والأسعار الموثقة ونصيحة التفاوض تظهر في التقرير المدفوع بعد اعتماد التحويل.</div>
        {matches.length ? matches.map((fault, index) => <article key={fault.id} className="panel fault-report-card"><div className="fault-report-head"><span className="rank-number">{String(index + 1).padStart(2, '0')}</span><div><Pill tone={fault.danger_level === 'stop' ? 'red' : 'amber'}>{fault.danger_level === 'stop' ? 'توقف بأمان' : 'احتمال مبدئي'}</Pill><h2>{fault.sound_name_ar}</h2><small>{fault.categoryLabel} · {fault.tech}</small></div></div></article>) : <div className="panel no-match"><CircleHelp /><h2>لم نجد تطابقًا مباشرًا</h2><p>لا يعني ذلك أن السيارة سليمة؛ اطلب فحصًا عمليًا. لن نخترع تشخيصًا أو سعرًا.</p></div>}
      </section><aside className="report-aside"><div className="panel report-summary"><span className="summary-icon"><FileText /></span><h3>ملخص إدخالك</h3><p>{report.description || 'اخترت لمبة تحذير.'}</p><div className="summary-row"><span>النظام</span><strong>{categories.find(([id]) => id === report.category)?.[1] || 'عام'}</strong></div></div><div className="safety-footnote"><ShieldAlert size={18} /><p>{report.result?.disclaimer}</p></div><div className="panel report-summary"><span className="eyebrow">التقرير الكامل</span><h3>سعر موثّق ونصيحة تفاوض</h3><p>بعد شراء تقرير أو اشتراك ورفع الإيصال، لن تُفتح التقارير المدفوعة إلا عند اعتماد المالك للتحويل.</p><button className="button button-primary button-wide" onClick={() => navigate('/payments')}>عرض الباقات والدفع <ArrowLeft size={17} /></button></div></aside></div>
      <Footer />
    </main>;
    return <main className="container page-shell">
      <div className="page-title-row"><div><span className="eyebrow">تقرير مبدئي · {new Date(report.createdAt || report.result?.createdAt).toLocaleDateString('ar-DZ')}</span><h1>هذه أبرز الاحتمالات</h1><p>نقطة بداية للفحص، وليست حكمًا نهائيًا على السيارة.</p></div><button className="button button-outline" onClick={() => openDiagnosis('describe')}>تشخيص جديد <RefreshCw size={16} /></button></div>
      {report.result?.safetyNotice ? <div className="safety-banner safety-danger"><div className="safety-banner-icon"><TriangleAlert /></div><div><strong>تنبيه سلامة مهم</strong><p>{report.result.safetyNotice}</p></div></div> : warning && <div className={`safety-banner safety-${tone}`}><div className="safety-banner-icon"><TriangleAlert /></div><div><strong>{warning.label} · انتبه</strong><p>{warning.text}</p></div></div>}
      <div className="report-layout"><section className="report-main">
        {report.result?.mediaSummary && <article className="panel fault-report-card"><h2>ملاحظات من الوسائط المرفقة</h2><p>{report.result.mediaSummary}</p>{report.result.transcript && <details><summary>عرض النص المفرغ من التسجيل</summary><p>{report.result.transcript}</p></details>}</article>}
        {matches.length ? matches.map((fault, index) => <article key={fault.id} className="panel fault-report-card"><div className="fault-report-head"><span className="rank-number">{String(index + 1).padStart(2, '0')}</span><div><Pill tone={fault.danger_level === 'stop' ? 'red' : 'amber'}>{fault.danger_level === 'stop' ? 'فحص عاجل' : 'احتمال مبدئي'}</Pill><h2>{fault.sound_name_ar}</h2><small>{fault.categoryLabel} · {fault.tech}</small></div></div><p className="fault-description">{fault.likely_fault}</p><div className="price-section"><div className="price-heading"><strong>مرجع السعر الجزائري</strong><span>سعر القطعة فقط ما لم يذكر المصدر خلاف ذلك</span></div><PriceReferences prices={fault.prices} /><p className="price-note">{fault.priceNote}</p></div><div className="mechanic-script"><span><Wrench size={16} /> قل للميكانيكي</span><p>«{fault.mechanic_script}»</p></div></article>) : <div className="panel no-match"><CircleHelp /><h2>لم نجد تطابقًا مباشرًا</h2><p>لا يعني ذلك أن السيارة سليمة؛ سجّل الأعراض كما هي واطلب فحصًا عمليًا. لن نخترع تشخيصًا أو سعرًا.</p></div>}
      </section><aside className="report-aside"><div className="panel report-summary"><span className="summary-icon"><FileText /></span><h3>ملخص إدخالك</h3><p>{report.description || 'اخترت لمبة تحذير.'}</p><div className="summary-row"><span>النظام</span><strong>{categories.find(([id]) => id === report.category)?.[1] || 'عام'}</strong></div><div className="summary-row"><span>المصدر</span><strong>مرجع أعراض أولي</strong></div></div><div className="safety-footnote"><ShieldAlert size={18} /><p>{report.result?.disclaimer}</p></div><button className="button button-primary button-wide" onClick={() => navigate('/library')}>استعرض كل الأعطال <ArrowLeft size={17} /></button></aside></div>
      <Footer />
    </main>;
  }

  function LibraryPage() {
    const filtered = faults.filter((fault) => (libraryFilter === 'all' || fault.category === libraryFilter) && `${fault.sound_name_ar} ${fault.tech}`.toLowerCase().includes(libraryQuery.toLowerCase()));
    return <main className="container page-shell"><div className="page-title-row"><div><span className="eyebrow">مرجع الأعطال</span><h1>14 عرضًا شائعًا</h1><p>استخدم المصطلح الفرنسي بين القوسين في حديثك مع الورشة. هذه احتمالات أولية فقط.</p></div><button className="button button-primary" onClick={() => openDiagnosis('describe')}>ابدأ التشخيص <ArrowLeft size={17} /></button></div>
      <div className="library-tools"><input value={libraryQuery} onChange={(e) => setLibraryQuery(e.target.value)} placeholder="ابحث عن العرض أو المصطلح…" aria-label="ابحث في الأعطال" /><div className="category-list">{categories.map(([id, label]) => <button key={id} className={`category-chip${libraryFilter === id ? ' category-selected' : ''}`} onClick={() => setLibraryFilter(id)}>{label}</button>)}</div></div>
      <div className="locked-note"><LockKeyhole size={17} /> تعرض المكتبة أسماء الأعراض والمصطلحات فقط. الاحتمالات التفصيلية ومراجع الأسعار ونصيحة الورشة تبقى في التقرير المدفوع.</div>
      <div className="fault-library">{filtered.map((fault) => <article className="panel library-card" key={fault.id}><div className="library-card-top"><Pill tone={fault.danger_level === 'stop' ? 'red' : 'amber'}>{fault.categoryLabel}</Pill><span className="tech-term">{fault.tech}</span></div><h2>{fault.sound_name_ar}</h2>{fault.danger_level === 'stop' && <p className="safety-inline safety-stop"><TriangleAlert size={16} /> خطر محتمل: توقف في مكان آمن واطلب المساعدة إذا ظهرت هذه العلامة.</p>}<button className="text-button" onClick={() => { setDraft({ mode: 'describe', category: fault.category, description: fault.sound_name_ar, warningId: '' }); navigate('/diagnose'); }}>طابق هذا العرض <ArrowLeft size={14} /></button></article>)}</div>
      {!filtered.length && <div className="no-results">لا توجد نتائج مطابقة لعبارة البحث.</div>}
      <Footer />
    </main>;
  }

  function PaymentPage() {
    const plans = paymentInstructions?.plans || [
      { id: 'single', label: 'تقرير واحد', amountDzd: 500, durationDays: null },
      { id: 'monthly', label: 'اشتراك شهري', amountDzd: 2500, durationDays: 30 },
      { id: 'annual', label: 'اشتراك سنوي', amountDzd: 5000, durationDays: 365 }
    ];
    const currentPlan = plans.find((item) => item.id === paymentPlan) || plans[0];
    return <main className="container page-shell"><div className="page-title-row"><div><span className="eyebrow">الدفع ومراجعة المالك</span><h1>سعر واضح. وفتح يدوي.</h1><p>اختر الباقة ثم حوّل عبر BaridiMob وأرفق صورة الإيصال. يبقى طلبك معلقًا إلى أن يراجعه المالك.</p></div><Pill tone="teal">لا دفع آلي</Pill></div>
      {!session && <div className="setup-alert"><LockKeyhole size={18} /><span>سجّل الدخول أولًا لعرض تعليمات التحويل ورفع الإيصال.</span><button className="text-button" onClick={() => navigate('/login')}>تسجيل الدخول</button></div>}
      <div className="plans-grid">{plans.map((plan) => <button type="button" key={plan.id} className={`plan-card${paymentPlan === plan.id ? ' plan-selected' : ''}${plan.id === 'annual' ? ' plan-featured' : ''}`} onClick={() => setPaymentPlan(plan.id)}><span className="plan-radio">{paymentPlan === plan.id && <Check size={13} />}</span>{plan.id === 'annual' && <span className="plan-badge">أفضل قيمة</span>}<span className="plan-name">{plan.label}</span><strong>{formatMoney(plan.amountDzd)}</strong><small>{plan.id === 'single' ? 'تقرير تشخيص واحد بعد الاعتماد' : `تقارير غير محدودة لمدة ${plan.durationDays} يومًا بعد الاعتماد`}</small></button>)}</div>
      {session && <div className="payment-grid"><section className="panel payment-steps"><span className="step-label"><span>1</span> حوّل المبلغ</span><div className="rip-card"><div><small>BaridiMob · {currentPlan?.label}</small><strong>{paymentInstructions?.rip || 'تعليمات التحويل غير مُعدّة'}</strong><span>المبلغ: {formatMoney(currentPlan?.amountDzd || 0)}</span></div><button className="copy-button" onClick={copyRip} disabled={!paymentInstructions?.rip}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'نُسخ' : 'نسخ الرقم'}</button></div><div className="payment-safety"><LockKeyhole size={17} /><span>رقم التحويل يظهر للمستخدم المسجل في هذه الخطوة فقط. لا تحفظ الصورة في مكان عام.</span></div>
        <form className="form-stack receipt-form" onSubmit={submitPayment}><span className="step-label"><span>2</span> أرسل إثبات التحويل</span><label htmlFor="transferRef">مرجع التحويل أو رقم العملية</label><input id="transferRef" required minLength={3} maxLength={120} value={transferReference} onChange={(e) => setTransferReference(e.target.value)} placeholder="اكتب المرجع كما يظهر في التطبيق" /><label className="upload-label" htmlFor="receipt"><Upload size={18} /><strong>{receiptFile ? receiptFile.name : 'ارفع صورة الإيصال'}</strong><small>JPG أو PNG أو WebP · حتى 5 ميغابايت</small><input ref={receiptInputRef} id="receipt" type="file" accept="image/jpeg,image/png,image/webp" required onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} /></label><label className="checkbox-row"><input type="checkbox" checked={confirmReceipt} onChange={(e) => setConfirmReceipt(e.target.checked)} /><span>أؤكد أن الإيصال يخص هذا التحويل. أعلم أن التقرير لن يُفتح قبل المراجعة.</span></label><button className="button button-primary button-wide" disabled={busy || !receiptFile || !confirmReceipt || !paymentInstructions?.rip}>{busy ? 'جارٍ إرسال الطلب…' : 'أرسل للمراجعة'} <ArrowLeft size={17} /></button></form>
        {paymentNotice && <div className="payment-notice"><Clock3 size={17} /> {paymentNotice}</div>}
        <p className="field-help">الإيصال يُحفظ بتخزين خاص، ويمكن للمالك مراجعته من لوحة محمية. إرسال نسخة تلقائيًا إلى WhatsApp يتطلب إعداد حساب WhatsApp Business API وقالب صورة معتمد؛ لا نعد بالإرسال ما لم يكن مفعّلًا.</p>
      </section><aside className="panel review-explainer"><span className="aside-icon"><ShieldCheck /></span><h3>كيف تُفتح الخدمة؟</h3><ol><li><span>1</span> ترفع صورة إيصال التحويل.</li><li><span>2</span> يبقى الطلب «قيد المراجعة».</li><li><span>3</span> يطابق المالك التحويل يدويًا.</li><li><span>4</span> بعد الاعتماد فقط يضاف التقرير أو الاشتراك.</li></ol><div className="pending-lock"><LockKeyhole size={17} /> لا يستطيع النظام اعتماد التحويل تلقائيًا.</div></aside></div>}
      {session && <><div className="section-heading compact-heading"><div><span className="eyebrow">سجل الحساب</span><h2>طلبات الدفع</h2></div><button className="text-button" onClick={() => { refreshAccount(); loadPaymentInstructions(); }}><RefreshCw size={15} /> تحديث</button></div><PaymentStatusList rows={paymentList} /></>}
      <Footer />
    </main>;
  }

  function PaymentStatusList({ rows = [] }) {
    if (!rows.length) return <div className="empty-list"><Inbox size={20} /><span>لا توجد طلبات دفع بعد.</span></div>;
    const labels = { pending: 'قيد المراجعة', approved: 'معتمد', rejected: 'مرفوض' };
    return <div className="payment-status-list">{rows.map((item) => <div className="payment-status-row" key={item.payment_id}><span className={`status-dot status-${item.status}`} /><span className="payment-status-name">{item.plan_id === 'single' ? 'تقرير واحد' : item.plan_id === 'monthly' ? 'اشتراك شهري' : 'اشتراك سنوي'}</span><strong>{formatMoney(item.amount_dzd)}</strong><Pill tone={item.status === 'approved' ? 'teal' : item.status === 'rejected' ? 'red' : 'amber'}>{labels[item.status] || item.status}</Pill><small>{new Date(item.created_at).toLocaleDateString('ar-DZ')}</small></div>)}</div>;
  }

  function AdminPage() {
    if (!session) return <main className="container page-shell narrow-shell"><div className="panel login-panel"><span className="aside-icon"><LockKeyhole /></span><h1>لوحة المالك</h1><p>سجّل الدخول بالبريد المعتمد للمالك لمراجعة الإيصالات.</p><button className="button button-primary" onClick={() => navigate('/login')}>تسجيل الدخول <ArrowLeft size={17} /></button></div></main>;
    const pending = adminPayments.filter((item) => item.status === 'pending');
    return <main className="container page-shell"><div className="page-title-row"><div><span className="eyebrow">منطقة خاصة · للمالك فقط</span><h1>مراجعة طلبات الدفع</h1><p>لا يُفتح أي تقرير حتى تعتمد الطلب من هنا.</p></div><button className="button button-outline" onClick={loadAdminPayments}><RefreshCw size={16} /> تحديث القائمة</button></div>
      {adminError && <div className="setup-alert"><ShieldAlert size={18} /><span>{adminError}</span></div>}
      {!adminError && <><div className="dashboard-summary"><div><small>قيد المراجعة</small><strong>{pending.length}</strong></div><div><small>طلبات أخرى</small><strong>{adminPayments.length - pending.length}</strong></div><div><small>الإشعار عبر WhatsApp</small><strong>{setup?.whatsappConfigured ? 'مهيأ' : 'غير مهيأ'}</strong></div></div>
      {!pending.length ? <div className="empty-list admin-empty"><Inbox size={23} /><strong>لا توجد طلبات معلقة</strong><span>ستظهر هنا صور الإيصالات الجديدة بعد رفعها.</span></div> : <div className="admin-list">{pending.map((item) => <article className="panel admin-payment-card" key={item.payment_id}><div className="admin-payment-head"><div><Pill tone="amber">قيد المراجعة</Pill><h2>{item.plan_id === 'single' ? 'تقرير واحد' : item.plan_id === 'monthly' ? 'اشتراك شهري' : 'اشتراك سنوي'}</h2></div><strong>{formatMoney(item.amount_dzd)}</strong></div><div className="admin-payment-meta"><span>المستخدم: {item.user_name || '—'} · {item.user_email || '—'}</span><span>مرجع التحويل: {item.transfer_reference}</span><span>تاريخ الطلب: {new Date(item.created_at).toLocaleString('ar-DZ')}</span><span>إشعار واتساب: {item.notification_status === 'sent' ? 'أُرسل' : item.notification_status === 'not_configured' ? 'غير مُعد — راجع الإيصال من هنا' : item.notification_status}</span></div><a className="button button-outline receipt-view" href={`/api/admin/payments/${encodeURIComponent(item.payment_id)}/receipt`} target="_blank" rel="noreferrer"><ImageIcon size={17} /> فتح صورة الإيصال الخاصة <ArrowUpLeft size={15} /></a><div className="admin-actions"><button className="button button-primary" disabled={busy} onClick={() => reviewPayment(item.payment_id, 'approve')}><Check size={17} /> اعتماد وفتح الاستحقاق</button><button className="button button-danger-outline" disabled={busy} onClick={() => reviewPayment(item.payment_id, 'reject')}><XCircle size={17} /> رفض الطلب</button></div></article>)}</div>}</>}
      <Footer />
    </main>;
  }

  function Content() {
    if (page === 'login') return LoginPage();
    if (page === 'diagnose') return DiagnosePage();
    if (page === 'library') return LibraryPage();
    if (page === 'payments') return PaymentPage();
    if (page === 'admin') return AdminPage();
    if (page === 'report') return DiagnosisReport();
    if (page === 'home') return session ? AccountHome() : LandingPage();
    return LandingPage();
  }

  return <div className="app-shell" dir="rtl"><Header />{Content()}{toast && page !== 'login' && page !== 'diagnose' && <div className="toast" role="status"><CheckCircle2 size={17} />{toast}<button onClick={() => setToast('')} aria-label="إغلاق"><X size={15} /></button></div>}<div className="mobile-bottom-bar"><button onClick={() => navigate('/')} className={page === 'landing' ? 'bottom-active' : ''}><Gauge size={18} /><span>الرئيسية</span></button><button onClick={() => openDiagnosis('describe')}><Activity size={18} /><span>تشخيص</span></button><button onClick={() => navigate('/library')} className={page === 'library' ? 'bottom-active' : ''}><FileText size={18} /><span>الأعطال</span></button><button onClick={() => navigate(session ? '/payments' : '/login')}><Wallet size={18} /><span>الدفع</span></button></div></div>;
}

export default App;

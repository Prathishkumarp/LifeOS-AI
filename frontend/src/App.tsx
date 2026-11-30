import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronRight, CircleHelp, Command, CreditCard, FileText, Flag, LayoutDashboard, LogOut,
  Menu, Moon, MoreHorizontal, Plus, Search, Send, Settings, ShieldCheck, Sparkles, Sun,
  Target, TrendingUp, Wallet, X, Zap, Trash2, ListTodo, StickyNote
} from 'lucide-react'
import { api, supabase, supabaseReady } from './lib'

type Task = { id: number; title: string; description: string; priority: string; due_date: string | null; completed: boolean }
type Expense = { id: number; title: string; amount: number; kind: string; category: string; happened_on: string }
type Note = { id: number; title: string; content: string; created_at: string }
type Goal = { id: number; title: string; target: number; current: number; due_date: string | null }
type User = { id: string; email?: string }
type Tab = 'Overview' | 'Tasks' | 'Finance' | 'Notes' | 'Goals' | 'AI Assistant' | 'Settings'

const nav = [
  { label: 'Overview', icon: LayoutDashboard }, { label: 'Tasks', icon: ListTodo },
  { label: 'Finance', icon: Wallet }, { label: 'Notes', icon: StickyNote },
  { label: 'Goals', icon: Target }, { label: 'AI Assistant', icon: Sparkles }
] as const
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
const today = new Date().toISOString().slice(0, 10)

export default function App() {
  const [session, setSession] = useState<any>(null)
  const [tab, setTab] = useState<Tab>('Overview')
  const [dark, setDark] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [modal, setModal] = useState('')
  const [chat, setChat] = useState<{role: string; content: string}[]>([])
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, value) => setSession(value))
    return () => listener.subscription.unsubscribe()
  }, [])

  const token = session?.access_token
  const user = session?.user as User | undefined

  async function loadData() {
    if (!token) return
    setLoading(true); setError('')
    try {
      const [t, e, n, g] = await Promise.all([
        api<Task[]>('/api/tasks', token), api<Expense[]>('/api/expenses', token),
        api<Note[]>('/api/notes', token), api<Goal[]>('/api/goals', token)
      ])
      setTasks(t); setExpenses(e); setNotes(n); setGoals(g)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load your data.') }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [token])

  const completed = tasks.filter(t => t.completed).length
  const pending = tasks.length - completed
  const spent = expenses.filter(e => e.kind === 'expense').reduce((s, e) => s + e.amount, 0)
  const income = expenses.filter(e => e.kind === 'income').reduce((s, e) => s + e.amount, 0)
  const chartData = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return labels.map((day, i) => ({ day, activity: [22, 38, 31, 55, 43, 68, 52][i] }))
  }, [])

  async function createItem(kind: string, data: any) {
    if (!token) return
    const paths: Record<string, string> = { task: '/api/tasks', expense: '/api/expenses', note: '/api/notes', goal: '/api/goals' }
    try { await api(paths[kind], token, { method: 'POST', body: JSON.stringify(data) }); setModal(''); await loadData() }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save item.') }
  }
  async function removeItem(kind: string, id: number) {
    if (!token) return
    try { await api(`/api/${kind}/${id}`, token, { method: 'DELETE' }); await loadData() }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not delete item.') }
  }
  async function toggleTask(task: Task) {
    if (!token) return
    try { await api(`/api/tasks/${task.id}`, token, { method: 'PATCH', body: JSON.stringify({ completed: !task.completed }) }); await loadData() }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update task.') }
  }
  async function sendPrompt() {
    if (!prompt.trim() || !token) return
    const message = prompt.trim(); setPrompt(''); setChat(c => [...c, { role: 'user', content: message }]); setBusy(true)
    try {
      const result = await api<{ reply: string }>('/api/ai/chat', token, { method: 'POST', body: JSON.stringify({ message }) })
      setChat(c => [...c, { role: 'assistant', content: result.reply }])
    } catch (e) { setChat(c => [...c, { role: 'assistant', content: e instanceof Error ? e.message : 'AI service unavailable. Configure the backend LLM_API_KEY.' }]) }
    finally { setBusy(false) }
  }

  if (!supabaseReady) return <SetupScreen />
  if (!session) return <AuthScreen />
  const initials = (user?.email || 'U').slice(0, 1).toUpperCase()

  return <div className={dark ? 'app-shell dark' : 'app-shell'}>
    <aside className={`sidebar ${mobileNav ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Command size={20}/></div><span>lifeos<span className="brand-ai">.ai</span></span><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(item => <button key={item.label} className={`nav-item ${tab === item.label ? 'active' : ''}`} onClick={() => { setTab(item.label); setMobileNav(false) }}><item.icon size={18}/><span>{item.label}</span>{item.label === 'AI Assistant' && <span className="nav-new">NEW</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><strong>Unlock your potential</strong><p>Get more from your everyday with LifeOS Pro.</p><button onClick={() => setTab('Settings')}>Explore Pro <ChevronRight size={14}/></button></div>
        <button className="nav-item" onClick={() => setTab('Settings')}><Settings size={18}/>Settings</button>
        <div className="profile-row"><div className="avatar">{initials}</div><div className="profile-info"><strong>{user?.email?.split('@')[0] || 'My account'}</strong><span>Free plan</span></div><button className="icon-btn" title="Sign out" onClick={() => supabase?.auth.signOut()}><LogOut size={17}/></button></div>
      </div>
    </aside>
    {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="icon-btn menu-toggle" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/> <strong>{tab}</strong></div></div><div className="top-actions"><div className="search-box"><Search size={16}/><input placeholder="Search anything..." onKeyDown={e => { if (e.key === 'Enter') setTab('AI Assistant') }}/><kbd>⌘ K</kbd></div><button className="icon-btn" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><button className="icon-btn notification"><Bell size={18}/><i/></button><div className="avatar small">{initials}</div></div></header>
      <div className="page-content">
        {error && <div className="error-banner">{error}<button onClick={() => setError('')}><X size={15}/></button></div>}
        {loading && <div className="loading-line">Syncing your workspace…</div>}
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .18 }}>
            {tab === 'Overview' && <Overview tasks={tasks} expenses={expenses} goals={goals} notes={notes} completed={completed} pending={pending} spent={spent} income={income} chartData={chartData} setTab={setTab} setModal={setModal}/>}
            {tab === 'Tasks' && <TasksView tasks={tasks} toggleTask={toggleTask} removeItem={removeItem} setModal={setModal}/>}
            {tab === 'Finance' && <FinanceView expenses={expenses} spent={spent} income={income} removeItem={removeItem} setModal={setModal}/>}
            {tab === 'Notes' && <NotesView notes={notes} removeItem={removeItem} setModal={setModal}/>}
            {tab === 'Goals' && <GoalsView goals={goals} removeItem={removeItem} setModal={setModal}/>}
            {tab === 'AI Assistant' && <AIView chat={chat} prompt={prompt} setPrompt={setPrompt} sendPrompt={sendPrompt} busy={busy}/>}
            {tab === 'Settings' && <SettingsView email={user?.email || ''} dark={dark} setDark={setDark}/>}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
    <div className="mobile-tabs">{nav.slice(0,5).map(item => <button key={item.label} className={tab === item.label ? 'selected' : ''} onClick={() => setTab(item.label)}><item.icon size={19}/><span>{item.label === 'Overview' ? 'Home' : item.label}</span></button>)}</div>
    {modal && <ItemModal kind={modal} close={() => setModal('')} save={createItem}/>}
  </div>
}

function SetupScreen() {
  return <div className="auth-page"><div className="auth-card"><div className="brand centered"><div className="brand-mark"><Command size={20}/></div><span>lifeos<span className="brand-ai">.ai</span></span></div><div className="auth-icon"><Settings size={25}/></div><h1>One quick setup step</h1><p>Add your Supabase project credentials to the frontend environment file to enable secure sign-in.</p><pre>VITE_SUPABASE_URL=...{"\n"}VITE_SUPABASE_ANON_KEY=...</pre><p className="muted">See the README for the complete setup instructions.</p></div></div>
}
function AuthScreen() {
  const [mode, setMode] = useState<'signin'|'signup'>('signin')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('')
  async function submit(e: React.FormEvent) { e.preventDefault(); if (!supabase) return; setBusy(true); setMessage(''); const result = mode === 'signin' ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password }); setMessage(result.error?.message || (mode === 'signup' ? 'Account created. Check your email if confirmation is enabled.' : 'Welcome back!')); setBusy(false) }
  return <div className="auth-page"><div className="auth-card"><div className="brand centered"><div className="brand-mark"><Command size={20}/></div><span>lifeos<span className="brand-ai">.ai</span></span></div><div className="auth-orb"><Sparkles size={26}/></div><p className="eyebrow">YOUR EVERYDAY, ELEVATED</p><h1>{mode === 'signin' ? 'Welcome back.' : 'Create your space.'}</h1><p className="auth-sub">A little more clarity. A lot more possibility.</p><form onSubmit={submit}><label>Email address</label><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/><label>Password</label><input type="password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters"/><button className="primary-btn full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}<ChevronRight size={17}/></button></form>{message && <p className="form-message">{message}</p>}<p className="switch-auth">{mode === 'signin' ? "New to LifeOS?" : 'Already have an account?'} <button onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage('') }}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></p><div className="secure-note"><ShieldCheck size={14}/> Your personal workspace is private and secure.</div></div></div>
}

function PageTitle({eyebrow, title, subtitle, action}: any) { return <div className="page-title"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="subtitle">{subtitle}</p></div>{action}</div> }
function StatCard({label, value, change, icon: Icon, tone, foot}: any) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={19}/></div></div><div className="stat-value">{value}</div><div className="stat-foot">{change && <span className="positive"><ArrowUpRight size={14}/>{change}</span>}{foot}</div></div> }
function Overview({tasks, expenses, goals, notes, completed, pending, spent, income, chartData, setTab, setModal}: any) {
  const recent = tasks.slice(0,4)
  return <><PageTitle eyebrow="MONDAY, YOUR WAY" title="Good day 👋" subtitle="Here's your life at a glance. Let's make today count." action={<button className="primary-btn" onClick={() => setModal('task')}><Plus size={17}/> New task</button>}/>
    <div className="welcome-banner"><div className="welcome-copy"><div className="welcome-chip"><Sparkles size={13}/> YOUR PERSONAL SPACE</div><h2>Make room for what<br/><span>matters most.</span></h2><p>Small steps today. Meaningful progress tomorrow.</p><button onClick={() => setTab('AI Assistant')}>Plan my day <ChevronRight size={15}/></button></div><div className="banner-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-core"><Sparkles size={34}/></div><div className="floating-card float-a"><CheckCircle2 size={15}/> One step at a time</div><div className="floating-card float-b"><TrendingUp size={15}/> You're on track</div></div></div>
    <div className="section-heading"><div><h2>Your overview</h2><p>A snapshot of your progress</p></div><button className="text-btn" onClick={() => setTab('Tasks')}>View activity <ChevronRight size={15}/></button></div>
    <div className="stats-grid"><StatCard label="Open tasks" value={pending} change={completed ? `${completed} completed` : ''} foot="Keep your momentum" icon={ListTodo} tone="violet"/><StatCard label="Total income" value={money(income)} foot="Recorded so far" icon={ArrowUpRight} tone="mint"/><StatCard label="Total expenses" value={money(spent)} foot="Recorded so far" icon={Wallet} tone="coral"/><StatCard label="Active goals" value={goals.length} foot={`${notes.length} notes saved`} icon={Target} tone="blue"/></div>
    <div className="dashboard-grid"><div className="panel activity-panel"><div className="panel-head"><div><h3>Activity overview</h3><p>Your weekly rhythm</p></div><span className="period-pill">This week</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8067f5" stopOpacity={.25}/><stop offset="95%" stopColor="#8067f5" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eceaf4"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'#9994aa',fontSize:11}}/><YAxis hide/><Tooltip/><Area type="monotone" dataKey="activity" stroke="#8067f5" strokeWidth={3} fill="url(#activityFill)"/></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i/> Activity score</span><span className="muted">Illustrative weekly rhythm</span></div></div>
    <div className="panel tasks-panel"><div className="panel-head"><div><h3>Today's focus</h3><p>{pending} things on your list</p></div><button className="icon-btn" onClick={() => setTab('Tasks')}><MoreHorizontal size={19}/></button></div>{recent.length ? recent.map((t:Task) => <div className="focus-task" key={t.id}><button className={`task-check ${t.completed?'checked':''}`} onClick={() => setTab('Tasks')}>{t.completed && <Check size={13}/>}</button><div><strong className={t.completed?'strike':''}>{t.title}</strong><span>{t.priority} priority</span></div><ChevronRight size={15}/></div>) : <EmptyState icon={CheckCircle2} text="Your task list is clear. Add a task to get started."/>}<button className="add-inline" onClick={() => setModal('task')}><Plus size={15}/> Add a task</button></div></div>
    <div className="bottom-insights"><div className="insight-card purple-insight"><div className="insight-icon"><Sparkles size={18}/></div><div><strong>Your AI companion is ready</strong><p>Get help planning, prioritizing and making sense of your day.</p></div><button onClick={() => setTab('AI Assistant')}>Talk to AI <ChevronRight size={15}/></button></div><div className="insight-card green-insight"><div className="insight-icon"><Flag size={18}/></div><div><strong>Keep your goals in sight</strong><p>{goals.length ? `${goals.length} goals are waiting for your next small step.` : 'Create your first goal and turn an idea into progress.'}</p></div><button onClick={() => setTab('Goals')}>View goals <ChevronRight size={15}/></button></div></div>
  </>
}
function EmptyState({icon: Icon, text}: any) { return <div className="empty-state"><Icon size={22}/><p>{text}</p></div> }
function TasksView({tasks, toggleTask, removeItem, setModal}: any) { return <><PageTitle eyebrow="STAY IN MOTION" title="Your tasks" subtitle="Turn your to-dos into done." action={<button className="primary-btn" onClick={() => setModal('task')}><Plus size={17}/> Add task</button>}/><div className="panel list-panel">{tasks.length ? tasks.map((t:Task) => <div className="list-row" key={t.id}><button className={`task-check ${t.completed?'checked':''}`} onClick={() => toggleTask(t)}>{t.completed && <Check size={13}/>}</button><div className="row-main"><strong className={t.completed?'strike':''}>{t.title}</strong><span>{t.description || 'No description'} · {t.due_date || 'No due date'}</span></div><span className={`priority ${t.priority}`}>{t.priority}</span><button className="icon-btn danger" onClick={() => removeItem('tasks',t.id)}><Trash2 size={16}/></button></div>) : <EmptyState icon={ListTodo} text="No tasks yet. Add your first task and get moving."/>}</div></> }
function FinanceView({expenses, spent, income, removeItem, setModal}: any) { return <><PageTitle eyebrow="MONEY, WITH CLARITY" title="Your finances" subtitle="Understand your money, one entry at a time." action={<button className="primary-btn" onClick={() => setModal('expense')}><Plus size={17}/> Add transaction</button>}/><div className="stats-grid finance-stats"><StatCard label="Income" value={money(income)} foot="All recorded income" icon={ArrowUpRight} tone="mint"/><StatCard label="Expenses" value={money(spent)} foot="All recorded expenses" icon={ArrowDownRight} tone="coral"/><StatCard label="Net balance" value={money(income-spent)} foot="Income minus expenses" icon={CreditCard} tone="violet"/></div><div className="panel list-panel"><div className="panel-head"><div><h3>Transactions</h3><p>Your latest money activity</p></div></div>{expenses.length ? expenses.map((e:Expense) => <div className="list-row" key={e.id}><div className={`transaction-icon ${e.kind}`}><Wallet size={17}/></div><div className="row-main"><strong>{e.title}</strong><span>{e.category} · {e.happened_on}</span></div><strong className={e.kind==='income'?'income-text':'expense-text'}>{e.kind==='income'?'+':'−'}{money(e.amount)}</strong><button className="icon-btn danger" onClick={() => removeItem('expenses',e.id)}><Trash2 size={16}/></button></div>) : <EmptyState icon={Wallet} text="No transactions yet. Add income or an expense to begin."/>}</div></> }
function NotesView({notes, removeItem, setModal}: any) { return <><PageTitle eyebrow="THOUGHTS, CAPTURED" title="Your notes" subtitle="Keep the ideas worth coming back to." action={<button className="primary-btn" onClick={() => setModal('note')}><Plus size={17}/> New note</button>}/><div className="notes-grid">{notes.map((n:Note,i:number) => <div className={`note-card note-${i%4}`} key={n.id}><div className="note-card-top"><FileText size={18}/><button className="icon-btn danger" onClick={() => removeItem('notes',n.id)}><Trash2 size={15}/></button></div><h3>{n.title}</h3><p>{n.content}</p><span>{new Date(n.created_at).toLocaleDateString()}</span></div>)}{!notes.length && <div className="panel"><EmptyState icon={StickyNote} text="Your ideas deserve a home. Create your first note."/></div>}</div></> }
function GoalsView({goals, removeItem, setModal}: any) { return <><PageTitle eyebrow="AIM WITH INTENTION" title="Your goals" subtitle="Big things happen one milestone at a time." action={<button className="primary-btn" onClick={() => setModal('goal')}><Plus size={17}/> New goal</button>}/><div className="goals-grid">{goals.map((g:Goal) => <div className="panel goal-card" key={g.id}><div className="goal-card-head"><div className="goal-icon"><Target size={20}/></div><button className="icon-btn danger" onClick={() => removeItem('goals',g.id)}><Trash2 size={16}/></button></div><h3>{g.title}</h3><div className="goal-numbers"><strong>{g.current}</strong><span>of {g.target} completed</span></div><div className="progress-track"><div style={{width:`${Math.min(100,g.current/g.target*100)}%`}}/></div><span className="goal-date">{g.due_date ? `Target date · ${g.due_date}` : 'Keep showing up for yourself'}</span></div>)}{!goals.length && <div className="panel"><EmptyState icon={Flag} text="Give yourself something exciting to work towards."/></div>}</div></> }
function AIView({chat, prompt, setPrompt, sendPrompt, busy}: any) { const suggestions = ['Help me plan a balanced day','How can I build a better routine?','Give me a simple budgeting framework']; return <><PageTitle eyebrow="YOUR THINKING PARTNER" title="AI companion" subtitle="A thoughtful assistant for the things that matter to you."/><div className="ai-layout"><div className="ai-intro"><div className="ai-orb"><Sparkles size={28}/></div><h2>A little clarity<br/>goes a long way.</h2><p>Ask for ideas, structure, explanations or a fresh perspective. Your AI companion is here to help.</p><div className="ai-capability"><CheckCircle2 size={16}/> Planning & productivity</div><div className="ai-capability"><CheckCircle2 size={16}/> Everyday explanations</div><div className="ai-capability"><CheckCircle2 size={16}/> Goal-setting support</div></div><div className="panel chat-panel"><div className="chat-head"><div className="chat-avatar"><Sparkles size={17}/></div><div><strong>LifeOS Assistant</strong><span><i/> Ready to help</span></div><span className="powered">AI POWERED</span></div><div className="chat-messages">{chat.length ? chat.map((m:any,i:number) => <div className={`chat-bubble ${m.role}`} key={i}>{m.content}</div>) : <div className="chat-welcome"><div className="mini-spark"><Sparkles size={19}/></div><h3>What can I help you with?</h3><p>Start with a question or choose an idea below.</p><div className="suggestions">{suggestions.map(s => <button key={s} onClick={() => setPrompt(s)}>{s}<ChevronRight size={14}/></button>)}</div></div>}</div><form className="chat-input" onSubmit={e => {e.preventDefault();sendPrompt()}}><input value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Ask me anything…"/><button disabled={busy || !prompt.trim()}><Send size={17}/></button></form><p className="chat-disclaimer">AI can make mistakes. Review important information independently.</p></div></div></> }
function SettingsView({email,dark,setDark}: any) { return <><PageTitle eyebrow="MAKE IT YOURS" title="Settings" subtitle="Your workspace, your preferences."/><div className="panel settings-panel"><div className="setting-row"><div className="setting-symbol"><ShieldCheck size={19}/></div><div><strong>Account security</strong><span>Signed in as {email}</span></div><span className="status-pill">Protected</span></div><div className="setting-row"><div className="setting-symbol"><Moon size={19}/></div><div><strong>Appearance</strong><span>Switch between light and dark themes</span></div><button className={`toggle ${dark?'on':''}`} onClick={() => setDark(!dark)}><i/></button></div><div className="setting-row"><div className="setting-symbol"><CreditCard size={19}/></div><div><strong>Current plan</strong><span>Free plan · Core personal workspace</span></div><span className="plan-pill">FREE</span></div><div className="setting-row"><div className="setting-symbol"><CircleHelp size={19}/></div><div><strong>Help & support</strong><span>Need a hand? Contact your product administrator.</span></div></div></div><div className="panel pro-panel"><div className="pro-badge"><Zap size={16}/> LIFEOS PRO</div><h2>More focus. More possibility.</h2><p>Advanced AI workflows, richer insights and more room for your goals.</p><span>Payments are not enabled in this starter build.</span></div></> }
function ItemModal({kind,close,save}: any) {
  const [title,setTitle] = useState(''); const [description,setDescription] = useState(''); const [priority,setPriority] = useState('medium'); const [date,setDate] = useState(''); const [amount,setAmount] = useState(''); const [type,setType] = useState('expense'); const [category,setCategory] = useState('General'); const [target,setTarget] = useState('10'); const [current,setCurrent] = useState('0')
  const config:Record<string,{title:string;label:string;button:string}> = {task:{title:'Create a task',label:'What needs doing?',button:'Add task'},expense:{title:'Add transaction',label:'Transaction name',button:'Save transaction'},note:{title:'Capture a thought',label:'Note title',button:'Save note'},goal:{title:'Set a new goal',label:'What are you working towards?',button:'Create goal'}}
  const c=config[kind]
  function submit(e:React.FormEvent) { e.preventDefault(); if(kind==='task') save('task',{title,description,priority,due_date:date||null}); if(kind==='expense') save('expense',{title,amount:Number(amount),kind:type,category,happened_on:date||today}); if(kind==='note') save('note',{title,content:description}); if(kind==='goal') save('goal',{title,target:Number(target),current:Number(current),due_date:date||null}) }
  return <div className="modal-backdrop" onMouseDown={close}><motion.div initial={{opacity:0,y:15,scale:.98}} animate={{opacity:1,y:0,scale:1}} className="modal-card" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">LIFEOS WORKSPACE</p><h2>{c.title}</h2></div><button className="icon-btn" onClick={close}><X size={19}/></button></div><form onSubmit={submit}><label>{c.label}</label><input autoFocus required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Give it a clear name…"/>{(kind==='task'||kind==='note') && <><label>{kind==='task'?'Description (optional)':'Your thoughts'}</label><textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} placeholder="Add a little context…"/></>}{kind==='task' && <div className="form-two"><div><label>Priority</label><select value={priority} onChange={e=>setPriority(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div><div><label>Due date</label><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></div></div>}{kind==='expense' && <><label>Amount (INR)</label><input type="number" min="0.01" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/><div className="form-two"><div><label>Type</label><select value={type} onChange={e=>setType(e.target.value)}><option value="expense">Expense</option><option value="income">Income</option></select></div><div><label>Category</label><select value={category} onChange={e=>setCategory(e.target.value)}>{['General','Food','Travel','Shopping','Bills','Education','Salary','Other'].map(x=><option>{x}</option>)}</select></div></div><label>Date</label><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></>}{kind==='goal' && <><div className="form-two"><div><label>Target milestones</label><input type="number" min="1" value={target} onChange={e=>setTarget(e.target.value)}/></div><div><label>Completed</label><input type="number" min="0" value={current} onChange={e=>setCurrent(e.target.value)}/></div></div><label>Target date (optional)</label><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></>}<div className="modal-actions"><button type="button" className="secondary-btn" onClick={close}>Cancel</button><button className="primary-btn">{c.button}<ChevronRight size={16}/></button></div></form></motion.div></div>
}

'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { LogOut, Trophy, Users, Copy, ExternalLink, RotateCcw, RotateCw, ArrowLeftRight, Eye, EyeOff, Play, Pause, Plus, Minus, Zap, Shield, Activity, MessageCircle } from 'lucide-react';

const SPORTS = [
  { id: 'kabaddi', name: 'Kabaddi', emoji: '🤼', gradient: 'from-orange-500 to-red-600' },
  { id: 'basketball', name: 'Basketball', emoji: '🏀', gradient: 'from-amber-500 to-orange-600' },
  { id: 'football', name: 'Football', emoji: '⚽', gradient: 'from-emerald-500 to-green-700' },
  { id: 'volleyball', name: 'Volleyball', emoji: '🏐', gradient: 'from-yellow-400 to-amber-600' },
  { id: 'cricket', name: 'Cricket', emoji: '🏏', gradient: 'from-sky-500 to-blue-700' },
];

function api(path, opts = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('tv_token') : null;
  return fetch(`/api${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  }).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Error');
    return data;
  });
}

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { token, user } = await api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      localStorage.setItem('tv_token', token);
      onLogin(user);
      toast.success(`Welcome, ${user.username}`);
    } catch (e) { toast.error(e.message); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950/40 to-slate-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.15),transparent_50%)]" />
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
      <Card className="w-full max-w-md glass border-blue-500/20 relative z-10">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center mb-3 glow-blue">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight text-glow">NIRBAAN TV</CardTitle>
          <CardDescription className="text-blue-300/80">Professional Live Scoreboard System</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label className="text-slate-300">Username</Label>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} className="bg-slate-900/60 border-slate-700 mt-1" />
            </div>
            <div>
              <Label className="text-slate-300">Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-slate-900/60 border-slate-700 mt-1" />
            </div>
            <Button disabled={loading} className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 h-11 text-base font-semibold">
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
            <p className="text-xs text-center text-slate-500 pt-2">Default admin: <span className="text-blue-400">admin / admin123</span></p>
          </form>
        </CardContent>
      </Card>

      {/* Floating WhatsApp support button — number stays hidden */}
      <a
        href="https://wa.me/919584129004?text=Hello%2C%20I%20need%20help%20with%20Nirbaan%20TV%20Scoreboard"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 group flex items-center gap-3 bg-gradient-to-br from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white rounded-full shadow-2xl shadow-emerald-900/50 transition-all hover:scale-105 active:scale-95"
        aria-label="Contact us on WhatsApp"
        title="Chat with us on WhatsApp"
      >
        <div className="relative flex items-center justify-center w-16 h-16">
          <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-40" />
          <svg viewBox="0 0 24 24" className="w-8 h-8 relative z-10" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </div>
        <div className="pr-5 pl-1 hidden sm:flex flex-col leading-tight">
          <span className="text-xs opacity-90">Need help?</span>
          <span className="text-sm font-bold">Chat on WhatsApp</span>
        </div>
      </a>
    </div>
  );
}

function Dashboard({ user, onSelectSport, onLogout, onOpenUsers }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center glow-blue"><Trophy className="w-5 h-5" /></div>
            <div>
              <div className="font-bold tracking-wide">NIRBAAN TV</div>
              <div className="text-xs text-slate-400">Scoreboard Manager</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="border-blue-500/40 text-blue-300">{user.role === 'super_admin' ? 'Super Admin' : 'Customer'}</Badge>
            <span className="text-sm text-slate-300">{user.username}</span>
            {user.role === 'super_admin' && (
              <Button variant="outline" size="sm" onClick={onOpenUsers}><Users className="w-4 h-4 mr-2" />Users</Button>
            )}
            <Button variant="ghost" size="sm" onClick={onLogout}><LogOut className="w-4 h-4 mr-2" />Logout</Button>
          </div>
        </div>
      </header>
      <main className="container py-10">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight">Choose Your Sport</h1>
          <p className="text-slate-400 mt-2">Select a sport to open its professional scoreboard controller.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SPORTS.map((s) => (
            <button key={s.id} onClick={() => onSelectSport(s)} className="group text-left">
              <Card className="glass border-slate-800 hover:border-blue-500/50 transition-all hover:-translate-y-1 hover:glow-blue duration-300 overflow-hidden">
                <div className={`h-32 bg-gradient-to-br ${s.gradient} flex items-center justify-center text-7xl`}>{s.emoji}</div>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xl font-bold">{s.name}</div>
                      <div className="text-xs text-slate-400 mt-1">Live Broadcast Ready</div>
                    </div>
                    <Activity className="w-5 h-5 text-blue-400 group-hover:scale-125 transition" />
                  </div>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}

function UsersDialog({ open, onClose, currentUser }) {
  const [users, setUsers] = useState([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [expiry, setExpiry] = useState('30');

  const load = useCallback(async () => {
    try { const { users } = await api('/admin/users'); setUsers(users); } catch (e) { toast.error(e.message); }
  }, []);
  useEffect(() => { if (open) load(); }, [open, load]);

  const create = async () => {
    try {
      let expiryDate = null;
      if (role === 'customer' && expiry !== 'never') {
        const days = { '1': 1, '7': 7, '15': 15, '30': 30, '90': 90, '365': 365 }[expiry] || Number(expiry);
        expiryDate = new Date(Date.now() + days * 86400000).toISOString();
      }
      await api('/admin/users', { method: 'POST', body: JSON.stringify({ username, password, expiryDate, role }) });
      setUsername(''); setPassword('');
      toast.success(`${role === 'super_admin' ? 'Super Admin' : 'Customer'} created`);
      load();
    } catch (e) { toast.error(e.message); }
  };

  const toggle = async (u) => { await api(`/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: !u.active }) }); load(); };
  const del = async (u) => { if (!confirm(`Delete ${u.username}?`)) return; await api(`/admin/users/${u.id}`, { method: 'DELETE' }); load(); };
  const resetPw = async (u) => { const pw = prompt('New password:'); if (!pw) return; await api(`/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ password: pw }) }); toast.success('Password reset'); };
  const extend = async (u, days) => { const d = new Date(Date.now() + days * 86400000).toISOString(); await api(`/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ expiryDate: d }) }); load(); toast.success(`Extended ${days} days`); };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl bg-slate-900 border-slate-800 max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Users className="w-5 h-5 text-blue-400" />User Management</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <Card className="bg-slate-950 border-slate-800">
            <CardHeader><CardTitle className="text-base">Create User</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <Input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="bg-slate-900 border-slate-700" />
              <Input placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-slate-900 border-slate-700" />
              <select value={role} onChange={(e) => setRole(e.target.value)} className="bg-slate-900 border border-slate-700 rounded-md px-3 text-sm">
                <option value="customer">Customer</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <select value={expiry} onChange={(e) => setExpiry(e.target.value)} className="bg-slate-900 border border-slate-700 rounded-md px-3 text-sm" disabled={role === 'super_admin'}>
                <option value="1">24 Hours</option>
                <option value="7">7 Days</option>
                <option value="15">15 Days</option>
                <option value="30">30 Days</option>
                <option value="90">90 Days</option>
                <option value="365">1 Year</option>
                <option value="never">Never</option>
              </select>
              <Button onClick={create} className="bg-blue-600 hover:bg-blue-500"><Plus className="w-4 h-4 mr-1" />Create</Button>
              {role === 'super_admin' && <div className="md:col-span-5 text-xs text-amber-400">⚠️ Super Admin has full access including User Management. No expiry.</div>}
            </CardContent>
          </Card>
          <div className="max-h-80 overflow-y-auto space-y-2">
            {users.map((u) => {
              const expired = u.expiryDate && new Date(u.expiryDate) < new Date();
              const isMe = currentUser?.id === u.id;
              return (
                <div key={u.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800">
                  <div>
                    <div className="font-medium flex items-center gap-2">{u.username}
                      {u.role === 'super_admin' ? <Badge className="bg-purple-600">Super Admin</Badge> : <Badge variant="outline">Customer</Badge>}
                      {isMe && <Badge className="bg-blue-600">You</Badge>}
                      {!u.active && <Badge variant="destructive">Disabled</Badge>}
                      {expired && <Badge variant="destructive">Expired</Badge>}
                      {u.active && !expired && !isMe && <Badge className="bg-emerald-600">Active</Badge>}
                    </div>
                    <div className="text-xs text-slate-400">
                      {u.role === 'super_admin' ? 'Never expires' : `Expires: ${u.expiryDate ? new Date(u.expiryDate).toLocaleString() : 'Never'}`}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {u.role === 'customer' && <Button size="sm" variant="outline" onClick={() => extend(u, 30)}>+30d</Button>}
                    <Button size="sm" variant="outline" onClick={() => resetPw(u)}>Reset PW</Button>
                    {!isMe && <Button size="sm" variant="outline" onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</Button>}
                    {!isMe && <Button size="sm" variant="destructive" onClick={() => del(u)}>Delete</Button>}
                  </div>
                </div>
              );
            })}
            {users.length === 0 && <div className="text-center text-slate-500 py-8">No users yet</div>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScoreButton({ children, onClick, variant = 'default', className = '' }) {
  return <button onClick={onClick} className={`h-14 rounded-xl font-bold text-lg transition-all active:scale-95 ${variant === 'plus' ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 shadow-lg shadow-emerald-900/50' : variant === 'minus' ? 'bg-gradient-to-br from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 shadow-lg shadow-rose-900/50' : 'bg-slate-800 hover:bg-slate-700'} ${className}`}>{children}</button>;
}

function TeamPanel({ team, teamKey, state, onScore, sportName }) {
  const color = teamKey === 'A' ? 'from-blue-500 to-indigo-700' : 'from-red-500 to-pink-700';
  return (
    <Card className="glass border-slate-800">
      <CardHeader className={`bg-gradient-to-r ${color} rounded-t-xl`}>
        <CardTitle className="flex items-center justify-between">
          <span className="text-lg">TEAM {teamKey}</span>
          <span className="text-5xl font-black tabular-nums">{team.score % 1 === 0 ? team.score : team.score.toFixed(1)}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        <Input placeholder="Team Name" value={team.name} onChange={(e) => onScore.update({ [teamKey === 'A' ? 'teamA' : 'teamB']: { ...team, name: e.target.value } })} className="bg-slate-900 border-slate-700 text-lg font-semibold" />
        {sportName !== 'kabaddi' && (
          <Input placeholder="Logo URL (optional)" value={team.logo} onChange={(e) => onScore.update({ [teamKey === 'A' ? 'teamA' : 'teamB']: { ...team, logo: e.target.value } })} className="bg-slate-900 border-slate-700 text-xs" />
        )}
        {sportName === 'kabaddi' ? (
          <div className="grid grid-cols-3 gap-2">
            <ScoreButton variant="plus" onClick={() => onScore.action(teamKey, 1)}>+1</ScoreButton>
            <ScoreButton variant="minus" onClick={() => onScore.action(teamKey, -1)}>-1</ScoreButton>
            <button onClick={() => onScore.action(teamKey, 1.5)} className="h-14 rounded-xl font-bold text-lg bg-gradient-to-br from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 shadow-lg shadow-orange-900/40 active:scale-95 transition-all">+1.5</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              <ScoreButton variant="plus" onClick={() => onScore.action(teamKey, 1)}>+1</ScoreButton>
              <ScoreButton variant="plus" onClick={() => onScore.action(teamKey, 2)}>+2</ScoreButton>
              <ScoreButton variant="plus" onClick={() => onScore.action(teamKey, 3)}>+3</ScoreButton>
              <ScoreButton variant="minus" onClick={() => onScore.action(teamKey, -1)}>-1</ScoreButton>
              <ScoreButton variant="minus" onClick={() => onScore.action(teamKey, -2)}>-2</ScoreButton>
              <ScoreButton variant="minus" onClick={() => onScore.action(teamKey, -3)}>-3</ScoreButton>
            </div>
            <div className="flex gap-2">
              <Input type="number" placeholder="Custom" id={`custom-${teamKey}`} className="bg-slate-900 border-slate-700" />
              <Button variant="outline" onClick={() => { const v = Number(document.getElementById(`custom-${teamKey}`).value); if (v) onScore.action(teamKey, v); }}>Add</Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function OverlayDesigner({ state, patch, sport }) {
  const [dragging, setDragging] = useState(null);
  const [localElements, setLocalElements] = useState(null);
  const [previewWidth, setPreviewWidth] = useState(0);
  const canvasRef = useRef(null);
  const co = state.customOverlay || { enabled: false, pngUrl: '', elements: {} };
  const elements = localElements || co.elements || {};

  // Observe canvas width so we can perfectly scale the 1920x1080 inner stage
  useEffect(() => {
    if (!canvasRef.current) return;
    const ro = new ResizeObserver((entries) => {
      setPreviewWidth(entries[0].contentRect.width);
    });
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, []);
  const previewScale = previewWidth > 0 ? previewWidth / 1920 : 0;

  // Ensure all sport-relevant element keys exist (backfill defaults for legacy docs)
  useEffect(() => {
    const isKabaddi = sport.id === 'kabaddi';
    const requiredKeys = isKabaddi
      ? ['teamAName', 'teamBName', 'teamAScore', 'teamBScore', 'matchName']
      : ['teamAName', 'teamBName', 'teamAScore', 'teamBScore', 'matchName', 'tournament', 'venue', 'referee', 'matchStatus', 'timer', 'period', 'half'];
    const defaults = {
      teamAName: { x: 15, y: 45, fontSize: 48, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
      teamBName: { x: 85, y: 45, fontSize: 48, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
      teamAScore: { x: 35, y: 45, fontSize: 96, color: '#ffff00', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
      teamBScore: { x: 65, y: 45, fontSize: 96, color: '#ffff00', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
      matchName: { x: 50, y: 10, fontSize: 32, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
      tournament: { x: 50, y: 5, fontSize: 22, color: '#93c5fd', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 2, show: true },
      venue: { x: 50, y: 92, fontSize: 20, color: '#e2e8f0', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
      referee: { x: 90, y: 85, fontSize: 18, color: '#e2e8f0', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
      matchStatus: { x: 50, y: 20, fontSize: 24, color: '#22d3ee', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 1, show: true },
      timer: { x: 50, y: 15, fontSize: 42, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
      period: { x: 45, y: 25, fontSize: 20, color: '#94a3b8', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
      half: { x: 55, y: 25, fontSize: 20, color: '#94a3b8', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
    };
    const existing = co.elements || {};
    const missing = requiredKeys.filter((k) => !existing[k]);
    if (missing.length > 0) {
      const backfilled = { ...existing };
      missing.forEach((k) => { backfilled[k] = defaults[k]; });
      patch({ customOverlay: { ...co, elements: backfilled } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sport.id]);

  const ELEMENT_LABELS = {
    teamAName: 'Team A Name',
    teamBName: 'Team B Name',
    teamAScore: 'Team A Score',
    teamBScore: 'Team B Score',
    matchName: 'Match Name',
    tournament: 'Tournament',
    venue: 'Venue',
    referee: 'Referee',
    matchStatus: 'Match Status',
    timer: 'Timer',
    period: 'Period',
    half: 'Half',
  };

  const fmtTime = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  const ELEMENT_PREVIEW = {
    teamAName: state.teamA?.name || 'Team A',
    teamBName: state.teamB?.name || 'Team B',
    teamAScore: (state.teamA?.score ?? 0) % 1 === 0 ? (state.teamA?.score ?? 0) : (state.teamA?.score).toFixed(1),
    teamBScore: (state.teamB?.score ?? 0) % 1 === 0 ? (state.teamB?.score ?? 0) : (state.teamB?.score).toFixed(1),
    matchName: state.matchName || 'Match',
    tournament: state.tournament || 'Tournament',
    venue: state.venue || 'Venue',
    referee: state.referee || 'Referee',
    matchStatus: state.matchStatus || 'Live',
    timer: fmtTime(state.timer?.seconds || 0),
    period: `Period ${state.period ?? 1}`,
    half: `Half ${state.half ?? 1}`,
  };

  const uploadPng = async (file) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { toast.error('PNG must be under 4MB'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      patch({ customOverlay: { ...co, pngUrl: reader.result } });
      toast.success('PNG uploaded');
    };
    reader.readAsDataURL(file);
  };

  const updateElementImmediate = (key, upd) => {
    const newElements = { ...(co.elements || {}), [key]: { ...co.elements[key], ...upd } };
    patch({ customOverlay: { ...co, elements: newElements } });
  };

  const onPointerDown = (key, e) => {
    e.preventDefault();
    setLocalElements(co.elements);
    setDragging(key);
  };

  const onPointerMove = (e) => {
    if (!dragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setLocalElements((prev) => ({ ...prev, [dragging]: { ...prev[dragging], x, y } }));
  };

  const onPointerUp = () => {
    if (dragging && localElements) {
      // Save final position
      patch({ customOverlay: { ...co, elements: localElements } });
    }
    setDragging(null);
    setLocalElements(null);
  };

  return (
    <div className="space-y-4">
      <Card className="glass border-slate-800">
        <CardHeader><CardTitle>Custom Overlay Designer</CardTitle><CardDescription>Upload your PNG background and drag the text elements to position them.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => uploadPng(e.target.files?.[0])} className="text-sm text-slate-300 file:mr-3 file:bg-blue-600 file:text-white file:border-0 file:rounded-md file:px-4 file:py-2 file:cursor-pointer" />
            <div className="flex items-center gap-2">
              <Switch checked={co.enabled} onCheckedChange={(v) => patch({ customOverlay: { ...co, enabled: v } })} />
              <span className="text-sm">Use Custom Overlay {co.enabled ? '(ON)' : '(OFF)'}</span>
            </div>
            {co.pngUrl && <Button size="sm" variant="destructive" onClick={() => patch({ customOverlay: { ...co, pngUrl: '' } })}>Remove PNG</Button>}
          </div>

          {/* WYSIWYG Preview: real 1920x1080 stage scaled to fit */}
          <div className="relative w-full rounded-xl overflow-hidden border-2 border-slate-700 bg-black/60" style={{ aspectRatio: '16 / 9' }} ref={canvasRef} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={onPointerUp}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: '1920px', height: '1080px', transform: `scale(${previewScale || 0.001})`, transformOrigin: 'top left' }}>
              {co.pngUrl && <img src={co.pngUrl} alt="overlay" className="pointer-events-none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} draggable={false} />}
              {Object.entries(elements).map(([key, el]) => el.show && ELEMENT_LABELS[key] && (
                <div key={key}
                  onPointerDown={(e) => onPointerDown(key, e)}
                  className={`absolute cursor-move select-none ${dragging === key ? 'ring-4 ring-blue-400' : 'hover:ring-2 hover:ring-blue-400/60'}`}
                  style={{
                    left: `${el.x}%`, top: `${el.y}%`, transform: 'translate(-50%,-50%)',
                    color: el.color, fontSize: `${el.fontSize}px`, fontWeight: el.bold ? 900 : 500,
                    fontStyle: el.italic ? 'italic' : 'normal',
                    fontFamily: el.fontFamily || 'Inter',
                    letterSpacing: `${el.letterSpacing || 0}px`,
                    textShadow: 'none', touchAction: 'none', whiteSpace: 'nowrap', lineHeight: 1,
                    padding: '4px 8px',
                  }}>
                  {ELEMENT_PREVIEW[key]}
                </div>
              ))}
            </div>
            {!co.pngUrl && !dragging && (
              <div className="absolute bottom-2 right-2 text-xs text-slate-500 bg-slate-950/70 px-2 py-1 rounded pointer-events-none">
                Preview @ 1920×1080 (WYSIWYG) — matches OBS output exactly
              </div>
            )}
          </div>

          {/* Per-element controls */}
          <div className="space-y-3">
            <div className="text-sm font-semibold text-blue-300 uppercase tracking-widest border-b border-slate-800 pb-2">Text Settings — Per Element</div>
            {Object.entries(co.elements || {}).filter(([k]) => ELEMENT_LABELS[k]).map(([key, el]) => (
              <div key={key} className="p-4 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex flex-col">
                    <span className="font-bold text-base text-blue-300">{ELEMENT_LABELS[key]}</span>
                    <span className="text-sm text-slate-300 mt-0.5">Current value: <span className="font-semibold text-white">{ELEMENT_PREVIEW[key]}</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{el.show ? 'Visible' : 'Hidden'}</span>
                    <Switch checked={el.show} onCheckedChange={(v) => updateElementImmediate(key, { show: v })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <Label className="text-xs">X Position (%)</Label>
                    <Input type="number" min="0" max="100" value={Math.round(el.x)} onChange={(e) => updateElementImmediate(key, { x: Number(e.target.value) })} className="bg-slate-900 border-slate-700 h-9" />
                  </div>
                  <div>
                    <Label className="text-xs">Y Position (%)</Label>
                    <Input type="number" min="0" max="100" value={Math.round(el.y)} onChange={(e) => updateElementImmediate(key, { y: Number(e.target.value) })} className="bg-slate-900 border-slate-700 h-9" />
                  </div>
                  <div>
                    <Label className="text-xs">Font Size (px)</Label>
                    <Input type="number" min="8" max="300" value={el.fontSize} onChange={(e) => updateElementImmediate(key, { fontSize: Number(e.target.value) })} className="bg-slate-900 border-slate-700 h-9" />
                  </div>
                  <div>
                    <Label className="text-xs">Text Color</Label>
                    <input type="color" value={el.color} onChange={(e) => updateElementImmediate(key, { color: e.target.value })} className="w-full h-9 rounded bg-slate-900 border border-slate-700 cursor-pointer" />
                  </div>
                  <div>
                    <Label className="text-xs">Font Family</Label>
                    <select value={el.fontFamily || 'Inter'} onChange={(e) => updateElementImmediate(key, { fontFamily: e.target.value })} className="w-full h-9 bg-slate-900 border border-slate-700 rounded px-2 text-sm">
                      <option value="Inter">Inter</option>
                      <option value="Arial">Arial</option>
                      <option value="Georgia">Georgia</option>
                      <option value="Impact">Impact</option>
                      <option value="Verdana">Verdana</option>
                      <option value="Courier New">Courier</option>
                      <option value="Times New Roman">Times</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-xs">Letter Spacing (px)</Label>
                    <Input type="number" step="0.5" value={el.letterSpacing || 0} onChange={(e) => updateElementImmediate(key, { letterSpacing: Number(e.target.value) })} className="bg-slate-900 border-slate-700 h-9" />
                  </div>
                  <div className="flex flex-col">
                    <Label className="text-xs">Bold</Label>
                    <div className="h-9 flex items-center"><Switch checked={el.bold} onCheckedChange={(v) => updateElementImmediate(key, { bold: v })} /></div>
                  </div>
                  <div className="flex flex-col">
                    <Label className="text-xs">Italic</Label>
                    <div className="h-9 flex items-center"><Switch checked={el.italic || false} onCheckedChange={(v) => updateElementImmediate(key, { italic: v })} /></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">💡 Drag any element on the preview to reposition it, or use inputs above. Toggle "Use Custom Overlay" to switch between default & custom design on OBS. Changes save automatically.</p>
        </CardContent>
      </Card>
    </div>
  );
}


function Scoreboard({ user, sport, onBack }) {
  const [state, setState] = useState(null);
  const [tab, setTab] = useState('control');
  const timerRef = useRef(null);

  const load = useCallback(async () => {
    try { const s = await api(`/scoreboard/${sport.id}`); setState(s); } catch (e) { toast.error(e.message); }
  }, [sport.id]);
  useEffect(() => { load(); }, [load]);

  // Local timer tick if running
  useEffect(() => {
    if (!state?.timer?.running) return;
    timerRef.current = setInterval(() => {
      setState((s) => s ? { ...s, timer: { ...s.timer, seconds: s.timer.seconds + 1 } } : s);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [state?.timer?.running]);

  // Persist timer seconds every 2s while running
  useEffect(() => {
    if (!state?.timer?.running) return;
    const iv = setInterval(() => { patch({ timer: state.timer }); }, 2000);
    return () => clearInterval(iv);
    // eslint-disable-next-line
  }, [state?.timer?.running, state?.timer?.seconds]);

  const patch = async (body) => {
    setState((s) => ({ ...s, ...body }));
    try { const saved = await api(`/scoreboard/${sport.id}`, { method: 'PATCH', body: JSON.stringify(body) }); setState(saved); } catch (e) { toast.error(e.message); }
  };

  const action = async (team, delta) => {
    try { const saved = await api(`/scoreboard/${sport.id}/action`, { method: 'POST', body: JSON.stringify({ team, delta }) }); setState(saved); } catch (e) { toast.error(e.message); }
  };

  const cmd = async (name) => {
    try { const saved = await api(`/scoreboard/${sport.id}/${name}`, { method: 'POST', body: '{}' }); setState(saved); toast.success(name); } catch (e) { toast.error(e.message); }
  };

  if (!state) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  const overlayUrl = typeof window !== 'undefined' ? `${window.location.origin}/overlay/${user.id}/${sport.id}` : '';

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onBack}>← Dashboard</Button>
            <div className="h-6 w-px bg-slate-700" />
            <span className="text-2xl">{sport.emoji}</span>
            <div>
              <div className="font-bold">{sport.name}</div>
              <div className="text-xs text-slate-400">Live Controller</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={state.visible ? 'default' : 'outline'} className={state.visible ? 'bg-emerald-600' : ''}>{state.visible ? 'LIVE' : 'HIDDEN'}</Badge>
            <Button size="sm" variant="outline" onClick={() => patch({ visible: !state.visible })}>{state.visible ? <><EyeOff className="w-4 h-4 mr-1" />Hide</> : <><Eye className="w-4 h-4 mr-1" />Show</>}</Button>
          </div>
        </div>
      </header>
      <main className="container py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-3 max-w-2xl">
            <TabsTrigger value="control"><Zap className="w-4 h-4 mr-2" />Control</TabsTrigger>
            <TabsTrigger value="overlay"><Shield className="w-4 h-4 mr-2" />Manage Overlay</TabsTrigger>
            <TabsTrigger value="obs"><ExternalLink className="w-4 h-4 mr-2" />OBS Link</TabsTrigger>
          </TabsList>

          <TabsContent value="control" className="mt-6 space-y-6">
            {/* Match info */}
            <Card className="glass border-slate-800">
              <CardHeader><CardTitle>Match Information</CardTitle></CardHeader>
              {sport.id === 'kabaddi' ? (
                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div className="md:col-span-2"><Label>Match Name</Label><Input value={state.matchName} onChange={(e) => patch({ matchName: e.target.value })} className="bg-slate-900 border-slate-700" /></div>
                  <div className="flex items-center gap-3 p-3 rounded-md bg-slate-950 border border-slate-800 h-10">
                    <Switch checked={state.showMatchName !== false} onCheckedChange={(v) => patch({ showMatchName: v })} />
                    <span className="text-sm">{state.showMatchName !== false ? 'Match Name: Visible' : 'Match Name: Hidden'}</span>
                  </div>
                </CardContent>
              ) : (
                <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div><Label>Match Name</Label><Input value={state.matchName} onChange={(e) => patch({ matchName: e.target.value })} className="bg-slate-900 border-slate-700" /></div>
                  <div><Label>Tournament</Label><Input value={state.tournament} onChange={(e) => patch({ tournament: e.target.value })} className="bg-slate-900 border-slate-700" /></div>
                  <div><Label>Venue</Label><Input value={state.venue} onChange={(e) => patch({ venue: e.target.value })} className="bg-slate-900 border-slate-700" /></div>
                  <div><Label>Referee</Label><Input value={state.referee} onChange={(e) => patch({ referee: e.target.value })} className="bg-slate-900 border-slate-700" /></div>
                  <div><Label>Period</Label><Input type="number" value={state.period} onChange={(e) => patch({ period: Number(e.target.value) })} className="bg-slate-900 border-slate-700" /></div>
                  <div><Label>Half</Label><Input type="number" value={state.half} onChange={(e) => patch({ half: Number(e.target.value) })} className="bg-slate-900 border-slate-700" /></div>
                  <div><Label>Status</Label>
                    <select value={state.matchStatus} onChange={(e) => patch({ matchStatus: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded-md h-10 px-3">
                      <option>Not Started</option><option>Live</option><option>Half Time</option><option>Time Out</option><option>Full Time</option><option>Final</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <div className="w-full">
                      <Label>Timer ({fmtTime(state.timer.seconds)})</Label>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => patch({ timer: { ...state.timer, running: !state.timer.running } })}>{state.timer.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</Button>
                        <Button size="sm" variant="outline" onClick={() => patch({ timer: { seconds: 0, running: false } })}>Reset</Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Team panels: Team B on LEFT, Team A on RIGHT — both always side-by-side */}
            <div className="grid grid-cols-2 gap-4 md:gap-6">
              <TeamPanel team={state.teamB} teamKey="B" state={state} onScore={{ action, update: patch }} sportName={sport.id} />
              <TeamPanel team={state.teamA} teamKey="A" state={state} onScore={{ action, update: patch }} sportName={sport.id} />
            </div>

            {/* Actions */}
            <Card className="glass border-slate-800">
              <CardContent className="p-4 flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => cmd('undo')}><RotateCcw className="w-4 h-4 mr-2" />Undo</Button>
                <Button variant="outline" onClick={() => cmd('redo')}><RotateCw className="w-4 h-4 mr-2" />Redo</Button>
                <Button variant="outline" onClick={() => cmd('swap')}><ArrowLeftRight className="w-4 h-4 mr-2" />Swap Teams</Button>
                <Button variant="destructive" onClick={() => cmd('reset')}>Reset Score</Button>
              </CardContent>
            </Card>

            {/* Scrolling text */}
            <Card className="glass border-slate-800">
              <CardHeader><CardTitle>Scrolling Text (3 lines)</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {state.scrolling.map((line, i) => {
                  const upd = (patchObj) => { const arr = [...state.scrolling]; arr[i] = { ...line, ...patchObj }; patch({ scrolling: arr }); };
                  return (
                    <div key={i} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                      <div className="flex items-center gap-3">
                        <Switch checked={line.enabled} onCheckedChange={(v) => upd({ enabled: v })} />
                        <span className="text-sm font-semibold text-blue-300">Line {i + 1}</span>
                        <Input className="flex-1 bg-slate-900 border-slate-700" value={line.text} onChange={(e) => upd({ text: e.target.value })} placeholder={`Line ${i + 1} text`} />
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                        <div>
                          <Label className="text-xs">Direction</Label>
                          <select value={line.direction} onChange={(e) => upd({ direction: e.target.value })} className="w-full bg-slate-900 border border-slate-700 rounded h-9 px-2 text-sm">
                            <option value="left">← Left</option><option value="right">Right →</option>
                          </select>
                        </div>
                        <div>
                          <Label className="text-xs">Speed (s)</Label>
                          <Input type="number" className="bg-slate-900 border-slate-700 h-9" value={line.speed} onChange={(e) => upd({ speed: Number(e.target.value) })} />
                        </div>
                        <div>
                          <Label className="text-xs">Size (px)</Label>
                          <Input type="number" className="bg-slate-900 border-slate-700 h-9" value={line.size} onChange={(e) => upd({ size: Number(e.target.value) })} />
                        </div>
                        <div>
                          <Label className="text-xs">Bold</Label>
                          <div className="h-9 flex items-center"><Switch checked={line.bold} onCheckedChange={(v) => upd({ bold: v })} /></div>
                        </div>
                        <div>
                          <Label className="text-xs">Text Color</Label>
                          <input type="color" className="w-full h-9 rounded bg-slate-900 border border-slate-700" value={line.color} onChange={(e) => upd({ color: e.target.value })} />
                        </div>
                        <div>
                          <Label className="text-xs">BG Color</Label>
                          <input type="color" className="w-full h-9 rounded bg-slate-900 border border-slate-700" value={line.bg} onChange={(e) => upd({ bg: e.target.value })} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs flex justify-between">Text Opacity <span className="text-blue-300">{Math.round((line.textOpacity ?? 1) * 100)}%</span></Label>
                          <input type="range" min="0" max="100" value={Math.round((line.textOpacity ?? 1) * 100)} onChange={(e) => upd({ textOpacity: Number(e.target.value) / 100 })} className="w-full accent-blue-500" />
                        </div>
                        <div>
                          <Label className="text-xs flex justify-between">Background Opacity <span className="text-blue-300">{Math.round((line.bgOpacity ?? 0.85) * 100)}%</span></Label>
                          <input type="range" min="0" max="100" value={Math.round((line.bgOpacity ?? 0.85) * 100)} onChange={(e) => upd({ bgOpacity: Number(e.target.value) / 100 })} className="w-full accent-blue-500" />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-slate-500">Speed = seconds per full scroll. Opacity 0% = fully transparent, 100% = solid.</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="overlay" className="mt-6">
            <OverlayDesigner state={state} patch={patch} sport={sport} />
          </TabsContent>

          <TabsContent value="obs" className="mt-6">
            <Card className="glass border-slate-800">
              <CardHeader><CardTitle>OBS Browser Source URL</CardTitle><CardDescription>Add this URL to OBS as Browser Source (1920x1080, transparent).</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input value={overlayUrl} readOnly className="bg-slate-900 border-slate-700 font-mono text-sm" />
                  <Button variant="outline" onClick={() => { navigator.clipboard.writeText(overlayUrl); toast.success('Copied!'); }}><Copy className="w-4 h-4 mr-1" />Copy</Button>
                  <Button onClick={() => window.open(overlayUrl, '_blank')} className="bg-blue-600 hover:bg-blue-500"><ExternalLink className="w-4 h-4 mr-1" />Open</Button>
                  <Button variant="outline" onClick={load}><RotateCw className="w-4 h-4 mr-1" />Refresh</Button>
                </div>
                <div className="p-4 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-sm font-semibold mb-2 text-blue-400">OBS Setup:</div>
                  <ol className="text-sm text-slate-300 space-y-1 list-decimal list-inside">
                    <li>Sources → Add → Browser</li>
                    <li>Paste URL above</li>
                    <li>Width: 1920, Height: 1080</li>
                    <li>Enable "Refresh browser when scene becomes active"</li>
                    <li>Any change here appears in OBS in under 300ms.</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSport, setSelectedSport] = useState(null);
  const [usersOpen, setUsersOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('tv_token');
    if (!token) { setLoading(false); return; }
    api('/auth/me').then(({ user }) => setUser(user)).catch(() => localStorage.removeItem('tv_token')).finally(() => setLoading(false));
  }, []);

  const logout = () => { localStorage.removeItem('tv_token'); setUser(null); setSelectedSport(null); };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-400">Loading...</div>;
  if (!user) return <LoginScreen onLogin={setUser} />;
  if (selectedSport) return <Scoreboard user={user} sport={selectedSport} onBack={() => setSelectedSport(null)} />;
  return (
    <>
      <Dashboard user={user} onSelectSport={setSelectedSport} onLogout={logout} onOpenUsers={() => setUsersOpen(true)} />
      <UsersDialog open={usersOpen} onClose={() => setUsersOpen(false)} currentUser={user} />
    </>
  );
}

export default App;

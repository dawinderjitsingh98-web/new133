import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';
import { signToken, hashPassword, comparePassword, currentUser, ensureSuperAdmin } from '@/lib/auth';
import { defaultScoreboard, applyScoreDelta } from '@/lib/scoreboard';

const SPORTS = ['kabaddi', 'basketball', 'football', 'volleyball', 'cricket'];

function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

async function getState(userId, sport) {
  const db = await getDb();
  let doc = await db.collection('scoreboards').findOne({ userId, sport });
  if (!doc) {
    const fresh = { id: uuidv4(), userId, ...defaultScoreboard(sport) };
    await db.collection('scoreboards').insertOne(fresh);
    doc = fresh;
  }
  return doc;
}

async function saveState(userId, sport, patch, pushHistory = true) {
  const db = await getDb();
  const doc = await getState(userId, sport);
  // Merge patch shallowly (client is expected to send full sub-objects when needed)
  const merged = { ...doc, ...patch, sport, userId, updatedAt: new Date() };
  // Maintain history for undo/redo — snapshot core scoring fields only
  if (pushHistory) {
    const snap = {
      teamA: doc.teamA, teamB: doc.teamB,
      kabaddi: doc.kabaddi,
      period: doc.period, half: doc.half,
      timer: doc.timer, matchStatus: doc.matchStatus,
    };
    const history = (doc.history || []).slice(0, (doc.historyIndex ?? -1) + 1);
    history.push(snap);
    if (history.length > 100) history.shift();
    merged.history = history;
    merged.historyIndex = history.length - 1;
  }
  await db.collection('scoreboards').updateOne({ userId, sport }, { $set: merged }, { upsert: true });
  return merged;
}

export async function GET(request, { params }) {
  await ensureSuperAdmin();
  const parts = (await params).path || [];
  const route = parts.join('/');

  // Public: overlay state
  // /api/overlay/:userId/:sport
  if (parts[0] === 'overlay' && parts.length === 3) {
    const [, userId, sport] = parts;
    if (!SPORTS.includes(sport)) return json({ error: 'invalid sport' }, 400);
    const state = await getState(userId, sport);
    return json(state);
  }

  if (route === 'auth/me') {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const { passwordHash, ...safe } = user;
    return json({ user: safe });
  }

  if (route === 'admin/users') {
    const user = await currentUser(request);
    if (!user || user.role !== 'super_admin') return json({ error: 'forbidden' }, 403);
    const db = await getDb();
    const users = await db.collection('users').find({}).sort({ createdAt: -1 }).toArray();
    return json({ users: users.map(({ passwordHash, ...u }) => u) });
  }

  if (parts[0] === 'scoreboard' && parts.length === 2) {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    if (!SPORTS.includes(sport)) return json({ error: 'invalid sport' }, 400);
    const state = await getState(user.id, sport);
    return json(state);
  }

  return json({ ok: true, message: 'Nirbaan TV Scoreboard API' });
}

export async function POST(request, { params }) {
  await ensureSuperAdmin();
  const parts = (await params).path || [];
  const route = parts.join('/');
  const body = await request.json().catch(() => ({}));

  if (route === 'auth/login') {
    const { username, password } = body;
    const db = await getDb();
    const u = await db.collection('users').findOne({ username });
    if (!u) return json({ error: 'Invalid credentials' }, 401);
    if (u.role === 'customer') {
      if (!u.active) return json({ error: 'Account disabled' }, 403);
      if (u.expiryDate && new Date(u.expiryDate) < new Date()) return json({ error: 'Account expired' }, 403);
    }
    const ok = await comparePassword(password, u.passwordHash);
    if (!ok) return json({ error: 'Invalid credentials' }, 401);
    const token = signToken({ id: u.id, role: u.role, username: u.username });
    await db.collection('login_history').insertOne({ id: uuidv4(), userId: u.id, username: u.username, at: new Date(), ua: request.headers.get('user-agent') || '' });
    const { passwordHash, ...safe } = u;
    return json({ token, user: safe });
  }

  if (route === 'admin/users') {
    const user = await currentUser(request);
    if (!user || user.role !== 'super_admin') return json({ error: 'forbidden' }, 403);
    const { username, password, expiryDate, role } = body;
    if (!username || !password) return json({ error: 'username & password required' }, 400);
    const finalRole = role === 'super_admin' ? 'super_admin' : 'customer';
    const db = await getDb();
    const exists = await db.collection('users').findOne({ username });
    if (exists) return json({ error: 'Username taken' }, 400);
    const newUser = {
      id: uuidv4(),
      username,
      passwordHash: await hashPassword(password),
      role: finalRole,
      active: true,
      expiryDate: (finalRole === 'customer' && expiryDate) ? new Date(expiryDate) : null,
      createdAt: new Date(),
    };
    await db.collection('users').insertOne(newUser);
    const { passwordHash, ...safe } = newUser;
    return json({ user: safe });
  }

  // Score actions: /api/scoreboard/:sport/action  { team: 'A'|'B', delta: number }
  if (parts[0] === 'scoreboard' && parts[2] === 'action') {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    if (!SPORTS.includes(sport)) return json({ error: 'invalid sport' }, 400);
    const state = await getState(user.id, sport);
    const next = applyScoreDelta({ ...state }, body.team, Number(body.delta));
    const saved = await saveState(user.id, sport, next, true);
    return json(saved);
  }

  // Undo / Redo
  if (parts[0] === 'scoreboard' && (parts[2] === 'undo' || parts[2] === 'redo')) {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    const state = await getState(user.id, sport);
    const history = state.history || [];
    let idx = state.historyIndex ?? -1;
    if (parts[2] === 'undo') idx = Math.max(0, idx - 1);
    else idx = Math.min(history.length - 1, idx + 1);
    const snap = history[idx];
    if (!snap) return json(state);
    const db = await getDb();
    const merged = { ...state, ...snap, historyIndex: idx, updatedAt: new Date() };
    await db.collection('scoreboards').updateOne({ userId: user.id, sport }, { $set: merged });
    return json(merged);
  }

  // Reset first point kabaddi
  if (parts[0] === 'scoreboard' && parts[2] === 'reset-first-point') {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    const state = await getState(user.id, sport);
    const next = { ...state, kabaddi: { firstPointA: false, firstPointB: false } };
    const saved = await saveState(user.id, sport, next, true);
    return json(saved);
  }

  // Reset score
  if (parts[0] === 'scoreboard' && parts[2] === 'reset') {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    const state = await getState(user.id, sport);
    const next = {
      ...state,
      teamA: { ...state.teamA, score: 0 },
      teamB: { ...state.teamB, score: 0 },
      kabaddi: { firstPointA: false, firstPointB: false },
      timer: { seconds: 0, running: false, startedAt: null },
      period: 1, half: 1, matchStatus: 'Not Started',
    };
    const saved = await saveState(user.id, sport, next, true);
    return json(saved);
  }

  // Swap teams
  if (parts[0] === 'scoreboard' && parts[2] === 'swap') {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    const state = await getState(user.id, sport);
    const next = { ...state, teamA: state.teamB, teamB: state.teamA, kabaddi: { firstPointA: state.kabaddi.firstPointB, firstPointB: state.kabaddi.firstPointA } };
    const saved = await saveState(user.id, sport, next, true);
    return json(saved);
  }

  return json({ error: 'not found' }, 404);
}

export async function PATCH(request, { params }) {
  const parts = (await params).path || [];
  const body = await request.json().catch(() => ({}));

  // Update scoreboard fields (non-score)
  if (parts[0] === 'scoreboard' && parts.length === 2) {
    const user = await currentUser(request);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const sport = parts[1];
    if (!SPORTS.includes(sport)) return json({ error: 'invalid sport' }, 400);
    const saved = await saveState(user.id, sport, body, false);
    return json(saved);
  }

  // Admin: update user
  if (parts[0] === 'admin' && parts[1] === 'users' && parts[2]) {
    const user = await currentUser(request);
    if (!user || user.role !== 'super_admin') return json({ error: 'forbidden' }, 403);
    const id = parts[2];
    const db = await getDb();
    const update = {};
    if (typeof body.active === 'boolean') update.active = body.active;
    if (body.expiryDate !== undefined) update.expiryDate = body.expiryDate ? new Date(body.expiryDate) : null;
    if (body.password) update.passwordHash = await hashPassword(body.password);
    await db.collection('users').updateOne({ id }, { $set: update });
    const u = await db.collection('users').findOne({ id });
    const { passwordHash, ...safe } = u || {};
    return json({ user: safe });
  }

  return json({ error: 'not found' }, 404);
}

export async function DELETE(request, { params }) {
  const parts = (await params).path || [];
  if (parts[0] === 'admin' && parts[1] === 'users' && parts[2]) {
    const user = await currentUser(request);
    if (!user || user.role !== 'super_admin') return json({ error: 'forbidden' }, 403);
    const db = await getDb();
    await db.collection('users').deleteOne({ id: parts[2] });
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

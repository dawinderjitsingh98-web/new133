import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getDb } from './db';

const SECRET = process.env.JWT_SECRET || 'dev_secret';

export function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  try { return jwt.verify(token, SECRET); } catch { return null; }
}

export async function hashPassword(pw) { return bcrypt.hash(pw, 10); }
export async function comparePassword(pw, hash) { return bcrypt.compare(pw, hash); }

export function getBearer(request) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice(7);
}

export async function currentUser(request) {
  const token = getBearer(request);
  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded) return null;
  const db = await getDb();
  const user = await db.collection('users').findOne({ id: decoded.id });
  if (!user) return null;
  // Expiry check for customers
  if (user.role === 'customer') {
    if (!user.active) return null;
    if (user.expiryDate && new Date(user.expiryDate) < new Date()) return null;
  }
  return user;
}

export async function ensureSuperAdmin() {
  const db = await getDb();
  const existing = await db.collection('users').findOne({ role: 'super_admin' });
  if (!existing) {
    const { v4: uuidv4 } = await import('uuid');
    await db.collection('users').insertOne({
      id: uuidv4(),
      username: 'admin',
      passwordHash: await hashPassword('admin123'),
      role: 'super_admin',
      active: true,
      createdAt: new Date(),
    });
  }
}

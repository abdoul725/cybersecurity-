import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { profiles } from '../db/schema.ts';
import { adminAuth } from './firebase-admin.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

interface SessionPayload {
  profileId: string;
  role: string;
  exp: number;
}

export function signSessionToken(profileId: string, role: string): string {
  const payload: SessionPayload = {
    profileId,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `fud.${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  if (!token.startsWith('fud.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.profileId || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface SafeProfile {
  id: string;
  uid: string | null;
  email: string;
  fullName: string;
  role: 'reporter' | 'analyst' | 'admin' | string;
  affiliation: string;
  departmentOrFaculty: string;
  staffOrRegNo: string | null;
  isDemo: boolean;
  createdAt: Date;
}

export function sanitizeProfile(row: typeof profiles.$inferSelect): SafeProfile {
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
    affiliation: row.affiliation,
    departmentOrFaculty: row.departmentOrFaculty,
    staffOrRegNo: row.staffOrRegNo,
    isDemo: row.isDemo,
    createdAt: row.createdAt,
  };
}

export interface AuthRequest extends Request {
  profile?: SafeProfile;
}

const ADMIN_EMAILS = new Set(
  [process.env.ADMIN_EMAIL, 'ahmedshehuyayu@gmail.com']
    .filter((v): v is string => Boolean(v))
    .map((e) => e.toLowerCase())
);

export async function upsertFirebaseProfile(
  uid: string,
  email: string,
  name?: string
): Promise<SafeProfile> {
  const normalizedEmail = email.toLowerCase();
  const isDefaultAdmin = ADMIN_EMAILS.has(normalizedEmail);
  const displayName = name?.trim() || normalizedEmail.split('@')[0];

  const existingByUid = await db
    .select()
    .from(profiles)
    .where(eq(profiles.uid, uid))
    .limit(1);

  if (existingByUid.length > 0) {
    return sanitizeProfile(existingByUid[0]);
  }

  const existingByEmail = await db
    .select()
    .from(profiles)
    .where(eq(profiles.email, normalizedEmail))
    .limit(1);

  if (existingByEmail.length > 0) {
    const updated = await db
      .update(profiles)
      .set({
        uid,
        fullName: existingByEmail[0].fullName || displayName,
        role: isDefaultAdmin ? 'admin' : existingByEmail[0].role,
      })
      .where(eq(profiles.id, existingByEmail[0].id))
      .returning();
    return sanitizeProfile(updated[0]);
  }

  const inserted = await db
    .insert(profiles)
    .values({
      uid,
      email: normalizedEmail,
      fullName: displayName,
      role: isDefaultAdmin ? 'admin' : 'reporter',
      affiliation: isDefaultAdmin ? 'ICT / CSIRT' : 'Student',
      departmentOrFaculty: isDefaultAdmin
        ? 'ICT Directorate'
        : 'Faculty of Computing and Information Technology',
      staffOrRegNo: null,
      isDemo: false,
    })
    .onConflictDoUpdate({
      target: profiles.email,
      set: {
        uid,
        fullName: displayName,
      },
    })
    .returning();

  return sanitizeProfile(inserted[0]);
}

async function resolveProfileFromAuthHeader(authHeader?: string): Promise<SafeProfile | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  if (token.startsWith('fud.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const rows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, payload.profileId))
      .limit(1);
    return rows[0] ? sanitizeProfile(rows[0]) : null;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || `${decoded.uid}@firebase.local`;
    return await upsertFirebaseProfile(decoded.uid, email, decoded.name);
  } catch {
    return null;
  }
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const profile = await resolveProfileFromAuthHeader(req.headers.authorization);
    if (profile) {
      req.profile = profile;
    }
  } catch (err) {
    console.error('Optional auth error:', err);
  }
  next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await resolveProfileFromAuthHeader(req.headers.authorization);
    if (!profile) {
      return res.status(401).json({ error: 'Unauthorized: Please sign in to continue.' });
    }
    req.profile = profile;
    next();
  } catch (err) {
    console.error('Auth verification failed:', err);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }
};

export const requireAnalystOrAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.profile) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.profile.role !== 'analyst' && req.profile.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: SOC Analyst or Admin role required.' });
  }
  next();
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.profile) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.profile.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Administrator role required.' });
  }
  next();
};

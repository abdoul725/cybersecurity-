import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  incidents,
  incidentUpdates,
  profiles,
  securityAdvisories,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  type AuthRequest,
  hashPassword,
  requireAdmin,
  requireAnalystOrAdmin,
  requireAuth,
  sanitizeProfile,
  signSessionToken,
  verifyPassword,
} from './src/lib/auth-server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_CATEGORIES = new Set([
  'Phishing & Credential Theft',
  'Account Compromise (Portal/Email/LMS)',
  'Malware / Ransomware',
  'Campus Network & Wi-Fi Anomaly',
  'Unauthorized Access / Data Exposure',
  'Website Defacement / Service Disruption',
]);

const VALID_SEVERITIES = new Set(['Critical', 'High', 'Medium', 'Low']);
const VALID_STATUSES = new Set([
  'Submitted',
  'Triaged',
  'Investigating',
  'Contained',
  'Resolved',
  'Closed',
]);

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public landing page: advisories + non-sensitive summary counts
app.get('/api/public/landing', async (_req, res) => {
  try {
    await ensureSeeded();
    const advisories = await db
      .select()
      .from(securityAdvisories)
      .orderBy(desc(securityAdvisories.publishedAt))
      .limit(6);

    const allIncidents = await db
      .select({
        status: incidents.status,
        severity: incidents.severity,
      })
      .from(incidents);

    const openCount = allIncidents.filter(
      (i) => i.status !== 'Resolved' && i.status !== 'Closed'
    ).length;
    const resolvedCount = allIncidents.filter(
      (i) => i.status === 'Resolved' || i.status === 'Closed'
    ).length;

    res.json({
      advisories,
      summary: {
        totalIncidents: allIncidents.length,
        openCount,
        resolvedCount,
        advisoryCount: advisories.length,
      },
    });
  } catch (error: unknown) {
    console.error('Landing fetch error:', error);
    res.status(500).json({ error: 'Unable to load FUD-CSIRT advisories.' });
  }
});

// Public incident status lookup by tracking code (non-sensitive fields only)
app.get('/api/public/track/:code', async (req, res) => {
  try {
    await ensureSeeded();
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!code || !/^FUD-INC-\d{4}-\d{3,}$/.test(code)) {
      return res.status(400).json({
        error: 'Enter a valid tracking code format (e.g., FUD-INC-2026-001).',
      });
    }

    const rows = await db
      .select({
        id: incidents.id,
        trackingCode: incidents.trackingCode,
        category: incidents.category,
        severity: incidents.severity,
        status: incidents.status,
        affectedSystem: incidents.affectedSystem,
        campusLocation: incidents.campusLocation,
        createdAt: incidents.createdAt,
        updatedAt: incidents.updatedAt,
      })
      .from(incidents)
      .where(eq(incidents.trackingCode, code))
      .limit(1);

    if (!rows[0]) {
      return res.status(404).json({ error: `No incident found with tracking code ${code}.` });
    }

    const publicMilestones = await db
      .select({
        id: incidentUpdates.id,
        updateType: incidentUpdates.updateType,
        message: incidentUpdates.message,
        createdAt: incidentUpdates.createdAt,
      })
      .from(incidentUpdates)
      .where(
        and(
          eq(incidentUpdates.incidentId, rows[0].id),
          eq(incidentUpdates.isInternalOnly, false)
        )
      )
      .orderBy(asc(incidentUpdates.createdAt));

    const { id: _hiddenId, ...publicIncident } = rows[0];
    res.json({
      incident: publicIncident,
      milestones: publicMilestones,
    });
  } catch (error: unknown) {
    console.error('Public track error:', error);
    res.status(500).json({ error: 'Failed to look up incident status.' });
  }
});

// Register with Email + Password
app.post('/api/auth/register', async (req, res) => {
  try {
    await ensureSeeded();
    const {
      fullName,
      email,
      password,
      affiliation,
      departmentOrFaculty,
      staffOrRegNo,
    } = req.body ?? {};

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      return res.status(400).json({
        error: 'Provide a valid full name, email address, and password (at least 8 characters).',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(password);
    const [created] = await db
      .insert(profiles)
      .values({
        email: normalizedEmail,
        passwordHash,
        fullName: fullName.trim(),
        role: 'reporter',
        affiliation:
          typeof affiliation === 'string' && affiliation.trim()
            ? affiliation.trim()
            : 'Student',
        departmentOrFaculty:
          typeof departmentOrFaculty === 'string' && departmentOrFaculty.trim()
            ? departmentOrFaculty.trim()
            : 'Faculty of Computing and Information Technology',
        staffOrRegNo:
          typeof staffOrRegNo === 'string' && staffOrRegNo.trim()
            ? staffOrRegNo.trim()
            : null,
        isDemo: false,
      })
      .returning();

    const token = signSessionToken(created.id, created.role);
    res.status(201).json({
      token,
      profile: sanitizeProfile(created),
    });
  } catch (error: unknown) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login with Email + Password
app.post('/api/auth/login', async (req, res) => {
  try {
    await ensureSeeded();
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, normalizedEmail))
      .limit(1);

    const user = rows[0];
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signSessionToken(user.id, user.role);
    res.json({
      token,
      profile: sanitizeProfile(user),
    });
  } catch (error: unknown) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Demo Sign-In (strictly scoped to seeded isDemo = true profiles for presentation evaluation)
app.post('/api/auth/demo', async (req, res) => {
  try {
    await ensureSeeded();
    const requestedRole = req.body?.role;
    const role =
      requestedRole === 'admin' || requestedRole === 'analyst' ? requestedRole : 'reporter';

    const rows = await db
      .select()
      .from(profiles)
      .where(and(eq(profiles.isDemo, true), eq(profiles.role, role)))
      .limit(1);

    if (!rows[0]) {
      return res.status(404).json({ error: 'Demo profile not available.' });
    }

    const token = signSessionToken(rows[0].id, rows[0].role);
    res.json({
      token,
      profile: sanitizeProfile(rows[0]),
    });
  } catch (error: unknown) {
    console.error('Demo login error:', error);
    res.status(500).json({ error: 'Unable to start demo session.' });
  }
});

// Sync Firebase Google Sign-In
app.post('/api/auth/firebase-sync', requireAuth, async (req: AuthRequest, res) => {
  res.json({ profile: req.profile });
});

// Current authenticated profile + summary counts
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const profile = req.profile!;
    const myIncidents = await db
      .select({
        id: incidents.id,
        status: incidents.status,
      })
      .from(incidents)
      .where(eq(incidents.reporterId, profile.id));

    res.json({
      profile,
      summary: {
        myTotalReports: myIncidents.length,
        myOpenReports: myIncidents.filter(
          (i) => i.status !== 'Resolved' && i.status !== 'Closed'
        ).length,
      },
    });
  } catch (error: unknown) {
    console.error('Me fetch error:', error);
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

// List incidents (reporters see own incidents; analysts/admins see all)
app.get('/api/incidents', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const profile = req.profile!;
    const isSoc = profile.role === 'analyst' || profile.role === 'admin';

    const allProfiles = await db.select().from(profiles);
    const profileMap = new Map(allProfiles.map((p) => [p.id, sanitizeProfile(p)]));

    const rows = isSoc
      ? await db.select().from(incidents).orderBy(desc(incidents.createdAt))
      : await db
          .select()
          .from(incidents)
          .where(eq(incidents.reporterId, profile.id))
          .orderBy(desc(incidents.createdAt));

    res.json({
      incidents: rows.map((inc) => ({
        ...inc,
        reporter: profileMap.get(inc.reporterId) ?? null,
        assignedAnalyst: inc.assignedAnalystId
          ? profileMap.get(inc.assignedAnalystId) ?? null
          : null,
      })),
    });
  } catch (error: unknown) {
    console.error('List incidents error:', error);
    res.status(500).json({ error: 'Failed to load incidents.' });
  }
});

// Submit a new incident report
app.post('/api/incidents', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const profile = req.profile!;
    const {
      title,
      category,
      severity,
      affectedSystem,
      campusLocation,
      description,
      iocNotes,
    } = req.body ?? {};

    if (
      typeof title !== 'string' ||
      title.trim().length < 5 ||
      !VALID_CATEGORIES.has(category) ||
      !VALID_SEVERITIES.has(severity) ||
      typeof affectedSystem !== 'string' ||
      !affectedSystem.trim() ||
      typeof campusLocation !== 'string' ||
      !campusLocation.trim() ||
      typeof description !== 'string' ||
      description.trim().length < 10
    ) {
      return res.status(400).json({
        error: 'Complete all required fields (title, category, severity, system, location, and description).',
      });
    }

    const year = new Date().getFullYear();
    const existingCodes = await db
      .select({ trackingCode: incidents.trackingCode })
      .from(incidents);

    let maxSeq = 0;
    const prefix = `FUD-INC-${year}-`;
    for (const row of existingCodes) {
      if (row.trackingCode.startsWith(prefix)) {
        const num = Number.parseInt(row.trackingCode.slice(prefix.length), 10);
        if (Number.isFinite(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }
    const trackingCode = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;

    const [created] = await db
      .insert(incidents)
      .values({
        trackingCode,
        reporterId: profile.id,
        title: title.trim(),
        category,
        severity,
        status: 'Submitted',
        affectedSystem: affectedSystem.trim(),
        campusLocation: campusLocation.trim(),
        description: description.trim(),
        iocNotes:
          typeof iocNotes === 'string' && iocNotes.trim() ? iocNotes.trim() : null,
      })
      .returning();

    await db.insert(incidentUpdates).values({
      incidentId: created.id,
      actorId: profile.id,
      updateType: 'Status Change',
      message: 'Incident submitted via FUD-CSIRT Portal.',
      isInternalOnly: false,
    });

    res.status(201).json({ incident: created });
  } catch (error: unknown) {
    console.error('Create incident error:', error);
    res.status(500).json({ error: 'Failed to submit incident report.' });
  }
});

// Get single incident + timeline updates (strict ownership & internal note filtering)
app.get('/api/incidents/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const profile = req.profile!;
    const incidentId = String(req.params.id);
    const isSoc = profile.role === 'analyst' || profile.role === 'admin';

    const rows = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, incidentId))
      .limit(1);

    const inc = rows[0];
    if (!inc) {
      return res.status(404).json({ error: 'Incident not found.' });
    }

    if (!isSoc && inc.reporterId !== profile.id) {
      return res.status(403).json({ error: 'Forbidden: You can only view your own incident reports.' });
    }

    const allProfiles = await db.select().from(profiles);
    const profileMap = new Map(allProfiles.map((p) => [p.id, sanitizeProfile(p)]));

    const updates = await db
      .select()
      .from(incidentUpdates)
      .where(eq(incidentUpdates.incidentId, inc.id))
      .orderBy(asc(incidentUpdates.createdAt));

    const visibleUpdates = isSoc
      ? updates
      : updates.filter((u) => !u.isInternalOnly);

    res.json({
      incident: {
        ...inc,
        reporter: profileMap.get(inc.reporterId) ?? null,
        assignedAnalyst: inc.assignedAnalystId
          ? profileMap.get(inc.assignedAnalystId) ?? null
          : null,
      },
      updates: visibleUpdates.map((u) => ({
        ...u,
        actor: profileMap.get(u.actorId) ?? null,
      })),
    });
  } catch (error: unknown) {
    console.error('Get incident detail error:', error);
    res.status(500).json({ error: 'Failed to load incident details.' });
  }
});

// Post follow-up context or SOC investigation update
app.post('/api/incidents/:id/updates', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const profile = req.profile!;
    const incidentId = String(req.params.id);
    const isSoc = profile.role === 'analyst' || profile.role === 'admin';

    const rows = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, incidentId))
      .limit(1);

    const inc = rows[0];
    if (!inc) {
      return res.status(404).json({ error: 'Incident not found.' });
    }
    if (!isSoc && inc.reporterId !== profile.id) {
      return res.status(403).json({ error: 'Forbidden: Cannot update an incident you did not report.' });
    }

    const { message, updateType, isInternalOnly } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length < 2) {
      return res.status(400).json({ error: 'Update message cannot be empty.' });
    }

    const allowedSocTypes = new Set([
      'Status Change',
      'Investigation Note',
      'Containment Action',
      'Resolution',
    ]);

    const resolvedType =
      isSoc && allowedSocTypes.has(updateType) ? updateType : 'Investigation Note';
    const resolvedInternal = isSoc ? Boolean(isInternalOnly) : false;

    const [created] = await db
      .insert(incidentUpdates)
      .values({
        incidentId: inc.id,
        actorId: profile.id,
        updateType: resolvedType,
        message: message.trim(),
        isInternalOnly: resolvedInternal,
      })
      .returning();

    await db
      .update(incidents)
      .set({ updatedAt: new Date() })
      .where(eq(incidents.id, inc.id));

    res.status(201).json({
      update: {
        ...created,
        actor: profile,
      },
    });
  } catch (error: unknown) {
    console.error('Post incident update error:', error);
    res.status(500).json({ error: 'Failed to post update.' });
  }
});

// SOC Workbench Overview (analyst + admin)
app.get('/api/soc/overview', requireAuth, requireAnalystOrAdmin, async (_req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const allIncidents = await db
      .select()
      .from(incidents)
      .orderBy(desc(incidents.createdAt));

    const allProfiles = await db.select().from(profiles);
    const profileMap = new Map(allProfiles.map((p) => [p.id, sanitizeProfile(p)]));

    const analysts = allProfiles
      .filter((p) => p.role === 'analyst' || p.role === 'admin')
      .map(sanitizeProfile);

    const openIncidents = allIncidents.filter(
      (i) => i.status !== 'Resolved' && i.status !== 'Closed'
    );
    const criticalHighActive = openIncidents.filter(
      (i) => i.severity === 'Critical' || i.severity === 'High'
    );
    const resolvedIncidents = allIncidents.filter(
      (i) => i.status === 'Resolved' || i.status === 'Closed'
    );

    const avgResolveHours =
      resolvedIncidents.length > 0
        ? Math.round(
            resolvedIncidents.reduce((sum, inc) => {
              const diffHrs =
                (new Date(inc.updatedAt).getTime() - new Date(inc.createdAt).getTime()) /
                3600000;
              return sum + Math.max(1, diffHrs);
            }, 0) / resolvedIncidents.length
          )
        : 0;

    const advisories = await db
      .select()
      .from(securityAdvisories)
      .orderBy(desc(securityAdvisories.publishedAt));

    res.json({
      kpis: {
        openIncidents: openIncidents.length,
        criticalHighActive: criticalHighActive.length,
        avgResolveHours,
        totalReports: allIncidents.length,
      },
      incidents: allIncidents.map((inc) => ({
        ...inc,
        reporter: profileMap.get(inc.reporterId) ?? null,
        assignedAnalyst: inc.assignedAnalystId
          ? profileMap.get(inc.assignedAnalystId) ?? null
          : null,
      })),
      analysts,
      advisories,
    });
  } catch (error: unknown) {
    console.error('SOC overview error:', error);
    res.status(500).json({ error: 'Failed to load SOC workbench.' });
  }
});

// SOC: Triage / Assign / Advance Status / Resolution Summary
app.patch('/api/soc/incidents/:id', requireAuth, requireAnalystOrAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const actor = req.profile!;
    const incidentId = String(req.params.id);

    const rows = await db
      .select()
      .from(incidents)
      .where(eq(incidents.id, incidentId))
      .limit(1);

    const existing = rows[0];
    if (!existing) {
      return res.status(404).json({ error: 'Incident not found.' });
    }

    const { assignedAnalystId, severity, status, resolutionSummary } = req.body ?? {};

    const nextSeverity = VALID_SEVERITIES.has(severity) ? severity : existing.severity;
    const nextStatus = VALID_STATUSES.has(status) ? status : existing.status;
    const nextAnalystId =
      assignedAnalystId === null
        ? null
        : typeof assignedAnalystId === 'string' && assignedAnalystId
        ? assignedAnalystId
        : existing.assignedAnalystId;
    const nextResolution =
      typeof resolutionSummary === 'string'
        ? resolutionSummary.trim() || null
        : existing.resolutionSummary;

    const [updated] = await db
      .update(incidents)
      .set({
        assignedAnalystId: nextAnalystId,
        severity: nextSeverity,
        status: nextStatus,
        resolutionSummary: nextResolution,
        updatedAt: new Date(),
      })
      .where(eq(incidents.id, existing.id))
      .returning();

    const changes: string[] = [];
    if (nextStatus !== existing.status) {
      changes.push(`Status changed from ${existing.status} to ${nextStatus}`);
    }
    if (nextSeverity !== existing.severity) {
      changes.push(`Severity updated to ${nextSeverity}`);
    }
    if (nextAnalystId !== existing.assignedAnalystId) {
      if (nextAnalystId) {
        const [analystRow] = await db
          .select({ fullName: profiles.fullName })
          .from(profiles)
          .where(eq(profiles.id, nextAnalystId))
          .limit(1);
        changes.push(`Assigned to ${analystRow?.fullName ?? 'SOC Analyst'}`);
      } else {
        changes.push('Unassigned analyst');
      }
    }
    if (nextResolution && nextResolution !== existing.resolutionSummary) {
      changes.push(`Resolution recorded: ${nextResolution}`);
    }

    if (changes.length > 0) {
      await db.insert(incidentUpdates).values({
        incidentId: existing.id,
        actorId: actor.id,
        updateType:
          nextStatus === 'Resolved' || nextStatus === 'Closed'
            ? 'Resolution'
            : 'Status Change',
        message: `${changes.join('. ')}.`,
        isInternalOnly: false,
      });
    }

    res.json({ incident: updated });
  } catch (error: unknown) {
    console.error('SOC update incident error:', error);
    res.status(500).json({ error: 'Failed to update incident.' });
  }
});

// SOC: Publish Campus Security Advisory
app.post('/api/soc/advisories', requireAuth, requireAnalystOrAdmin, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const { title, severity, summary, recommendedAction } = req.body ?? {};
    if (
      typeof title !== 'string' ||
      title.trim().length < 5 ||
      !VALID_SEVERITIES.has(severity) ||
      typeof summary !== 'string' ||
      summary.trim().length < 10 ||
      typeof recommendedAction !== 'string' ||
      recommendedAction.trim().length < 5
    ) {
      return res.status(400).json({
        error: 'Provide title, severity, summary, and recommended action for the advisory.',
      });
    }

    const [created] = await db
      .insert(securityAdvisories)
      .values({
        title: title.trim(),
        severity,
        summary: summary.trim(),
        recommendedAction: recommendedAction.trim(),
      })
      .returning();

    res.status(201).json({ advisory: created });
  } catch (error: unknown) {
    console.error('Publish advisory error:', error);
    res.status(500).json({ error: 'Failed to publish campus security advisory.' });
  }
});

// Admin: User & Role Management
app.get('/api/admin/users', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const rows = await db.select().from(profiles).orderBy(asc(profiles.fullName));
    res.json({ users: rows.map(sanitizeProfile) });
  } catch (error: unknown) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = String(req.params.id);
    const nextRole = req.body?.role;
    if (!['reporter', 'analyst', 'admin'].includes(nextRole)) {
      return res.status(400).json({ error: 'Invalid role selected.' });
    }
    if (targetId === req.profile!.id && nextRole !== 'admin') {
      return res.status(400).json({ error: 'You cannot demote your own active admin session.' });
    }

    const [updated] = await db
      .update(profiles)
      .set({ role: nextRole })
      .where(eq(profiles.id, targetId))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({ user: sanitizeProfile(updated) });
  } catch (error: unknown) {
    console.error('Update user role error:', error);
    res.status(500).json({ error: 'Failed to update user role.' });
  }
});

// Analytics & Trends endpoint
app.get('/api/analytics', requireAuth, async (_req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const allIncidents = await db.select().from(incidents);

    const countBy = (keyFn: (inc: typeof incidents.$inferSelect) => string) => {
      const map = new Map<string, number>();
      for (const inc of allIncidents) {
        const k = keyFn(inc);
        map.set(k, (map.get(k) ?? 0) + 1);
      }
      return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
    };

    const resolvedCount = allIncidents.filter(
      (i) => i.status === 'Resolved' || i.status === 'Closed'
    ).length;

    res.json({
      totals: {
        totalIncidents: allIncidents.length,
        openIncidents: allIncidents.length - resolvedCount,
        resolvedCount,
        resolutionRate:
          allIncidents.length > 0
            ? Math.round((resolvedCount / allIncidents.length) * 100)
            : 0,
      },
      byCategory: countBy((i) => i.category),
      bySeverity: ['Critical', 'High', 'Medium', 'Low'].map((sev) => ({
        name: sev,
        count: allIncidents.filter((i) => i.severity === sev).length,
      })),
      byStatus: ['Submitted', 'Triaged', 'Investigating', 'Contained', 'Resolved', 'Closed'].map(
        (st) => ({
          name: st,
          count: allIncidents.filter((i) => i.status === st).length,
        })
      ),
      byLocation: countBy((i) => i.campusLocation),
    });
  } catch (error: unknown) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({ error: 'Failed to load incident analytics.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FUD-CSIRT Portal listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});

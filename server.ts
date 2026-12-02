import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  learningModules,
  phishingAttempts,
  phishingScenarios,
  profiles,
  userModuleProgress,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  type AuthRequest,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  sanitizeProfile,
  signSessionToken,
  verifyPassword,
} from './src/lib/auth-server.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public landing preview (non-sensitive teaser scenarios & counts)
app.get('/api/public/preview', async (_req, res) => {
  try {
    await ensureSeeded();
    const scenarios = await db
      .select({
        id: phishingScenarios.id,
        channel: phishingScenarios.channel,
        senderName: phishingScenarios.senderName,
        senderAddressOrNumber: phishingScenarios.senderAddressOrNumber,
        subject: phishingScenarios.subject,
        body: phishingScenarios.body,
        suspiciousLink: phishingScenarios.suspiciousLink,
        difficulty: phishingScenarios.difficulty,
        isPhishing: phishingScenarios.isPhishing,
        redFlags: phishingScenarios.redFlags,
      })
      .from(phishingScenarios)
      .orderBy(asc(phishingScenarios.createdAt))
      .limit(3);

    const modules = await db
      .select({
        id: learningModules.id,
        title: learningModules.title,
        category: learningModules.category,
        durationMins: learningModules.durationMins,
      })
      .from(learningModules)
      .orderBy(asc(learningModules.sortOrder));

    res.json({
      previewScenarios: scenarios,
      modulesSummary: modules,
    });
  } catch (error: unknown) {
    console.error('Public preview error:', error);
    res.status(500).json({ error: 'Unable to load threat preview right now.' });
  }
});

// Register with Email + Password
app.post('/api/auth/register', async (req, res) => {
  try {
    await ensureSeeded();
    const { fullName, email, password } = req.body ?? {};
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
        role: 'user',
        cyberScore: 50,
        badges: [],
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

// Demo Sign-In (strictly scoped to seeded isDemo = true profiles for project defense demonstration)
app.post('/api/auth/demo', async (req, res) => {
  try {
    await ensureSeeded();
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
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

// Sync Firebase Google Sign-In user to PostgreSQL profile
app.post('/api/auth/firebase-sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    res.json({ profile: req.profile });
  } catch (error: unknown) {
    console.error('Firebase sync error:', error);
    res.status(500).json({ error: 'Failed to synchronize account profile.' });
  }
});

// Current User Profile + Dashboard Stats
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const profile = req.profile!;

    const progressRows = await db
      .select()
      .from(userModuleProgress)
      .where(eq(userModuleProgress.userId, profile.id));

    const attempts = await db
      .select()
      .from(phishingAttempts)
      .where(eq(phishingAttempts.userId, profile.id))
      .orderBy(desc(phishingAttempts.createdAt));

    const [{ value: totalModules }] = await db
      .select({ value: sql<number>`cast(count(*) as int)` })
      .from(learningModules);

    const [{ value: totalScenarios }] = await db
      .select({ value: sql<number>`cast(count(*) as int)` })
      .from(phishingScenarios);

    const completedModules = progressRows.filter((p) => p.completed).length;
    const totalAttempts = attempts.length;
    const correctAttempts = attempts.filter((a) => a.isCorrect).length;
    const detectionAccuracy =
      totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

    res.json({
      profile,
      stats: {
        completedModules,
        totalModules,
        totalAttempts,
        correctAttempts,
        detectionAccuracy,
        totalScenarios,
      },
      progress: progressRows,
      attempts,
    });
  } catch (error: unknown) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to load user profile.' });
  }
});

// Learning Modules + User Progress
app.get('/api/modules', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const modules = await db
      .select()
      .from(learningModules)
      .orderBy(asc(learningModules.sortOrder), asc(learningModules.createdAt));

    let progressMap: Record<string, { completed: boolean; quizScore: number; completedAt: Date }> = {};
    if (req.profile) {
      const progressRows = await db
        .select()
        .from(userModuleProgress)
        .where(eq(userModuleProgress.userId, req.profile.id));
      for (const row of progressRows) {
        progressMap[row.moduleId] = {
          completed: row.completed,
          quizScore: row.quizScore,
          completedAt: row.completedAt,
        };
      }
    }

    res.json({
      modules: modules.map((m) => ({
        ...m,
        progress: progressMap[m.id] || null,
      })),
    });
  } catch (error: unknown) {
    console.error('Modules fetch error:', error);
    res.status(500).json({ error: 'Failed to load learning modules.' });
  }
});

// Submit Learning Module Quiz
app.post('/api/modules/:id/submit-quiz', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const moduleId = String(req.params.id);
    const answers = req.body?.answers;

    const moduleRows = await db
      .select()
      .from(learningModules)
      .where(eq(learningModules.id, moduleId))
      .limit(1);

    const mod = moduleRows[0];
    if (!mod) {
      return res.status(404).json({ error: 'Learning module not found.' });
    }

    if (!Array.isArray(answers) || answers.length !== mod.quizQuestions.length) {
      return res.status(400).json({ error: 'Please answer every question before submitting.' });
    }

    let correctCount = 0;
    const results = mod.quizQuestions.map((q, idx) => {
      const selected = Number(answers[idx]);
      const isCorrect = selected === q.correct_index;
      if (isCorrect) correctCount++;
      return {
        questionIndex: idx,
        selected,
        correctIndex: q.correct_index,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const scorePercent = Math.round((correctCount / mod.quizQuestions.length) * 100);
    const passed = scorePercent >= 67;

    const existingProgress = await db
      .select()
      .from(userModuleProgress)
      .where(
        and(
          eq(userModuleProgress.userId, req.profile!.id),
          eq(userModuleProgress.moduleId, mod.id)
        )
      )
      .limit(1);

    const wasAlreadyCompleted = existingProgress[0]?.completed ?? false;

    await db
      .insert(userModuleProgress)
      .values({
        userId: req.profile!.id,
        moduleId: mod.id,
        completed: passed || wasAlreadyCompleted,
        quizScore: Math.max(scorePercent, existingProgress[0]?.quizScore ?? 0),
        completedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [userModuleProgress.userId, userModuleProgress.moduleId],
        set: {
          completed: passed || wasAlreadyCompleted,
          quizScore: Math.max(scorePercent, existingProgress[0]?.quizScore ?? 0),
          completedAt: new Date(),
        },
      });

    // Update cyber_score (+5 on first completion) and badges
    const allCompleted = await db
      .select()
      .from(userModuleProgress)
      .where(
        and(
          eq(userModuleProgress.userId, req.profile!.id),
          eq(userModuleProgress.completed, true)
        )
      );

    const [currentProfile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, req.profile!.id))
      .limit(1);

    let updatedScore = currentProfile.cyberScore;
    if (passed && !wasAlreadyCompleted) {
      updatedScore = Math.min(100, updatedScore + 5);
    }

    const badgeSet = new Set<string>(currentProfile.badges ?? []);
    const newBadges: string[] = [];
    const maybeAddBadge = (name: string) => {
      if (!badgeSet.has(name)) {
        badgeSet.add(name);
        newBadges.push(name);
      }
    };

    if (passed) {
      if (mod.title.toLowerCase().includes('2fa') || mod.category === 'Authentication') {
        maybeAddBadge('2FA Defender');
      }
      if (mod.title.toLowerCase().includes('bvn') || mod.category === 'Financial Security') {
        maybeAddBadge('BVN Guardian');
      }
      if (allCompleted.length >= 4) {
        maybeAddBadge('Cyber Academy Graduate');
      }
    }

    const [updatedProfile] = await db
      .update(profiles)
      .set({
        cyberScore: updatedScore,
        badges: Array.from(badgeSet),
      })
      .where(eq(profiles.id, req.profile!.id))
      .returning();

    res.json({
      scorePercent,
      passed,
      results,
      newBadges,
      profile: sanitizeProfile(updatedProfile),
    });
  } catch (error: unknown) {
    console.error('Submit quiz error:', error);
    res.status(500).json({ error: 'Failed to grade module quiz.' });
  }
});

// Phishing Scenarios for Simulator
app.get('/api/scenarios', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const scenarios = await db
      .select()
      .from(phishingScenarios)
      .orderBy(asc(phishingScenarios.createdAt));

    const userAttempts = await db
      .select()
      .from(phishingAttempts)
      .where(eq(phishingAttempts.userId, req.profile!.id))
      .orderBy(desc(phishingAttempts.createdAt));

    const latestAttemptByScenario = new Map<string, typeof phishingAttempts.$inferSelect>();
    for (const attempt of userAttempts) {
      if (!latestAttemptByScenario.has(attempt.scenarioId)) {
        latestAttemptByScenario.set(attempt.scenarioId, attempt);
      }
    }

    res.json({
      scenarios: scenarios.map((s) => {
        const attempt = latestAttemptByScenario.get(s.id);
        return {
          id: s.id,
          channel: s.channel,
          senderName: s.senderName,
          senderAddressOrNumber: s.senderAddressOrNumber,
          subject: s.subject,
          body: s.body,
          suspiciousLink: s.suspiciousLink,
          difficulty: s.difficulty,
          // Reveal verdict & red flags only if the user already attempted this scenario
          attempted: Boolean(attempt),
          lastAttempt: attempt
            ? {
                userVerdict: attempt.userVerdict,
                isCorrect: attempt.isCorrect,
                createdAt: attempt.createdAt,
              }
            : null,
          isPhishing: attempt ? s.isPhishing : undefined,
          redFlags: attempt ? s.redFlags : undefined,
        };
      }),
    });
  } catch (error: unknown) {
    console.error('Scenarios fetch error:', error);
    res.status(500).json({ error: 'Failed to load phishing scenarios.' });
  }
});

// Submit Phishing Simulator Attempt
app.post('/api/scenarios/:id/attempt', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const scenarioId = String(req.params.id);
    const verdict = req.body?.verdict;
    if (verdict !== 'phishing' && verdict !== 'safe') {
      return res.status(400).json({ error: 'Verdict must be either "phishing" or "safe".' });
    }

    const rows = await db
      .select()
      .from(phishingScenarios)
      .where(eq(phishingScenarios.id, scenarioId))
      .limit(1);

    const scenario = rows[0];
    if (!scenario) {
      return res.status(404).json({ error: 'Scenario not found.' });
    }

    const expectedVerdict = scenario.isPhishing ? 'phishing' : 'safe';
    const isCorrect = verdict === expectedVerdict;
    const scoreDelta = isCorrect ? 5 : -5;

    await db.insert(phishingAttempts).values({
      userId: req.profile!.id,
      scenarioId: scenario.id,
      userVerdict: verdict,
      isCorrect,
    });

    const [currentProfile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, req.profile!.id))
      .limit(1);

    const nextScore = Math.max(0, Math.min(100, currentProfile.cyberScore + scoreDelta));

    const allAttempts = await db
      .select()
      .from(phishingAttempts)
      .where(eq(phishingAttempts.userId, req.profile!.id));

    const correctTotal = allAttempts.filter((a) => a.isCorrect).length;
    const accuracy = allAttempts.length > 0 ? correctTotal / allAttempts.length : 0;

    const badgeSet = new Set<string>(currentProfile.badges ?? []);
    const newBadges: string[] = [];
    if (correctTotal >= 3 && !badgeSet.has('Phish Spotter')) {
      badgeSet.add('Phish Spotter');
      newBadges.push('Phish Spotter');
    }
    if (correctTotal >= 6 && accuracy >= 0.75 && !badgeSet.has('Scam Proof')) {
      badgeSet.add('Scam Proof');
      newBadges.push('Scam Proof');
    }

    const [updatedProfile] = await db
      .update(profiles)
      .set({
        cyberScore: nextScore,
        badges: Array.from(badgeSet),
      })
      .where(eq(profiles.id, req.profile!.id))
      .returning();

    res.json({
      isCorrect,
      scoreDelta,
      isPhishing: scenario.isPhishing,
      redFlags: scenario.redFlags,
      newBadges,
      profile: sanitizeProfile(updatedProfile),
    });
  } catch (error: unknown) {
    console.error('Submit attempt error:', error);
    res.status(500).json({ error: 'Failed to record simulator decision.' });
  }
});

// Admin Analytics
app.get('/api/admin/analytics', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    await ensureSeeded();

    const allProfiles = await db.select().from(profiles);
    const allAttempts = await db.select().from(phishingAttempts);
    const allScenarios = await db.select().from(phishingScenarios);
    const allModules = await db
      .select()
      .from(learningModules)
      .orderBy(asc(learningModules.sortOrder));

    const totalUsers = allProfiles.length;
    const avgCyberScore =
      totalUsers > 0
        ? Math.round(allProfiles.reduce((acc, p) => acc + p.cyberScore, 0) / totalUsers)
        : 0;

    const totalAttempts = allAttempts.length;
    const failedAttempts = allAttempts.filter((a) => !a.isCorrect).length;
    const overallFailRate =
      totalAttempts > 0 ? Math.round((failedAttempts / totalAttempts) * 100) : 0;

    const scenarioStats = allScenarios.map((scenario) => {
      const sAttempts = allAttempts.filter((a) => a.scenarioId === scenario.id);
      const sFailed = sAttempts.filter((a) => !a.isCorrect).length;
      const failRate =
        sAttempts.length > 0 ? Math.round((sFailed / sAttempts.length) * 100) : 0;
      return {
        id: scenario.id,
        label:
          scenario.senderName.length > 20
            ? scenario.senderName.slice(0, 18) + '…'
            : scenario.senderName,
        senderName: scenario.senderName,
        channel: scenario.channel,
        difficulty: scenario.difficulty,
        isPhishing: scenario.isPhishing,
        totalAttempts: sAttempts.length,
        failedAttempts: sFailed,
        failRate,
      };
    });

    const mostFailedScenarios = [...scenarioStats]
      .sort((a, b) => b.failedAttempts - a.failedAttempts || b.failRate - a.failRate)
      .slice(0, 6);

    res.json({
      metrics: {
        totalUsers,
        avgCyberScore,
        overallFailRate,
        totalAttempts,
        totalScenarios: allScenarios.length,
        totalModules: allModules.length,
      },
      mostFailedScenarios,
      scenarios: allScenarios,
      modules: allModules,
    });
  } catch (error: unknown) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ error: 'Failed to load admin analytics.' });
  }
});

// Admin: Create Phishing Scenario
app.post('/api/admin/scenarios', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const {
      channel,
      senderName,
      senderAddressOrNumber,
      subject,
      body,
      suspiciousLink,
      isPhishing,
      redFlags,
      difficulty,
    } = req.body ?? {};

    if (
      !['email', 'sms', 'whatsapp'].includes(channel) ||
      typeof senderName !== 'string' ||
      !senderName.trim() ||
      typeof senderAddressOrNumber !== 'string' ||
      !senderAddressOrNumber.trim() ||
      typeof body !== 'string' ||
      !body.trim() ||
      typeof isPhishing !== 'boolean' ||
      !Array.isArray(redFlags) ||
      redFlags.length === 0 ||
      !['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)
    ) {
      return res.status(400).json({ error: 'All scenario fields and at least one red flag are required.' });
    }

    const [created] = await db
      .insert(phishingScenarios)
      .values({
        channel,
        senderName: senderName.trim(),
        senderAddressOrNumber: senderAddressOrNumber.trim(),
        subject: typeof subject === 'string' && subject.trim() ? subject.trim() : null,
        body: body.trim(),
        suspiciousLink:
          typeof suspiciousLink === 'string' && suspiciousLink.trim()
            ? suspiciousLink.trim()
            : null,
        isPhishing,
        redFlags: redFlags.map((r) => String(r).trim()).filter(Boolean),
        difficulty,
      })
      .returning();

    res.status(201).json({ scenario: created });
  } catch (error: unknown) {
    console.error('Create scenario error:', error);
    res.status(500).json({ error: 'Failed to create phishing scenario.' });
  }
});

// Admin: Create Learning Module
app.post('/api/admin/modules', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { title, category, summary, contentMarkdown, durationMins, quizQuestions } = req.body ?? {};

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof category !== 'string' ||
      !category.trim() ||
      typeof summary !== 'string' ||
      !summary.trim() ||
      typeof contentMarkdown !== 'string' ||
      !contentMarkdown.trim() ||
      !Number.isFinite(Number(durationMins)) ||
      !Array.isArray(quizQuestions) ||
      quizQuestions.length === 0
    ) {
      return res.status(400).json({ error: 'Provide module details and at least one quiz question.' });
    }

    const [created] = await db
      .insert(learningModules)
      .values({
        title: title.trim(),
        category: category.trim(),
        summary: summary.trim(),
        contentMarkdown: contentMarkdown.trim(),
        durationMins: Math.max(1, Math.round(Number(durationMins))),
        quizQuestions,
        sortOrder: 99,
      })
      .returning();

    res.status(201).json({ module: created });
  } catch (error: unknown) {
    console.error('Create module error:', error);
    res.status(500).json({ error: 'Failed to create learning module.' });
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
    console.log(`CyberGuard NG server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});

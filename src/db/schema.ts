import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export const profiles = pgTable('profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('user'),
  cyberScore: integer('cyber_score').notNull().default(50),
  badges: jsonb('badges').$type<string[]>().notNull().default([]),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const learningModules = pgTable('learning_modules', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  contentMarkdown: text('content_markdown').notNull(),
  durationMins: integer('duration_mins').notNull(),
  quizQuestions: jsonb('quiz_questions').$type<QuizQuestion[]>().notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userModuleProgress = pgTable(
  'user_module_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    moduleId: uuid('module_id')
      .references(() => learningModules.id, { onDelete: 'cascade' })
      .notNull(),
    completed: boolean('completed').notNull().default(false),
    quizScore: integer('quiz_score').notNull().default(0),
    completedAt: timestamp('completed_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_module_unique_idx').on(table.userId, table.moduleId)]
);

export const phishingScenarios = pgTable('phishing_scenarios', {
  id: uuid('id').defaultRandom().primaryKey(),
  channel: text('channel').notNull(), // 'email' | 'sms' | 'whatsapp'
  senderName: text('sender_name').notNull(),
  senderAddressOrNumber: text('sender_address_or_number').notNull(),
  subject: text('subject'),
  body: text('body').notNull(),
  suspiciousLink: text('suspicious_link'),
  isPhishing: boolean('is_phishing').notNull(),
  redFlags: jsonb('red_flags').$type<string[]>().notNull(),
  difficulty: text('difficulty').notNull(), // 'Beginner' | 'Intermediate' | 'Advanced'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const phishingAttempts = pgTable('phishing_attempts', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  scenarioId: uuid('scenario_id')
    .references(() => phishingScenarios.id, { onDelete: 'cascade' })
    .notNull(),
  userVerdict: text('user_verdict').notNull(), // 'phishing' | 'safe'
  isCorrect: boolean('is_correct').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const profilesRelations = relations(profiles, ({ many }) => ({
  moduleProgress: many(userModuleProgress),
  phishingAttempts: many(phishingAttempts),
}));

export const learningModulesRelations = relations(learningModules, ({ many }) => ({
  progressRecords: many(userModuleProgress),
}));

export const userModuleProgressRelations = relations(userModuleProgress, ({ one }) => ({
  user: one(profiles, {
    fields: [userModuleProgress.userId],
    references: [profiles.id],
  }),
  module: one(learningModules, {
    fields: [userModuleProgress.moduleId],
    references: [learningModules.id],
  }),
}));

export const phishingScenariosRelations = relations(phishingScenarios, ({ many }) => ({
  attempts: many(phishingAttempts),
}));

export const phishingAttemptsRelations = relations(phishingAttempts, ({ one }) => ({
  user: one(profiles, {
    fields: [phishingAttempts.userId],
    references: [profiles.id],
  }),
  scenario: one(phishingScenarios, {
    fields: [phishingAttempts.scenarioId],
    references: [phishingScenarios.id],
  }),
}));

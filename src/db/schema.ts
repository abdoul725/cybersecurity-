import { relations } from 'drizzle-orm';
import {
  boolean,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable('fud_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('reporter'), // 'reporter' | 'analyst' | 'admin'
  affiliation: text('affiliation').notNull().default('Student'),
  departmentOrFaculty: text('department_or_faculty')
    .notNull()
    .default('Faculty of Computing and Information Technology'),
  staffOrRegNo: text('staff_or_reg_no'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const incidents = pgTable('fud_incidents', {
  id: uuid('id').defaultRandom().primaryKey(),
  trackingCode: text('tracking_code').notNull().unique(),
  reporterId: uuid('reporter_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  assignedAnalystId: uuid('assigned_analyst_id').references(() => profiles.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  category: text('category').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('Submitted'),
  affectedSystem: text('affected_system').notNull(),
  campusLocation: text('campus_location').notNull(),
  description: text('description').notNull(),
  iocNotes: text('ioc_notes'),
  resolutionSummary: text('resolution_summary'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const incidentUpdates = pgTable('fud_incident_updates', {
  id: uuid('id').defaultRandom().primaryKey(),
  incidentId: uuid('incident_id')
    .references(() => incidents.id, { onDelete: 'cascade' })
    .notNull(),
  actorId: uuid('actor_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull(),
  updateType: text('update_type').notNull(),
  message: text('message').notNull(),
  isInternalOnly: boolean('is_internal_only').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const securityAdvisories = pgTable('fud_security_advisories', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  severity: text('severity').notNull(),
  summary: text('summary').notNull(),
  recommendedAction: text('recommended_action').notNull(),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
});

export const profilesRelations = relations(profiles, ({ many }) => ({
  reportedIncidents: many(incidents, { relationName: 'reporter' }),
  assignedIncidents: many(incidents, { relationName: 'analyst' }),
  updates: many(incidentUpdates),
}));

export const incidentsRelations = relations(incidents, ({ one, many }) => ({
  reporter: one(profiles, {
    fields: [incidents.reporterId],
    references: [profiles.id],
    relationName: 'reporter',
  }),
  assignedAnalyst: one(profiles, {
    fields: [incidents.assignedAnalystId],
    references: [profiles.id],
    relationName: 'analyst',
  }),
  updates: many(incidentUpdates),
}));

export const incidentUpdatesRelations = relations(incidentUpdates, ({ one }) => ({
  incident: one(incidents, {
    fields: [incidentUpdates.incidentId],
    references: [incidents.id],
  }),
  actor: one(profiles, {
    fields: [incidentUpdates.actorId],
    references: [profiles.id],
  }),
}));

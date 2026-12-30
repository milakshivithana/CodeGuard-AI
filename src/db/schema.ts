import {
  bigint,
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { CATEGORIES, ISSUE_TYPES, SEVERITIES } from "../lib/review-types";

export const repositories = pgTable("repositories", {
  // GitHub's own repository id, so renames don't break anything.
  id: bigint({ mode: "number" }).primaryKey(),
  installationId: bigint({ mode: "number" }).notNull(),
  fullName: text().notNull(),
  isPrivate: boolean().notNull().default(false),
  active: boolean().notNull().default(true),
  minSeverity: text({ enum: SEVERITIES }).notNull().default("low"),
  ignorePatterns: text().array().notNull().default([]),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable(
  "reviews",
  {
    id: serial().primaryKey(),
    repositoryId: bigint({ mode: "number" })
      .notNull()
      .references(() => repositories.id, { onDelete: "cascade" }),
    prNumber: integer().notNull(),
    prTitle: text().notNull(),
    prAuthor: text().notNull(),
    headSha: text().notNull(),
    status: text({ enum: ["queued", "processing", "completed", "failed"] })
      .notNull()
      .default("queued"),
    summary: text(),
    score: integer(),
    error: text(),
    commentId: bigint({ mode: "number" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp({ withTimezone: true }),
  },
  // One review per commit, even if GitHub delivers the same event twice.
  (table) => [unique().on(table.repositoryId, table.prNumber, table.headSha)],
);

export const findings = pgTable("findings", {
  id: serial().primaryKey(),
  reviewId: integer()
    .notNull()
    .references(() => reviews.id, { onDelete: "cascade" }),
  file: text().notNull(),
  line: integer().notNull(),
  category: text({ enum: CATEGORIES }).notNull(),
  severity: text({ enum: SEVERITIES }).notNull(),
  issueType: text({ enum: ISSUE_TYPES }).notNull(),
  title: text().notNull(),
  explanation: text().notNull(),
  suggestion: text().notNull(),
});
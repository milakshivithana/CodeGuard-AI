"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { repositories } from "@/db/schema";
import { getAccessibleRepos } from "@/lib/access";
import { SEVERITIES } from "@/lib/review-types";

const settingsSchema = z.object({
  id: z.coerce.number().int(),
  minSeverity: z.enum(SEVERITIES),
  ignorePatterns: z.string().transform((text) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 50),
  ),
});

export async function saveSettings(formData: FormData) {
  const { id, ...settings } = settingsSchema.parse(Object.fromEntries(formData));

  // Anyone can call a server action directly, so check permission here too.
  const repos = await getAccessibleRepos();
  if (!repos.some((repo) => repo.id === id && repo.canEdit)) {
    throw new Error("You need write access to change these rules.");
  }

  await db.update(repositories).set(settings).where(eq(repositories.id, id));
  redirect(`/repos/${id}`);
}
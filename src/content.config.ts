import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    image: z.string().optional(),
    status: z.string(),
    stack: z.array(z.string()),
    order: z.number(),
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/notes' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    image: z.string().optional(),
    date: z.coerce.date(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './content' }),
  schema: z.object({ title: z.string() }),
});

const travel = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/travel' }),
  schema: z.object({
    order: z.number().default(99),
    title: z.string(),
    summary: z.string(),
    image: z.string().optional(),
    date: z.coerce.date().optional(),
  }),
});

export const collections = { projects, notes, pages, travel };

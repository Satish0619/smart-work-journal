import { z } from 'zod';

export const WorkItemCategorySchema = z.enum(['work', 'personal']);

export const WorkItemTypeSchema = z.enum([
  'development',
  'defect',
  'meeting',
  'research',
  'learning',
  'other',
  'health',
  'errand',
  'family',
  'finance',
  'personal-learning',
  'personal-other',
]);

export const ActivitySchema = z.enum(['learning', 'gym', 'book-reading']);

export const WorkItemSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  category: WorkItemCategorySchema,
  type: WorkItemTypeSchema,
  completed: z.boolean(),
});

export const TodoSchema = z.object({
  text: z.string().min(1),
  done: z.boolean(),
});

export const WorkLogSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  summary: z.string().optional().default(''),
  workItems: z.array(WorkItemSchema).default([]),
  notes: z.string().optional().default(''),
  activities: z.array(ActivitySchema).default([]),
  todos: z.array(TodoSchema).default([]),
});

export const UpdateWorkLogSchema = z.object({
  summary: z.string().optional(),
  workItems: z.array(WorkItemSchema).optional(),
  notes: z.string().optional(),
  activities: z.array(ActivitySchema).optional(),
  todos: z.array(TodoSchema).optional(),
});

export type WorkLogInput = z.infer<typeof WorkLogSchema>;
export type UpdateWorkLogInput = z.infer<typeof UpdateWorkLogSchema>;

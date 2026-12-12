import mongoose, { Schema, Document, Model } from 'mongoose';
import { WorkItemType, WorkItemCategory, PersonalActivity } from '@/types/workLog';

interface IWorkItem {
  description: string;
  category: WorkItemCategory;
  type: WorkItemType;
  completed: boolean;
}

export interface IWorkLog extends Document {
  date: string;
  summary: string;
  workItems: IWorkItem[];
  notes: string;
  activities: PersonalActivity[];
  todos: { text: string; done: boolean }[];
  todosCarriedOver: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WorkItemSchema = new Schema<IWorkItem>(
  {
    description: { type: String, required: true },
    category: {
      type: String,
      enum: ['work', 'personal'],
      default: 'work',
      required: true,
    },
    type: {
      type: String,
      enum: [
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
      ],
      required: true,
    },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const TodoSchema = new Schema(
  {
    text: { type: String, required: true },
    done: { type: Boolean, default: false },
  },
  { _id: true }
);

const WorkLogSchema = new Schema<IWorkLog>(
  {
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      unique: true,
    },
    summary: { type: String, default: '' },
    workItems: { type: [WorkItemSchema], default: [] },
    notes: { type: String, default: '' },
    todos: { type: [TodoSchema], default: [] },
    todosCarriedOver: { type: Boolean, default: false },
    activities: {
      type: [{ type: String, enum: ['learning', 'gym', 'book-reading'] }],
      default: [],
    },
  },
  { timestamps: true }
);

WorkLogSchema.index({ date: 1 }, { unique: true });

const WorkLog: Model<IWorkLog> =
  mongoose.models.WorkLog ?? mongoose.model<IWorkLog>('WorkLog', WorkLogSchema);

export default WorkLog;

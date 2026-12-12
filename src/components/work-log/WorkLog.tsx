'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Plus, ChevronLeft, ChevronRight, Trash2, Pencil } from 'lucide-react';
import {
  WorkLog as WorkLogType,
  WorkItem as WorkItemType,
  PersonalActivity,
  Todo,
  PERSONAL_ACTIVITIES,
} from '@/types/workLog';
import { formatDateDisplay, formatDayOfWeek, shiftDate } from '@/lib/utils';
import WorkItem from './WorkItem';
import WorkItemForm from './WorkItemForm';
import { z } from 'zod';
import { WorkItemSchema } from '@/lib/validations';

type FormValues = z.infer<typeof WorkItemSchema>;
type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface WorkLogProps {
  date: string;
  initial: WorkLogType | null;
  initialTodos: Todo[];
}

export default function WorkLog({ date, initial, initialTodos }: WorkLogProps) {
  const [workItems, setWorkItems] = useState<WorkItemType[]>(initial?.workItems ?? []);

  // Track saved vs current notes to know when Save should be enabled
  const [savedNotes, setSavedNotes] = useState(initial?.notes ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const [activities, setActivities] = useState<PersonalActivity[]>(initial?.activities ?? []);

  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [newTodo, setNewTodo] = useState('');
  const [editingTodo, setEditingTodo] = useState<number | null>(null);
  const [editText, setEditText] = useState('');

  const notesRef = useRef<HTMLTextAreaElement>(null);

  // Grow the notes box to fit its content
  useEffect(() => {
    const el = notesRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [notes]);

  const [showForm, setShowForm] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  const notesDirty = notes !== savedNotes;

  const saveItems = useCallback(
    async (items: WorkItemType[], currentNotes: string, currentActivities: PersonalActivity[], currentTodos: Todo[]) => {
      try {
        const res = await fetch('/api/work-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date,
            workItems: items,
            notes: currentNotes,
            activities: currentActivities,
            todos: currentTodos,
            summary: '',
          }),
        });
        if (!res.ok) throw new Error('Save failed');
      } catch {
        // silent — work item changes are optimistic; notes has its own status
      }
    },
    [date]
  );

  const saveNotes = useCallback(async () => {
    setSaveStatus('saving');
    try {
      const res = await fetch('/api/work-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, workItems, notes, activities, todos, summary: '' }),
      });
      if (!res.ok) throw new Error('Save failed');
      setSavedNotes(notes);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('error');
    }
  }, [date, workItems, notes, activities, todos]);

  const handleAddItem = (values: FormValues) => {
    const newItems = [...workItems, values as WorkItemType];
    setWorkItems(newItems);
    setShowForm(false);
    saveItems(newItems, notes, activities, todos);
  };

  const handleUpdateItem = (index: number, values: FormValues) => {
    const newItems = workItems.map((item, i) =>
      i === index ? { ...item, ...values } : item
    );
    setWorkItems(newItems);
    saveItems(newItems, notes, activities, todos);
  };

  const handleDeleteItem = (index: number) => {
    const newItems = workItems.filter((_, i) => i !== index);
    setWorkItems(newItems);
    saveItems(newItems, notes, activities, todos);
  };

  const toggleActivity = (value: PersonalActivity) => {
    const next = activities.includes(value)
      ? activities.filter((a) => a !== value)
      : [...activities, value];
    setActivities(next);
    saveItems(workItems, notes, next, todos);
  };

  const updateTodos = (next: Todo[]) => {
    setTodos(next);
    saveItems(workItems, notes, activities, next);
  };

  const startEditTodo = (index: number) => {
    setEditingTodo(index);
    setEditText(todos[index].text);
  };

  const commitEditTodo = () => {
    if (editingTodo === null) return;
    const text = editText.trim();
    if (text && text !== todos[editingTodo].text) {
      updateTodos(todos.map((t, i) => (i === editingTodo ? { ...t, text } : t)));
    }
    setEditingTodo(null);
  };

  const addTodo = () => {
    const text = newTodo.trim();
    if (!text) return;
    updateTodos([...todos, { text, done: false }]);
    setNewTodo('');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Date header */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">
            {formatDateDisplay(date)}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5">{formatDayOfWeek(date)}</p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/work-log/${shiftDate(date, -1)}`}
            className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
            Previous
          </Link>
          <Link
            href={`/work-log/${shiftDate(date, 1)}`}
            className="inline-flex items-center gap-1 text-sm px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Next
            <ChevronRight size={16} />
          </Link>
        </div>
      </div>

      {/* Daily activities card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-4">
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide mb-3">
          Activities
        </h2>
        <div className="flex flex-wrap gap-6">
          {PERSONAL_ACTIVITIES.map(({ value, label }) => (
            <label
              key={value}
              className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={activities.includes(value)}
                onChange={() => toggleActivity(value)}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Work items card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
            {"Today's Work"}
          </h2>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            <Plus size={16} />
            Add Work
          </button>
        </div>

        {showForm && (
          <div className="mb-4">
            <WorkItemForm onSave={handleAddItem} onCancel={() => setShowForm(false)} />
          </div>
        )}

        {workItems.length === 0 && !showForm ? (
          <div className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center border border-dashed border-slate-200 dark:border-slate-600 rounded-xl">
            No work logged for this day.
            <br />
            <button
              onClick={() => setShowForm(true)}
              className="mt-2 text-blue-600 dark:text-blue-400 hover:underline"
            >
              + Add Work
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {workItems.map((item, index) => (
              <WorkItem
                key={index}
                item={item}
                onUpdate={(updated) => handleUpdateItem(index, updated)}
                onDelete={() => handleDeleteItem(index)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Notes card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide mb-3">
          Notes
        </h2>
        <textarea
          ref={notesRef}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none overflow-hidden"
          placeholder="Any notes for the day…"
        />
      </div>

      {/* Save row */}
      <div className="flex items-center gap-4">
        <button
          onClick={saveNotes}
          disabled={!notesDirty || saveStatus === 'saving'}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm px-6 py-2.5 rounded-lg font-medium transition-colors"
        >
          {saveStatus === 'saving' ? 'Saving…' : 'Save'}
        </button>

        {saveStatus === 'saved' && (
          <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
            ✓ Saved
          </span>
        )}
        {saveStatus === 'error' && (
          <span className="text-sm text-red-600 dark:text-red-400">
            Unable to save.{' '}
            <button onClick={saveNotes} className="underline">
              Try again
            </button>
          </span>
        )}
      </div>

      {/* Todo card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mt-6">
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wide mb-3">
          Todo
        </h2>
        <div className="flex gap-2">
          <input
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTodo();
              }
            }}
            autoComplete="off"
            placeholder="Add a todo…"
            className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={addTodo}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer"
          >
            Add
          </button>
        </div>
        <div className="space-y-2 mt-3">
          {todos.map((todo, index) => (
            <div key={index} className="flex items-center gap-3 group">
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() =>
                  updateTodos(todos.map((t, i) => (i === index ? { ...t, done: !t.done } : t)))
                }
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              {editingTodo === index ? (
                <input
                  autoFocus
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onBlur={commitEditTodo}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEditTodo();
                    if (e.key === 'Escape') setEditingTodo(null);
                  }}
                  autoComplete="off"
                  className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <span
                  className={`flex-1 text-sm ${
                    todo.done
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {todo.text}
                </span>
              )}
              <button
                onClick={() => startEditTodo(index)}
                className="p-1 text-slate-400 hover:text-blue-600 dark:text-slate-500 dark:hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Edit todo"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={() => updateTodos(todos.filter((_, i) => i !== index))}
                className="p-1 text-slate-400 hover:text-red-600 dark:text-slate-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Delete todo"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

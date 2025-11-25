import { create } from 'zustand';
import { supabase, Task } from '../lib/supabase';

interface TaskStore {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  userId: string | null;
  fetchTasks: () => Promise<void>;
  addTask: (title: string, description: string, status: Task['status']) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  moveTask: (taskId: string, newStatus: Task['status'], newPosition: number) => Promise<void>;
  setUserId: (userId: string | null) => void;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  isLoading: false,
  error: null,
  userId: null,

  setUserId: (userId) => set({ userId }),

  fetchTasks: async () => {
    const { userId } = get();
    if (!userId) return;

    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('position', { ascending: true });

      if (error) throw error;
      set({ tasks: data || [], isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  addTask: async (title, description, status) => {
    const { userId, tasks } = get();
    if (!userId) return;

    set({ isLoading: true, error: null });
    try {
      const tasksInColumn = tasks.filter(t => t.status === status);
      const maxPosition = tasksInColumn.length > 0
        ? Math.max(...tasksInColumn.map(t => t.position))
        : -1;

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          title,
          description,
          status,
          position: maxPosition + 1,
          user_id: userId,
        })
        .select()
        .single();

      if (error) throw error;
      set({ tasks: [...tasks, data], isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  updateTask: async (id, updates) => {
    const { tasks } = get();
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      set({
        tasks: tasks.map(t => t.id === id ? data : t),
        isLoading: false,
      });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  deleteTask: async (id) => {
    const { tasks } = get();
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id);

      if (error) throw error;
      set({ tasks: tasks.filter(t => t.id !== id), isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  moveTask: async (taskId, newStatus, newPosition) => {
    const { tasks } = get();
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const oldStatus = task.status;
    const oldPosition = task.position;

    const optimisticTasks = [...tasks];
    const taskIndex = optimisticTasks.findIndex(t => t.id === taskId);
    optimisticTasks[taskIndex] = { ...task, status: newStatus, position: newPosition };

    if (oldStatus === newStatus) {
      optimisticTasks
        .filter(t => t.status === newStatus && t.id !== taskId)
        .forEach(t => {
          if (oldPosition < newPosition && t.position > oldPosition && t.position <= newPosition) {
            t.position--;
          } else if (oldPosition > newPosition && t.position >= newPosition && t.position < oldPosition) {
            t.position++;
          }
        });
    } else {
      optimisticTasks
        .filter(t => t.status === oldStatus && t.position > oldPosition)
        .forEach(t => t.position--);

      optimisticTasks
        .filter(t => t.status === newStatus && t.position >= newPosition && t.id !== taskId)
        .forEach(t => t.position++);
    }

    set({ tasks: optimisticTasks });

    try {
      const updates = optimisticTasks
        .filter(t => {
          const original = tasks.find(orig => orig.id === t.id);
          return original && (original.status !== t.status || original.position !== t.position);
        })
        .map(t => ({
          id: t.id,
          status: t.status,
          position: t.position,
        }));

      for (const update of updates) {
        await supabase
          .from('tasks')
          .update({ status: update.status, position: update.position })
          .eq('id', update.id);
      }
    } catch (error) {
      set({ tasks, error: (error as Error).message });
    }
  },
}));

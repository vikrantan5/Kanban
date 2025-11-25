import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Task } from '../lib/supabase';
import { SortableTask } from './SortableTask';

interface ColumnProps {
  title: string;
  status: Task['status'];
  tasks: Task[];
  color: string;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

const colorClasses = {
  gray: 'bg-gray-100 border-gray-300',
  blue: 'bg-blue-50 border-blue-300',
  green: 'bg-green-50 border-green-300',
};

const headerColorClasses = {
  gray: 'bg-gray-700',
  blue: 'bg-blue-600',
  green: 'bg-green-600',
};

export function Column({ title, status, tasks, color, onEditTask, onDeleteTask }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  const bgClass = colorClasses[color as keyof typeof colorClasses] || colorClasses.gray;
  const headerClass = headerColorClasses[color as keyof typeof headerColorClasses] || headerColorClasses.gray;

  return (
    <div className="flex flex-col h-full">
      <div className={`${headerClass} text-white px-4 py-3 rounded-t-lg`}>
        <h2 className="font-bold text-lg">{title}</h2>
        <span className="text-sm opacity-90">{tasks.length} tasks</span>
      </div>

      <div
        ref={setNodeRef}
        className={`flex-1 ${bgClass} border-2 ${isOver ? 'border-blue-500 bg-blue-100' : 'border-transparent'} rounded-b-lg p-4 min-h-[500px] transition-colors duration-200 overflow-y-auto`}
      >
        <SortableContext
          items={tasks.map(t => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map(task => (
            <SortableTask
              key={task.id}
              task={task}
              onEdit={() => onEditTask(task)}
              onDelete={() => onDeleteTask(task.id)}
            />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="text-center text-gray-400 mt-8">
            <p className="text-sm">No tasks yet</p>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useTaskStore } from '../store/taskStore';
import { Task } from '../lib/supabase';
import { Column } from './Column';
import { TaskCard } from './TaskCard';
import { TaskModal } from './TaskModal';

export function KanbanBoard() {
  const {
    tasks,
    isLoading,
    fetchTasks,
    addTask,
    updateTask,
    deleteTask,
    moveTask,
  } = useTaskStore();

  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 5,
      },
    })
  );

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const columns = [
    {
      title: 'To Do',
      status: 'todo' as const,
      color: 'gray',
      tasks: tasks.filter(t => t.status === 'todo').sort((a, b) => a.position - b.position),
    },
    {
      title: 'In Progress',
      status: 'inprogress' as const,
      color: 'blue',
      tasks: tasks.filter(t => t.status === 'inprogress').sort((a, b) => a.position - b.position),
    },
    {
      title: 'Completed',
      status: 'completed' as const,
      color: 'green',
      tasks: tasks.filter(t => t.status === 'completed').sort((a, b) => a.position - b.position),
    },
  ];

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.id === event.active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find(t => t.id === activeId);
    if (!activeTask) return;

    const overTask = tasks.find(t => t.id === overId);
    const overColumn = columns.find(c => c.status === overId);

    if (overTask) {
      const newStatus = overTask.status;
      const columnTasks = tasks
        .filter(t => t.status === newStatus)
        .sort((a, b) => a.position - b.position);

      const oldIndex = columnTasks.findIndex(t => t.id === activeId);
      const newIndex = columnTasks.findIndex(t => t.id === overId);

      if (activeTask.status === newStatus) {
        if (oldIndex !== newIndex) {
          const reordered = arrayMove(columnTasks, oldIndex, newIndex);
          const newPosition = reordered.findIndex(t => t.id === activeId);
          moveTask(activeId, newStatus, newPosition);
        }
      } else {
        moveTask(activeId, newStatus, newIndex);
      }
    } else if (overColumn) {
      const newStatus = overColumn.status;
      if (activeTask.status !== newStatus) {
        const columnTasks = tasks.filter(t => t.status === newStatus);
        moveTask(activeId, newStatus, columnTasks.length);
      }
    }
  };

  const handleSaveTask = async (title: string, description: string, status: Task['status']) => {
    if (editingTask) {
      await updateTask(editingTask.id, { title, description, status });
    } else {
      await addTask(title, description, status);
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleDeleteTask = async (taskId: string) => {
    if (confirm('Are you sure you want to delete this task?')) {
      await deleteTask(taskId);
    }
  };

  const handleOpenModal = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
  };

  if (isLoading && tasks.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Kanban Board</h1>
            <p className="text-gray-600">Organize your tasks with drag and drop</p>
          </div>
          <button
            onClick={handleOpenModal}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg font-medium"
          >
            <Plus size={20} />
            Add Task
          </button>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {columns.map(column => (
              <Column
                key={column.status}
                title={column.title}
                status={column.status}
                tasks={column.tasks}
                color={column.color}
                onEditTask={handleEditTask}
                onDeleteTask={handleDeleteTask}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask ? (
              <div className="rotate-3">
                <TaskCard
                  task={activeTask}
                  onEdit={() => {}}
                  onDelete={() => {}}
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      <TaskModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveTask}
        task={editingTask}
      />
    </div>
  );
}

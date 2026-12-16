import { TaskDialog } from '../components/TaskDialog';
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import type { Board, TaskSummary, BoardColumn, TaskDetail } from '../types';
import { 
  Plus, 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  MessageSquare, 
  CheckSquare, 
  MoreVertical,
  X,
  AlertCircle,
  Send,
  Trash2
} from 'lucide-react';

export const KanbanBoardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [board, setBoard] = useState<Board | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modal para Crear Tarea
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [selectedColumnId, setSelectedColumnId] = useState<string>('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<number>(2); // Medium
  const [isCreatingTask, setIsCreatingTask] = useState(false);

  // Drawer / Modal de Detalle de Tarea
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [activeTaskDetail, setActiveTaskDetail] = useState<TaskDetail | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newCommentContent, setNewCommentContent] = useState('');

  const strip = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(0);
  const operationError = "No se pudo completar la operación. Revisa tus permisos y vuelve a intentarlo.";
  const [notice, setNotice] = useState("");
  function showColumn(index: number) {
    const row = strip.current;
    const column = row?.children[index] as HTMLElement | undefined;
    if (!row || !column) return;
    row.scrollTo({ left: column.offsetLeft - row.offsetLeft, behavior: "instant" });
    setVisible(index);
  }

  const fetchBoard = async () => {
    if (!projectId) return;
    try {
      const res = await api.get<Board>(`/projects/${projectId}/board`);
      setBoard(res.data);
      if (res.data.columns.length > 0 && !selectedColumnId) {
        setSelectedColumnId(res.data.columns[0].id);
      }
    } catch (err) {
      setNotice("No se pudo abrir el tablero. Vuelve a Proyectos e inténtalo de nuevo.");
      console.error('Error fetching board:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setBoard(null);
    setVisible(0);
    setSelectedColumnId("");
    setIsLoading(true);
    fetchBoard();
  }, [projectId]);

  const fetchTaskDetail = async (taskId: string) => {
    try {
      const res = await api.get<TaskDetail>(`/tasks/${taskId}`);
      setActiveTaskDetail(res.data);
    } catch (err) {
      setNotice(operationError);
      console.error('Error fetching task detail:', err);
    }
  };

  const handleOpenTask = (taskId: string) => {
    setNewCommentContent("");
    setNewSubtaskTitle("");
    setNotice("");
    setActiveTaskId(taskId);
    fetchTaskDetail(taskId);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !taskTitle.trim() || !selectedColumnId) return;

    setIsCreatingTask(true);
    try {
      await api.post(`/projects/${projectId}/tasks`, {
        columnId: selectedColumnId,
        title: taskTitle.trim(),
        description: taskDesc.trim() || undefined,
        priority: taskPriority,
      });
      setIsCreateTaskOpen(false);
      setTaskTitle('');
      setTaskDesc('');
      fetchBoard();
    } catch (err) {
      setNotice(operationError);
      console.error('Error creating task:', err);
    } finally {
      setIsCreatingTask(false);
    }
  };

  // Drag and Drop nativo HTML5 para columnas Kanban
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    return moveTask(e.dataTransfer.getData('text/plain'), targetColumnId);
  };

  const moveTask = async (taskId: string, targetColumnId: string) => {
    if (!taskId) return;

    // Optimistic UI update
    if (board) {
      let movedTask: TaskSummary | undefined;
      const updatedColumns = board.columns.map((col) => {
        const found = col.tasks.find((t) => t.id === taskId);
        if (found) {
          movedTask = found;
          return { ...col, tasks: col.tasks.filter((t) => t.id !== taskId) };
        }
        return col;
      });

      if (movedTask) {
        const finalColumns = updatedColumns.map((col) => {
          if (col.id === targetColumnId) {
            return { ...col, tasks: [...col.tasks, movedTask!] };
          }
          return col;
        });
        setBoard({ ...board, columns: finalColumns });
      }
    }

    try {
      await api.patch(`/tasks/${taskId}`, {
        columnId: targetColumnId,
      });
      if (activeTaskId === taskId) fetchTaskDetail(taskId);
      const index = board?.columns.findIndex(c => c.id === targetColumnId) ?? -1;
      if (index >= 0 && window.innerWidth <= 640 && strip.current?.scrollTo) showColumn(index);
      setNotice("Tarea movida a " + board?.columns[index]?.name);
      fetchBoard();
    } catch (err) {
      setNotice(operationError);
      console.error('Error updating task column:', err);
      fetchBoard(); // Rollback
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTaskId || !newSubtaskTitle.trim()) return;
    try {
      await api.post(`/tasks/${activeTaskId}/subtasks`, { title: newSubtaskTitle.trim() });
      setNewSubtaskTitle('');
      fetchTaskDetail(activeTaskId);
      fetchBoard();
    } catch (err) {
      setNotice(operationError);
      console.error('Error adding subtask:', err);
    }
  };

  const handleToggleSubtask = async (subtaskId: string) => {
    if (!activeTaskId) return;
    try {
      await api.patch(`/tasks/subtasks/${subtaskId}/toggle`);
      fetchTaskDetail(activeTaskId);
      fetchBoard();
    } catch (err) {
      setNotice(operationError);
      console.error('Error toggling subtask:', err);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTaskId || !newCommentContent.trim()) return;
    try {
      await api.post(`/tasks/${activeTaskId}/comments`, { content: newCommentContent.trim() });
      setNewCommentContent('');
      fetchTaskDetail(activeTaskId);
      fetchBoard();
    } catch (err) {
      setNotice(operationError);
      console.error('Error adding comment:', err);
    }
  };

  const handleDeleteTask = async () => {
    if (!activeTaskId) return;
    if (!confirm('¿Estás seguro de eliminar permanentemente esta tarea?')) return;
    try {
      await api.delete(`/tasks/${activeTaskId}`);
      setActiveTaskId(null);
      setActiveTaskDetail(null);
      fetchBoard();
    } catch (err) {
      setNotice(operationError);
      console.error('Error deleting task:', err);
    }
  };

  const getPriorityBadge = (p: number) => {
    switch (p) {
      case 4:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/20 text-red-300 border border-red-500/30">URGENTE</span>;
      case 3:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">ALTA</span>;
      case 2:
        return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30">MEDIA</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-700 text-slate-300">BAJA</span>;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 bg-slate-900 rounded w-1/3"></div>
        <div className="grid grid-cols-4 gap-4 h-[75vh]">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="kanban flex flex-col h-[calc(100dvh-9rem)]">
      {/* Board Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            to="/projects" aria-label="Volver a proyectos"
            className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              {board?.name || 'Tablero Kanban'}
            </h1>
            <p className="text-xs text-slate-400">
              Abre una tarea para cambiarla de columna.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            if (board && board.columns.length > 0) {
              setSelectedColumnId((board.columns[visible] ?? board.columns[0]).id);
            }
            setIsCreateTaskOpen(true);
          }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva Tarea</span>
        </button>
      </div>

      <p role="status" className="text-sm text-slate-200">{notice}</p>
      <div className="flex gap-2 overflow-x-auto py-2 sm:hidden" role="group" aria-label="Ir a columna">
        {board?.columns.map((col, index) => (
          <button type="button" key={col.id} aria-pressed={index === visible}
            onClick={() => { showColumn(index); setSelectedColumnId(col.id) }}
            className="shrink-0 rounded-full border border-slate-600 px-3 text-xs aria-pressed:bg-indigo-600 aria-pressed:text-white">
            {col.name} · {col.tasks.length}
          </button>
        ))}
      </div>
      <div ref={strip} onScroll={e => {
        const row = e.currentTarget;
        const width = row.children[1] ? (row.children[1] as HTMLElement).offsetLeft - (row.children[0] as HTMLElement).offsetLeft : 0;
        if (width) setVisible(Math.round(row.scrollLeft / width));
      }} className="kanban-strip relative flex-1 overflow-x-auto pt-4 flex gap-5 items-start">
        {board?.columns.map((column) => (
          <div
            key={column.id}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.id)}
            className="kanban-column w-72 xl:w-80 shrink-0 bg-slate-900/70 border border-slate-800/80 rounded-xl flex flex-col max-h-full shadow-lg"
          >
            {/* Column Header */}
            <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: column.colorHex }}
                ></span>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {column.name}
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] text-slate-400 font-semibold">
                  {column.tasks.length}
                </span>
              </div>

              <button
                onClick={() => {
                  setSelectedColumnId(column.id);
                  setIsCreateTaskOpen(true);
                }}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
                title="Añadir tarea a esta columna"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Task Cards List */}
            <div className="p-3 overflow-y-auto space-y-3 flex-1 min-h-[120px]">
              {column.tasks.map((task) => (
                <div
                  key={task.id}
                  draggable
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenTask(task.id);
                    }
                  }}
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  onClick={() => handleOpenTask(task.id)}
                  className="bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 hover:border-indigo-500/50 rounded-lg p-3.5 shadow-sm transition-all cursor-pointer select-none group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono font-bold text-indigo-300">
                      {task.taskNumber}
                    </span>
                    {getPriorityBadge(task.priority)}
                  </div>

                  <h4 className="text-xs font-semibold text-slate-200 group-hover:text-indigo-300 transition-colors line-clamp-2">
                    {task.title}
                  </h4>

                  <div className="mt-3 pt-2.5 border-t border-slate-700 flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center gap-3">
                      {task.subtasksCount > 0 && (
                        <div className="flex items-center gap-1 text-[10px]">
                          <CheckSquare className="w-3 h-3 text-emerald-400" />
                          <span>{task.completedSubtasksCount}/{task.subtasksCount}</span>
                        </div>
                      )}
                      {task.commentsCount > 0 && (
                        <div className="flex items-center gap-1 text-[10px]">
                          <MessageSquare className="w-3 h-3" />
                          <span>{task.commentsCount}</span>
                        </div>
                      )}
                    </div>

                    {task.dueDate && (
                      <div className="flex items-center gap-1 text-[10px] text-slate-300">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(task.dueDate).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {column.tasks.length === 0 && (
                <div className="h-24 border border-dashed border-slate-800 rounded-lg flex items-center justify-center text-[11px] text-slate-400">
                  Sin tareas · Usa el botón +
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Crear Nueva Tarea */}
      {isCreateTaskOpen && (
        <TaskDialog title="Nueva tarea" onDismiss={() => setIsCreateTaskOpen(false)}>
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Nueva Tarea Kanban</h3>
            <p className="text-xs text-slate-400 mb-5">
              Elige la columna y la prioridad para tu tarea.
            </p>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Título de la Tarea *
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  aria-label="Título de la tarea" placeholder="Ej: Implementar el pago móvil"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Columna de Destino
                </label>
                <select aria-label="Columna de la tarea"
                  value={selectedColumnId}
                  onChange={(e) => setSelectedColumnId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  {board?.columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Prioridad
                </label>
                <select aria-label="Prioridad de la tarea"
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value={1}>Baja</option>
                  <option value={2}>Media</option>
                  <option value={3}>Alta</option>
                  <option value={4}>Urgente</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Descripción Detallada
                </label>
                <textarea
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  aria-label="Descripción detallada" placeholder="Criterios de aceptación, detalles técnicos y requerimientos..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateTaskOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreatingTask}
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
                >
                  {isCreatingTask ? 'Guardando...' : 'Crear Tarea'}
                </button>
              </div>
            </form>
          </div>
        </TaskDialog>
      )}

      {/* Drawer Lateral: Detalle de Tarea */}
      {activeTaskId && activeTaskDetail && (
        <TaskDialog title="Detalle de tarea" drawer onDismiss={() => { setActiveTaskId(null); setActiveTaskDetail(null); }}>
          <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full flex flex-col justify-between shadow-2xl p-6 overflow-y-auto">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-indigo-300">
                    {activeTaskDetail.taskNumber}
                  </span>
                  {getPriorityBadge(activeTaskDetail.priority)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDeleteTask}
                    className="p-1.5 text-slate-400 hover:text-red-300 hover:bg-red-500/10 rounded-md transition-colors"
                    title="Eliminar tarea"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button autoFocus aria-label="Cerrar detalles"
                    onClick={() => {
                      setActiveTaskId(null);
                      setActiveTaskDetail(null);
                    }}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {notice && <p role="status" className="mt-3 text-sm text-indigo-200">{notice}</p>}
              {/* Title & Description */}
              <div className="mt-4">
                <h2 className="text-lg font-bold text-white">
                  {activeTaskDetail.title}
                </h2>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  {activeTaskDetail.description || 'Sin descripción detallada.'}
                </p>
              </div>

              <label className="mt-4 block text-sm text-slate-200">Mover a columna
                <select value={activeTaskDetail.columnId} className="ml-3 rounded bg-slate-800 p-2"
                  onChange={e => moveTask(activeTaskId, e.target.value)}>
                  {board?.columns.map(col => <option key={col.id} value={col.id}>{col.name}</option>)}
                </select>
              </label>
              {/* Subtasks Section */}
              <div className="mt-6 pt-5 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-indigo-300" />
                  <span>Subtareas ({activeTaskDetail.subtasks.filter(s => s.isCompleted).length}/{activeTaskDetail.subtasks.length})</span>
                </h3>

                <div className="space-y-2 mb-3">
                  {activeTaskDetail.subtasks.map((st) => (
                    <label
                      key={st.id}

                      className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 cursor-pointer transition-colors text-xs"
                    >
                      <input
                        type="checkbox"
                        aria-label={st.title}
                        checked={st.isCompleted}
                        onChange={() => handleToggleSubtask(st.id)}
                        className="rounded border-slate-700 text-indigo-600 focus:ring-0 cursor-pointer"
                      />
                      <span className={st.isCompleted ? 'line-through text-slate-300' : 'text-slate-200'}>
                        {st.title}
                      </span>
                    </label>
                  ))}
                </div>

                <form onSubmit={handleAddSubtask} className="flex gap-2">
                  <input
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    aria-label="Nueva subtarea" placeholder="Añadir nueva subtarea..."
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    aria-label="Añadir subtarea" type="submit"
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium rounded-lg"
                  >
                    Añadir
                  </button>
                </form>
              </div>

              {/* Comments Section */}
              <div className="mt-6 pt-5 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-300" />
                  <span>Comentarios y Discusión</span>
                </h3>

                <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
                  {activeTaskDetail.comments.map((c) => (
                    <div key={c.id} className="p-3 bg-slate-950/60 border border-slate-800 rounded-lg text-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                        <span className="font-semibold text-indigo-300">{c.userName}</span>
                        <span>{new Date(c.createdAtUtc).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-slate-200">{c.content}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={newCommentContent}
                    onChange={(e) => setNewCommentContent(e.target.value)}
                    aria-label="Comentario" placeholder="Escribe un comentario técnico o update..."
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    aria-label="Enviar comentario" type="submit"
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-300 flex justify-between">
              <span>Creado por: {activeTaskDetail.createdBy.fullName}</span>
              <span>{new Date(activeTaskDetail.createdAtUtc).toLocaleDateString()}</span>
            </div>
          </div>
        </TaskDialog>
      )}
    </div>
  );
};

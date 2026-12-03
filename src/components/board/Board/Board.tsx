import './Board.scss';
import { useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getBoardMembers } from '@/lib/repositories/board_members.repository.ts';
import { Column } from '../Column/Column.tsx';
import type { Column as ColumnType, Task } from '../types.ts';
import { TaskModal } from '../TaskModal/TaskModal.tsx';
import { ConfirmModal } from '../ConfirmModal/ConfirmModal.tsx';
import {
  createTask,
  updateTask,
  deleteTask,
  moveTask,
} from '@/lib/repositories/tasks.repository.ts';
import { useBoardRealtime, type RealtimeTaskPayload } from '@/hooks/useBoardRealtime.ts';
import { ShareBoardModal } from '../ShareBoardModal/ShareBoardModal.tsx';
import { LayoutList, UserPlus } from 'lucide-react';
import { AddSectionModal } from '../AddSectionModal/AddSectionModal.tsx';
import { createColumn, updateColumn, deleteColumn } from '@/lib/repositories/columns.repository.ts';
import { getBoardWithRelations, toggleTaskPause } from '@/lib/repositories/tasks.repository.ts';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton.tsx';

export const Board = () => {
  const { boardId } = useParams<{ boardId: string }>();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search')?.toLowerCase() || '';
  const { user } = useAuth();
  const [columns, setColumns] = useState<ColumnType[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [sourceColumnId, setSourceColumnId] = useState<string | null>(null);
  const [justMovedTaskId, setJustMovedTaskId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetColumnId, setTargetColumnId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<ColumnType | null>(null);
  const [deletingColumn, setDeletingColumn] = useState<ColumnType | null>(null);
  const [userRole, setUserRole] = useState<'owner' | 'editor' | 'viewer' | null>(null);
  const canEdit = userRole === 'owner' || userRole === 'editor';

  const loadBoard = useCallback(async () => {
    if (!boardId) return;
    try {
      // запрос вместо ~206: RPC get_board_with_relations
      // возвращает всю структуру доски (columns → tasks → labels/subtasks)
      // одним JSON. Мапим в наш UI-тип ColumnType.
      const dbColumns = await getBoardWithRelations(boardId);

      const columnsWithTasks: ColumnType[] = dbColumns.map((col) => ({
        id: col.id,
        title: col.title,
        tasks: col.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description ?? undefined,
          deadline: t.deadline ?? undefined,
          done: t.done,
          paused: t.paused ?? false,
          createdAt: t.created_at,
          labels: t.labels.map((l) => ({ id: l.id, color: l.color })),
          subtasks: t.subtasks.map((s) => ({ id: s.id, title: s.title, completed: s.completed })),
        })),
      }));

      setColumns(columnsWithTasks);

      const members = await getBoardMembers(boardId);
      const myMember = members.find((m) => m.user_id === user?.id);
      const role = myMember ? myMember.role : null;
      setUserRole(role);
    } catch (err) {
      console.error('Ошибка загрузки доски:', err);
    }
  }, [boardId, user?.id]);

  // ПЕРВОНАЧАЛЬНАЯ ЗАГРУЗКА
  useEffect(() => {
    if (!user) return;

    const init = async () => {
      setLoading(true);
      await loadBoard();
      setLoading(false);
    };
    void init();
  }, [boardId, loadBoard, user]);

  const handleTaskChange = useCallback(
    (payload: RealtimeTaskPayload) => {
      if (payload.eventType === 'DELETE') {
        const { id } = payload.old;
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.filter((t) => t.id !== id),
          }))
        );
        return;
      }

      if (payload.eventType === 'UPDATE') {
        const updated = payload.new;
        setColumns((prev) => {
          let currentColumnId: string | null = null;
          let existingTask: Task | null = null;
          for (const col of prev) {
            const found = col.tasks.find((t) => t.id === updated.id);
            if (found) {
              currentColumnId = col.id;
              existingTask = found;
              break;
            }
          }

          if (!existingTask) return prev;

          if (currentColumnId === updated.column_id) {
            return prev.map((col) => ({
              ...col,
              tasks: col.tasks.map((t) =>
                t.id === updated.id
                  ? {
                      ...t,
                      title: updated.title,
                      description: updated.description ?? undefined,
                      deadline: updated.deadline ?? undefined,
                      done: updated.done,
                      paused: updated.paused,
                    }
                  : t
              ),
            }));
          }

          const taskToMove: Task = {
            ...existingTask,
            title: updated.title,
            description: updated.description ?? undefined,
            deadline: updated.deadline ?? undefined,
            done: updated.done,
            paused: updated.paused,
          };

          return prev.map((col) => {
            if (col.id === currentColumnId) {
              return { ...col, tasks: col.tasks.filter((t) => t.id !== updated.id) };
            }

            if (col.id === updated.column_id) {
              return { ...col, tasks: [...col.tasks, taskToMove] };
            }
            return col;
          });
        });
        return;
      }

      if (payload.eventType === 'INSERT') {
        loadBoard();
      }
    },
    [loadBoard]
  );

  // ПОДКЛЮЧАЕМ REALTIME
  useBoardRealtime({
    boardId,
    onColumnsChange: loadBoard,
    onTasksChange: handleTaskChange,
    onBoardChange: loadBoard,
  });

  // Функция создания / удаления колонки
  const handleColumnSubmit = useCallback(
    async (title: string): Promise<void> => {
      if (!boardId) return;
      try {
        if (editingColumn) {
          // Режим редактирования
          await updateColumn(editingColumn.id, { title });
          setEditingColumn(null);
        } else {
          // Режим создания
          await createColumn(boardId, title, columns.length);
        }
        setLoading(true);
        await loadBoard(); // Перезагрузка доски
        setLoading(false);
      } catch (err) {
        console.error('Ошибка колонки', err);
      }
    },
    [boardId, editingColumn, columns.length, loadBoard]
  );

  //Функция удаления колонки
  const handleConfirmDeleteColumn = useCallback(async (): Promise<void> => {
    if (!deletingColumn) return;
    try {
      await deleteColumn(deletingColumn.id);
      setDeletingColumn(null);
      setLoading(true);
      await loadBoard();
      setLoading(false);
    } catch (err) {
      console.error('Ошибка удаления колонки', err);
    }
  }, [deletingColumn, loadBoard]);

  const handleAddTask = useCallback((columnId: string) => {
    setTargetColumnId(columnId);
    setEditingTask(null);
    setIsModalOpen(true);
  }, []);

  const handleEditTask = useCallback((task: Task) => {
    setEditingTask(task);
    setTargetColumnId(null);
    setIsModalOpen(true);
  }, []);

  const handleUpdateTask = useCallback(
    async (taskData: Omit<Task, 'id' | 'createdAt'>): Promise<void> => {
      if (!editingTask) return;

      const updatedTask: Task = {
        ...editingTask,
        ...taskData,
        labels: taskData.labels ?? editingTask.labels,
        subtasks: taskData.subtasks ?? editingTask.subtasks,
        updatedAt: new Date().toISOString(),
      };
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          tasks: col.tasks.map((t) => (t.id === editingTask.id ? updatedTask : t)),
        }))
      );

      // отправляем в бд
      try {
        await updateTask(
          editingTask.id,
          {
            title: taskData.title,
            description: taskData.description ?? null,
            deadline: taskData.deadline,
            done: taskData.done,
            paused: taskData.paused,
          },
          taskData.labels,
          taskData.subtasks
        );
      } catch (err) {
        console.error('Ошибка обновления задачи:', err);
      }
      setEditingTask(null);
    },
    [editingTask]
  );

  const handleCreateTask = useCallback(
    async (taskData: Omit<Task, 'id' | 'createdAt'>): Promise<void> => {
      if (!targetColumnId) return;

      const tempId = crypto.randomUUID();
      const optimisticTask: Task = {
        ...taskData,
        id: tempId,
        createdAt: new Date().toISOString(),
      };

      // Обновляем UI
      setColumns((prev) =>
        prev.map((col) =>
          col.id === targetColumnId ? { ...col, tasks: [...col.tasks, optimisticTask] } : col
        )
      );

      // отправляем в ид
      try {
        const created = await createTask(
          targetColumnId,
          {
            title: taskData.title,
            description: taskData.description ?? null,
            deadline: taskData.deadline || null,
            done: taskData.done,
            paused: taskData.paused,
            order: 0,
          },
          taskData.labels,
          taskData.subtasks
        );

        // замена временного id на реальный из дазы
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.map((t) =>
              t.id === tempId ? { ...t, id: created.id, createdAt: created.created_at } : t
            ),
          }))
        );
      } catch (err) {
        // откат: есди ошибка - удаление задачи из UI
        console.error('Ошибка создания задачи:', err);
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.filter((t) => t.id !== tempId),
          }))
        );
      }

      setTargetColumnId(null);
    },
    [targetColumnId]
  );

  const handleTaskSubmit = useCallback(
    async (taskData: Omit<Task, 'id' | 'createdAt'>): Promise<void> => {
      if (editingTask) {
        await handleUpdateTask(taskData);
      } else {
        await handleCreateTask(taskData);
      }
    },
    [editingTask, handleUpdateTask, handleCreateTask]
  );

  useEffect(() => {
    if (draggedTaskId) {
      document.body.classList.add('dragging');
    } else {
      document.body.classList.remove('dragging');
    }
    // если компонент размонтируется во время drag
    return () => {
      document.body.classList.remove('dragging');
    };
  }, [draggedTaskId]);

  useEffect(() => {
    if (!justMovedTaskId) return;

    const timer = setTimeout(() => {
      setJustMovedTaskId(null);
    }, 600);

    return () => clearTimeout(timer);
  }, [justMovedTaskId]);

  if (import.meta.env.DEV) {
    // Удалить на продакшене
    console.info('Текущая доска:', boardId);
  }

  const handleDragStart = useCallback((taskId: string, columnId: string) => {
    setDraggedTaskId(taskId);
    setSourceColumnId(columnId);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggedTaskId(null);
    setSourceColumnId(null);
  }, []);

  const handleDrop = useCallback(
    async (targetColumnId: string): Promise<void> => {
      if (!draggedTaskId || !sourceColumnId) return;

      if (sourceColumnId === targetColumnId) {
        setDraggedTaskId(null);
        setSourceColumnId(null);
        return;
      }

      const targetCol = columns.find((c) => c.id === targetColumnId);
      const newOrder = targetCol ? targetCol.tasks.length : 0;

      setColumns((prev) => {
        const sourceColumn = prev.find((c) => c.id === sourceColumnId);
        const task = sourceColumn?.tasks.find((t) => t.id === draggedTaskId);
        if (!task) return prev;

        return prev.map((col) => {
          if (col.id === sourceColumnId) {
            return {
              ...col,
              tasks: col.tasks.filter((t) => t.id !== draggedTaskId),
            };
          }

          if (col.id === targetColumnId) {
            return {
              ...col,
              tasks: [...col.tasks, task],
            };
          }
          return col;
        });
      });

      // отправляем в бд
      try {
        await moveTask(draggedTaskId, targetColumnId, newOrder);
      } catch (err) {
        console.error('Ошибка перемещения задачи:', err);
      }

      setJustMovedTaskId(draggedTaskId);
      setDraggedTaskId(null);
      setSourceColumnId(null);
    },
    [draggedTaskId, sourceColumnId, columns]
  );

  const handleTaskDrop = useCallback(
    async (
      targetColumnId: string,
      targetTaskId: string,
      position: 'before' | 'after'
    ): Promise<void> => {
      if (!draggedTaskId || !sourceColumnId) return;
      if (draggedTaskId === targetTaskId) return;

      const targetCol = columns.find((c) => c.id === targetColumnId);
      const targetIdx = targetCol ? targetCol.tasks.findIndex((t) => t.id === targetTaskId) : -1;

      setColumns((prev) => {
        const sourceColumn = prev.find((c) => c.id === sourceColumnId);
        const task = sourceColumn?.tasks.find((t) => t.id === draggedTaskId);
        if (!task) return prev;

        return prev.map((col) => {
          let tasks = col.tasks;

          if (col.id === sourceColumnId) {
            tasks = tasks.filter((t) => t.id !== draggedTaskId);
          }

          if (col.id === targetColumnId) {
            const idx = tasks.findIndex((t) => t.id === targetTaskId);
            const insertIndex = position === 'before' ? idx : idx + 1;
            tasks = [...tasks.slice(0, insertIndex), task, ...tasks.slice(insertIndex)];
          }

          return { ...col, tasks };
        });
      });

      try {
        let newOrder: number;
        // вычисление новой позиуии
        if (sourceColumnId === targetColumnId) {
          const sourceIdx = targetCol
            ? targetCol.tasks.findIndex((t) => t.id === draggedTaskId)
            : -1;
          newOrder = position === 'before' ? targetIdx : targetIdx + 1;
          if (sourceIdx !== -1 && sourceIdx < targetIdx) {
            newOrder -= 1;
          }
        } else {
          newOrder = position === 'before' ? targetIdx : targetIdx + 1;
        }
        await moveTask(draggedTaskId, targetColumnId, newOrder);
      } catch (err) {
        console.error('Ошибка сортировки задач:', err);
      }

      setJustMovedTaskId(draggedTaskId);
      setDraggedTaskId(null);
      setSourceColumnId(null);
    },
    [draggedTaskId, sourceColumnId, columns]
  );

  const handleDeleteClick = useCallback((task: Task) => {
    setDeletingTask(task);
  }, []);

  const handleConfirmDelete = useCallback(async (): Promise<void> => {
    if (!deletingTask) return; // 1. Защита: если нет задачи — выходим

    const taskId = deletingTask.id;

    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        // 2. Фильтруем задачи: убираем удаляемую
        tasks: col.tasks.filter((t) => t.id !== taskId),
      }))
    );

    setDeletingTask(null); // 3. Сбрасываем

    try {
      await deleteTask(taskId);
    } catch (err) {
      console.error('Ошибка удаление задачи:', err);
      alert('Не удалось удалить задачу. Попробуйте еще раз');
      await loadBoard();
    }
  }, [deletingTask, loadBoard]);

  const handleTogglePause = useCallback(
    async (taskId: string): Promise<void> => {
      const task = columns.flatMap((c) => c.tasks).find((t) => t.id === taskId);
      if (!task) return;
      const newPaused = !task.paused;

      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          tasks: col.tasks.map((t) => (t.id === taskId ? { ...t, paused: newPaused } : t)),
        }))
      );

      // отправляем в бд
      try {
        await toggleTaskPause(taskId, newPaused);
      } catch (err) {
        // откат
        console.error('Ошибка смены паузы:', err);
        //  откат
        setColumns((prev) =>
          prev.map((col) => ({
            ...col,
            tasks: col.tasks.map((t) => (t.id === taskId ? { ...t, paused: !newPaused } : t)),
          }))
        );
      }
    },
    [columns]
  );

  // Мемоизация колонок.
  const columnsElements = useMemo(() => {
    return columns.map((column) => {
      const filteredTasks = searchQuery
        ? column.tasks.filter(
            (t) =>
              t.title.toLowerCase().includes(searchQuery) ||
              t.description?.toLowerCase().includes(searchQuery)
          )
        : column.tasks;

      return (
        <Column
          key={column.id}
          column={{ ...column, tasks: filteredTasks }}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDrop={handleDrop}
          onTaskDrop={handleTaskDrop}
          onAddTask={handleAddTask}
          onEditClick={handleEditTask}
          onDeleteClick={handleDeleteClick}
          justMovedTaskId={justMovedTaskId}
          onTogglePause={handleTogglePause}
          onEditColumn={(col) => {
            setEditingColumn(col);
            setIsSectionModalOpen(true);
          }}
          onDeleteColumn={(col) => setDeletingColumn(col)}
          isDraggingActive={draggedTaskId !== null}
          canEdit={canEdit}
        />
      );
    });
  }, [
    columns,
    handleDragStart,
    handleDragEnd,
    handleDrop,
    handleTaskDrop,
    handleAddTask,
    handleEditTask,
    handleDeleteClick,
    justMovedTaskId,
    handleTogglePause,
    draggedTaskId,
    canEdit,
    searchQuery,
  ]);

  if (loading) {
    return (
      <div className='board' style={{ padding: '20px', pointerEvents: 'none' }}>
        <div
          className='board__header'
          style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}
        >
          <Skeleton width={130} height={40} />
          <Skeleton width={120} height={40} />
        </div>

        <div className='board__column' style={{ display: 'flex', gap: '20px', height: '100%' }}>
          {[...Array(4)].map((_, colIndex) => (
            <div
              key={colIndex}
              className='column'
              style={{ flex: 1, padding: '20px', background: '#313237', borderRadius: '5px' }}
            >
              <Skeleton width={100} height={24} className='mb-4' style={{ marginBottom: '20px' }} />

              {[...Array(3)].map((_, cardIndex) => (
                <div
                  key={cardIndex}
                  style={{
                    background: '#464646',
                    padding: '20px',
                    borderRadius: '5px',
                    marginBottom: '10px',
                    width: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  <Skeleton width={60} height={14} style={{ marginBottom: '15px' }} />
                  <Skeleton width='80%' height={20} style={{ marginBottom: '15px' }} />
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <Skeleton width={30} height={5} />
                    <Skeleton width={30} height={5} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className='board'>
      <div className='board__header'>
        {canEdit && (
          <button
            onClick={() => {
              setEditingColumn(null);
              setIsSectionModalOpen(true);
            }}
            className='add-button'
            type='button'
          >
            <LayoutList size={18} />
            <span>Add Section</span>
          </button>
        )}

        {userRole === 'owner' && (
          <button className='board__share-btn' onClick={() => setIsShareModalOpen(true)}>
            <UserPlus size={20} />
            <span>Поделиться</span>
          </button>
        )}
      </div>

      <div className='board-columns'>{columnsElements}</div>

      <TaskModal
        key={editingTask?.id ?? 'new-task'}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setTargetColumnId(null);
          setEditingTask(null);
        }}
        onSubmit={handleTaskSubmit}
        initialTask={editingTask}
      />

      <ConfirmModal
        isOpen={deletingTask !== null}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
        title='Удалить задачу?'
        message={`Вы уверены, что хотите удалить "${deletingTask?.title}"? Это нельзя будет отменить!`}
        confirmText='Удалить'
        cancelText='Отмена'
        variant='danger'
      />

      {boardId && (
        <ShareBoardModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          boardId={boardId}
        />
      )}

      <AddSectionModal
        isOpen={isSectionModalOpen}
        onClose={() => {
          setIsSectionModalOpen(false);
          setEditingColumn(null);
        }}
        onSubmit={handleColumnSubmit}
        mode={editingColumn ? 'edit' : 'create'}
        initialTitle={editingColumn?.title}
      />

      <ConfirmModal
        isOpen={deletingColumn != null}
        onClose={() => setDeletingColumn(null)}
        onConfirm={handleConfirmDeleteColumn}
        title='Удалить колонку?'
        message={`Вы уверены, что хотите удалить колонку '${deletingColumn?.title}'?`}
        confirmText='Удалить'
        cancelText='Отмена'
        variant='danger'
      />
    </div>
  );
};

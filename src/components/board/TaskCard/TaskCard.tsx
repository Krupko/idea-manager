import './TaskCard.scss';
import { Check, Clock, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import type { Task } from '../types';
import { getDeadlineStatus, getDeadlineLabel } from '../../../utils/deadline';
import { useRef, useState, memo } from 'react';
import { formatCreatedAt } from '@/utils/date';

interface TaskCardProps {
  task: Task;
  columnId: string;
  onDragStart: (taskId: string, columnId: string) => void;
  onDragEnd: () => void;
  onTaskDrop: (targetTaskId: string, position: 'before' | 'after') => void;
  isJustMoved: boolean;
  onEditClick: (task: Task) => void;
  onDeleteClick: (task: Task) => void;
  onTogglePause: (taskId: string) => void;
  canEdit: boolean;
}

const TaskCardComponent = ({
  task,
  columnId,
  onDragStart,
  onDragEnd,
  onTaskDrop,
  isJustMoved,
  onEditClick,
  onDeleteClick,
  onTogglePause,
  canEdit,
}: TaskCardProps) => {
  const [isDragging, setDragging] = useState(false);
  const [dropPosition, setDropPosition] = useState<'before' | 'after' | null>(null);
  const posRef = useRef<'before' | 'after' | null>(null);
  const dragCounter = useRef(0);
  const labels = task.labels ?? [];
  const subtasks = task.subtasks ?? [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const totalSubtasks = subtasks.length;
  const deadlineStatus = task.deadline ? getDeadlineStatus(task.deadline) : null;

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    setDragging(true);
    onDragStart(task.id, columnId);
    e.dataTransfer.effectAllowed = 'move';

    const ghost = e.currentTarget.cloneNode(true) as HTMLDivElement;
    ghost.style.position = 'fixed';
    ghost.style.top = '-1000px';
    ghost.style.opacity = '0.9';
    ghost.style.transform = 'rotate(3deg)';
    ghost.style.height = `${e.currentTarget.offsetHeight}px`;
    ghost.style.width = `${e.currentTarget.offsetWidth}px`;
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => {
      if (document.body.contains(ghost)) {
        document.body.removeChild(ghost);
      }
    }, 0);
  };

  const handleDragEnd = () => {
    setDragging(false);
    setDropPosition(null);
    posRef.current = null;
    dragCounter.current = 0;
    onDragEnd();
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const middleY = rect.top + rect.height / 2;
    const next = e.clientY < middleY ? 'before' : 'after';
    if (posRef.current !== next) {
      posRef.current = next;
      setDropPosition(next);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!dropPosition) return;

    onTaskDrop(task.id, dropPosition);
    setDropPosition(null);

    posRef.current = null;
    dragCounter.current = 0;
  };

  const handleDragEnter = () => {
    dragCounter.current += 1;
  };

  const handleDragLeave = () => {
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setDropPosition(null);
    posRef.current = null;
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEditClick(task);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDeleteClick(task);
  };

  const handlePauseClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onTogglePause(task.id);
  };

  return (
    <div
      className={`task-card ${isDragging ? 'task-card--dragging' : ''} ${dropPosition ? `task-card--${dropPosition}` : ''} ${isJustMoved ? 'task-card--flash' : ''} ${task.paused ? 'task-card--paused' : ''}`}
      draggable={canEdit}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragLeave={handleDragLeave}
    >
      <div className='task-card__actions'>
        <span className='task-card__created-at'>{formatCreatedAt(task.createdAt)}</span>

        {canEdit && (
          <div className='task-card__edit-wrapper'>
            <button
              type='button'
              onClick={handlePauseClick}
              aria-label={task.paused ? 'Возобновить задачу' : 'Приостановить задачу'}
              className={`task-card__edit task-card__edit--pause ${task.paused ? 'task-card__edit--paused-active' : ''}`}
            >
              {task.paused ? <Play size={20} /> : <Pause size={20} />}
            </button>

            <button
              type='button'
              onClick={handleEditClick}
              aria-label='Редактировать задачу'
              className='task-card__edit'
            >
              <Pencil size={20} />
            </button>

            <button
              className='task-card__edit task-card__edit--delete'
              type='button'
              onClick={handleDeleteClick}
              aria-label='Удалить задачу'
            >
              <Trash2 size={20} />
            </button>
          </div>
        )}
      </div>

      {labels.length > 0 && (
        <div className='task-card__labels'>
          {labels.map((label) => (
            <span
              key={label.id}
              className='task-card__label'
              style={{ backgroundColor: label.color }}
            />
          ))}
        </div>
      )}

      <h4>{task.title}</h4>

      {task.description && <p className='task-card__description'>{task.description}</p>}

      {task.deadline && deadlineStatus && (
        <div className={`task-card__deadline task-card__deadline--${deadlineStatus}`}>
          <Clock size={14} />
          <span>{getDeadlineLabel(task.deadline)}</span>
        </div>
      )}

      {totalSubtasks > 0 && (
        <div className='task-card__deadline'>
          <Check size={14} />
          <span>
            {completedSubtasks}/{totalSubtasks}
          </span>
        </div>
      )}
    </div>
  );
};

export const TaskCard = memo(TaskCardComponent);

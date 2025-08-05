import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import TodoItem from './TodoItem';

export const SortableItem = ({ todo }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: todo.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group ${isDragging ? 'z-50' : ''}`}
      {...attributes}
      {...listeners}
    >
      <TodoItem 
        todo={todo} 
        provided={{
          innerRef: setNodeRef,
          draggableProps: attributes,
          dragHandleProps: listeners,
        }}
        snapshot={{
          isDragging,
        }}
      />
    </div>
  );
};
import React, { useState, useRef, useEffect } from 'react';
import { CheckIcon, PencilIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { useTodos } from '../contexts/TodoContext';

const TodoItem = ({ todo, provided, snapshot }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(todo.text);
  const [isUpdating, setIsUpdating] = useState(false);
  const { updateTodo, deleteTodo } = useTodos();
  const editInputRef = useRef(null);

  useEffect(() => {
    if (isEditing && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [isEditing]);

  const handleToggleComplete = async () => {
    setIsUpdating(true);
    try {
      await updateTodo(todo.id, { completed: !todo.completed });
    } catch (error) {
      console.error('Error updating todo:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveEdit = async () => {
    const trimmedText = editText.trim();
    if (!trimmedText) {
      handleDelete();
      return;
    }

    if (trimmedText === todo.text) {
      setIsEditing(false);
      return;
    }

    setIsUpdating(true);
    try {
      await updateTodo(todo.id, { text: trimmedText });
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating todo:', error);
      setEditText(todo.text);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditText(todo.text);
    setIsEditing(false);
  };

  const handleDelete = async () => {
    setIsUpdating(true);
    try {
      await deleteTodo(todo.id);
    } catch (error) {
      console.error('Error deleting todo:', error);
      setIsUpdating(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  return (
    <div
      ref={provided?.innerRef}
      {...provided?.draggableProps}
      {...provided?.dragHandleProps}
      className={`${snapshot?.isDragging ? 'opacity-75' : ''}`}
    >
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20, height: 0 }}
        className={`card p-4 mb-3 transition-all duration-200 group ${
          todo.completed ? 'bg-gray-50 dark:bg-gray-800/50' : ''
        } ${snapshot?.isDragging ? 'shadow-lg rotate-2' : ''}`}
      >
        <div className="flex items-center space-x-3">
          {/* Completion Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleToggleComplete}
            disabled={isUpdating}
            className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
              todo.completed
                ? 'bg-green-500 border-green-500 text-white'
                : 'border-gray-300 dark:border-gray-600 hover:border-green-400 dark:hover:border-green-400'
            } ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isUpdating ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-3 h-3 border border-current border-t-transparent rounded-full"
              />
            ) : todo.completed ? (
              <CheckIcon className="w-4 h-4" />
            ) : null}
          </motion.button>

          {/* Todo Text / Edit Input */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <input
                ref={editInputRef}
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onBlur={handleSaveEdit}
                onKeyDown={handleKeyPress}
                className="w-full bg-transparent border-none outline-none text-gray-900 dark:text-gray-100 p-0"
                maxLength={200}
              />
            ) : (
              <p
                className={`text-gray-900 dark:text-gray-100 break-words cursor-pointer ${
                  todo.completed ? 'line-through text-gray-500 dark:text-gray-400' : ''
                }`}
                onClick={() => setIsEditing(true)}
              >
                {todo.text}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            {isEditing ? (
              <>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleSaveEdit}
                  className="p-1.5 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                  title="Save"
                >
                  <CheckIcon className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleCancelEdit}
                  className="p-1.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                  title="Cancel"
                >
                  <XMarkIcon className="w-4 h-4" />
                </motion.button>
              </>
            ) : (
              <>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsEditing(true)}
                  className="p-1.5 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Edit"
                >
                  <PencilIcon className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleDelete}
                  disabled={isUpdating}
                  className="p-1.5 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
                  title="Delete"
                >
                  <TrashIcon className="w-4 h-4" />
                </motion.button>
              </>
            )}
          </div>
        </div>

        {/* Metadata */}
        {todo.createdAt && (
          <div className="mt-2 text-xs text-gray-400 dark:text-gray-500">
            Created {new Date(todo.createdAt).toLocaleDateString()}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default TodoItem;
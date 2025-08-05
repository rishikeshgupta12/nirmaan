import React, { useState } from 'react';
import { PlusIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { useTodos } from '../contexts/TodoContext';

const TodoInput = () => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { addTodo } = useTodos();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!text.trim()) return;
    
    setIsLoading(true);
    try {
      await addTodo(text);
      setText('');
    } catch (error) {
      console.error('Error adding todo:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.form
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.1 }}
      onSubmit={handleSubmit}
      className="card p-4 mb-6"
    >
      <div className="flex space-x-3">
        <div className="flex-1">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What needs to be done?"
            className="input-field text-lg"
            disabled={isLoading}
            maxLength={200}
          />
          {text.length > 150 && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {200 - text.length} characters remaining
            </p>
          )}
        </div>
        
        <motion.button
          type="submit"
          disabled={!text.trim() || isLoading}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="btn-primary flex items-center justify-center min-w-[48px] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
            />
          ) : (
            <PlusIcon className="w-5 h-5" />
          )}
        </motion.button>
      </div>
    </motion.form>
  );
};

export default TodoInput;
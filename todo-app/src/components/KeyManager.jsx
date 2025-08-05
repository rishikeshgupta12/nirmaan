import React, { useState } from 'react';
import { XMarkIcon, KeyIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { useTodos } from '../contexts/TodoContext';
import { generateUniqueKey, formatKey, validateKey } from '../utils/keyGenerator';

const KeyManager = ({ onClose }) => {
  const { userKey, switchUserKey, exportTodos, importTodos, todos } = useTodos();
  const [newKey, setNewKey] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importData, setImportData] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const showMessage = (text, type = 'info') => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleSwitchKey = () => {
    if (!newKey.trim()) {
      showMessage('Please enter a key', 'error');
      return;
    }

    const formattedKey = formatKey(newKey);
    if (!validateKey(formattedKey)) {
      showMessage('Key must be 6 alphanumeric characters', 'error');
      return;
    }

    if (switchUserKey(formattedKey)) {
      showMessage('Switched to new key successfully!', 'success');
      setNewKey('');
    } else {
      showMessage('Failed to switch key', 'error');
    }
  };

  const handleGenerateNewKey = () => {
    const newGeneratedKey = generateUniqueKey();
    if (switchUserKey(newGeneratedKey)) {
      showMessage('New key generated and activated!', 'success');
    }
  };

  const handleCopyKey = async () => {
    try {
      await navigator.clipboard.writeText(userKey);
      showMessage('Key copied to clipboard!', 'success');
    } catch (error) {
      showMessage('Failed to copy key', 'error');
    }
  };

  const handleExport = () => {
    const data = exportTodos();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `todos-${userKey}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showMessage('Todos exported successfully!', 'success');
  };

  const handleImport = async () => {
    if (!importData.trim()) {
      showMessage('Please paste JSON data to import', 'error');
      return;
    }

    const success = await importTodos(importData);
    if (success) {
      showMessage('Todos imported successfully!', 'success');
      setImportData('');
      setShowImport(false);
    } else {
      showMessage('Failed to import todos. Please check the JSON format.', 'error');
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="card max-w-md w-full p-6 max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Sync Settings
            </h2>
            <button
              onClick={onClose}
              className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Current Key */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Current Sync Key
            </label>
            <div className="flex items-center space-x-2">
              <div className="flex-1 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg font-mono text-center text-lg tracking-wider">
                {userKey}
              </div>
              <button
                onClick={handleCopyKey}
                className="p-3 btn-secondary"
                title="Copy key"
              >
                <DocumentDuplicateIcon className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Share this key to sync across devices
            </p>
          </div>

          {/* Switch Key */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Switch to Different Key
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={newKey}
                onChange={(e) => setNewKey(formatKey(e.target.value))}
                placeholder="Enter 6-character key"
                className="flex-1 input-field font-mono uppercase"
                maxLength={6}
              />
              <button
                onClick={handleSwitchKey}
                className="btn-primary"
              >
                Switch
              </button>
            </div>
          </div>

          {/* Generate New Key */}
          <div className="mb-6">
            <button
              onClick={handleGenerateNewKey}
              className="w-full btn-secondary flex items-center justify-center space-x-2"
            >
              <KeyIcon className="w-4 h-4" />
              <span>Generate New Key</span>
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              This will create a fresh sync session
            </p>
          </div>

          {/* Data Management */}
          <div className="border-t border-gray-200 dark:border-gray-600 pt-6">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
              Data Management
            </h3>
            
            <div className="space-y-3">
              {/* Export */}
              <button
                onClick={handleExport}
                disabled={todos.length === 0}
                className="w-full btn-secondary flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                <span>Export Todos ({todos.length})</span>
              </button>

              {/* Import */}
              <button
                onClick={() => setShowImport(!showImport)}
                className="w-full btn-secondary flex items-center justify-center space-x-2"
              >
                <ArrowUpTrayIcon className="w-4 h-4" />
                <span>Import Todos</span>
              </button>
              
              {showImport && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2"
                >
                  <textarea
                    value={importData}
                    onChange={(e) => setImportData(e.target.value)}
                    placeholder="Paste exported JSON data here..."
                    className="input-field h-24 resize-none"
                  />
                  <button
                    onClick={handleImport}
                    className="w-full btn-primary"
                  >
                    Import
                  </button>
                </motion.div>
              )}
            </div>
          </div>

          {/* Status Message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`mt-4 p-3 rounded-lg text-sm ${
                  messageType === 'success'
                    ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
                    : messageType === 'error'
                    ? 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100'
                    : 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100'
                }`}
              >
                {message}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default KeyManager;
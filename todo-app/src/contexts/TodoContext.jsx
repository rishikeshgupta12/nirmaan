import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { ref, push, update, remove, onValue, off } from 'firebase/database';
import { database } from '../firebase';
import { generateUniqueKey, validateKey } from '../utils/keyGenerator';

const TodoContext = createContext();

// Action types
const ACTIONS = {
  SET_TODOS: 'SET_TODOS',
  ADD_TODO: 'ADD_TODO',
  UPDATE_TODO: 'UPDATE_TODO',
  DELETE_TODO: 'DELETE_TODO',
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_USER_KEY: 'SET_USER_KEY',
  REORDER_TODOS: 'REORDER_TODOS'
};

// Initial state
const initialState = {
  todos: [],
  userKey: localStorage.getItem('todoUserKey') || null,
  loading: false,
  error: null,
  isOnline: navigator.onLine
};

// Reducer
const todoReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_TODOS:
      return { ...state, todos: action.payload, loading: false };
    case ACTIONS.ADD_TODO:
      return { ...state, todos: [...state.todos, action.payload] };
    case ACTIONS.UPDATE_TODO:
      return {
        ...state,
        todos: state.todos.map(todo =>
          todo.id === action.payload.id ? { ...todo, ...action.payload } : todo
        )
      };
    case ACTIONS.DELETE_TODO:
      return {
        ...state,
        todos: state.todos.filter(todo => todo.id !== action.payload)
      };
    case ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, loading: false };
    case ACTIONS.SET_USER_KEY:
      return { ...state, userKey: action.payload };
    case ACTIONS.REORDER_TODOS:
      return { ...state, todos: action.payload };
    default:
      return state;
  }
};

export const TodoProvider = ({ children }) => {
  const [state, dispatch] = useReducer(todoReducer, initialState);

  // Generate or get user key
  useEffect(() => {
    if (!state.userKey) {
      const newKey = generateUniqueKey();
      localStorage.setItem('todoUserKey', newKey);
      dispatch({ type: ACTIONS.SET_USER_KEY, payload: newKey });
    }
  }, [state.userKey]);

  // Firebase sync
  useEffect(() => {
    if (!state.userKey || !state.isOnline) return;

    const todosRef = ref(database, `todos/${state.userKey}`);
    
    const unsubscribe = onValue(todosRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const todosList = Object.entries(data).map(([id, todo]) => ({
          id,
          ...todo
        })).sort((a, b) => a.order - b.order);
        dispatch({ type: ACTIONS.SET_TODOS, payload: todosList });
      } else {
        dispatch({ type: ACTIONS.SET_TODOS, payload: [] });
      }
    }, (error) => {
      console.error('Firebase error:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to sync with server' });
      // Load from localStorage as fallback
      loadFromLocalStorage();
    });

    return () => off(todosRef);
  }, [state.userKey, state.isOnline]);

  // Local storage fallback
  const saveToLocalStorage = (todos) => {
    if (state.userKey) {
      localStorage.setItem(`todos_${state.userKey}`, JSON.stringify(todos));
    }
  };

  const loadFromLocalStorage = () => {
    if (state.userKey) {
      const stored = localStorage.getItem(`todos_${state.userKey}`);
      if (stored) {
        try {
          const todos = JSON.parse(stored);
          dispatch({ type: ACTIONS.SET_TODOS, payload: todos });
        } catch (error) {
          console.error('Error loading from localStorage:', error);
        }
      }
    }
  };

  // Actions
  const addTodo = async (text) => {
    const newTodo = {
      text: text.trim(),
      completed: false,
      createdAt: Date.now(),
      order: state.todos.length
    };

    try {
      if (state.isOnline && state.userKey) {
        const todosRef = ref(database, `todos/${state.userKey}`);
        await push(todosRef, newTodo);
      } else {
        // Offline mode - add to local state
        const todoWithId = { ...newTodo, id: `local_${Date.now()}` };
        dispatch({ type: ACTIONS.ADD_TODO, payload: todoWithId });
        saveToLocalStorage([...state.todos, todoWithId]);
      }
    } catch (error) {
      console.error('Error adding todo:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to add todo' });
    }
  };

  const updateTodo = async (id, updates) => {
    try {
      if (state.isOnline && state.userKey) {
        const todoRef = ref(database, `todos/${state.userKey}/${id}`);
        await update(todoRef, updates);
      } else {
        // Offline mode
        dispatch({ type: ACTIONS.UPDATE_TODO, payload: { id, ...updates } });
        const updatedTodos = state.todos.map(todo =>
          todo.id === id ? { ...todo, ...updates } : todo
        );
        saveToLocalStorage(updatedTodos);
      }
    } catch (error) {
      console.error('Error updating todo:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to update todo' });
    }
  };

  const deleteTodo = async (id) => {
    try {
      if (state.isOnline && state.userKey) {
        const todoRef = ref(database, `todos/${state.userKey}/${id}`);
        await remove(todoRef);
      } else {
        // Offline mode
        dispatch({ type: ACTIONS.DELETE_TODO, payload: id });
        const filteredTodos = state.todos.filter(todo => todo.id !== id);
        saveToLocalStorage(filteredTodos);
      }
    } catch (error) {
      console.error('Error deleting todo:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to delete todo' });
    }
  };

  const switchUserKey = (newKey) => {
    if (validateKey(newKey)) {
      localStorage.setItem('todoUserKey', newKey.toUpperCase());
      dispatch({ type: ACTIONS.SET_USER_KEY, payload: newKey.toUpperCase() });
      return true;
    }
    return false;
  };

  const reorderTodos = async (newTodos) => {
    const todosWithOrder = newTodos.map((todo, index) => ({
      ...todo,
      order: index
    }));

    dispatch({ type: ACTIONS.REORDER_TODOS, payload: todosWithOrder });

    try {
      if (state.isOnline && state.userKey) {
        const updates = {};
        todosWithOrder.forEach(todo => {
          updates[`todos/${state.userKey}/${todo.id}/order`] = todo.order;
        });
        await update(ref(database), updates);
      } else {
        saveToLocalStorage(todosWithOrder);
      }
    } catch (error) {
      console.error('Error reordering todos:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to reorder todos' });
    }
  };

  const clearError = () => {
    dispatch({ type: ACTIONS.SET_ERROR, payload: null });
  };

  const exportTodos = () => {
    return JSON.stringify(state.todos, null, 2);
  };

  const importTodos = async (jsonData) => {
    try {
      const todos = JSON.parse(jsonData);
      if (Array.isArray(todos)) {
        dispatch({ type: ACTIONS.SET_TODOS, payload: todos });
        
        if (state.isOnline && state.userKey) {
          // Clear existing todos and add imported ones
          const todosRef = ref(database, `todos/${state.userKey}`);
          await update(todosRef, {});
          
          for (const todo of todos) {
            await push(todosRef, {
              text: todo.text,
              completed: todo.completed,
              createdAt: todo.createdAt || Date.now(),
              order: todo.order || 0
            });
          }
        } else {
          saveToLocalStorage(todos);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error importing todos:', error);
      dispatch({ type: ACTIONS.SET_ERROR, payload: 'Failed to import todos' });
      return false;
    }
  };

  const value = {
    ...state,
    addTodo,
    updateTodo,
    deleteTodo,
    switchUserKey,
    reorderTodos,
    clearError,
    exportTodos,
    importTodos
  };

  return (
    <TodoContext.Provider value={value}>
      {children}
    </TodoContext.Provider>
  );
};

export const useTodos = () => {
  const context = useContext(TodoContext);
  if (!context) {
    throw new Error('useTodos must be used within a TodoProvider');
  }
  return context;
};
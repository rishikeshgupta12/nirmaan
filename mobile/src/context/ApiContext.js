import React, { createContext, useContext, useState } from 'react';
import axios from 'axios';

const ApiContext = createContext();

// Configure base URL - update this to your backend URL
const BASE_URL = 'http://localhost:5000/api';

export const ApiProvider = ({ children }) => {
  const [authToken, setAuthToken] = useState(null);

  // Create axios instance
  const api = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor to add auth token
  api.interceptors.request.use(
    (config) => {
      if (authToken) {
        config.headers.Authorization = `Bearer ${authToken}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor for error handling
  api.interceptors.response.use(
    (response) => {
      return response;
    },
    (error) => {
      if (error.response?.status === 401) {
        // Token expired or invalid
        setAuthToken(null);
        // You might want to redirect to login here
      }
      return Promise.reject(error);
    }
  );

  const setAuthTokenValue = (token) => {
    setAuthToken(token);
  };

  const value = {
    api,
    setAuthToken: setAuthTokenValue,
    baseURL: BASE_URL,
  };

  return (
    <ApiContext.Provider value={value}>
      {children}
    </ApiContext.Provider>
  );
};

export const useApi = () => {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error('useApi must be used within an ApiProvider');
  }
  return context;
};
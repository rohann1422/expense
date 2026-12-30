import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { fetchCurrentUser } from './redux/slices/authSlice.js';
import { useTheme } from './hooks/useTheme.js';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { AppRoutes } from './routes/AppRoutes.jsx';

export default function App() {
  const dispatch = useDispatch();
  useTheme();

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

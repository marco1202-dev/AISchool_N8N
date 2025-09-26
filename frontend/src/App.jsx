import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoadingScreen from './components/LoadingScreen';
import LoginPage from './components/LoginPage';
import ChatPage from './components/ChatPage';
import AdminDashboard from './components/AdminDashboard';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ChatProvider } from './contexts/ChatContext';
import { FileUploadProvider } from './contexts/FileUploadContext';
import './App.css';

function AppContent() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  // Check if user is admin based on localStorage flag set during login
  const isAdmin = localStorage.getItem('is_admin_user') === 'true';

  // Debug logging
  console.log('App.jsx - isAuthenticated:', isAuthenticated);
  console.log('App.jsx - isAdmin:', isAdmin);
  console.log('App.jsx - localStorage admin flag:', localStorage.getItem('is_admin_user'));

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to={isAdmin ? "/admin" : "/chat"} replace /> : <LoginPage />}
        />
        <Route
          path="/chat"
          element={
            isAuthenticated ? (
              isAdmin ? (
                <Navigate to="/admin" replace />
              ) : (
                <ChatPage />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/admin"
          element={
            isAuthenticated && isAdmin ? (
              <AdminDashboard />
            ) : isAuthenticated ? (
              <Navigate to="/chat" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/"
          element={<Navigate to={isAuthenticated ? (isAdmin ? "/admin" : "/chat") : "/login"} replace />}
        />
      </Routes>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <ChatProvider>
        <FileUploadProvider>
          <AppContent />
        </FileUploadProvider>
      </ChatProvider>
    </AuthProvider>
  );
}

export default App;

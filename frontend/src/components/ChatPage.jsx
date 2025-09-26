import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { ChatContext } from '../contexts/ChatContext';
import Sidebar from './Sidebar';
import ChatInterface from './ChatInterface';
import LoadingScreen from './LoadingScreen';
import TokenExpirationWarning from './TokenExpirationWarning';

const ChatPage = () => {
  const { isAuthenticated, isLoading: authLoading } = useContext(AuthContext);
  const { isLoading: chatLoading } = useContext(ChatContext);
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, authLoading, navigate]);

  if (authLoading || chatLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return null;
  }

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="flex h-screen bg-gray-900">
      {/* Token Expiration Warning */}
      <TokenExpirationWarning />

      {/* Sidebar */}
      <div className={`${sidebarCollapsed ? 'w-16' : 'w-80'} bg-gray-900 flex flex-col border-r border-gray-700 transition-all duration-300 ease-in-out relative`}>
        <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

        {/* Collapse/Expand Button - Positioned on the border line */}
        <div className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-1/2 z-10">
          <button
            onClick={toggleSidebar}
            className="w-8 h-8 rounded-full bg-gray-800 hover:bg-gray-700 border-2 border-gray-600 transition-colors flex items-center justify-center shadow-lg"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              style={{ transform: sidebarCollapsed ? 'rotate(180deg)' : 'rotate(0deg)' }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-gray-900">
        <ChatInterface />
      </div>
    </div>
  );
};

export default ChatPage;

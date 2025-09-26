import React, { useContext, useEffect, useRef } from 'react';
import { ChatContext } from '../contexts/ChatContext';
import { AuthContext } from '../contexts/AuthContext';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import WelcomeMessage from './WelcomeMessage';

const ChatInterface = () => {
  const { currentSession, messages, isLoading, checkForTrainedDataUpdates, debugMessageStatus, checkSpecificMessageForTrainedData, verifyMessageIdForPolling } = useContext(ChatContext);
  const { user } = useContext(AuthContext);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Check for trained data updates when component mounts or session changes
  useEffect(() => {
    if (currentSession && messages.length > 0) {
      // Check for any pending trained data updates
      const hasProcessingMessages = messages.some(msg => msg.processing === true);
      if (hasProcessingMessages) {
        console.log('🔄 Checking for trained data updates on session load...');
        checkForTrainedDataUpdates();
      }
    }
  }, [currentSession, messages.length]);

  const handleRefresh = async () => {
    if (currentSession) {
      await checkForTrainedDataUpdates();
    }
  };

  const handleDebug = () => {
    debugMessageStatus();
  };

  const handleCheckTrainedData = async () => {
    if (currentSession && messages.length > 0) {
      // Find the most recent processing message
      const processingMessage = messages.find(msg => msg.processing === true);
      if (processingMessage && processingMessage.messageId) {
        console.log('🔍 Checking for trained_data for message:', processingMessage.messageId);
        await checkSpecificMessageForTrainedData(processingMessage.messageId);
      } else {
        console.log('ℹ️ No processing message found to check');
      }
    }
  };

  const handleVerifyMessageId = async () => {
    if (currentSession && messages.length > 0) {
      // Find the most recent processing message
      const processingMessage = messages.find(msg => msg.processing === true);
      if (processingMessage && processingMessage.messageId) {
        console.log('🔍 Verifying message ID for polling:', processingMessage.messageId);
        await verifyMessageIdForPolling(processingMessage.messageId);
      } else {
        console.log('ℹ️ No processing message found to verify');
      }
    }
  };

  const handleDebugSession = async () => {
    if (currentSession) {
      try {
        console.log('🔍 Debugging session:', currentSession.id);
        const response = await fetch(`http://localhost:5000/api/chat/debug/session/${currentSession.id}`);
        const data = await response.json();
        console.log('📊 Session debug data:', data);

        // Also show current frontend message state
        console.log('📱 Frontend message state:', {
          sessionId: currentSession.id,
          messageCount: messages.length,
          messages: messages.map(msg => ({
            id: msg.id,
            messageId: msg.messageId,
            sender: msg.sender,
            content: msg.content?.substring(0, 50) + '...',
            processing: msg.processing,
            isTrainedData: msg.isTrainedData
          }))
        });
      } catch (error) {
        console.error('Failed to debug session:', error);
      }
    }
  };

  const handleTestN8N = async () => {
    try {
      console.log('🧪 Testing N8N connectivity...');
      const response = await fetch('http://localhost:5000/api/chat/test-n8n', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          test: true,
          message: 'N8N connectivity test from frontend'
        })
      });

      const data = await response.json();
      console.log('📡 N8N Test Response:', data);

      if (data.success) {
        console.log('✅ N8N connectivity test successful');
      } else {
        console.log('❌ N8N connectivity test failed:', data.error);
      }
    } catch (error) {
      console.error('Failed to test N8N connectivity:', error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header with PRO badge, username, and refresh button */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center space-x-3">
          {/* SVG action buttons removed */}
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium text-white">PRO</span>
          <span className="text-sm text-gray-300">
            {user?.first_name || user?.username || 'User'}
          </span>
          <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-white">
              {(user?.first_name || user?.username || 'P').charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
        {!currentSession ? (
          <WelcomeMessage />
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-400">
              <div className="w-16 h-16 mx-auto mb-4 bg-gray-800 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium mb-2">Start a conversation</h3>
              <p className="text-sm">Ask me anything about your studies or school life!</p>
            </div>
          </div>
        ) : (
          <MessageList messages={messages} />
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-700 bg-gray-900">
        <MessageInput />
      </div>
    </div>
  );
};

export default ChatInterface;

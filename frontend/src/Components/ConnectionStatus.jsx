import React, { useState, useEffect } from 'react';
import { 
  WifiIcon, 
  ExclamationTriangleIcon, 
  ArrowPathIcon,
  CheckCircleIcon 
} from "@heroicons/react/24/outline";
import { getConnectionStatus, addStatusCallback, removeStatusCallback, attemptManualReconnect } from '../services/EnhancedWebSocket';

const ConnectionStatus = () => {
  const [status, setStatus] = useState('disconnected');
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');

  useEffect(() => {
    const handleStatusChange = (newStatus) => {
      setStatus(newStatus);
      
      switch (newStatus) {
        case 'connected':
          setNotificationMessage('Connection restored');
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 3000);
          break;
        case 'disconnected':
          setNotificationMessage('Connection lost. Attempting to reconnect...');
          setShowNotification(true);
          break;
        case 'reconnecting':
          setNotificationMessage('Reconnecting...');
          setShowNotification(true);
          break;
        case 'connecting':
          setNotificationMessage('Establishing connection...');
          setShowNotification(true);
          break;
        default:
          setShowNotification(false);
      }
    };

    addStatusCallback(handleStatusChange);
    setStatus(getConnectionStatus());

    return () => {
      removeStatusCallback(handleStatusChange);
    };
  }, []);

  const handleManualReconnect = () => {
    attemptManualReconnect();
    setNotificationMessage('Manual reconnection initiated...');
    setShowNotification(true);
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'connected':
        return <CheckCircleIcon className="w-4 h-4 text-green-500" />;
      case 'connecting':
      case 'reconnecting':
        return <ArrowPathIcon className="w-4 h-4 text-yellow-500 animate-spin" />;
      case 'disconnected':
        return <ExclamationTriangleIcon className="w-4 h-4 text-red-500" />;
      default:
        return <WifiIcon className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'connecting':
      case 'reconnecting':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'disconnected':
        return 'bg-red-50 border-red-200 text-red-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'Connected';
      case 'connecting':
        return 'Connecting...';
      case 'reconnecting':
        return 'Reconnecting...';
      case 'disconnected':
        return 'Disconnected';
      default:
        return 'Unknown';
    }
  };

  return (
    <>
      {/* Status Badge */}
      <div className={`flex items-center px-3 py-1 rounded-full border text-xs font-medium ${getStatusColor()}`}>
        {getStatusIcon()}
        <span className="ml-2">{getStatusText()}</span>
      </div>

      {/* Notification Toast */}
      {showNotification && (
        <div className="fixed top-4 right-4 z-50 animate-pulse">
          <div className={`flex items-center p-4 rounded-lg shadow-lg border ${getStatusColor()}`}>
            <div className="flex-shrink-0">
              {getStatusIcon()}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium">{notificationMessage}</p>
              {status === 'disconnected' && (
                <button
                  onClick={handleManualReconnect}
                  className="mt-2 text-xs underline hover:no-underline focus:outline-none"
                >
                  Try reconnecting now
                </button>
              )}
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => setShowNotification(false)}
                className="inline-flex text-gray-400 hover:text-gray-500 focus:outline-none"
              >
                <span className="sr-only">Dismiss</span>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ConnectionStatus;

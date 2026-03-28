import Stomp from 'stompjs';
import SockJS from 'sockjs-client';
import { siteId } from './SiteConstants';
import Delta from 'quill-delta';
import Char from './Char';
import { baseUrl } from "../Constants"
import ReactQuill, { Quill } from 'react-quill';
import QuillCursors from "quill-cursors";
import { CRDTinstance } from './CRDTS';

Quill.register('modules/cursors', QuillCursors);

let socket = null;
let client = null;
let reconnectAttempts = 0;
let maxReconnectAttempts = 5;
let reconnectDelay = 1000;
let isConnecting = false;
let connectionStatus = 'disconnected';
let statusCallbacks = [];

export let cursors;

// Connection status management
export const addStatusCallback = (callback) => {
  statusCallbacks.push(callback);
};

export const removeStatusCallback = (callback) => {
  statusCallbacks = statusCallbacks.filter(cb => cb !== callback);
};

const notifyStatusChange = (status) => {
  connectionStatus = status;
  statusCallbacks.forEach(callback => callback(status));
};

const reconnect = () => {
  if (reconnectAttempts >= maxReconnectAttempts) {
    notifyStatusChange('disconnected');
    console.error('Max reconnection attempts reached');
    return;
  }

  reconnectAttempts++;
  notifyStatusChange('reconnecting');
  console.log(`Reconnection attempt ${reconnectAttempts}/${maxReconnectAttempts}`);

  setTimeout(() => {
    if (!isConnecting) {
      connectWebSocket();
    }
  }, reconnectDelay * reconnectAttempts);
};

const connectWebSocket = () => {
  if (isConnecting || (client && client.connected)) {
    return;
  }

  isConnecting = true;
  notifyStatusChange('connecting');

  try {
    socket = new SockJS(`${baseUrl}/ws`);
    client = Stomp.over(socket);

    // Configure client options
    client.debug = false; // Reduce console noise
    client.reconnect_delay = 5000;
    client.heartbeat_outgoing = 4000;
    client.heartbeat_incoming = 4000;

    const onError = (error) => {
      console.error("WebSocket error:", error);
      isConnecting = false;
      notifyStatusChange('disconnected');
      reconnect();
    };

    const onConnected = () => {
      console.log("WebSocket connected successfully");
      isConnecting = false;
      reconnectAttempts = 0;
      notifyStatusChange('connected');
      
      // Set global connection immediately
      if (window.quillRef && window.userInfo) {
        const connectionKey = `${window.userInfo?.userName}:${siteId}`;
        globalConnection = { client, documentId: window.CRDTinstance?.documentId, userInfo: window.userInfo };
        globalConnectionId = connectionKey;
        console.log("Global connection set:", connectionKey);
      }
      
      client.subscribe('/topic/public', function (data) {
        const op = JSON.parse(data.body);
        if (op.documentId === CRDTinstance.documentId) {
          if (op.siteId !== siteId) {
            handleRemoteOperation(op);
          }
        }
      });
      
      // Send connect message immediately after connection
      if (window.CRDTinstance?.documentId && window.userInfo) {
        sendConnectMessage(window.CRDTinstance.documentId, window.userInfo);
      }
    };

    const onDisconnect = () => {
      console.log("WebSocket disconnected");
      isConnecting = false;
      notifyStatusChange('disconnected');
      reconnect();
    };

    client.connect({}, onConnected, onError);

    // Handle connection close
    socket.onclose = onDisconnect;

  } catch (error) {
    console.error("Failed to create WebSocket connection:", error);
    isConnecting = false;
    notifyStatusChange('disconnected');
    reconnect();
  }
};

const handleRemoteOperation = (op) => {
    if (!window.quillRef) return;

    const quill = window.quillRef.current.getEditor();
    cursors = quill.getModule('cursors');
    let deltas;

    try {
        switch (op.operation) {
            case 'active_users_update':
                // Handle active users list update
                console.log("Active users update received:", op.activeUsers);
                // Update active users panel if the function exists
                if (window.updateActiveUsers) {
                    window.updateActiveUsers(op.activeUsers);
                }
                break;
            case 'connect':
                // Another user connected - update active users
                console.log("User connected:", op.userName);
                break;
            case 'style':
                deltas = CRDTinstance.remoteChangeStyle(op);
                break;
            case 'delete':
                const char = new Char(op.siteId, op.character, op.counter, op.fractionIndex, op.bold, op.italic);
                deltas = CRDTinstance.remoteDelete(char);
                break;
            case 'insert':
                const insertChar = new Char(op.siteId, op.character, op.counter, op.fractionIndex, op.bold, op.italic);
                deltas = CRDTinstance.remoteInsert(insertChar);
                break;
            case 'cursor':
                cursors.createCursor(`cursor-${op.userName}`, `${op.userName}`, 'red');
                cursors.moveCursor(`cursor-${op.userName}`, { index: op.cursorIndex, length: 0 });
                break;
            case 'cursor_remove':
                cursors.removeCursor(`cursor-${op.userName}`);
                break;
            case 'disconnect':
                cursors.removeCursor(`cursor-${op.userName}`);
                break;
            default:
                console.warn("Unknown operation type:", op.operation);
                return;
        }

        if (deltas) {
            quill.updateContents(deltas, 'silent');
        }
    } catch (error) {
        console.error("Error handling remote operation:", error);
    }
};

// Global flag to prevent multiple connections
let isConnectingGlobal = false;

export const ConnectToWebSocket = async (quillRef, userInfo) => {
  // Check if we already have a global connection for this user
  const connectionKey = `${userInfo?.userName}:${siteId}`;
  
  if (globalConnection && globalConnectionId === connectionKey) {
    console.log("WebSocket already connected for this user, skipping connection attempt");
    return;
  }
  
  // Prevent multiple WebSocket connections globally
  if (isConnectingGlobal || (client && client.connected)) {
    console.log("WebSocket already connecting or connected, skipping connection attempt");
    return;
  }
  
  isConnectingGlobal = true;
  
  window.quillRef = quillRef; // Store reference for global access
  window.userInfo = userInfo; // Store user info for global access
  
  // Store CRDTinstance globally
  window.CRDTinstance = CRDTinstance;
  
  try {
    connectWebSocket();
  } finally {
    isConnectingGlobal = false;
  }

  // Set up periodic connection check
  setInterval(() => {
    if (!client || !client.connected) {
      if (connectionStatus === 'connected') {
        notifyStatusChange('disconnected');
        reconnect();
      }
    }
  }, 5000);
};

// Global connection management
let globalConnection = null;
let globalConnectionId = null;

// Function to send connect message when document is ready
export const sendConnectMessage = (documentId, userInfo) => {
  console.log("sendConnectMessage called with:", { documentId, userInfo, clientConnected: client && client.connected });
  
  // Only send connect message once per document session
  const sessionKey = `${documentId}:${userInfo?.userName}`;
  const connectionKey = `${documentId}:${userInfo?.userName}:${siteId}`;
  
  console.log("Checking session key:", sessionKey);
  console.log("Current connected sessions:", window.connectedSessions);
  console.log("Global connection:", globalConnection);
  
  // Check if we already have a connection for this user
  if (window.connectedSessions && window.connectedSessions.has(sessionKey)) {
    console.log("Already connected to this document session, skipping connect message");
    return;
  }
  
  // Check if we already sent a connect message for this specific connection
  if (window.hasSentConnectMessage && window.hasSentConnectMessage.has(connectionKey)) {
    console.log("Already sent connect message for this session, skipping");
    return;
  }
  
  if (client && client.connected && documentId && userInfo) {
    const message = {
      operation: 'connect',
      documentId: documentId,
      siteId: siteId,
      userName: userInfo.userName,
      timestamp: Date.now()
    };
    console.log("Sending connect message:", message);
    sendmessage(message);
    
    // Mark this session as connected
    if (!window.connectedSessions) {
      window.connectedSessions = new Set();
    }
    if (!window.hasSentConnectMessage) {
      window.hasSentConnectMessage = new Set();
    }
    window.connectedSessions.add(sessionKey);
    window.hasSentConnectMessage.add(connectionKey);
    
    // Store global connection reference
    globalConnection = { client, documentId, userInfo };
    globalConnectionId = connectionKey;
    
    console.log("Session added. Connected sessions now:", Array.from(window.connectedSessions));
  } else {
    console.log("Cannot send connect message - missing requirements:", {
      client: !!client,
      connected: client && client.connected,
      documentId: !!documentId,
      userInfo: !!userInfo
    });
  }
};

export const sendmessage = async (operation) => {
  if (client && client.connected) {
    try {
      await client.send("/app/broadcast", {}, JSON.stringify(operation));
    } catch (error) {
      console.error("Failed to send message:", error);
      notifyStatusChange('disconnected');
      reconnect();
    }
  } else {
    console.warn("Cannot send message - WebSocket not connected");
    // Queue the message for later sending if needed
    notifyStatusChange('disconnected');
    reconnect();
  }
};

export const DisconnectWebSocket = () => {
  if (client && client.connected) {
    // Send disconnect message before disconnecting
    if (window.CRDTinstance && window.CRDTinstance.documentId && window.userInfo) {
      sendmessage({
        operation: 'disconnect',
        documentId: window.CRDTinstance.documentId,
        siteId: siteId,
        userName: window.userInfo.userName,
        timestamp: Date.now()
      });
    }
    
    client.disconnect();
  }
  
  // Clear connected sessions and flags
  window.connectedSessions = new Set();
  window.hasSentConnectMessage = new Set();
  isConnectingGlobal = false;
  
  if (socket) {
    socket.close();
    socket = null;
  }
  client = null;
  connectionStatus = 'disconnected';
  notifyStatusChange('disconnected');
};

export const getConnectionStatus = () => {
  return connectionStatus;
};

// Enhanced reconnection with user notification
export const attemptManualReconnect = () => {
  reconnectAttempts = 0; // Reset attempts
  reconnect();
};

// Get connection info for UI display
export const getConnectionInfo = () => {
  return {
    status: connectionStatus,
    attempts: reconnectAttempts,
    maxAttempts: maxReconnectAttempts,
    connected: client && client.connected
  };
};

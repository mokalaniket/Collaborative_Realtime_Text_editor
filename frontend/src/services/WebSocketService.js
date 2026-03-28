import React, { useEffect, useState } from 'react';
import SockJS from 'sockjs-client';
import Stomp from 'stompjs';
import { wsUrl } from '../Constants';

/**
 * Enhanced WebSocket Service for real-time collaboration
 */
export class WebSocketService {
  constructor(documentId) {
    this.documentId = documentId;
    this.stompClient = null;
    this.socket = null;
    this.sessionId = null;
    this.userName = null;
    this.userEmail = null;
    this.subscribers = {
      onEdit: [],
      onUserJoined: [],
      onUserLeft: [],
      onCursor: [],
      onSync: [],
      onError: [],
      onConnect: [],
      onDisconnect: []
    };
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
    this.manualDisconnect = false;
    this.reconnectTimer = null;
  }

  setSessionInfo(sessionId, user) {
    this.sessionId = sessionId;
    this.userName = user?.userName || '';
    this.userEmail = user?.email || '';
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.manualDisconnect = false;
      const socket = new SockJS(wsUrl);
      this.socket = socket;
      this.stompClient = Stomp.over(socket);

      socket.onclose = () => {
        this.stompClient = null;
        this.socket = null;
        this.notifySubscribers('onDisconnect', { connected: false });

        if (!this.manualDisconnect) {
          this.notifySubscribers('onError', { error: 'Connection lost. Attempting to reconnect...' });
          this.handleReconnect(resolve, reject);
        }
      };
      
      this.stompClient.connect(
        {},
        (frame) => {
          console.log('WebSocket connected:', frame);
          if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
          }
          this.reconnectAttempts = 0;
          this.subscribeToTopics();
          this.notifySubscribers('onConnect', { connected: true });
          resolve();
        },
        (error) => {
          console.error('WebSocket connection error:', error);
          this.notifySubscribers('onDisconnect', { connected: false });
          this.notifySubscribers('onError', { error: 'Connection lost. Attempting to reconnect...' });
          this.handleReconnect(resolve, reject);
        }
      );
    });
  }

  subscribeToTopics() {
    if (!this.stompClient || !this.stompClient.connected) return;

    // Subscribe to edit events
    this.stompClient.subscribe(`/topic/doc/${this.documentId}/changes`, (message) => {
      const data = JSON.parse(message.body);
      this.notifySubscribers('onEdit', data);
    });

    // Subscribe to user join/leave events
    this.stompClient.subscribe(`/topic/doc/${this.documentId}/users`, (message) => {
      const data = JSON.parse(message.body);
      if (data.type === 'USER_JOINED') {
        this.notifySubscribers('onUserJoined', data);
      } else if (data.type === 'USER_LEFT') {
        this.notifySubscribers('onUserLeft', data);
      }
    });

    // Subscribe to sync events
    this.stompClient.subscribe(`/topic/doc/${this.documentId}/sync`, (message) => {
      const data = JSON.parse(message.body);
      this.notifySubscribers('onSync', data);
    });

    this.stompClient.subscribe(`/topic/doc/${this.documentId}/cursor`, (message) => {
      const data = JSON.parse(message.body);
      this.notifySubscribers('onCursor', data);
    });
  }

  sendEdit(operationType, position, content, data = null) {
    if (!this.stompClient || !this.stompClient.connected) {
      this.notifySubscribers('onError', { error: 'WebSocket not connected' });
      return;
    }

    const message = {
      type: 'EDIT',
      documentId: this.documentId,
      userId: this.sessionId,
      userName: this.userName,
      operationType: operationType,
      position: position,
      content: content,
      data,
      timestamp: Date.now()
    };

    this.stompClient.send(
      `/app/doc/${this.documentId}/edit`,
      {},
      JSON.stringify(message)
    );
  }

  sendJoin() {
    if (!this.stompClient || !this.stompClient.connected) {
      this.notifySubscribers('onError', { error: 'WebSocket not connected' });
      return;
    }

    const message = {
      type: 'JOIN',
      documentId: this.documentId,
      userId: this.sessionId,
      userName: this.userName,
      data: {
        sessionId: this.sessionId,
        email: this.userEmail
      },
      timestamp: Date.now()
    };

    this.stompClient.send(
      `/app/doc/${this.documentId}/join`,
      {},
      JSON.stringify(message)
    );
  }

  sendLeave() {
    if (!this.stompClient || !this.stompClient.connected) return;

    const message = {
      type: 'LEAVE',
      documentId: this.documentId,
      userId: this.sessionId,
      userName: this.userName,
      timestamp: Date.now()
    };

    this.stompClient.send(
      `/app/doc/${this.documentId}/leave`,
      {},
      JSON.stringify(message)
    );
  }

  requestSync() {
    if (!this.stompClient || !this.stompClient.connected) {
      this.notifySubscribers('onError', { error: 'WebSocket not connected' });
      return;
    }

    const message = {
      type: 'SYNC',
      documentId: this.documentId,
      userId: this.sessionId,
      userName: this.userName,
      timestamp: Date.now()
    };

    this.stompClient.send(
      `/app/doc/${this.documentId}/sync`,
      {},
      JSON.stringify(message)
    );
  }

  sendCursor(position) {
    if (!this.stompClient || !this.stompClient.connected) {
      return;
    }

    const message = {
      type: 'CURSOR',
      documentId: this.documentId,
      userId: this.sessionId,
      userName: this.userName,
      position,
      timestamp: Date.now()
    };

    this.stompClient.send(
      `/app/doc/${this.documentId}/cursor`,
      {},
      JSON.stringify(message)
    );
  }

  subscribe(eventType, callback) {
    if (this.subscribers[eventType]) {
      this.subscribers[eventType].push(callback);
    }
  }

  unsubscribe(eventType, callback) {
    if (this.subscribers[eventType]) {
      this.subscribers[eventType] = this.subscribers[eventType].filter(cb => cb !== callback);
    }
  }

  notifySubscribers(eventType, data) {
    if (this.subscribers[eventType]) {
      this.subscribers[eventType].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Subscriber error:', error);
        }
      });
    }
  }

  handleReconnect(resolve, reject) {
    if (this.manualDisconnect || this.reconnectTimer) {
      return;
    }

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        this.connect().then(resolve).catch(reject);
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      reject(new Error('Max reconnection attempts reached'));
    }
  }

  disconnect() {
    this.manualDisconnect = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.disconnect(() => {
        console.log('WebSocket disconnected');
        this.notifySubscribers('onDisconnect', { connected: false });
      });
      return;
    }

    if (this.socket) {
      this.socket.close();
      this.socket = null;
      this.notifySubscribers('onDisconnect', { connected: false });
    }
  }

  isConnected() {
    return this.stompClient && this.stompClient.connected;
  }
}

// React hook for WebSocket management
export const useWebSocket = (documentId) => {
  const [ws, setWs] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!documentId) return;

    const webSocket = new WebSocketService(documentId);
    
    webSocket.subscribe('onConnect', () => setConnected(true));
    webSocket.subscribe('onDisconnect', () => setConnected(false));

    webSocket.connect().catch(err => console.error('WS init error:', err));

    setWs(webSocket);

    return () => {
      webSocket.disconnect();
    };
  }, [documentId]);

  return { ws, connected };
};

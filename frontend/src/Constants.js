
const currentHost = window.location.hostname || 'localhost';
const currentProtocol = window.location.protocol === 'https:' ? 'https' : 'http';

export const baseUrl = `${currentProtocol}://${currentHost}:8080/api`;
export const wsUrl = `${currentProtocol}://${currentHost}:8080/ws`;

export const API_ENDPOINTS = {
  AUTH: {
    JOIN: `${baseUrl}/auth/join`,
    VALIDATE: `${baseUrl}/auth/validate`,
    LEAVE: `${baseUrl}/auth/leave`,
    ACTIVE_USERS: `${baseUrl}/auth/active-users`,
  },
  DOCUMENTS: {
    CREATE: `${baseUrl}/documents/create`,
    GET: `${baseUrl}/documents`,
    LIST: `${baseUrl}/documents/user`,
    RENAME: `${baseUrl}/documents`,
    DELETE: `${baseUrl}/documents`,
    UPDATE_CONTENT: `${baseUrl}/documents`,
  }
};

export const WS_MESSAGES = {
  JOIN: "JOIN",
  LEAVE: "LEAVE",
  EDIT: "EDIT",
  SYNC: "SYNC",
  USER_JOINED: "USER_JOINED",
  USER_LEFT: "USER_LEFT",
  ERROR: "ERROR"
};

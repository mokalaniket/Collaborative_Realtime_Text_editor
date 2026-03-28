import axios from 'axios';
import { API_ENDPOINTS } from './Constants';

// Simple API request helpers
export const joinEditor = async (userName, email) => {
  try {
    const response = await axios.post(API_ENDPOINTS.AUTH.JOIN, {
      userName,
      email
    });
    return response.data;
  } catch (error) {
    console.error('Join error:', error);
    throw error;
  }
};

export const leaveEditor = async (sessionId) => {
  try {
    const response = await axios.post(API_ENDPOINTS.AUTH.LEAVE, {
      sessionId
    });
    return response.data;
  } catch (error) {
    console.error('Leave error:', error);
    throw error;
  }
};

export const createDocument = async (title, userName, email) => {
  try {
    const response = await axios.post(API_ENDPOINTS.DOCUMENTS.CREATE, {
      title,
      userName,
      email
    });
    return response.data;
  } catch (error) {
    console.error('Create document error:', error);
    throw error;
  }
};

export const getDocument = async (documentId) => {
  try {
    const response = await axios.get(`${API_ENDPOINTS.DOCUMENTS.GET}/${documentId}`);
    return response.data;
  } catch (error) {
    console.error('Get document error:', error);
    throw error;
  }
};

export const getUserDocuments = async (userName) => {
  try {
    const response = await axios.get(`${API_ENDPOINTS.DOCUMENTS.LIST}?email=${encodeURIComponent(userName)}`);
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      const fallbackResponse = await axios.get(`${API_ENDPOINTS.DOCUMENTS.LIST}/${encodeURIComponent(userName)}`);
      return fallbackResponse.data;
    }
    console.error('Get user documents error:', error);
    throw error;
  }
};

export const renameDocument = async (documentId, title) => {
  try {
    const response = await axios.put(
      `${API_ENDPOINTS.DOCUMENTS.RENAME}/${documentId}/rename`,
      { title }
    );
    return response.data;
  } catch (error) {
    console.error('Rename document error:', error);
    throw error;
  }
};

export const deleteDocument = async (documentId) => {
  try {
    const response = await axios.delete(
      `${API_ENDPOINTS.DOCUMENTS.DELETE}/${documentId}`
    );
    return response.data;
  } catch (error) {
    console.error('Delete document error:', error);
    throw error;
  }
};

export const updateDocumentContent = async (documentId, content) => {
  try {
    const response = await axios.put(
      `${API_ENDPOINTS.DOCUMENTS.UPDATE_CONTENT}/${documentId}/content`,
      { content }
    );
    return response.data;
  } catch (error) {
    console.error('Update content error:', error);
    throw error;
  }
};

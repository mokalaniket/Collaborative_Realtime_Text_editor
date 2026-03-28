import React, { useState, useEffect } from 'react';
import { getUserDocuments, createDocument, renameDocument, deleteDocument } from '../API';
import Navbar from '../Components/Navbar';

const HomePage = ({ user, sessionId, onOpenDocument, onError, onLeave }) => {
  const DOCUMENT_REFRESH_INTERVAL_MS = 5000;
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showNewDocDialog, setShowNewDocDialog] = useState(false);
  const [newTitle, setNewTitle] = useState('Untitled Document');
  const [renamingId, setRenamingId] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');

  useEffect(() => {
    loadDocuments();
  }, [user]);

  useEffect(() => {
    if (!user?.email) {
      return undefined;
    }

    const refreshDocuments = () => {
      if (document.visibilityState === 'visible') {
        loadDocuments({ silent: true });
      }
    };

    const intervalId = window.setInterval(refreshDocuments, DOCUMENT_REFRESH_INTERVAL_MS);
    window.addEventListener('focus', refreshDocuments);
    document.addEventListener('visibilitychange', refreshDocuments);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshDocuments);
      document.removeEventListener('visibilitychange', refreshDocuments);
    };
  }, [user?.email]);

  const loadDocuments = async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const result = await getUserDocuments(user.email);
      if (result.success) {
        setDocuments(result.documents || []);
      } else if (!silent) {
        setError('Failed to load documents');
      }
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Connection error');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const handleCreateDocument = async () => {
    try {
      const result = await createDocument(newTitle, user.userName, user.email);
      if (result.success) {
        setDocuments([result.document, ...documents]);
        setShowNewDocDialog(false);
        setNewTitle('Untitled Document');
      } else {
        setError('Failed to create document');
      }
    } catch (err) {
      setError(err.message || 'Connection error');
    }
  };

  const handleRenameDocument = async (docId) => {
    if (!renameTitle.trim()) return;
    
    try {
      const result = await renameDocument(docId, renameTitle);
      if (result.success) {
        setDocuments(documents.map(doc => 
          doc.id === docId ? { ...doc, title: renameTitle } : doc
        ));
        setRenamingId(null);
      } else {
        setError('Failed to rename document');
      }
    } catch (err) {
      setError(err.message || 'Connection error');
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        const result = await deleteDocument(docId);
        if (result.success) {
          setDocuments(documents.filter(doc => doc.id !== docId));
        } else {
          setError('Failed to delete document');
        }
      } catch (err) {
        setError(err.message || 'Connection error');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar user={user} sessionId={sessionId} onLeave={onLeave} />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Documents</h1>
          </div>
          <button
            onClick={() => setShowNewDocDialog(true)}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition font-semibold"
          >
            + New Document
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* New Document Dialog */}
        {showNewDocDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-4">Create New Document</h2>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Document title"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleCreateDocument}
                  className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition"
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNewDocDialog(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Documents Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Loading documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">No documents yet. Create one to get started!</p>
            <button
              onClick={() => setShowNewDocDialog(true)}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition"
            >
              Create First Document
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.map((doc) => (
              <div key={doc.id} className="bg-white rounded-lg shadow hover:shadow-lg transition p-6">
                {renamingId === doc.id ? (
                  <div className="mb-4 flex gap-2">
                    <input
                      type="text"
                      value={renameTitle}
                      onChange={(e) => setRenameTitle(e.target.value)}
                      className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button
                      onClick={() => handleRenameDocument(doc.id)}
                      className="px-2 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                    >
                      ✓
                    </button>
                    <button
                      onClick={() => setRenamingId(null)}
                      className="px-2 py-1 bg-gray-400 text-white rounded text-sm hover:bg-gray-500"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <h3
                    className="text-lg font-semibold text-gray-900 mb-2 cursor-pointer hover:text-indigo-600"
                    onClick={() => onOpenDocument(doc.id)}
                  >
                    {doc.title}
                  </h3>
                )}
                
                <p className="text-gray-600 text-sm mb-4">
                  {doc.content?.slice(0, 100)}...
                </p>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => onOpenDocument(doc.id)}
                    className="flex-1 bg-indigo-600 text-white py-1 rounded text-sm hover:bg-indigo-700 transition"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => {
                      setRenamingId(doc.id);
                      setRenameTitle(doc.title);
                    }}
                    className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-sm hover:bg-gray-400 transition"
                  >
                    Rename
                  </button>
                  <button
                    onClick={() => handleDeleteDocument(doc.id)}
                    className="px-3 py-1 bg-red-300 text-red-700 rounded text-sm hover:bg-red-400 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;

import './index.css'
import { useEffect, useState } from 'react';
import JoinPage from './views/JoinPage';
import HomePage from './views/HomePage';
import Editor from './views/Editor';

function App() {
  const [currentPage, setCurrentPage] = useState('join'); // 'join', 'home', 'editor'
  const [user, setUser] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState(null);

  const handleJoin = ({ sessionId, user }) => {
    setSessionId(sessionId);
    setUser(user);
    setCurrentPage('home');
    
    // Store in localStorage for persistence
    localStorage.setItem('sessionId', sessionId);
    localStorage.setItem('user', JSON.stringify(user));
  };

  const handleOpenDocument = (documentId) => {
    setSelectedDocumentId(documentId);
    setCurrentPage('editor');
  };

  const handleBackToHome = () => {
    setCurrentPage('home');
    setSelectedDocumentId(null);
  };

  const handleLeave = () => {
    localStorage.removeItem('sessionId');
    localStorage.removeItem('user');
    setSessionId(null);
    setUser(null);
    setSelectedDocumentId(null);
    setCurrentPage('join');
  };

  // Check for existing session on mount
  useEffect(() => {
    const storedSessionId = localStorage.getItem('sessionId');
    const storedUser = localStorage.getItem('user');
    
    if (storedSessionId && storedUser) {
      setSessionId(storedSessionId);
      setUser(JSON.parse(storedUser));
      setCurrentPage('home');
    }
  }, []);

  return (
    <div className="App h-screen flex flex-col bg-gray-200 overflow-hidden">
      {currentPage === 'join' && (
        <JoinPage onJoin={handleJoin} />
      )}
      
      {currentPage === 'home' && user && sessionId && (
        <HomePage
          user={user}
          sessionId={sessionId}
          onOpenDocument={handleOpenDocument}
          onLeave={handleLeave}
        />
      )}
      
      {currentPage === 'editor' && user && sessionId && selectedDocumentId && (
        <Editor
          documentId={selectedDocumentId}
          user={user}
          sessionId={sessionId}
          onBack={handleBackToHome}
          onLeave={handleLeave}
        />
      )}
    </div>
  );
}

export default App;

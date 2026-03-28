import React from 'react';
import { leaveEditor } from '../API';

const Navbar = ({ user, sessionId, onBack, onLeave }) => {
  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to leave?')) {
      try {
        await leaveEditor(sessionId);
      } catch (err) {
        console.error('Logout error:', err);
      } finally {
        onLeave?.();
      }
    }
  };

  return (
    <nav className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-indigo-600">Real-Time Text Editor</h1>
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400 transition text-sm font-semibold"
            >
              ← Back to Documents
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-4">
          {user && (
            <div className="text-right">
              <p className="font-semibold text-gray-800">{user.userName}</p>
              <p className="text-sm text-gray-600">{user.email}</p>
            </div>
          )}
          
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition text-sm font-semibold"
          >
            Leave
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

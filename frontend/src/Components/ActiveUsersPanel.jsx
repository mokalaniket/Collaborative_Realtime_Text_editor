import React from 'react';

const ActiveUsersPanel = ({ users = [], currentUserId }) => {
  if (!users || users.length === 0) {
    return (
      <div className="w-64 bg-white rounded-lg shadow-lg p-4">
        <h3 className="font-semibold text-gray-800 mb-4">Active Collaborators</h3>
        <p className="text-gray-500 text-sm">No other users editing</p>
      </div>
    );
  }

  return (
    <div className="w-64 bg-white rounded-lg shadow-lg overflow-hidden flex flex-col">
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <h3 className="font-semibold text-gray-800">
          Active Collaborators ({users.length})
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {users.map((user) => (
          <div
            key={user.sessionId}
            className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
          >
            {/* Color Avatar */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: user.color }}
              title={user.color}
            >
              {user.userName.charAt(0).toUpperCase()}
            </div>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-800 text-sm truncate">
                {user.userName}
                {user.sessionId === currentUserId && (
                  <span className="text-xs ml-1 text-gray-500">(you)</span>
                )}
              </p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
              <p className="text-xs mt-1" style={{ color: user.color }}>
                Editing now
              </p>
            </div>

            {/* Online Indicator */}
            <div className="w-2 h-2 bg-green-500 rounded-full" title="Online"></div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ActiveUsersPanel;

package com.realtimetexteditor.backend.crdts;

import com.realtimetexteditor.backend.Dto.ActiveUserDto;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class LiveUsers {
    private Map<String, List<ActiveUserDto>> documentUsers;
    private Map<String, ActiveUserDto> userSessions;
    private static LiveUsers instance = null;

    private LiveUsers() {
        this.documentUsers = new ConcurrentHashMap<>();
        this.userSessions = new ConcurrentHashMap<>();
    }

    public static LiveUsers getInstance() {
        if (instance == null) {
            instance = new LiveUsers();
        }
        return instance;
    }

    public void addUser(String documentId, String userId, String userName) {
        System.out.println("LiveUsers.addUser called - Document: " + documentId + ", User: " + userId + ", Name: " + userName);
        if (!documentUsers.containsKey(documentId)) {
            documentUsers.put(documentId, new ArrayList<>());
        }

        // Check if user already exists in this document
        List<ActiveUserDto> users = documentUsers.get(documentId);
        
        // Create composite key for more reliable deduplication
        String compositeKey = userId + ":" + userName;
        
        // Find and remove existing user with same composite key (more reliable than removeIf)
        ActiveUserDto existingUser = null;
        for (int i = 0; i < users.size(); i++) {
            ActiveUserDto user = users.get(i);
            String userKey = user.getUserId() + ":" + user.getUserName();
            if (userKey.equals(compositeKey)) {
                existingUser = user;
                users.remove(i);
                break;
            }
        }
        
        // Add user (this will update existing or add new)
        ActiveUserDto newUser = new ActiveUserDto(userId, userName, documentId);
        users.add(newUser);
        userSessions.put(userId + ":" + documentId, newUser);
        
        // Enforce maximum 50 users per document to prevent issues
        if (users.size() > 50) {
            System.out.println("WARNING: Too many users in document, removing oldest user");
            users.remove(0); // Remove the oldest user
            userSessions.remove(users.get(0).getUserId() + ":" + documentId);
        }
        
        System.out.println("User added/updated successfully. Total users: " + users.size());
        if (existingUser != null) {
            System.out.println("  - Updated existing user: " + existingUser.getUserName() + " -> " + userName);
        } else {
            System.out.println("  - Added new user: " + userName);
        }
    }

    public void removeUser(String documentId, String userId) {
        if (documentUsers.containsKey(documentId)) {
            List<ActiveUserDto> users = documentUsers.get(documentId);
            users.removeIf(user -> user.getUserId().equals(userId));
            userSessions.remove(userId + ":" + documentId);
        }
    }

    public List<ActiveUserDto> getActiveUsers(String documentId) {
        List<ActiveUserDto> users = documentUsers.getOrDefault(documentId, new ArrayList<>());
        
        System.out.println("getActiveUsers called for document: " + documentId);
        System.out.println("Current users in document: " + users.size());
        for (ActiveUserDto user : users) {
            System.out.println("User: " + user.getUserName() + " (" + user.getUserId() + ")");
        }
        
        // Remove users who have been inactive for more than 5 minutes
        long currentTime = System.currentTimeMillis();
        long inactiveThreshold = 5 * 60 * 1000; // 5 minutes
        
        users.removeIf(user -> {
            boolean isInactive = (currentTime - user.getLastSeen()) > inactiveThreshold;
            if (isInactive) {
                System.out.println("Removing inactive user: " + user.getUserName());
                userSessions.remove(user.getUserId() + ":" + documentId);
            }
            return isInactive;
        });
        
        System.out.println("Active users after cleanup: " + users.size());
        return users;
    }

    public void updateUserCursor(String documentId, String userId) {
        String sessionKey = userId + ":" + documentId;
        ActiveUserDto user = userSessions.get(sessionKey);
        if (user != null) {
            user.updateLastSeen();
        }
    }

    public int getActiveUserCount(String documentId) {
        return getActiveUsers(documentId).size();
    }

    public void clearInactiveUsers() {
        long currentTime = System.currentTimeMillis();
        long inactiveThreshold = 10 * 60 * 1000; // 10 minutes
        
        documentUsers.forEach((documentId, users) -> {
            users.removeIf(user -> {
                boolean isInactive = (currentTime - user.getLastSeen()) > inactiveThreshold;
                if (isInactive) {
                    userSessions.remove(user.getUserId() + ":" + documentId);
                }
                return isInactive;
            });
        });
    }

    // Legacy methods for backward compatibility
    public void addValue(String key, String value) {
        // Extract documentId and userId from the legacy format
        // This is a simplified approach - in production, you'd want proper parsing
        String[] parts = value.split(":");
        String userId = parts.length > 0 ? parts[0] : value;
        String userName = parts.length > 1 ? parts[1] : value;
        
        addUser(key, userId, userName);
    }

    public List<String> getValues(String key) {
        List<ActiveUserDto> activeUsers = getActiveUsers(key);
        List<String> userNames = new ArrayList<>();
        for (ActiveUserDto user : activeUsers) {
            userNames.add(user.getUserName());
        }
        return userNames;
    }

    public void removeValue(String key, String value) {
        // Extract userId from the legacy format
        String[] parts = value.split(":");
        String userId = parts.length > 0 ? parts[0] : value;
        
        removeUser(key, userId);
    }
}


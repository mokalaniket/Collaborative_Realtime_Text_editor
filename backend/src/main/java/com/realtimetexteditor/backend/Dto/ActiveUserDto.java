package com.realtimetexteditor.backend.Dto;

import lombok.Data;

@Data
public class ActiveUserDto {
    private String userId;
    private String userName;
    private String color;
    private String avatar;
    private String documentId;
    private boolean isCurrentUser;
    private String status; // "active", "idle", "disconnected"
    private long lastSeen;

    public ActiveUserDto() {}

    public ActiveUserDto(String userId, String userName, String documentId) {
        this.userId = userId;
        this.userName = userName;
        this.documentId = documentId;
        this.color = generateUserColor(userId);
        this.avatar = generateAvatar(userName);
        this.status = "active";
        this.lastSeen = System.currentTimeMillis();
    }

    private String generateUserColor(String userId) {
        String[] colors = {
            "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
            "#DDA0DD", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E2",
            "#F8B739", "#52B788", "#E76F51", "#8ECAE6", "#FFB4A2"
        };
        
        int hash = 0;
        for (int i = 0; i < userId.length(); i++) {
            hash = userId.charAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    }

    private String generateAvatar(String userName) {
        if (userName == null || userName.trim().isEmpty()) {
            return "?";
        }
        
        String[] names = userName.trim().split("\\s+");
        if (names.length >= 2) {
            return (names[0].charAt(0) + "" + names[1].charAt(0)).toUpperCase();
        }
        return userName.substring(0, Math.min(2, userName.length())).toUpperCase();
    }

    public void updateLastSeen() {
        this.lastSeen = System.currentTimeMillis();
        this.status = "active";
    }

    public void markAsIdle() {
        this.status = "idle";
    }

    public void markAsDisconnected() {
        this.status = "disconnected";
    }
}


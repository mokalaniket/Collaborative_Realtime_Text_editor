package com.realtimetexteditor.backend.Controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simplified authentication controller
 * Uses simple session-based authentication with username and email
 * No JWT complexity - just basic identification
 */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(originPatterns = {
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://192.168.*:*",
        "http://172.16.*:*",
        "http://172.17.*:*",
        "http://172.18.*:*",
        "http://172.19.*:*",
        "http://172.20.*:*",
        "http://172.21.*:*",
        "http://172.22.*:*",
        "http://172.23.*:*",
        "http://172.24.*:*",
        "http://172.25.*:*",
        "http://172.26.*:*",
        "http://172.27.*:*",
        "http://172.28.*:*",
        "http://172.29.*:*",
        "http://172.30.*:*",
        "http://172.31.*:*",
        "http://10.*:*"
})
public class SimpleAuthController {
    
    // Store sessions in memory: sessionId -> user info
    private static final Map<String, Map<String, String>> sessions = new ConcurrentHashMap<>();

    private String generateUniqueUserName(String requestedUserName) {
        String baseName = requestedUserName == null ? "" : requestedUserName.trim();
        if (baseName.isEmpty()) {
            baseName = "User";
        }

        String candidate = baseName;
        int suffix = 2;

        while (isUserNameTaken(candidate)) {
            candidate = baseName + " " + suffix;
            suffix++;
        }

        return candidate;
    }

    private boolean isUserNameTaken(String candidate) {
        return sessions.values().stream()
                .map(session -> session.get("userName"))
                .filter(existing -> existing != null)
                .anyMatch(existing -> existing.equalsIgnoreCase(candidate));
    }
    
    /**
     * Join the editor as a user with just username and email
     */
    @PostMapping("/join")
    public ResponseEntity<?> joinEditor(@RequestBody Map<String, String> request) {
        try {
            String userName = request.get("userName");
            String email = request.get("email");
            
            if (userName == null || userName.isEmpty()) {
                return ResponseEntity.badRequest().body(
                    Map.of("success", false, "error", "Username is required")
                );
            }
            
            if (email == null || email.isEmpty()) {
                return ResponseEntity.badRequest().body(
                    Map.of("success", false, "error", "Email is required")
                );
            }
            
            // Generate session ID
            String sessionId = UUID.randomUUID().toString();
            String uniqueUserName = generateUniqueUserName(userName);
            
            // Store session
            Map<String, String> userSession = new HashMap<>();
            userSession.put("userName", uniqueUserName);
            userSession.put("email", email);
            userSession.put("joinedAt", String.valueOf(System.currentTimeMillis()));
            
            sessions.put(sessionId, userSession);
            
            // Return session info
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("sessionId", sessionId);
            response.put("user", userSession);
            
            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Validate session
     */
    @PostMapping("/validate")
    public ResponseEntity<?> validateSession(@RequestBody Map<String, String> request) {
        try {
            String sessionId = request.get("sessionId");
            
            if (sessionId == null || !sessions.containsKey(sessionId)) {
                return ResponseEntity.status(401).body(
                    Map.of("success", false, "error", "Invalid session")
                );
            }
            
            Map<String, String> userSession = sessions.get(sessionId);
            return ResponseEntity.ok(
                Map.of("success", true, "user", userSession)
            );
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Leave editor/logout
     */
    @PostMapping("/leave")
    public ResponseEntity<?> leaveEditor(@RequestBody Map<String, String> request) {
        try {
            String sessionId = request.get("sessionId");
            
            if (sessionId != null && sessions.containsKey(sessionId)) {
                sessions.remove(sessionId);
                return ResponseEntity.ok(
                    Map.of("success", true, "message", "Logged out successfully")
                );
            } else {
                return ResponseEntity.ok(
                    Map.of("success", true, "message", "Session already cleared")
                );
            }
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Get active users count
     */
    @GetMapping("/active-users")
    public ResponseEntity<?> getActiveUsers() {
        try {
            return ResponseEntity.ok(
                Map.of("success", true, "activeUsers", sessions.size())
            );
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
}


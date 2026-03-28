package com.realtimetexteditor.backend.Models;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionUser {
    
    private String sessionId;
    
    private String userName;
    
    private String email;
    
    private String color;
    
    private long joinedAt;
    
    private boolean isActive;
}


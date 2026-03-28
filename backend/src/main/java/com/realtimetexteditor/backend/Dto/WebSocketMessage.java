package com.realtimetexteditor.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebSocketMessage {
    
    private String type; // "EDIT", "CURSOR", "SYNC", "JOIN", "LEAVE", "USER_LIST"
    
    private String documentId;
    
    private String userId;
    
    private String userName;
    
    private String operationType; // "INSERT", "DELETE", "STYLE"
    
    private int position;
    
    private String content;
    
    private int version;
    
    private Object data;

    private String fractionIndex;
    
    private long timestamp;
}


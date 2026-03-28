package com.realtimetexteditor.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EditEvent {
    
    private String documentId;
    
    private String userId;
    
    private String userName;
    
    private String operationType; // "INSERT", "DELETE"
    
    private int position;
    
    private String content;
    
    private int lineNumber;
    
    private int columnNumber;
    
    private int version;
    
    private long timestamp;
}


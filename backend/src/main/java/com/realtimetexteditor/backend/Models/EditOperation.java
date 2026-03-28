package com.realtimetexteditor.backend.Models;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "edit_operations")
public class EditOperation {
    
    @Id
    private String id;
    
    private String documentId;
    
    private String userId;
    
    private String userName;
    
    private String operationType; // "INSERT", "DELETE", "STYLE"
    
    private int position;
    
    private String content;
    
    private int version;
    
    private LocalDateTime timestamp;
    
    private String metadata; // Additional info like formatting applied
}


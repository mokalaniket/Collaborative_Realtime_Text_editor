package com.realtimetexteditor.backend.Models;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "documents")
public class SimpleDocument {
    
    @Id
    private String id;
    
    private String title;
    
    private String content;
    
    private String ownerId;  // stable owner key, using email
    
    private String ownerName; // username of the owner
    
    private List<String> collaborators; // list of collaborator emails
    
    private LocalDateTime createdAt;
    
    private LocalDateTime updatedAt;
    
    private LocalDateTime deletedAt;
    
    private boolean deleted = false;
}


package com.realtimetexteditor.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JoinDocumentRequest {
    
    private String userName;
    
    private String email;
    
    private String documentId;
}


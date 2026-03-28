package com.realtimetexteditor.backend.Services;

import com.realtimetexteditor.backend.Models.EditOperation;
import com.realtimetexteditor.backend.Repositories.EditOperationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class EditOperationService {
    
    @Autowired
    private EditOperationRepository operationRepository;
    
    public EditOperation recordOperation(String documentId, String userId, String userName, 
                                        String operationType, int position, String content, int version) {
        EditOperation operation = EditOperation.builder()
                .id(UUID.randomUUID().toString())
                .documentId(documentId)
                .userId(userId)
                .userName(userName)
                .operationType(operationType)
                .position(position)
                .content(content)
                .version(version)
                .timestamp(LocalDateTime.now())
                .build();
        
        return operationRepository.save(operation);
    }
    
    public List<EditOperation> getOperations(String documentId) {
        return operationRepository.findByDocumentIdOrderByVersionAsc(documentId);
    }
    
    public List<EditOperation> getOperationsSince(String documentId, int version) {
        return operationRepository.findByDocumentIdAndVersionGreaterThanOrderByVersionAsc(documentId, version);
    }
    
    public int getOperationCount(String documentId) {
        return operationRepository.countByDocumentId(documentId);
    }
}


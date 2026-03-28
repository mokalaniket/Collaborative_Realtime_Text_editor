package com.realtimetexteditor.backend.Repositories;

import com.realtimetexteditor.backend.Models.EditOperation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EditOperationRepository extends MongoRepository<EditOperation, String> {
    List<EditOperation> findByDocumentIdOrderByVersionAsc(String documentId);
    
    List<EditOperation> findByDocumentIdAndVersionGreaterThanOrderByVersionAsc(String documentId, int version);
    
    int countByDocumentId(String documentId);
}


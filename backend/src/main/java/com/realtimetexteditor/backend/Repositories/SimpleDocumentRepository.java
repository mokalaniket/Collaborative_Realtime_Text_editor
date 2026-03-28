package com.realtimetexteditor.backend.Repositories;

import com.realtimetexteditor.backend.Models.SimpleDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SimpleDocumentRepository extends MongoRepository<SimpleDocument, String> {
    List<SimpleDocument> findByOwnerIdAndDeletedFalse(String ownerId);
    
    List<SimpleDocument> findByCollaboratorsContainsAndDeletedFalse(String userName);
    
    Optional<SimpleDocument> findByIdAndDeletedFalse(String id);
    
    List<SimpleDocument> findByDeletedFalse();
}


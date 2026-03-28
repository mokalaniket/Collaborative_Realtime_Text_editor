package com.realtimetexteditor.backend.Services;

import com.realtimetexteditor.backend.Models.SimpleDocument;
import com.realtimetexteditor.backend.Repositories.SimpleDocumentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.Optional;
import java.util.UUID;

@Service
public class SimpleDocumentService {
    
    @Autowired
    private SimpleDocumentRepository documentRepository;
    
    public SimpleDocument createDocument(String title, String ownerName, String email) {
        List<String> collaborators = new ArrayList<>();
        if (email != null && !email.isBlank()) {
            collaborators.add(email);
        }
        
        SimpleDocument doc = SimpleDocument.builder()
                .id(UUID.randomUUID().toString())
                .title(title != null ? title : "Untitled Document")
                .content("")
                .ownerName(ownerName)
                .ownerId(email)
                .collaborators(collaborators)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .deleted(false)
                .build();
        
        return documentRepository.save(doc);
    }
    
    public Optional<SimpleDocument> getDocument(String documentId) {
        return documentRepository.findByIdAndDeletedFalse(documentId);
    }
    
    public SimpleDocument updateDocument(String documentId, String content) {
        Optional<SimpleDocument> docOpt = documentRepository.findByIdAndDeletedFalse(documentId);
        if (docOpt.isPresent()) {
            SimpleDocument doc = docOpt.get();
            doc.setContent(content);
            doc.setUpdatedAt(LocalDateTime.now());
            return documentRepository.save(doc);
        }
        return null;
    }
    
    public List<SimpleDocument> getUserDocuments(String email) {
        LinkedHashMap<String, SimpleDocument> documentsById = new LinkedHashMap<>();

        for (SimpleDocument doc : documentRepository.findByOwnerIdAndDeletedFalse(email)) {
            documentsById.put(doc.getId(), doc);
        }

        for (SimpleDocument doc : documentRepository.findByCollaboratorsContainsAndDeletedFalse(email)) {
            documentsById.put(doc.getId(), doc);
        }

        return new ArrayList<>(documentsById.values());
    }
    
    public List<SimpleDocument> getSharedDocuments(String email) {
        return documentRepository.findByCollaboratorsContainsAndDeletedFalse(email);
    }
    
    public SimpleDocument renameDocument(String documentId, String newTitle) {
        Optional<SimpleDocument> docOpt = documentRepository.findByIdAndDeletedFalse(documentId);
        if (docOpt.isPresent()) {
            SimpleDocument doc = docOpt.get();
            doc.setTitle(newTitle);
            doc.setUpdatedAt(LocalDateTime.now());
            return documentRepository.save(doc);
        }
        return null;
    }
    
    public boolean deleteDocument(String documentId) {
        Optional<SimpleDocument> docOpt = documentRepository.findByIdAndDeletedFalse(documentId);
        if (docOpt.isPresent()) {
            SimpleDocument doc = docOpt.get();
            doc.setDeleted(true);
            doc.setDeletedAt(LocalDateTime.now());
            documentRepository.save(doc);
            return true;
        }
        return false;
    }
    
    public SimpleDocument addCollaborator(String documentId, String collaboratorEmail) {
        Optional<SimpleDocument> docOpt = documentRepository.findByIdAndDeletedFalse(documentId);
        if (docOpt.isPresent()) {
            SimpleDocument doc = docOpt.get();
            if (doc.getCollaborators() == null) {
                doc.setCollaborators(new ArrayList<>());
            }
            if (!doc.getCollaborators().contains(collaboratorEmail)) {
                doc.getCollaborators().add(collaboratorEmail);
                doc.setUpdatedAt(LocalDateTime.now());
                return documentRepository.save(doc);
            }
        }
        return null;
    }
}


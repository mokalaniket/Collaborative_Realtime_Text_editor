package com.realtimetexteditor.backend.Controllers;

import com.realtimetexteditor.backend.Models.SimpleDocument;
import com.realtimetexteditor.backend.Services.SimpleDocumentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/documents")
@CrossOrigin(originPatterns = {
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://192.168.*:*",
        "http://172.16.*:*",
        "http://172.17.*:*",
        "http://172.18.*:*",
        "http://172.19.*:*",
        "http://172.20.*:*",
        "http://172.21.*:*",
        "http://172.22.*:*",
        "http://172.23.*:*",
        "http://172.24.*:*",
        "http://172.25.*:*",
        "http://172.26.*:*",
        "http://172.27.*:*",
        "http://172.28.*:*",
        "http://172.29.*:*",
        "http://172.30.*:*",
        "http://172.31.*:*",
        "http://10.*:*"
})
public class DocumentControllerSimplified {
    
    @Autowired
    private SimpleDocumentService documentService;
    
    /**
     * Create a new document
     */
    @PostMapping("/create")
    public ResponseEntity<?> createDocument(@RequestBody Map<String, String> request) {
        try {
            String title = request.get("title");
            String userName = request.get("userName");
            String email = request.get("email");
            
            if (userName == null || userName.isEmpty()) {
                return ResponseEntity.badRequest().body(
                    Map.of("success", false, "error", "Username is required")
                );
            }
            
            SimpleDocument doc = documentService.createDocument(title, userName, email);
            return ResponseEntity.status(201).body(
                Map.of("success", true, "document", doc)
            );
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Get document by ID
     */
    @GetMapping("/{documentId}")
    public ResponseEntity<?> getDocument(@PathVariable String documentId) {
        try {
            Optional<SimpleDocument> doc = documentService.getDocument(documentId);
            
            if (doc.isPresent()) {
                return ResponseEntity.ok(
                    Map.of("success", true, "document", doc.get())
                );
            } else {
                return ResponseEntity.status(404).body(
                    Map.of("success", false, "error", "Document not found")
                );
            }
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Get all documents for a user
     */
    @GetMapping("/user")
    public ResponseEntity<?> getUserDocuments(@RequestParam String email) {
        try {
            List<SimpleDocument> documents = documentService.getUserDocuments(email);
            return ResponseEntity.ok(
                Map.of("success", true, "documents", documents)
            );
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }

    @GetMapping("/user/{identifier}")
    public ResponseEntity<?> getUserDocumentsLegacy(@PathVariable String identifier) {
        return getUserDocuments(identifier);
    }
    
    /**
     * Rename a document
     */
    @PutMapping("/{documentId}/rename")
    public ResponseEntity<?> renameDocument(
            @PathVariable String documentId,
            @RequestBody Map<String, String> request) {
        try {
            String newTitle = request.get("title");
            
            if (newTitle == null || newTitle.isEmpty()) {
                return ResponseEntity.badRequest().body(
                    Map.of("success", false, "error", "Title is required")
                );
            }
            
            SimpleDocument doc = documentService.renameDocument(documentId, newTitle);
            
            if (doc != null) {
                return ResponseEntity.ok(
                    Map.of("success", true, "document", doc)
                );
            } else {
                return ResponseEntity.status(404).body(
                    Map.of("success", false, "error", "Document not found")
                );
            }
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Delete a document
     */
    @DeleteMapping("/{documentId}")
    public ResponseEntity<?> deleteDocument(@PathVariable String documentId) {
        try {
            boolean success = documentService.deleteDocument(documentId);
            
            if (success) {
                return ResponseEntity.ok(
                    Map.of("success", true, "message", "Document deleted successfully")
                );
            } else {
                return ResponseEntity.status(404).body(
                    Map.of("success", false, "error", "Document not found")
                );
            }
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
    
    /**
     * Update document content
     */
    @PutMapping("/{documentId}/content")
    public ResponseEntity<?> updateContent(
            @PathVariable String documentId,
            @RequestBody Map<String, String> request) {
        try {
            String content = request.get("content");
            
            SimpleDocument doc = documentService.updateDocument(documentId, content);
            
            if (doc != null) {
                return ResponseEntity.ok(
                    Map.of("success", true, "document", doc)
                );
            } else {
                return ResponseEntity.status(404).body(
                    Map.of("success", false, "error", "Document not found")
                );
            }
            
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                Map.of("success", false, "error", e.getMessage())
            );
        }
    }
}


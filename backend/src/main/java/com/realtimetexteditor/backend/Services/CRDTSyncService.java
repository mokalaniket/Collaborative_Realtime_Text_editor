package com.realtimetexteditor.backend.Services;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * CRDT (Conflict-free Replicated Data Types) Service
 * Uses Operational Transformation (OT) principles for conflict resolution
 */
public class CRDTSyncService {
    
    // Store document states with version tracking
    private static final Map<String, DocumentState> documentStates = new ConcurrentHashMap<>();
    
    public static class DocumentState {
        public String content;
        public int version;
        public long lastModified;
        
        public DocumentState() {
            this.content = "";
            this.version = 0;
            this.lastModified = System.currentTimeMillis();
        }
    }
    
    /**
     * Apply insert operation to document
     */
    public static String applyInsert(String documentId, String content, int position, String text) {
        DocumentState state = documentStates.computeIfAbsent(documentId, k -> new DocumentState());
        
        // Ensure position is within bounds
        if (position < 0) position = 0;
        if (position > content.length()) position = content.length();
        
        String result = content.substring(0, position) + text + content.substring(position);
        state.content = result;
        state.version++;
        state.lastModified = System.currentTimeMillis();
        
        return result;
    }
    
    /**
     * Apply delete operation to document
     */
    public static String applyDelete(String documentId, String content, int position, int length) {
        DocumentState state = documentStates.computeIfAbsent(documentId, k -> new DocumentState());
        
        // Ensure position and length are within bounds
        if (position < 0) position = 0;
        if (position + length > content.length()) 
            length = content.length() - position;
        if (position >= content.length()) 
            return content;
        
        String result = content.substring(0, position) + content.substring(position + length);
        state.content = result;
        state.version++;
        state.lastModified = System.currentTimeMillis();
        
        return result;
    }
    
    /**
     * Get current document state
     */
    public static DocumentState getDocumentState(String documentId, String initialContent) {
        if (!documentStates.containsKey(documentId)) {
            DocumentState state = new DocumentState();
            state.content = initialContent;
            documentStates.put(documentId, state);
        }
        return documentStates.get(documentId);
    }
    
    /**
     * Sync document state
     */
    public static void syncDocument(String documentId, String content, int version) {
        DocumentState state = documentStates.computeIfAbsent(documentId, k -> new DocumentState());
        state.content = content;
        state.version = version;
        state.lastModified = System.currentTimeMillis();
    }
    
    /**
     * Transform operations for concurrent edits
     * Implements basic OT (Operational Transformation) algorithm
     */
    public static int transformPosition(int pos1, int pos2, int insertLength, boolean isDelete) {
        if (isDelete) {
            // Adjust position if delete happened before it
            if (pos2 < pos1) {
                return pos1 - insertLength;
            }
        } else {
            // Adjust position if insert happened before it
            if (pos2 < pos1) {
                return pos1 + insertLength;
            } else if (pos2 == pos1) {
                // Same position - maintain stability
                return pos1;
            }
        }
        return pos1;
    }
    
    /**
     * Clear document state (useful for cleanup)
     */
    public static void clearDocument(String documentId) {
        documentStates.remove(documentId);
    }
    
    /**
     * Clear all states (useful for testing)
     */
    public static void clearAll() {
        documentStates.clear();
    }
}


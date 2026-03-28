package com.realtimetexteditor.backend.Controllers;

import com.realtimetexteditor.backend.Dto.WebSocketMessage;
import com.realtimetexteditor.backend.Models.SessionUser;
import com.realtimetexteditor.backend.Services.CRDTSyncService;
import com.realtimetexteditor.backend.Services.EditOperationService;
import com.realtimetexteditor.backend.Services.SimpleDocumentService;
import com.realtimetexteditor.backend.crdts.CharItem;
import com.realtimetexteditor.backend.crdts.ManagerOfCRDTS;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Controller
public class CollaborativeWebSocketController {
    private final ManagerOfCRDTS managerOfCRDTS = ManagerOfCRDTS.getInstance();
    
    @Autowired
    private SimpleDocumentService documentService;
    
    @Autowired
    private EditOperationService editOperationService;
    
    // Track active users per document
    private static final Map<String, Map<String, SessionUser>> documentActiveUsers = new ConcurrentHashMap<>();

    // Track websocket session -> document/session mapping for disconnect cleanup
    private static final Map<String, String> webSocketSessionToDocument = new ConcurrentHashMap<>();
    private static final Map<String, String> webSocketSessionToUser = new ConcurrentHashMap<>();
    
    // Track document versions
    private static final Map<String, Integer> documentVersions = new ConcurrentHashMap<>();
    
    private String generateColor(String username) {
        int hash = username.hashCode();
        String[] colors = {"#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E2"};
        return colors[Math.abs(hash) % colors.length];
    }

    private String toPlainText(String htmlContent) {
        if (htmlContent == null || htmlContent.isBlank()) {
            return "";
        }

        return htmlContent
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p>", "\n")
                .replaceAll("(?i)</div>", "\n")
                .replaceAll("<[^>]+>", "")
                .replace("&nbsp;", " ");
    }

    private int sharedPrefixLength(String left, String right) {
        int max = Math.min(left.length(), right.length());
        int index = 0;
        while (index < max && left.charAt(index) == right.charAt(index)) {
            index++;
        }
        return index;
    }

    private int sharedSuffixLength(String left, String right, int prefixLength) {
        int leftIndex = left.length() - 1;
        int rightIndex = right.length() - 1;
        int shared = 0;

        while (leftIndex >= prefixLength && rightIndex >= prefixLength && left.charAt(leftIndex) == right.charAt(rightIndex)) {
            shared++;
            leftIndex--;
            rightIndex--;
        }

        return shared;
    }

    private Map<String, Object> classifyOperation(String previousHtml, String nextHtml, String fallbackType, int fallbackPosition, String fallbackContent) {
        Map<String, Object> result = new HashMap<>();
        result.put("operationType", fallbackType);
        result.put("position", fallbackPosition);
        result.put("content", fallbackContent);

        if (!"REPLACE".equals(fallbackType)) {
            return result;
        }

        String previousText = toPlainText(previousHtml);
        String nextText = toPlainText(nextHtml);

        if (!Objects.equals(previousHtml, nextHtml) && Objects.equals(previousText, nextText)) {
            result.put("operationType", "STYLE");
            result.put("position", 0);
            result.put("content", nextHtml != null ? nextHtml : "");
            return result;
        }

        int prefixLength = sharedPrefixLength(previousText, nextText);
        int suffixLength = sharedSuffixLength(previousText, nextText, prefixLength);

        String removedText = previousText.substring(prefixLength, previousText.length() - suffixLength);
        String addedText = nextText.substring(prefixLength, nextText.length() - suffixLength);

        if (!addedText.isEmpty() && removedText.isEmpty()) {
            result.put("operationType", "INSERT");
            result.put("position", prefixLength);
            result.put("content", addedText);
            return result;
        }

        if (addedText.isEmpty() && !removedText.isEmpty()) {
            result.put("operationType", "DELETE");
            result.put("position", prefixLength);
            result.put("content", String.valueOf(removedText.length()));
            return result;
        }

        return result;
    }

    @SuppressWarnings("unchecked")
    private List<CharItem> extractItems(Object data) {
        if (!(data instanceof Map<?, ?> map)) {
            return List.of();
        }
        Object rawItems = map.get("items");
        if (!(rawItems instanceof List<?> itemList)) {
            return List.of();
        }

        List<CharItem> items = new ArrayList<>();
        for (Object rawItem : itemList) {
            if (!(rawItem instanceof Map<?, ?> itemMap)) {
                continue;
            }
            Object valueObject = itemMap.containsKey("value") ? itemMap.get("value") : "";
            Object fractionIndexObject = itemMap.containsKey("fractionIndex") ? itemMap.get("fractionIndex") : "";
            String value = String.valueOf(valueObject);
            String fractionIndex = String.valueOf(fractionIndexObject);
            boolean bold = Boolean.TRUE.equals(itemMap.get("bold"));
            boolean italic = Boolean.TRUE.equals(itemMap.get("italic"));
            boolean underline = Boolean.TRUE.equals(itemMap.get("underline"));
            items.add(new CharItem(value, fractionIndex, bold, italic, underline));
        }
        return items;
    }

    private Set<String> extractItemIds(Object data) {
        if (!(data instanceof Map<?, ?> map)) {
            return Set.of();
        }
        Object rawIds = map.get("itemIds");
        if (!(rawIds instanceof List<?> idList)) {
            return Set.of();
        }
        return idList.stream()
                .filter(Objects::nonNull)
                .map(String::valueOf)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Map<String, Boolean> extractStyles(Object data) {
        if (!(data instanceof Map<?, ?> map)) {
            return Map.of();
        }
        Object rawStyles = map.get("styles");
        if (!(rawStyles instanceof Map<?, ?> styleMap)) {
            return Map.of();
        }

        Map<String, Boolean> result = new HashMap<>();
        if (styleMap.containsKey("bold")) {
            result.put("bold", Boolean.TRUE.equals(styleMap.get("bold")));
        }
        if (styleMap.containsKey("italic")) {
            result.put("italic", Boolean.TRUE.equals(styleMap.get("italic")));
        }
        if (styleMap.containsKey("underline")) {
            result.put("underline", Boolean.TRUE.equals(styleMap.get("underline")));
        }
        return result;
    }

    public static void cleanupDisconnectedSession(String websocketSessionId) {
        if (websocketSessionId == null || websocketSessionId.isBlank()) {
            return;
        }

        String documentId = webSocketSessionToDocument.remove(websocketSessionId);
        String userId = webSocketSessionToUser.remove(websocketSessionId);

        if (documentId == null || userId == null) {
            return;
        }

        Map<String, SessionUser> activeUsers = documentActiveUsers.get(documentId);
        if (activeUsers == null) {
            return;
        }

        activeUsers.remove(userId);

        if (activeUsers.isEmpty()) {
            documentActiveUsers.remove(documentId);
        }
    }
    
    /**
     * Handle user joining document
     */
    @MessageMapping("/doc/{docId}/join")
    @SendTo("/topic/doc/{docId}/users")
    public WebSocketMessage joinDocument(@DestinationVariable String docId, @Payload WebSocketMessage message,
                                         @Header("simpSessionId") String websocketSessionId) {
        String sessionId = message.getUserId();
        if (sessionId == null || sessionId.isBlank()) {
            sessionId = UUID.randomUUID().toString();
        }

        String email = null;
        Object payload = message.getData();
        if (payload instanceof Map<?, ?> payloadMap) {
            Object emailValue = payloadMap.get("email");
            if (emailValue != null) {
                email = String.valueOf(emailValue);
            }
        } else if (payload instanceof String payloadString && !payloadString.isBlank()) {
            email = payloadString;
        }

        SessionUser user = SessionUser.builder()
                .sessionId(sessionId)
                .userName(message.getUserName())
                .email(email)
                .color(generateColor(message.getUserName()))
                .joinedAt(System.currentTimeMillis())
                .isActive(true)
                .build();
        
        // Add user to document's active users
        documentActiveUsers.computeIfAbsent(docId, k -> new ConcurrentHashMap<>())
                .put(sessionId, user);

        if (websocketSessionId != null && !websocketSessionId.isBlank()) {
            webSocketSessionToDocument.put(websocketSessionId, docId);
            webSocketSessionToUser.put(websocketSessionId, sessionId);
        }
        
        // Initialize document version if not exists
        documentVersions.putIfAbsent(docId, 0);
        
        // Create response
        WebSocketMessage response = WebSocketMessage.builder()
                .type("USER_JOINED")
                .documentId(docId)
                .userId(sessionId)
                .userName(user.getUserName())
                .data(new ArrayList<>(documentActiveUsers.get(docId).values()))
                .timestamp(System.currentTimeMillis())
                .build();
        
        return response;
    }
    
    /**
     * Handle edit operations (INSERT, DELETE)
     */
    @MessageMapping("/doc/{docId}/edit")
    @SendTo("/topic/doc/{docId}/changes")
    public WebSocketMessage handleEdit(@DestinationVariable String docId, @Payload WebSocketMessage message) {
        
        try {
            // Get current document content
            var docOpt = documentService.getDocument(docId);
            String currentContent = docOpt.isPresent() ? docOpt.get().getContent() : "";
            managerOfCRDTS.ensureCRDTS(docId, currentContent);
            currentContent = managerOfCRDTS.getContent(docId);
            
            // Apply CRDT-based transformation
            String newContent = currentContent;
            String operationType = message.getOperationType();
            int position = message.getPosition();
            String content = message.getContent();
            
            if ("INSERT".equals(operationType) && message.getData() != null) {
                List<CharItem> items = extractItems(message.getData());
                managerOfCRDTS.insertItems(docId, items);
                newContent = managerOfCRDTS.getContent(docId);
                CRDTSyncService.applyInsert(docId, toPlainText(currentContent), position, content);
            } else if ("DELETE".equals(operationType) && message.getData() != null) {
                Set<String> itemIds = extractItemIds(message.getData());
                managerOfCRDTS.deleteByIds(docId, itemIds);
                newContent = managerOfCRDTS.getContent(docId);
                int length = Integer.parseInt(content);
                CRDTSyncService.applyDelete(docId, toPlainText(currentContent), position, length);
            } else if ("STYLE".equals(operationType) && message.getData() != null) {
                Set<String> itemIds = extractItemIds(message.getData());
                Map<String, Boolean> styles = extractStyles(message.getData());
                for (String itemId : itemIds) {
                    managerOfCRDTS.updateStyle(
                            docId,
                            itemId,
                            styles.get("bold"),
                            styles.get("italic"),
                            styles.get("underline")
                    );
                }
                newContent = managerOfCRDTS.getContent(docId);
            } else if ("STYLE".equals(operationType) || "REPLACE".equals(operationType)) {
                newContent = content != null ? content : "";
                managerOfCRDTS.updateCRDTS(docId, newContent);
            } else if ("INSERT".equals(operationType)) {
                managerOfCRDTS.insertText(docId, position, content != null ? content : "");
                newContent = managerOfCRDTS.getContent(docId);
                CRDTSyncService.applyInsert(docId, toPlainText(currentContent), position, content);
            } else if ("DELETE".equals(operationType)) {
                int length = Integer.parseInt(content);
                managerOfCRDTS.deleteText(docId, position, length);
                newContent = managerOfCRDTS.getContent(docId);
                CRDTSyncService.applyDelete(docId, toPlainText(currentContent), position, length);
            }
            
            Map<String, Object> dbOperation = classifyOperation(currentContent, newContent, operationType, position, content);

            // Update version
            int version = documentVersions.getOrDefault(docId, 0) + 1;
            documentVersions.put(docId, version);
            
            // Record operation in database
            editOperationService.recordOperation(docId, message.getUserId(), message.getUserName(), 
                    String.valueOf(dbOperation.get("operationType")),
                    (Integer) dbOperation.get("position"),
                    String.valueOf(dbOperation.get("content")),
                    version);
            
            // Update document in database
            documentService.updateDocument(docId, newContent);
            
            // Return message to all subscribers
            return WebSocketMessage.builder()
                    .type("EDIT")
                    .documentId(docId)
                    .userId(message.getUserId())
                    .userName(message.getUserName())
                    .operationType(operationType)
                    .position(position)
                    .content(newContent)
                    .data(message.getData())
                    .version(version)
                    .timestamp(System.currentTimeMillis())
                    .build();
                    
        } catch (Exception e) {
            return WebSocketMessage.builder()
                    .type("ERROR")
                    .data(e.getMessage())
                    .timestamp(System.currentTimeMillis())
                    .build();
        }
    }
    
    /**
     * Handle user leave
     */
    @MessageMapping("/doc/{docId}/leave")
    @SendTo("/topic/doc/{docId}/users")
    public WebSocketMessage leaveDocument(@DestinationVariable String docId, @Payload WebSocketMessage message,
                                          @Header("simpSessionId") String websocketSessionId) {
        String sessionId = message.getUserId();
        
        Map<String, SessionUser> activeUsers = documentActiveUsers.get(docId);
        if (activeUsers != null) {
            activeUsers.remove(sessionId);
        }

        if (websocketSessionId != null && !websocketSessionId.isBlank()) {
            webSocketSessionToDocument.remove(websocketSessionId);
            webSocketSessionToUser.remove(websocketSessionId);
        }
        
        return WebSocketMessage.builder()
                .type("USER_LEFT")
                .documentId(docId)
                .userId(sessionId)
                .userName(message.getUserName())
                .data(activeUsers != null ? new ArrayList<>(activeUsers.values()) : new ArrayList<>())
                .timestamp(System.currentTimeMillis())
                .build();
    }
    
    /**
     * Sync document state
     */
    @MessageMapping("/doc/{docId}/sync")
    @SendTo("/topic/doc/{docId}/sync")
    public WebSocketMessage syncDocument(@DestinationVariable String docId, @Payload WebSocketMessage message) {
        try {
            var docOpt = documentService.getDocument(docId);
            
            if (docOpt.isPresent()) {
                var doc = docOpt.get();
                int version = documentVersions.getOrDefault(docId, 0);
                managerOfCRDTS.ensureCRDTS(docId, doc.getContent());
                String canonicalContent = managerOfCRDTS.getContent(docId);
                
                Map<String, Object> syncPayload = new HashMap<>();
                syncPayload.put("activeUsers", new ArrayList<>(documentActiveUsers.getOrDefault(docId, new ConcurrentHashMap<>()).values()));
                syncPayload.put("sequence", managerOfCRDTS.snapshot(docId));

                return WebSocketMessage.builder()
                        .type("SYNC")
                        .documentId(docId)
                        .content(canonicalContent)
                        .version(version)
                        .data(syncPayload)
                        .timestamp(System.currentTimeMillis())
                        .build();
            } else {
                return WebSocketMessage.builder()
                        .type("ERROR")
                        .data("Document not found")
                        .timestamp(System.currentTimeMillis())
                        .build();
            }
        } catch (Exception e) {
            return WebSocketMessage.builder()
                    .type("ERROR")
                    .data(e.getMessage())
                    .timestamp(System.currentTimeMillis())
                    .build();
        }
    }

    @MessageMapping("/doc/{docId}/cursor")
    @SendTo("/topic/doc/{docId}/cursor")
    public WebSocketMessage updateCursor(@DestinationVariable String docId, @Payload WebSocketMessage message) {
        Map<String, SessionUser> activeUsers = documentActiveUsers.get(docId);
        String color = generateColor(message.getUserName());

        if (activeUsers != null && message.getUserId() != null) {
            SessionUser user = activeUsers.get(message.getUserId());
            if (user != null && user.getColor() != null) {
                color = user.getColor();
            }
        }

        Map<String, Object> payload = new HashMap<>();
        payload.put("color", color);

        return WebSocketMessage.builder()
                .type("CURSOR")
                .documentId(docId)
                .userId(message.getUserId())
                .userName(message.getUserName())
                .position(message.getPosition())
                .data(payload)
                .timestamp(System.currentTimeMillis())
                .build();
    }
}


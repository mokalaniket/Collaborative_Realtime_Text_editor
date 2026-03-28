package com.realtimetexteditor.backend.config;

import com.realtimetexteditor.backend.Controllers.CollaborativeWebSocketController;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

@Component
public class WebSocketPresenceCleanupListener {

    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        CollaborativeWebSocketController.cleanupDisconnectedSession(accessor.getSessionId());
    }
}

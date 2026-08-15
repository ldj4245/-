package com.booklog.api;

import com.booklog.domain.focus.FocusDtos.FocusMessage;
import com.booklog.domain.focus.FocusDtos.FocusRoomInfoDto;
import com.booklog.domain.focus.FocusDtos.ParticipantDto;
import com.booklog.service.FocusRoomManager;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/focus")
public class FocusRoomController {

    private final FocusRoomManager roomManager;
    private final SimpMessagingTemplate messagingTemplate;

    public FocusRoomController(FocusRoomManager roomManager, SimpMessagingTemplate messagingTemplate) {
        this.roomManager = roomManager;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/rooms")
    public ResponseEntity<List<FocusRoomInfoDto>> getRooms() {
        return ResponseEntity.ok(roomManager.getAllRooms());
    }

    @GetMapping("/rooms/{roomId}")
    public ResponseEntity<FocusRoomInfoDto> getRoom(@PathVariable String roomId) {
        return roomManager.getRoom(roomId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @MessageMapping("/rooms/{roomId}/join")
    public void joinRoom(@DestinationVariable String roomId, ParticipantDto participant) {
        roomManager.addParticipant(roomId, participant);
        broadcastRoomState(roomId, "JOIN", participant);
    }

    @MessageMapping("/rooms/{roomId}/leave")
    public void leaveRoom(@DestinationVariable String roomId, ParticipantDto participant) {
        roomManager.removeParticipant(roomId, participant.sessionId());
        broadcastRoomState(roomId, "LEAVE", participant);
    }

    @MessageMapping("/rooms/{roomId}/heartbeat")
    public void heartbeat(@DestinationVariable String roomId, ParticipantDto participant) {
        roomManager.updateParticipant(roomId, participant);
        broadcastRoomState(roomId, "HEARTBEAT", participant);
    }

    private void broadcastRoomState(String roomId, String type, ParticipantDto target) {
        roomManager.getRoom(roomId).ifPresent(room -> {
            FocusMessage message = new FocusMessage(
                    type,
                    roomId,
                    target,
                    room.participantCount(),
                    room.participants()
            );
            messagingTemplate.convertAndSend("/topic/rooms/" + roomId, message);
        });
    }
}

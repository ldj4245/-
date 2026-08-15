package com.booklog.domain.focus;

import java.util.List;

public final class FocusDtos {

    private FocusDtos() {
    }

    public record ParticipantDto(
            String sessionId,
            Long userId,
            String nickname,
            String profileImageUrl,
            String currentBookTitle,
            String currentBookCover,
            int focusMinutes,
            String status // "FOCUSING", "RESTING"
    ) {
    }

    public record FocusRoomInfoDto(
            String roomId,
            String name,
            String description,
            String theme,
            String icon,
            int participantCount,
            List<ParticipantDto> participants
    ) {
    }

    public record FocusMessage(
            String type, // "JOIN", "LEAVE", "HEARTBEAT", "ROOM_STATE"
            String roomId,
            ParticipantDto participant,
            int totalParticipants,
            List<ParticipantDto> participants
    ) {
    }
}

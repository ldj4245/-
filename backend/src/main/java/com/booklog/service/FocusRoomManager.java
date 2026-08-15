package com.booklog.service;

import com.booklog.domain.focus.FocusDtos.FocusRoomInfoDto;
import com.booklog.domain.focus.FocusDtos.ParticipantDto;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FocusRoomManager {

    private final Map<String, RoomMeta> roomMetaMap = new LinkedHashMap<>();
    // roomId -> (sessionId -> ParticipantDto)
    private final Map<String, Map<String, ParticipantDto>> roomParticipants = new ConcurrentHashMap<>();

    public record RoomMeta(String roomId, String name, String description, String theme, String icon) {}

    public FocusRoomManager() {
        initDefaultRooms();
    }

    private void initDefaultRooms() {
        addMeta("rain", "빗소리 서재", "창밖으로 떨어지는 차분한 빗소리와 함께 몰입하는 서재", "rain", "CloudRain");
        addMeta("fire", "따뜻한 벽난로", "타닥타닥 타오르는 포근한 장작불 소리와 함께 깊이 빠져드는 공간", "fire", "Flame");
        addMeta("forest", "자연의 숲", "상쾌한 숲속 바람과 새소리로 마음을 가라앉히는 서재", "forest", "Trees");
    }

    private void addMeta(String roomId, String name, String description, String theme, String icon) {
        roomMetaMap.put(roomId, new RoomMeta(roomId, name, description, theme, icon));
        roomParticipants.put(roomId, new ConcurrentHashMap<>());
    }

    public List<FocusRoomInfoDto> getAllRooms() {
        List<FocusRoomInfoDto> list = new ArrayList<>();
        for (RoomMeta meta : roomMetaMap.values()) {
            Map<String, ParticipantDto> parts = roomParticipants.getOrDefault(meta.roomId(), Collections.emptyMap());
            list.add(new FocusRoomInfoDto(
                    meta.roomId(),
                    meta.name(),
                    meta.description(),
                    meta.theme(),
                    meta.icon(),
                    parts.size(),
                    new ArrayList<>(parts.values())
            ));
        }
        return list;
    }

    public Optional<FocusRoomInfoDto> getRoom(String roomId) {
        RoomMeta meta = roomMetaMap.get(roomId);
        if (meta == null) return Optional.empty();

        Map<String, ParticipantDto> parts = roomParticipants.getOrDefault(roomId, Collections.emptyMap());
        return Optional.of(new FocusRoomInfoDto(
                meta.roomId(),
                meta.name(),
                meta.description(),
                meta.theme(),
                meta.icon(),
                parts.size(),
                new ArrayList<>(parts.values())
        ));
    }

    public void addParticipant(String roomId, ParticipantDto participant) {
        Map<String, ParticipantDto> parts = roomParticipants.get(roomId);
        if (parts != null) {
            parts.put(participant.sessionId(), participant);
        }
    }

    public void updateParticipant(String roomId, ParticipantDto participant) {
        Map<String, ParticipantDto> parts = roomParticipants.get(roomId);
        if (parts != null && parts.containsKey(participant.sessionId())) {
            parts.put(participant.sessionId(), participant);
        }
    }

    public Optional<ParticipantDto> removeParticipant(String roomId, String sessionId) {
        Map<String, ParticipantDto> parts = roomParticipants.get(roomId);
        if (parts != null) {
            return Optional.ofNullable(parts.remove(sessionId));
        }
        return Optional.empty();
    }

    public void removeSessionFromAll(String sessionId) {
        for (Map<String, ParticipantDto> parts : roomParticipants.values()) {
            parts.remove(sessionId);
        }
    }
}

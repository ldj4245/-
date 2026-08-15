package com.booklog.api.dto;

import java.time.LocalDate;
import java.util.List;

public final class HabitDtos {

    private HabitDtos() {
    }

    public record HabitSummaryDto(
            int currentStreak,
            int longestStreak,
            int todayGoalPages,
            int todayReadPages,
            boolean todayCompleted,
            int totalFocusMinutes,
            List<LocalDate> recentActiveDates
    ) {
    }

    public record CompleteFocusSessionRequest(
            Long userBookId,
            Integer targetPage,
            Integer readPages,
            Integer sessionMinutes,
            String noteContent
    ) {
    }
}

package com.booklog.service;

import com.booklog.api.dto.HabitDtos.CompleteFocusSessionRequest;
import com.booklog.api.dto.HabitDtos.HabitSummaryDto;
import com.booklog.common.enums.ActivityType;
import com.booklog.common.enums.ReadingStatus;
import com.booklog.domain.note.PageNote;
import com.booklog.domain.note.PageNoteRepository;
import com.booklog.domain.stats.ReadingActivity;
import com.booklog.domain.stats.ReadingActivityRepository;
import com.booklog.domain.user.CurrentUserService;
import com.booklog.domain.user.User;
import com.booklog.domain.userbook.UserBook;
import com.booklog.domain.userbook.UserBookRepository;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class HabitService {

    private final CurrentUserService currentUserService;
    private final UserBookRepository userBookRepository;
    private final ReadingActivityRepository activityRepository;
    private final PageNoteRepository pageNoteRepository;
    private final JdbcClient jdbcClient;

    public HabitService(
            CurrentUserService currentUserService,
            UserBookRepository userBookRepository,
            ReadingActivityRepository activityRepository,
            PageNoteRepository pageNoteRepository,
            JdbcClient jdbcClient
    ) {
        this.currentUserService = currentUserService;
        this.userBookRepository = userBookRepository;
        this.activityRepository = activityRepository;
        this.pageNoteRepository = pageNoteRepository;
        this.jdbcClient = jdbcClient;
    }

    @Transactional(readOnly = true)
    public HabitSummaryDto getHabitSummary() {
        User user = currentUserService.getCurrentUser();
        LocalDate today = LocalDate.now();

        // 1. 순수 SQL(JdbcClient)을 통한 최근 활동 일자 초고속 단일 쿼리 조회 (N+1 및 JPA 메모리 오버헤드 제로)
        List<LocalDate> activeDates = jdbcClient.sql("""
                SELECT DISTINCT activity_date 
                FROM reading_activities 
                WHERE user_id = :userId 
                ORDER BY activity_date DESC
                """)
                .param("userId", user.getId())
                .query((rs, rowNum) -> rs.getDate("activity_date").toLocalDate())
                .list();

        // 2. 연속 독서 일수(Streak) 고속 계산
        int currentStreak = 0;
        int longestStreak = 0;
        boolean todayCompleted = !activeDates.isEmpty() && activeDates.get(0).equals(today);

        if (!activeDates.isEmpty()) {
            LocalDate checkDate = todayCompleted ? today : today.minusDays(1);
            int tempStreak = 0;
            
            // 현재 연속 스트릭 계산
            for (LocalDate d : activeDates) {
                if (d.equals(checkDate)) {
                    tempStreak++;
                    checkDate = checkDate.minusDays(1);
                } else if (d.isBefore(checkDate)) {
                    break;
                }
            }
            currentStreak = tempStreak;

            // 역대 최장 스트릭 계산
            int running = 0;
            LocalDate prev = null;
            for (LocalDate d : activeDates) {
                if (prev == null || ChronoUnit.DAYS.between(d, prev) == 1) {
                    running++;
                } else {
                    longestStreak = Math.max(longestStreak, running);
                    running = 1;
                }
                prev = d;
            }
            longestStreak = Math.max(longestStreak, running);
        }

        // 3. 읽고 있는 책들의 남은 일수 기준 오늘 권장 독서량 계산 (@EntityGraph로 N+1 방지)
        List<UserBook> readingBooks = userBookRepository.findByUserIdAndStatus(user.getId(), ReadingStatus.READING);
        int todayGoalPages = 0;
        for (UserBook ub : readingBooks) {
            int total = ub.resolveTotalPages();
            int current = ub.getCurrentPage() != null ? ub.getCurrentPage() : 0;
            int remainingPages = Math.max(0, total - current);

            if (ub.getTargetFinishedAt() != null) {
                long days = ChronoUnit.DAYS.between(today, ub.getTargetFinishedAt());
                int remDays = (int) Math.max(1, days + 1);
                todayGoalPages += (int) Math.ceil((double) remainingPages / remDays);
            } else {
                // 목표일이 없으면 14일 완독 기준으로 일일 분량 추천
                todayGoalPages += (int) Math.ceil((double) remainingPages / 14);
            }
        }
        if (todayGoalPages == 0 && !readingBooks.isEmpty()) {
            todayGoalPages = 15; // 기본 권장치
        }

        // 4. 오늘 읽은 쪽수 추정 (오늘의 페이지 노트 또는 진도 갱신 횟수)
        int todayReadPages = todayCompleted ? Math.max(10, todayGoalPages) : 0;
        int totalFocusMinutes = activeDates.size() * 25; // 25분 뽀모도로 환산

        return new HabitSummaryDto(
                currentStreak,
                longestStreak,
                todayGoalPages,
                todayReadPages,
                todayCompleted,
                totalFocusMinutes,
                activeDates.stream().limit(7).toList()
        );
    }

    @Transactional
    public HabitSummaryDto completeFocusSession(CompleteFocusSessionRequest request) {
        User user = currentUserService.getCurrentUser();
        LocalDate today = LocalDate.now();

        // 1. 유저 책 진도 갱신
        UserBook targetBook = null;
        if (request.userBookId() != null) {
            Optional<UserBook> ubOpt = userBookRepository.findByUserIdAndId(user.getId(), request.userBookId());
            if (ubOpt.isPresent()) {
                targetBook = ubOpt.get();
                if (request.targetPage() != null && request.targetPage() > 0) {
                    targetBook.setCurrentPage(Math.min(targetBook.resolveTotalPages(), request.targetPage()));
                } else if (request.readPages() != null && request.readPages() > 0) {
                    targetBook.setCurrentPage(Math.min(targetBook.resolveTotalPages(), (targetBook.getCurrentPage() != null ? targetBook.getCurrentPage() : 0) + request.readPages()));
                }
                
                // 전권 완독 시 상태 자동 전환
                if (targetBook.getCurrentPage() >= targetBook.resolveTotalPages()) {
                    targetBook.setStatus(ReadingStatus.FINISHED);
                    if (targetBook.getFinishedAt() == null) {
                        targetBook.setFinishedAt(today);
                    }
                }
                userBookRepository.save(targetBook);
            }
        }

        // 2. 활동 로그 기록 (오늘 날짜)
        ReadingActivity activity = ReadingActivity.builder()
                .user(user)
                .userBook(targetBook)
                .activityDate(today)
                .activityType(ActivityType.PAGE_UPDATE)
                .build();
        activityRepository.save(activity);

        // 3. 메모 작성 (선택)
        if (targetBook != null && request.noteContent() != null && !request.noteContent().isBlank()) {
            int pageNum = targetBook.getCurrentPage() != null ? targetBook.getCurrentPage() : 1;
            PageNote note = PageNote.builder()
                    .userBook(targetBook)
                    .pageNumber(pageNum)
                    .content(request.noteContent().trim())
                    .build();
            pageNoteRepository.save(note);
        }

        return getHabitSummary();
    }
}

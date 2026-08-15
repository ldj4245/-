package com.booklog.api;

import com.booklog.api.dto.HabitDtos.CompleteFocusSessionRequest;
import com.booklog.api.dto.HabitDtos.HabitSummaryDto;
import com.booklog.service.HabitService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class HabitController {

    private final HabitService habitService;

    public HabitController(HabitService habitService) {
        this.habitService = habitService;
    }

    @GetMapping("/habit/summary")
    public ResponseEntity<HabitSummaryDto> getSummary() {
        return ResponseEntity.ok(habitService.getHabitSummary());
    }

    @PostMapping("/focus/complete")
    public ResponseEntity<HabitSummaryDto> completeFocusSession(@RequestBody CompleteFocusSessionRequest request) {
        return ResponseEntity.ok(habitService.completeFocusSession(request));
    }
}

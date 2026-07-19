"use client";

import { useState } from "react";
import { format, startOfWeek, eachDayOfInterval, subDays } from "date-fns";
import { ko } from "date-fns/locale";
import type { HeatmapDay } from "@/types";

const LEVELS = [
  "bg-muted/40 border border-border/30",
  "bg-[#9be9a8] border border-transparent shadow-[inset_0_1px_2px_rgba(255,255,255,0.4)]",
  "bg-[#40c463] border border-transparent shadow-[inset_0_1px_2px_rgba(255,255,255,0.4)]",
  "bg-[#30a14e] border border-transparent shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)]",
  "bg-[#216e39] border border-transparent shadow-[inset_0_1px_2px_rgba(255,255,255,0.2)]",
];

type Props = {
  days: HeatmapDay[];
  compact?: boolean;
};

export function ReadingHeatmap({ days, compact = false }: Props) {
  const [selectedDay, setSelectedDay] = useState<{ date: string; count: number } | null>(null);
  const map = new Map(days.map((d) => [d.date, d.count]));
  const end = new Date();
  const start = subDays(end, compact ? 84 : 364);
  const allDays = eachDayOfInterval({ start, end });
  const weeks: Date[][] = [];
  let currentWeek: Date[] = [];

  allDays.forEach((day) => {
    if (currentWeek.length === 0) {
      const pad = startOfWeek(day, { weekStartsOn: 0 }).getDay();
      for (let i = 0; i < pad; i++) currentWeek.push(new Date(0));
    }
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  });
  if (currentWeek.length) weeks.push(currentWeek);

  function level(count: number) {
    if (count <= 0) return 0;
    if (count === 1) return 1;
    if (count === 2) return 2;
    if (count === 3) return 3;
    return 4;
  }

  // 월별 라벨 및 해당 주차(컬럼) 인덱스 계산
  const monthLabels: { index: number; label: string }[] = [];
  let lastMonth = -1;

  weeks.forEach((week, wi) => {
    const validDay = week.find((day) => day.getTime() !== 0);
    if (validDay) {
      const month = validDay.getMonth();
      if (month !== lastMonth) {
        monthLabels.push({
          index: wi,
          label: format(validDay, "M월", { locale: ko }),
        });
        lastMonth = month;
      }
    }
  });

  return (
    <div className="flex flex-col">
      <div className="flex gap-1.5">
        {/* 요일 라벨 (일, 화, 목, 토만 표시하여 깔끔하게 정렬) */}
        {!compact && (
          <div className="grid grid-rows-7 gap-[4px] text-[10px] text-muted-foreground/75 font-semibold select-none pt-[22px] pr-1">
            <span className="h-3 sm:h-3.5 flex items-center justify-end">일</span>
            <span className="h-3 sm:h-3.5 flex items-center justify-end"></span>
            <span className="h-3 sm:h-3.5 flex items-center justify-end">화</span>
            <span className="h-3 sm:h-3.5 flex items-center justify-end"></span>
            <span className="h-3 sm:h-3.5 flex items-center justify-end">목</span>
            <span className="h-3 sm:h-3.5 flex items-center justify-end"></span>
            <span className="h-3 sm:h-3.5 flex items-center justify-end">토</span>
          </div>
        )}

        {/* 월 라벨 + 잔디 그리드 영역 */}
        <div className="flex-1 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
          <div className="inline-flex flex-col min-w-full">
            {/* 월 라벨 행 */}
            {!compact && (
              <div className="relative mb-1.5 select-none text-[10px] text-muted-foreground/75 font-semibold" style={{ height: "18px" }}>
                {monthLabels.map(({ index, label }) => (
                  <div
                    key={index}
                    className="absolute"
                    style={{
                      left: `calc(${index} * (100% / ${weeks.length}))`,
                    }}
                  >
                    {label}
                  </div>
                ))}
              </div>
            )}

            {/* 잔디 그리드 (요일 기준 column-wise 배치) */}
            <div
              className="inline-grid gap-[4px] p-0.5"
              style={{
                gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))`,
                gridTemplateRows: "repeat(7, minmax(0, 1fr))",
                gridAutoFlow: "column",
              }}
            >
              {weeks.map((week, wi) =>
                week.map((day, di) => {
                  if (day.getTime() === 0) {
                    return (
                      <div
                        key={`${wi}-${di}-empty`}
                        className="size-3 rounded-[3px] sm:size-3.5"
                      />
                    );
                  }
                  const key = format(day, "yyyy-MM-dd");
                  const count = map.get(key) ?? 0;
                  return (
                    <div
                      key={key}
                      title={`${format(day, "yyyy-MM-dd", { locale: ko })}: ${count}회`}
                      onMouseEnter={() => setSelectedDay({ date: format(day, "yyyy년 M월 d일", { locale: ko }), count })}
                      onClick={() => setSelectedDay({ date: format(day, "yyyy년 M월 d일", { locale: ko }), count })}
                      className={`size-3 rounded-[3px] sm:size-3.5 transition-all duration-300 hover:scale-125 hover:z-10 cursor-pointer ${LEVELS[level(count)]}`}
                    />
                  );
                }),
              )}
            </div>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] font-semibold text-muted-foreground px-1">
          {/* 선택한 날짜 상세 정보 표시 (모바일 터치 대응) */}
          <div className="text-muted-foreground/90 min-h-[16px] transition-colors duration-200">
            {selectedDay ? (
              <span className="flex items-center gap-1">
                <span className="text-[10px] text-muted-foreground/60 font-normal">선택한 날짜:</span>
                <span className="text-[var(--ink)] font-bold">{selectedDay.date}</span>
                <span className="mx-0.5 text-muted-foreground/30">•</span>
                <span className="text-primary font-bold">{selectedDay.count}회 기록됨</span>
              </span>
            ) : (
              <span className="text-[10px] text-muted-foreground/50 font-normal">
                각 칸을 터치하거나 마우스를 올리면 날짜와 기록 횟수가 표시됩니다.
              </span>
            )}
          </div>

          {/* 범례 */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <span>적음</span>
            {LEVELS.map((c, i) => (
              <div key={i} className={`size-3.5 rounded-[3px] ${c}`} />
            ))}
            <span>많음</span>
          </div>
        </div>
      )}
    </div>
  );
}

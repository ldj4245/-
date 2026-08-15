"use client";

import Link from "next/link";
import { Flame, Sparkles, Timer, CheckCircle2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { HabitSummary } from "@/types";

interface Props {
  habit: HabitSummary | null;
}

export function HabitStreakWidget({ habit }: Props) {
  if (!habit) return null;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/40 bg-gradient-to-r from-primary/10 via-card to-card p-5 sm:p-6 backdrop-blur-xl shadow-lg shadow-primary/5 animate-fade-slide-up">
      {/* 배경 장식 광채 */}
      <div className="absolute right-0 top-0 -mr-16 -mt-16 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        {/* 왼쪽: 스트릭 및 동기부여 문구 */}
        <div className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-inner">
            <Flame className="size-7 fill-primary text-primary" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                연속 독서 {habit.currentStreak}일째
              </h2>
              {habit.todayCompleted ? (
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-transparent text-xs font-bold gap-1">
                  <CheckCircle2 className="size-3" />
                  오늘 달성
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs font-bold text-primary border-primary/30">
                  진행 중
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {habit.todayCompleted
                ? `오늘 독서 목표를 멋지게 달성하셨어요! (최장 기록: ${habit.longestStreak}일)`
                : `오늘 권장 분량 ${habit.todayGoalPages}쪽을 읽고 연속 기록을 이어가보세요.`}
            </p>
          </div>
        </div>

        {/* 오른쪽: 권장 분량 & 독서실 바로가기 액션 */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="hidden sm:block text-right pr-3 border-r border-border/40">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              오늘 목표
            </p>
            <p className="text-sm font-bold text-foreground">
              {habit.todayGoalPages}쪽 권장
            </p>
          </div>

          <Link
            href="/focus"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/20 transition-all hover:bg-primary/90 hover:scale-[0.98] active:scale-95"
          >
            <Timer className="size-4" />
            독서실 집중 시작
            <ArrowRight className="size-3.5 opacity-80" />
          </Link>
        </div>
      </div>
    </div>
  );
}

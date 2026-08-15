"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Flame, Sparkles, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Props {
  onSessionComplete: (durationMinutes: number) => void;
  onHeartbeat?: (focusMinutes: number, isResting: boolean) => void;
}

export function FocusTimer({ onSessionComplete, onHeartbeat }: Props) {
  const [mode, setMode] = useState<"FOCUS" | "REST">("FOCUS");
  const [focusDuration, setFocusDuration] = useState<number>(25 * 60); // 25분 (초 단위)
  const [restDuration, setRestDuration] = useState<number>(5 * 60); // 5분
  const [timeLeft, setTimeLeft] = useState<number>(25 * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [completedSessions, setCompletedSessions] = useState<number>(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const endTimeRef = useRef<number | null>(null);

  // 청명한 벨 사운드 합성 (Web Audio API)
  const playCompletionChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (아르페지오 차임)
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.12);

        gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + i * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + i * 0.12);
        osc.stop(ctx.currentTime + i * 0.12 + 1.3);
      });
    } catch {}
  };

  // 타이머 실행 루프
  useEffect(() => {
    if (isActive) {
      if (!endTimeRef.current) {
        endTimeRef.current = Date.now() + timeLeft * 1000;
      }

      timerRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.round((endTimeRef.current! - Date.now()) / 1000));
        setTimeLeft(remaining);

        // 1분마다 heartbeat 전송
        if (remaining % 60 === 0 && onHeartbeat) {
          const elapsedMin = Math.floor(((mode === "FOCUS" ? focusDuration : restDuration) - remaining) / 60);
          onHeartbeat(elapsedMin, mode === "REST");
        }

        if (remaining <= 0) {
          clearInterval(timerRef.current!);
          setIsActive(false);
          endTimeRef.current = null;
          playCompletionChime();

          if (mode === "FOCUS") {
            const finishedMinutes = Math.round(focusDuration / 60);
            setCompletedSessions((prev) => prev + 1);
            onSessionComplete(finishedMinutes);
            // 휴식 모드로 전환
            setMode("REST");
            setTimeLeft(restDuration);
          } else {
            // 다시 집중 모드로 전환
            setMode("FOCUS");
            setTimeLeft(focusDuration);
          }
        }
      }, 500);
    } else {
      endTimeRef.current = null;
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, mode, focusDuration, restDuration, onSessionComplete, onHeartbeat]);

  const toggleTimer = () => {
    if (!isActive) {
      endTimeRef.current = Date.now() + timeLeft * 1000;
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    endTimeRef.current = null;
    setTimeLeft(mode === "FOCUS" ? focusDuration : restDuration);
  };

  const setDurationPreset = (minutes: number) => {
    setIsActive(false);
    endTimeRef.current = null;
    const sec = minutes * 60;
    setFocusDuration(sec);
    if (mode === "FOCUS") {
      setTimeLeft(sec);
    }
  };

  const total = mode === "FOCUS" ? focusDuration : restDuration;
  const progress = total > 0 ? ((total - timeLeft) / total) * 100 : 0;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  // SVG 원형 프로그레스 계산
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-6 sm:p-8">
      {/* 프리셋 버튼 (25분 / 50분) */}
      <div className="mb-8 flex items-center gap-2 rounded-2xl border border-border/40 bg-card/60 p-1.5 backdrop-blur-xl shadow-sm">
        <button
          type="button"
          onClick={() => {
            setMode("FOCUS");
            setDurationPreset(25);
          }}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            mode === "FOCUS" && focusDuration === 25 * 60
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[0.98]"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Flame className="size-3.5" />
          25분 몰입
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("FOCUS");
            setDurationPreset(50);
          }}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            mode === "FOCUS" && focusDuration === 50 * 60
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[0.98]"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sparkles className="size-3.5" />
          50분 딥다이브
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("REST");
            setIsActive(false);
            setTimeLeft(5 * 60);
          }}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            mode === "REST"
              ? "bg-secondary text-secondary-foreground shadow-sm scale-[0.98]"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Coffee className="size-3.5" />
          5분 휴식
        </button>
      </div>

      {/* 중앙 원형 타이머 */}
      <div className="relative flex size-64 sm:size-72 items-center justify-center">
        <svg className="size-full -rotate-90" viewBox="0 0 280 280">
          {/* 배경 트랙 */}
          <circle
            cx="140"
            cy="140"
            r={radius}
            className="stroke-muted/40 fill-none"
            strokeWidth="8"
          />
          {/* 진행 스트로크 */}
          <circle
            cx="140"
            cy="140"
            r={radius}
            className={`fill-none transition-all duration-500 ease-out ${
              mode === "FOCUS" ? "stroke-primary" : "stroke-secondary-foreground"
            }`}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>

        {/* 타이머 중앙 시간 표시 */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <Badge
            variant="outline"
            className={`mb-2 font-bold px-2.5 py-0.5 text-[11px] rounded-full border-transparent ${
              mode === "FOCUS"
                ? "bg-primary/10 text-primary"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            {mode === "FOCUS" ? "집중 독서 중" : "달콤한 휴식"}
          </Badge>
          <span className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-foreground">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </span>
          <span className="mt-2 text-xs font-medium text-muted-foreground">
            {completedSessions > 0 ? `오늘 ${completedSessions}세션 완주 🔥` : "차분하게 한 페이지씩"}
          </span>
        </div>
      </div>

      {/* 타이머 컨트롤 버튼 */}
      <div className="mt-8 flex items-center gap-4">
        <Button
          size="lg"
          onClick={toggleTimer}
          className={`h-12 px-8 rounded-2xl font-bold text-base shadow-lg transition-all active:scale-95 ${
            isActive
              ? "bg-muted text-foreground hover:bg-muted/80 shadow-none border border-border/50"
              : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/25"
          }`}
        >
          {isActive ? (
            <>
              <Pause className="size-4 mr-2" />
              일시정지
            </>
          ) : (
            <>
              <Play className="size-4 mr-2 fill-primary-foreground" />
              {timeLeft < total ? "이어하기" : "집중 시작"}
            </>
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={resetTimer}
          className="size-12 rounded-2xl border-border/40 hover:bg-muted transition-transform active:scale-95"
          title="타이머 초기화"
        >
          <RotateCcw className="size-4 text-muted-foreground" />
        </Button>
      </div>
    </div>
  );
}

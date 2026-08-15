"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Play, Pause, CloudRain, Coffee, Trees } from "lucide-react";
import { Button } from "@/components/ui/button";

type Theme = "rain" | "cafe" | "forest";

interface Props {
  theme: Theme;
  autoPlay?: boolean;
}

// Next.js public 정적 오디오 파일 경로 (CORS 제한 없음, 100% 영구 로컬 서빙)
const LOCAL_AUDIO_SOURCES: Record<Theme, string> = {
  rain: "/sounds/rain.mp3",
  cafe: "/sounds/cafe.mp3",
  forest: "/sounds/forest.mp3",
};

export function AmbiencePlayer({ theme, autoPlay = false }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // 기존 오디오 정리
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const audio = new Audio(LOCAL_AUDIO_SOURCES[theme]);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = isMuted ? 0 : volume;

    audio.addEventListener("canplaythrough", () => {
      setIsLoaded(true);
    });

    audioRef.current = audio;

    // 만약 autoPlay가 켜져 있으면 자동 재생 시도 (브라우저 정책으로 실패 시 사용자 클릭 대기)
    if (autoPlay) {
      void audio.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {
        // 브라우저 Autoplay 차단 시 안전하게 정지 상태 유지
        setIsPlaying(false);
      });
    }

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [theme]);

  // 볼륨 및 음소거 변경 실시간 반영
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      void audioRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch((e) => {
        console.error("오디오 재생 오류:", e);
      });
    }
  };

  const themeIcons = {
    rain: CloudRain,
    cafe: Coffee,
    forest: Trees,
  };
  const themeLabels = {
    rain: "창밖 빗소리",
    cafe: "심야 카페 소음",
    forest: "숲속 새소리",
  };

  const CurrentIcon = themeIcons[theme];

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-card/60 px-4 py-2.5 backdrop-blur-xl shadow-sm">
      <Button
        variant="ghost"
        size="icon"
        onClick={togglePlay}
        className={`size-9 rounded-xl transition-all active:scale-95 ${
          isPlaying
            ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
            : "text-primary hover:bg-primary/10"
        }`}
        title={isPlaying ? "사운드 일시정지" : "사운드 재생"}
      >
        {isPlaying ? (
          <Pause className="size-4 fill-current" />
        ) : (
          <Play className="size-4 fill-current" />
        )}
      </Button>

      <div className="flex items-center gap-2 pr-2 border-r border-border/40">
        <CurrentIcon className="size-4 text-primary shrink-0" />
        <span className="text-xs font-semibold text-foreground hidden sm:inline">
          {themeLabels[theme]}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsMuted(!isMuted)}
          className="text-muted-foreground hover:text-foreground transition-colors"
          title={isMuted ? "음소거 해제" : "음소거"}
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="size-4" />
          ) : (
            <Volume2 className="size-4" />
          )}
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={isMuted ? 0 : volume}
          onChange={(e) => {
            setIsMuted(false);
            setVolume(parseFloat(e.target.value));
          }}
          className="h-1.5 w-16 sm:w-20 accent-primary bg-muted rounded-full cursor-pointer"
          aria-label="볼륨 조절"
        />
      </div>
    </div>
  );
}

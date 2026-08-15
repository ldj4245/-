"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Play, Pause, CloudRain, Coffee, Trees } from "lucide-react";
import { Button } from "@/components/ui/button";

type Theme = "rain" | "cafe" | "forest";

interface Props {
  theme: Theme;
  autoPlay?: boolean;
}

// 구글/공공 CDN 제공의 검증된 고음질 실제 녹음 앰비언스 사운드 소스
const AUDIO_SOURCES: Record<Theme, string> = {
  rain: "https://actions.google.com/sounds/v1/weather/rain_heavy.ogg",
  cafe: "https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg",
  forest: "https://actions.google.com/sounds/v1/ambiences/forest_birds.ogg",
};

export function AmbiencePlayer({ theme, autoPlay = false }: Props) {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [volume, setVolume] = useState(0.4);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // 기존 오디오 정지
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const audio = new Audio(AUDIO_SOURCES[theme]);
    audio.loop = true;
    audio.volume = isMuted ? 0 : volume;

    audio.addEventListener("canplaythrough", () => {
      setIsLoaded(true);
    });

    audioRef.current = audio;

    if (isPlaying) {
      void audio.play().catch(() => {
        // 브라우저 자동재생 정책으로 막힌 경우
        setIsPlaying(false);
      });
    }

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [theme]);

  // 볼륨 / 음소거 변경 반영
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
        console.error("Audio playback error:", e);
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
        className="size-9 rounded-xl text-primary hover:bg-primary/10 transition-transform active:scale-95"
        title={isPlaying ? "사운드 일시정지" : "사운드 재생"}
      >
        {isPlaying ? <Pause className="size-4 fill-primary" /> : <Play className="size-4 fill-primary" />}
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

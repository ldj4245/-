"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Play, Pause, CloudRain, Coffee, Trees } from "lucide-react";
import { Button } from "@/components/ui/button";

type Theme = "rain" | "cafe" | "forest";

interface Props {
  theme: Theme;
  autoPlay?: boolean;
}

export function AmbiencePlayer({ theme, autoPlay = false }: Props) {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [volume, setVolume] = useState(0.4);
  const [isMuted, setIsMuted] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const noiseSourceRef = useRef<AudioNode | null>(null);

  // Web Audio Synth 엔진 초기화
  useEffect(() => {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(isMuted ? 0 : volume, ctx.currentTime);
    masterGain.connect(ctx.destination);
    gainNodeRef.current = masterGain;

    if (isPlaying) {
      startSound(theme, ctx, masterGain);
    }

    return () => {
      stopSound();
      void ctx.close();
    };
  }, [theme]);

  // 볼륨 변경 시
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        isMuted ? 0 : volume,
        audioCtxRef.current.currentTime,
        0.05
      );
    }
  }, [volume, isMuted]);

  const startSound = (currentTheme: Theme, ctx: AudioContext, dest: GainNode) => {
    stopSound();

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    // 1. 핑크 노이즈 버퍼 생성 (부드러운 앰비언스 베이스)
    const bufferSize = ctx.sampleRate * 3; // 3초 버퍼 루프
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11;
      b6 = white * 0.115926;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // 2. 테마별 필터 구성
    if (currentTheme === "rain") {
      // 빗소리: Lowpass 필터 (850Hz) + Highpass (120Hz)
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(850, ctx.currentTime);

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(120, ctx.currentTime);

      whiteNoise.connect(lp);
      lp.connect(hp);
      hp.connect(dest);
    } else if (currentTheme === "cafe") {
      // 심야 카페: 둔탁한 배경 웅성거림 (Lowpass 350Hz) + 은은한 서브톤
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(380, ctx.currentTime);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, ctx.currentTime); // A2 서브톤

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(oscGain);
      oscGain.connect(dest);
      osc.start();

      whiteNoise.connect(lp);
      lp.connect(dest);
    } else {
      // 자연의 숲: 바람소리 (Bandpass 450Hz)
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(450, ctx.currentTime);
      bp.Q.setValueAtTime(1.2, ctx.currentTime);

      whiteNoise.connect(bp);
      bp.connect(dest);
    }

    whiteNoise.start();
    noiseSourceRef.current = whiteNoise;
  };

  const stopSound = () => {
    if (noiseSourceRef.current) {
      try {
        (noiseSourceRef.current as AudioBufferSourceNode).stop();
      } catch {}
      noiseSourceRef.current.disconnect();
      noiseSourceRef.current = null;
    }
  };

  const togglePlay = () => {
    if (!audioCtxRef.current || !gainNodeRef.current) return;

    if (isPlaying) {
      stopSound();
      setIsPlaying(false);
    } else {
      startSound(theme, audioCtxRef.current, gainNodeRef.current);
      setIsPlaying(true);
    }
  };

  const themeIcons = {
    rain: CloudRain,
    cafe: Coffee,
    forest: Trees,
  };
  const themeLabels = {
    rain: "빗소리 앰비언스",
    cafe: "심야 카페 노이즈",
    forest: "숲속 바람소리",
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

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudRain, Flame, Trees, Users, ArrowRight, Sparkles, Timer } from "lucide-react";
import { getFocusRooms } from "@/lib/api/client";
import type { FocusRoom } from "@/types";

const THEME_STYLES: Record<
  string,
  { gradient: string; accent: string; iconBg: string; border: string }
> = {
  rain: {
    gradient: "from-blue-500/10 via-sky-500/5 to-transparent",
    accent: "text-sky-600 dark:text-sky-400",
    iconBg: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    border: "hover:border-sky-500/30",
  },
  fire: {
    gradient: "from-orange-600/15 via-amber-500/10 to-transparent",
    accent: "text-orange-600 dark:text-orange-400",
    iconBg: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    border: "hover:border-orange-500/30",
  },
  forest: {
    gradient: "from-emerald-600/10 via-teal-500/5 to-transparent",
    accent: "text-emerald-700 dark:text-emerald-400",
    iconBg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
    border: "hover:border-emerald-500/30",
  },
};

const THEME_ICONS = {
  rain: CloudRain,
  fire: Flame,
  forest: Trees,
};

export default function FocusLobbyPage() {
  const [rooms, setRooms] = useState<FocusRoom[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void getFocusRooms().then((data) => {
      setRooms(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-10 pb-12 animate-fade-slide-up">
      {/* 헤더 영역 */}
      <header className="border-b border-border/40 pb-6">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary mb-2">
          <Timer className="size-3.5" />
          집중 독서실
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          오늘의 몰입 공간
        </h1>
        <p className="mt-2 text-sm font-medium text-muted-foreground">
          마음에 드는 테마방에 입장해 조용한 앰비언스 사운드와 함께 책에 깊이 빠져보세요.
        </p>
      </header>

      {/* 테마방 카드 그리드 */}
      <section className="grid gap-6 md:grid-cols-3">
        {rooms.map((room) => {
          const style = THEME_STYLES[room.theme] ?? THEME_STYLES.rain;
          const Icon = THEME_ICONS[room.theme] ?? CloudRain;

          return (
            <Link
              key={room.roomId}
              href={`/focus/${room.roomId}`}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/40 bg-card/60 p-6 backdrop-blur-xl shadow-lg shadow-primary/5 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${style.border}`}
            >
              {/* 상단 은은한 배경 그라디언트 */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${style.gradient} opacity-80 pointer-events-none transition-opacity group-hover:opacity-100`}
              />

              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex size-12 items-center justify-center rounded-2xl ${style.iconBg} shadow-sm transition-transform duration-300 group-hover:scale-110`}
                  >
                    <Icon className="size-6" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full border border-border/40 bg-background/60 px-3 py-1 text-xs font-semibold text-muted-foreground backdrop-blur-md">
                    <Users className="size-3.5 text-primary" />
                    <span>{room.participantCount}명 함께 읽는 중</span>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                    {room.name}
                  </h2>
                  <p className="mt-2 text-xs font-medium leading-relaxed text-muted-foreground line-clamp-2">
                    {room.description}
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-6 pt-4 border-t border-border/30 flex items-center justify-between">
                <span className="text-xs font-bold text-muted-foreground group-hover:text-foreground transition-colors flex items-center gap-1">
                  <Sparkles className="size-3.5 text-primary" />
                  25분 뽀모도로 타이머
                </span>
                <span className="inline-flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      {/* 안내 팁 박스 */}
      <section className="rounded-3xl border border-border/40 bg-muted/20 p-6 backdrop-blur-xl text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-foreground">
            💡 뽀모도로 독서법으로 습관 만들기
          </h3>
          <p className="text-xs font-medium text-muted-foreground">
            25분 동안 휴대폰을 잠시 내려두고 책만 읽은 뒤 5분간 휴식을 취해보세요. 타이머가 끝나면 읽은 쪽수가 잔디밭에 자동 기록됩니다.
          </p>
        </div>
      </section>
    </div>
  );
}

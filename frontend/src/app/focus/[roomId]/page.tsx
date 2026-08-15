"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Users, BookOpen, Sparkles, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FocusTimer } from "@/components/focus/FocusTimer";
import { AmbiencePlayer } from "@/components/focus/AmbiencePlayer";
import { SessionCompleteModal } from "@/components/focus/SessionCompleteModal";
import { getFocusRoom, listUserBooks } from "@/lib/api/client";
import type { FocusParticipant, FocusRoom, UserBook } from "@/types";

interface PageProps {
  params: Promise<{ roomId: string }>;
}

export default function FocusRoomPage({ params }: PageProps) {
  const { roomId } = use(params);
  const router = useRouter();

  const [room, setRoom] = useState<FocusRoom | null>(null);
  const [books, setBooks] = useState<UserBook[]>([]);
  const [selectedBook, setSelectedBook] = useState<UserBook | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastFinishedMinutes, setLastFinishedMinutes] = useState(25);

  // 모의 및 실시간 참가자 목록 상태
  const [participants, setParticipants] = useState<FocusParticipant[]>([
    {
      sessionId: "p1",
      userId: 101,
      nickname: "달빛독서가",
      currentBookTitle: "데미안",
      focusMinutes: 18,
      status: "FOCUSING",
    },
    {
      sessionId: "p2",
      userId: 102,
      nickname: "책읽는고양이",
      currentBookTitle: "어린 왕자",
      focusMinutes: 42,
      status: "FOCUSING",
    },
    {
      sessionId: "p3",
      userId: 103,
      nickname: "새벽의사색",
      currentBookTitle: "코스모스",
      focusMinutes: 5,
      status: "RESTING",
    },
  ]);

  useEffect(() => {
    void Promise.allSettled([getFocusRoom(roomId), listUserBooks()]).then(([roomRes, booksRes]) => {
      if (roomRes.status === "fulfilled") {
        setRoom(roomRes.value);
      } else {
        // 기본 룸 fallback
        setRoom({
          roomId,
          name: roomId === "fire" ? "따뜻한 벽난로" : roomId === "forest" ? "자연의 숲" : "빗소리 서재",
          description: "조용하고 아늑한 몰입 공간에서 책을 읽어보세요.",
          theme: (roomId === "fire" || roomId === "forest" ? roomId : "rain") as "rain" | "fire" | "forest",
          icon: "Timer",
          participantCount: 3,
          participants: [],
        });
      }

      if (booksRes.status === "fulfilled") {
        setBooks(booksRes.value);
        const current = booksRes.value.find((b) => b.status === "READING") ?? booksRes.value[0];
        setSelectedBook(current);
      }
    });
  }, [roomId]);

  const handleSessionComplete = (minutes: number) => {
    setLastFinishedMinutes(minutes);
    setIsModalOpen(true);
  };

  const handleHeartbeat = (focusMinutes: number, isResting: boolean) => {
    // 실시간 상태 업데이트 (필요 시 WebSocket 전송)
  };

  if (!room) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16 animate-fade-slide-up">
      {/* 상단 네비게이션 & BGM 바 */}
      <header className="flex flex-col gap-4 border-b border-border/40 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/focus">
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="size-5 text-muted-foreground" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {room.name}
              </h1>
              <Badge variant="outline" className="border-transparent bg-primary/10 text-primary font-bold text-xs">
                실시간
              </Badge>
            </div>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">
              {room.description}
            </p>
          </div>
        </div>

        {/* 앰비언스 사운드 플레이어 */}
        <AmbiencePlayer theme={room.theme} autoPlay />
      </header>

      {/* 메인 작업 영역: 타이머 + 내가 읽는 책 */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.85fr)]">
        {/* 왼쪽: 포모도로 타이머 카드 */}
        <div className="flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-border/40 bg-card/60 p-6 backdrop-blur-xl shadow-xl shadow-primary/5">
          {/* 내가 읽고 있는 책 미니 카드 */}
          {selectedBook && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-border/40 bg-muted/30 px-4 py-2.5 backdrop-blur-md">
              <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted shadow-sm">
                {selectedBook.book.coverUrl ? (
                  <Image
                    src={selectedBook.book.coverUrl}
                    alt={selectedBook.book.title}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <BookOpen className="size-4 text-muted-foreground" />
                )}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-foreground line-clamp-1">
                  {selectedBook.book.title}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">
                  현재 {selectedBook.currentPage} / {selectedBook.totalPages}쪽
                </p>
              </div>
            </div>
          )}

          <FocusTimer
            onSessionComplete={handleSessionComplete}
            onHeartbeat={handleHeartbeat}
          />
        </div>

        {/* 오른쪽: 함께 읽는 사람들 (실시간 동시성 뷰) */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-border/40 bg-card/60 p-6 backdrop-blur-xl shadow-lg shadow-primary/5">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Users className="size-4 text-primary" />
                함께 읽는 메이트
              </h2>
              <span className="text-xs font-semibold text-muted-foreground">
                {participants.length + 1}명 참여 중
              </span>
            </div>

            <div className="space-y-3">
              {/* 내 카드 */}
              <div className="flex items-center justify-between rounded-2xl border border-primary/30 bg-primary/5 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-xs font-bold text-primary-foreground">
                    나
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      나 (몰입 중)
                    </p>
                    <p className="text-[10px] font-medium text-muted-foreground line-clamp-1">
                      {selectedBook ? selectedBook.book.title : "자유 독서"}
                    </p>
                  </div>
                </div>
                <Badge className="bg-primary/20 text-primary border-transparent text-[10px] font-bold">
                  집중 중
                </Badge>
              </div>

              {/* 다른 참가자 카드 */}
              {participants.map((p) => (
                <div
                  key={p.sessionId}
                  className="flex items-center justify-between rounded-2xl border border-border/30 bg-muted/20 p-3 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-muted text-xs font-bold text-foreground">
                      {p.nickname.slice(0, 1)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-foreground">
                        {p.nickname}
                      </p>
                      <p className="text-[10px] font-medium text-muted-foreground line-clamp-1">
                        📖 {p.currentBookTitle}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] font-bold text-primary">
                      {p.focusMinutes}분째
                    </span>
                    <p className="text-[9px] font-medium text-muted-foreground">
                      {p.status === "FOCUSING" ? "몰입 중" : "휴식 중"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 세션 완료 시 원스톱 기록 모달 */}
      <SessionCompleteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        sessionMinutes={lastFinishedMinutes}
        books={books}
        selectedBookId={selectedBook?.id}
        onSaved={() => {
          // 저장 완료 후 사용자 피드백
          void listUserBooks().then((res) => setBooks(res));
        }}
      />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CheckCircle2, BookOpen, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { completeFocusSession } from "@/lib/api/client";
import type { UserBook } from "@/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  sessionMinutes: number;
  books: UserBook[];
  selectedBookId?: number;
  onSaved: () => void;
}

export function SessionCompleteModal({
  isOpen,
  onClose,
  sessionMinutes,
  books,
  selectedBookId,
  onSaved,
}: Props) {
  const [currentBookId, setCurrentBookId] = useState<number | undefined>(selectedBookId);
  const [targetPage, setTargetPage] = useState<string>("");
  const [noteContent, setNoteContent] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (selectedBookId) {
      setCurrentBookId(selectedBookId);
      const book = books.find((b) => b.id === selectedBookId);
      if (book) {
        setTargetPage(String(book.currentPage || ""));
      }
    } else if (books.length > 0) {
      const reading = books.find((b) => b.status === "READING") ?? books[0];
      setCurrentBookId(reading.id);
      setTargetPage(String(reading.currentPage || ""));
    }
  }, [selectedBookId, books, isOpen]);

  if (!isOpen) return null;

  const currentBook = books.find((b) => b.id === currentBookId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await completeFocusSession({
        userBookId: currentBookId,
        targetPage: targetPage ? parseInt(targetPage, 10) : undefined,
        sessionMinutes,
        noteContent: noteContent.trim() ? noteContent.trim() : undefined,
      });
      onSaved();
      onClose();
    } catch (err) {
      console.error("세션 기록 저장 실패:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-slide-up">
      <div className="relative w-full max-w-lg rounded-3xl border border-border/50 bg-card p-6 sm:p-8 shadow-2xl shadow-primary/10">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full p-2 text-muted-foreground hover:bg-muted transition-colors"
        >
          <X className="size-4" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <CheckCircle2 className="size-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              {sessionMinutes}분 집중을 완주했어요!
              <Sparkles className="size-4 text-amber-500 fill-amber-500" />
            </h2>
            <p className="text-xs font-medium text-muted-foreground mt-0.5">
              오늘 읽은 분량과 생각을 가볍게 남겨보세요.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 읽은 책 선택 */}
          {books.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                <BookOpen className="size-3.5 text-primary" />
                읽은 책
              </label>
              <select
                value={currentBookId}
                onChange={(e) => {
                  const id = parseInt(e.target.value, 10);
                  setCurrentBookId(id);
                  const b = books.find((x) => x.id === id);
                  if (b) setTargetPage(String(b.currentPage || ""));
                }}
                className="w-full rounded-xl border border-border/50 bg-muted/40 px-3.5 py-2.5 text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.book.title} (현재 {b.currentPage}/{b.totalPages}쪽)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 도달한 쪽수 입력 */}
          {currentBook && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-muted-foreground">
                  오늘 도달한 쪽수 (페이지)
                </label>
                <span className="text-xs font-medium text-muted-foreground">
                  전체 {currentBook.totalPages}쪽 중
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Input
                  type="number"
                  min="0"
                  max={currentBook.totalPages}
                  value={targetPage}
                  onChange={(e) => setTargetPage(e.target.value)}
                  placeholder="예: 45"
                  className="rounded-xl font-bold text-base h-11"
                  required
                />
                <span className="text-sm font-semibold text-muted-foreground shrink-0">
                  쪽까지 읽음
                </span>
              </div>
            </div>
          )}

          {/* 한 줄 메모 (선택) */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-muted-foreground">
              오늘 남겨둘 생각 (선택)
            </label>
            <Textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="인상 깊었던 한 줄이나 짧은 감상을 잊기 전에 남겨두세요."
              className="rounded-xl resize-none h-20 text-sm font-medium"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="rounded-xl h-11 px-5 text-sm font-medium"
            >
              다음에 기록하기
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl h-11 px-6 font-bold text-sm bg-primary text-primary-foreground shadow-md shadow-primary/20"
            >
              {saving ? "저장 중..." : "기록하고 완료"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

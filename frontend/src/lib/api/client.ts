import { mockSearchResults } from "@/data/mock-books";
import { getAccessToken, setAccessToken, clearAccessToken } from "../auth";
import {
  mockGenreStats,
  mockHeatmapDays,
  mockMonthlyStats,
  mockStatsSummary,
} from "@/data/mock-stats";
import {
  addMockCollection,
  addMockNote,
  addMockUserBook,
  getMockCollections,
  getMockNotes,
  getMockUserBook,
  getMockUserBooks,
  mockUser,
  patchMockUserBook,
} from "@/lib/mock-store";
import type {
  BookSearchResult,
  Collection,
  CollectionDetail,
  CreateCollectionRequest,
  CreatePageNoteRequest,
  CreateUserBookRequest,
  GenreStat,
  HeatmapDay,
  MonthlyStat,
  PageNote,
  ReadingStatus,
  StatsSummary,
  UpdateUserBookRequest,
  User,
  UserBook,
} from "@/types";

const USE_MOCK =
  process.env.NEXT_PUBLIC_USE_MOCK === "true" ||
  process.env.NEXT_PUBLIC_USE_MOCK === "1";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";

export async function fetchApi<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const headers = new Headers(options?.headers);
  headers.set("Content-Type", "application/json");

  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 401 && path !== "/auth/refresh" && path !== "/auth/login") {
    try {
      const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (refreshRes.ok) {
        const data = await refreshRes.json();
        setAccessToken(data.accessToken);

        headers.set("Authorization", `Bearer ${data.accessToken}`);
        res = await fetch(url, {
          ...options,
          headers,
          credentials: "include",
          cache: "no-store",
        });
      } else {
        clearAccessToken();
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }
    } catch (e) {
      clearAccessToken();
    }
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const errorMsg = `[API Error] ${res.status} ${path} - ${text}`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
  if (res.status === 204) {
    return undefined as unknown as T;
  }
  const text = await res.text();
  if (!text) return undefined as unknown as T;
  return JSON.parse(text) as T;
}

export async function getCurrentUser(): Promise<User> {
  if (USE_MOCK) return mockUser;
  return fetchApi<User>("/users/me");
}

export async function updateUserProfile(data: { nickname?: string; yearlyGoal?: number }): Promise<User> {
  if (USE_MOCK) {
    if (data.nickname) mockUser.nickname = data.nickname;
    return mockUser;
  }
  return fetchApi<User>("/users/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(): Promise<void> {
  if (USE_MOCK) return;
  return fetchApi<void>("/users/me", { method: "DELETE" });
}

export async function searchBooks(
  q: string,
  type?: string,
): Promise<BookSearchResult[]> {
  if (USE_MOCK) {
    const lower = q.toLowerCase();
    if (!lower.trim()) return mockSearchResults;
    return mockSearchResults.filter(
      (b) =>
        b.title.toLowerCase().includes(lower) ||
        b.author.toLowerCase().includes(lower) ||
        (b.isbn?.includes(q) ?? false),
    );
  }
  return fetchApi<BookSearchResult[]>(
    `/books/search?q=${encodeURIComponent(q)}${
      type ? `&type=${encodeURIComponent(type)}` : ""
    }`,
  );
}

export async function listUserBooks(params?: {
  status?: ReadingStatus;
  sort?: "recent" | "rating" | "title";
}): Promise<UserBook[]> {
  if (USE_MOCK) {
    let list = getMockUserBooks();
    if (params?.status) {
      list = list.filter((ub) => ub.status === params.status);
    }
    if (params?.sort === "rating") {
      list = [...list].sort(
        (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
      );
    } else if (params?.sort === "title") {
      list = [...list].sort((a, b) =>
        a.book.title.localeCompare(b.book.title, "ko"),
      );
    } else {
      list = [...list].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );
    }
    return list;
  }
  const qs = new URLSearchParams();
  if (params?.status) qs.set("status", params.status);
  if (params?.sort) qs.set("sort", params.sort);
  return fetchApi<UserBook[]>(`/user-books?${qs}`);
}

export async function getUserBook(id: number): Promise<UserBook | null> {
  if (USE_MOCK) return getMockUserBook(id) ?? null;
  return fetchApi<UserBook>(`/user-books/${id}`);
}

export async function createUserBook(
  req: CreateUserBookRequest,
): Promise<UserBook> {
  if (USE_MOCK) return addMockUserBook(req);
  return fetchApi<UserBook>("/user-books", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function updateUserBook(
  id: number,
  patch: UpdateUserBookRequest,
): Promise<UserBook> {
  if (USE_MOCK) {
    const updated = patchMockUserBook(id, patch);
    if (!updated) throw new Error("UserBook not found");
    return updated;
  }
  return fetchApi<UserBook>(`/user-books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteUserBook(id: number): Promise<void> {
  if (USE_MOCK) return;
  return fetchApi<void>(`/user-books/${id}`, {
    method: "DELETE",
  });
}

export async function listPageNotes(userBookId: number): Promise<PageNote[]> {
  if (USE_MOCK) return getMockNotes(userBookId);
  return fetchApi<PageNote[]>(`/user-books/${userBookId}/notes`);
}

export async function createPageNote(
  userBookId: number,
  req: CreatePageNoteRequest,
): Promise<PageNote> {
  if (USE_MOCK) return addMockNote(userBookId, req);
  return fetchApi<PageNote>(`/user-books/${userBookId}/notes`, {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export async function deletePageNote(userBookId: number, noteId: number): Promise<void> {
  if (USE_MOCK) return;
  return fetchApi<void>(`/user-books/${userBookId}/notes/${noteId}`, {
    method: "DELETE",
  });
}

export async function listCollections(): Promise<Collection[]> {
  if (USE_MOCK) return getMockCollections();
  return fetchApi<Collection[]>("/collections");
}

export async function createCollection(data: {
  name: string;
  description?: string;
}): Promise<Collection> {
  if (USE_MOCK) throw new Error("Mock createCollection not implemented");
  return fetchApi<Collection>("/collections", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getCollection(id: number): Promise<CollectionDetail> {
  if (USE_MOCK) throw new Error("Mock getCollection not implemented");
  return fetchApi<CollectionDetail>(`/collections/${id}`);
}

export async function deleteCollection(id: number): Promise<void> {
  if (USE_MOCK) throw new Error("Mock deleteCollection not implemented");
  return fetchApi<void>(`/collections/${id}`, { method: "DELETE" });
}

export async function addCollectionItem(id: number, userBookId: number): Promise<void> {
  if (USE_MOCK) throw new Error("Mock addCollectionItem not implemented");
  return fetchApi<void>(`/collections/${id}/items`, {
    method: "POST",
    body: JSON.stringify({ userBookId }),
  });
}

export async function removeCollectionItem(id: number, userBookId: number): Promise<void> {
  if (USE_MOCK) throw new Error("Mock removeCollectionItem not implemented");
  return fetchApi<void>(`/collections/${id}/items/${userBookId}`, { method: "DELETE" });
}

export async function getStatsSummary(): Promise<StatsSummary> {
  if (USE_MOCK) return mockStatsSummary;
  return fetchApi<StatsSummary>("/stats/summary");
}

export async function getMonthlyStats(): Promise<MonthlyStat[]> {
  if (USE_MOCK) return mockMonthlyStats;
  return fetchApi<MonthlyStat[]>("/stats/monthly");
}

export async function getGenreStats(): Promise<GenreStat[]> {
  if (USE_MOCK) return mockGenreStats;
  return fetchApi<GenreStat[]>("/stats/genres");
}

export async function getHeatmap(): Promise<HeatmapDay[]> {
  if (USE_MOCK) return mockHeatmapDays;
  return fetchApi<HeatmapDay[]>("/stats/heatmap");
}

export async function getHabitSummary(): Promise<import("@/types").HabitSummary> {
  if (USE_MOCK) {
    return {
      currentStreak: 3,
      longestStreak: 7,
      todayGoalPages: 18,
      todayReadPages: 0,
      todayCompleted: false,
      totalFocusMinutes: 150,
      recentActiveDates: [],
    };
  }
  return fetchApi<import("@/types").HabitSummary>("/habit/summary");
}

export async function completeFocusSession(data: import("@/types").CompleteFocusSessionRequest): Promise<import("@/types").HabitSummary> {
  if (USE_MOCK) {
    return {
      currentStreak: 4,
      longestStreak: 7,
      todayGoalPages: 18,
      todayReadPages: 18,
      todayCompleted: true,
      totalFocusMinutes: 175,
      recentActiveDates: [],
    };
  }
  return fetchApi<import("@/types").HabitSummary>("/focus/complete", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getFocusRooms(): Promise<import("@/types").FocusRoom[]> {
  if (USE_MOCK) {
    return [
      {
        roomId: "rain",
        name: "빗소리 서재",
        description: "창밖으로 떨어지는 빗소리와 함께 깊이 몰입하는 시간",
        theme: "rain",
        icon: "CloudRain",
        participantCount: 4,
        participants: [],
      },
      {
        roomId: "fire",
        name: "따뜻한 벽난로",
        description: "타닥타닥 타오르는 포근한 장작불 소리와 함께 깊이 빠져드는 공간",
        theme: "fire",
        icon: "Flame",
        participantCount: 6,
        participants: [],
      },
      {
        roomId: "forest",
        name: "자연의 숲",
        description: "상쾌한 바람 소리와 함께 마음을 차분히 가라앉히는 서재",
        theme: "forest",
        icon: "Trees",
        participantCount: 2,
        participants: [],
      },
    ];
  }
  return fetchApi<import("@/types").FocusRoom[]>("/focus/rooms");
}

export async function getFocusRoom(roomId: string): Promise<import("@/types").FocusRoom> {
  if (USE_MOCK) {
    const rooms = await getFocusRooms();
    return rooms.find((r) => r.roomId === roomId) ?? rooms[0];
  }
  return fetchApi<import("@/types").FocusRoom>(`/focus/rooms/${roomId}`);
}


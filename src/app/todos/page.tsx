"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  getMe,
  getTodos,
  createTodo,
  toggleTodo,
  deleteTodo,
  logout,
  type Todo,
  type User,
} from "@/lib/api";

export default function TodosPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  /* 초기 로드: 유저 정보 + 할 일 목록 */
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      router.replace("/login");
      return;
    }

    Promise.all([getMe(), getTodos()])
      .then(([userData, todosData]) => {
        setUser(userData);
        setTodos(todosData);
      })
      .catch(() => {
        router.replace("/login");
      })
      .finally(() => setLoading(false));
  }, [router]);

  /* 로그아웃 */
  function handleLogout() {
    logout();
    router.push("/login");
  }

  /* 할 일 추가 */
  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const title = input.trim();
    if (!title) return;

    setAdding(true);
    setError("");
    try {
      const newTodo = await createTodo(title);
      setTodos((prev) => [newTodo, ...prev]);
      setInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "추가 실패");
    } finally {
      setAdding(false);
    }
  }

  /* 완료 토글 */
  async function handleToggle(todo: Todo) {
    // 낙관적 업데이트
    setTodos((prev) =>
      prev.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t))
    );
    try {
      const updated = await toggleTodo(todo.id, !todo.done);
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
    } catch {
      // 실패 시 롤백
      setTodos((prev) =>
        prev.map((t) => (t.id === todo.id ? { ...t, done: todo.done } : t))
      );
    }
  }

  /* 할 일 삭제 */
  async function handleDelete(id: number) {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteTodo(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "삭제 실패");
    }
  }

  const done = todos.filter((t) => t.done).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* 헤더 */}
      <header className="border-b border-zinc-800 bg-zinc-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <svg
                className="w-4 h-4 text-indigo-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <span className="font-semibold text-zinc-50">Todo App</span>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <span className="text-sm text-zinc-400 hidden sm:block">
                {user.name}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-800"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              로그아웃
            </button>
          </div>
        </div>
      </header>

      {/* 메인 */}
      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* 통계 */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-zinc-50 mb-1">
            {user ? `${user.name}의 할 일` : "할 일 목록"}
          </h2>
          <p className="text-sm text-zinc-500">
            {todos.length > 0
              ? `전체 ${todos.length}개 중 ${done}개 완료`
              : "아직 할 일이 없습니다."}
          </p>
        </div>

        {/* 진행률 바 */}
        {todos.length > 0 && (
          <div className="mb-6 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${(done / todos.length) * 100}%` }}
            />
          </div>
        )}

        {/* 추가 폼 */}
        <form onSubmit={handleAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="새로운 할 일을 입력하세요"
            className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition text-sm"
          />
          <button
            type="submit"
            disabled={adding || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors flex items-center gap-1.5 shrink-0"
          >
            {adding ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            )}
            추가
          </button>
        </form>

        {/* 에러 메시지 */}
        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 mb-4">
            {error}
          </p>
        )}

        {/* 빈 상태 */}
        {todos.length === 0 && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-zinc-800 mb-4">
              <svg
                className="w-7 h-7 text-zinc-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <p className="text-zinc-500 text-sm">할 일을 추가해보세요.</p>
          </div>
        )}

        {/* 할 일 목록 */}
        {todos.length > 0 && (
          <div className="space-y-2">
            {/* 미완료 */}
            {todos.filter((t) => !t.done).map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={handleToggle}
                onDelete={handleDelete}
              />
            ))}

            {/* 완료 항목 구분선 */}
            {done > 0 && todos.filter((t) => !t.done).length > 0 && (
              <div className="flex items-center gap-3 py-2">
                <div className="flex-1 h-px bg-zinc-800" />
                <span className="text-xs text-zinc-600">완료 {done}개</span>
                <div className="flex-1 h-px bg-zinc-800" />
              </div>
            )}

            {/* 완료된 항목 */}
            {todos.filter((t) => t.done).map((todo) => (
              <TodoItem
                key={todo.id}
                todo={todo}
                onToggle={handleToggle}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function TodoItem({
  todo,
  onToggle,
  onDelete,
}: {
  todo: Todo;
  onToggle: (todo: Todo) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div
      className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border transition-all group ${
        todo.done
          ? "bg-zinc-900/40 border-zinc-800/50"
          : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
      }`}
    >
      {/* 체크 버튼 */}
      <button
        onClick={() => onToggle(todo)}
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
          todo.done
            ? "bg-indigo-500 border-indigo-500"
            : "border-zinc-600 hover:border-indigo-400"
        }`}
      >
        {todo.done && (
          <svg
            className="w-3 h-3 text-white"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="2 6 5 9 10 3" />
          </svg>
        )}
      </button>

      {/* 제목 */}
      <span
        className={`flex-1 text-sm transition-colors ${
          todo.done ? "line-through text-zinc-600" : "text-zinc-100"
        }`}
      >
        {todo.title}
      </span>

      {/* 삭제 버튼 */}
      <button
        onClick={() => onDelete(todo.id)}
        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-600 hover:text-red-400 transition-all"
      >
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        </svg>
      </button>
    </div>
  );
}

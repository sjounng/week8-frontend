const BASE = "http://localhost:3000";

function handleNetworkError(err: unknown): never {
  if (err instanceof TypeError && err.message === "Failed to fetch") {
    throw new Error("서버에 연결할 수 없습니다. 백엔드 서버가 실행 중인지 확인해주세요.");
  }
  throw err;
}

export interface Todo {
  id: number;
  title: string;
  done: boolean;
  userId: number;
  createdAt: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
}

function getToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("accessToken") ?? "";
}

function authHeaders() {
  return {
    Authorization: `Bearer ${getToken()}`,
  };
}

/* ── 인증 ── */

export async function signup(email: string, password: string, name: string) {
  const res = await fetch(`${BASE}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name }),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "회원가입 실패");
  return data;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "로그인 실패");
  localStorage.setItem("accessToken", data.accessToken);
  return data as { accessToken: string };
}

export function logout() {
  localStorage.removeItem("accessToken");
}

export async function getMe(): Promise<User> {
  const res = await fetch(`${BASE}/auth/me`, {
    headers: authHeaders(),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "인증 실패");
  return data;
}

/* ── 할 일 ── */

export async function getTodos(): Promise<Todo[]> {
  const res = await fetch(`${BASE}/todos`, {
    headers: authHeaders(),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "조회 실패");
  return data;
}

export async function createTodo(title: string): Promise<Todo> {
  const res = await fetch(`${BASE}/todos`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ title }),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "생성 실패");
  return data;
}

export async function toggleTodo(id: number, done: boolean): Promise<Todo> {
  const res = await fetch(`${BASE}/todos/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ done }),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "수정 실패");
  return data;
}

export async function deleteTodo(id: number): Promise<void> {
  const res = await fetch(`${BASE}/todos/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  }).catch(handleNetworkError);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message ?? "삭제 실패");
}

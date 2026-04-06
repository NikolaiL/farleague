import { QueryClient } from "@tanstack/react-query";

const API_BASE =
  typeof window !== "undefined" && (window as any).__PORT_5000__
    ? `${(window as any).__PORT_5000__}`
    : "";

export { API_BASE };

export async function apiRequest<T = any>(
  method: string,
  url: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${method} ${url} → ${res.status}: ${text}`);
  }
  return res.json();
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function getQueryFn(options: { on401: "returnNull" | "throw" }) {
  return async ({ queryKey }: { queryKey: readonly unknown[] }) => {
    const url = queryKey.join("/").replace(/\/+/g, "/");
    const res = await fetch(`${API_BASE}${url}`);
    if (res.status === 401) {
      if (options.on401 === "returnNull") return null;
      throw new Error("Unauthorized");
    }
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
  };
}

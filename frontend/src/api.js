const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

export async function api(path, opts = {}) {
  const isFormData = opts.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(opts.headers || {}),
  };

  const token = localStorage.getItem("sb_token");
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(BASE + path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));

  // Auto-clear expired/invalid token on 401
  if (res.status === 401 && path !== "/auth/login" && path !== "/auth/register") {
    localStorage.removeItem("sb_token");
  }

  if (!res.ok) {
    throw new Error(data.error || data.msg || `Request failed (${res.status})`);
  }

  return data;
}

export const post = (path, data) =>
  api(path, {
    method: "POST",
    body: data instanceof FormData ? data : JSON.stringify(data),
  });

export const put = (path, data) =>
  api(path, {
    method: "PUT",
    body: JSON.stringify(data),
  });

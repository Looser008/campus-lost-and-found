const TOKEN_KEY = "lnf_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Send a request to the API. Returns parsed JSON. Throws Error with message on failure.
export async function api(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  let data = {};
  try {
    data = await res.json();
  } catch {
    // Empty or non-JSON response.
  }
  if (!res.ok) {
    throw new Error(data.message || "Request failed.");
  }
  return data;
}

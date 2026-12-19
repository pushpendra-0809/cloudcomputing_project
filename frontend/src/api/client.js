const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;

  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (err) {
    const error = new Error(
      "Unable to reach the CloudWise backend API. Ensure the backend server is running and CORS is configured."
    );
    error.cause = err;
    throw error;
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = { message: text };
  }

  if (!response.ok) {
    let message = data?.error || `Request failed with status ${response.status}`;
    if (Array.isArray(data?.details) && data.details.length > 0) {
      message = data.details.map((d) => `${d.field}: ${d.message}`).join(" | ");
    }
    const err = new Error(message);
    err.status = response.status;
    err.code = data?.code;
    err.details = data?.details;
    throw err;
  }

  return data;
}

export const api = {
  getHealth: () => request("/health"),
  getConfig: () => request("/api/config"),
  estimate: (workload) =>
    request("/api/estimate", {
      method: "POST",
      body: JSON.stringify(workload),
    }),
  listScenarios: () => request("/api/scenarios"),
  getScenario: (id) => request(`/api/scenarios/${encodeURIComponent(id)}`),
  saveScenario: (payload) =>
    request("/api/scenarios", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteScenario: (id) =>
    request(`/api/scenarios/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};

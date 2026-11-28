// Static web build (GitHub Pages): there is no server, so the app runs as a guest
// and keeps its data on this device. No account cookie or token exists here.
export function localApiResponse(url: string, method = "GET"): Response | null {
  const path = new URL(url, window.location.href).pathname;
  const api = path.indexOf("/api/");
  if (api < 0) return null;
  const route = path.slice(api);
  if (route === "/api/account/auth-config" && method === "GET") return Response.json({ ready: false, firebase: null });
  if (route === "/api/account/session" && method === "GET") return Response.json({ kind: "guest" });
  if (route === "/api/account/auth-session" && method === "DELETE") return Response.json({ ok: true });
  return Response.json(
    { error: "Bản web này chạy ở chế độ khách và lưu dữ liệu trên thiết bị. Tài khoản, cộng đồng và dịch vụ mạng chưa có trong bản này." },
    { status: 503 },
  );
}

export function installLocalApi() {
  const original = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    const local = localApiResponse(url, method);
    return local ? Promise.resolve(local) : original(input, init);
  };
}

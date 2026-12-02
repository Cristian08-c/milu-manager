let miluCsrf = "";
let pendingCommand: { body: string; path: string; key: string } | undefined;
class MiluError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
async function miluRequest(
  path: string,
  data?: object,
  bootstrap?: string,
  stableKey?: string,
) {
  const headers: Record<string, string> = {};
  const body = JSON.stringify(data);
  if (bootstrap) headers["X-Milu-Bootstrap"] = bootstrap;
  if (body) {
    headers["Content-Type"] = "application/json";
    headers["X-CSRF-Token"] = miluCsrf;
    if (stableKey) headers["Idempotency-Key"] = stableKey;
    else if (path.startsWith("commands/")) {
      if (pendingCommand?.body !== body || pendingCommand?.path !== path)
        pendingCommand = { body, path, key: crypto.randomUUID() };
      headers["Idempotency-Key"] = pendingCommand.key;
    }
  }
  let response: Response;
  try {
    response = await fetch("/api/v1/" + path, {
      method: body ? "POST" : "GET",
      headers,
      body,
      credentials: "same-origin",
    });
  } catch {
    throw Error(
      "Se perdió la conexión local. Verifica el registro y vuelve a intentar.",
    );
  }
  const result = await response.json();
  if (!response.ok)
    throw new MiluError(
      result.message ||
        (response.status === 403
          ? "Sesión local inválida. Vuelve a abrir Milú Manager."
          : "Revisa los datos del registro."),
      response.status,
    );
  if (!stableKey && pendingCommand?.key === headers["Idempotency-Key"])
    pendingCommand = undefined;
  return result;
}

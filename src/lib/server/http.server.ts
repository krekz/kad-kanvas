export function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

export function notFound() {
  return Response.json({ error: "Not found" }, { status: 404 });
}

export function conflict() {
  return Response.json({ error: "Conflict" }, { status: 409 });
}

export function invalidInput(message?: string) {
  return Response.json({ error: message ?? "Invalid input" }, { status: 400 });
}

export function escapeCsv(value: string): string {
  const prefixed = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(prefixed)) return `"${prefixed.replace(/"/g, '""')}"`;
  return prefixed;
}

export type LessonContext = {
  title: string;
  subject: string;
  key: string;
  points: string[];
  classLevel: string;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type Env = {
  AI: {
    run(model: string, input: Record<string, unknown>): Promise<{ response?: string }>;
  };
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export async function readLesson(request: Request): Promise<{ lesson: LessonContext; body: Record<string, unknown> } | Response> {
  let body: unknown;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON request." }, 400); }
  if (!body || typeof body !== "object") return json({ error: "Invalid request." }, 400);
  const input = body as Record<string, unknown>;
  const raw = input.lesson && typeof input.lesson === "object" ? input.lesson as Record<string, unknown> : {};
  const lesson: LessonContext = {
    title: typeof raw.title === "string" ? raw.title.slice(0, 160) : "Biology",
    subject: typeof raw.subject === "string" ? raw.subject.slice(0, 100) : "Biology",
    key: typeof raw.key === "string" ? raw.key.slice(0, 500) : "",
    points: Array.isArray(raw.points) ? raw.points.filter((p): p is string => typeof p === "string").slice(0, 8).map(p => p.slice(0, 400)) : [],
    classLevel: typeof raw.classLevel === "string" ? raw.classLevel.slice(0, 80) : "School"
  };
  return { lesson, body: input };
}

export async function runText(env: Env, messages: Array<{ role: "system" | "user" | "assistant"; content: string }>, maxTokens: number, temperature: number): Promise<string> {
  const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
    messages,
    max_tokens: maxTokens,
    temperature
  });
  if (!result || typeof result.response !== "string" || !result.response.trim()) {
    throw new Error("The AI model returned an empty response.");
  }
  return result.response.trim();
}

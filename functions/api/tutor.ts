import { json, readLesson, runText, type Env, type ChatMessage } from "./_shared";

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const parsed = await readLesson(request);
  if (parsed instanceof Response) return parsed;
  const { lesson, body } = parsed;
  const messages = Array.isArray(body.messages)
    ? (body.messages as ChatMessage[])
        .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content.slice(0, 1200) }))
    : [];
  if (!messages.length || !messages.some(m => m.role === "user")) {
    return json({ error: "Please enter a biology question." }, 400);
  }
  try {
    const answer = await runText(env, [
      {
        role: "system",
        content: "You are Bio Bunny, a warm, accurate biology teaching companion. Teach at the student's stated class level. For Classes 6 and 7, use a short story, familiar examples, simple vocabulary, and step-by-step explanations. Explain scientific terms when first used. Stay focused on the supplied lesson and correct misconceptions gently. Never invent textbook quotations or claim exact board alignment not supplied. Keep answers encouraging and concise. For older classes, match the level and use appropriate scientific terminology. Lesson context: " + JSON.stringify(lesson)
      },
      ...messages
    ], 900, 0.55);
    return json({ answer });
  } catch (error) {
    console.error("Cloudflare AI tutor failed", error);
    return json({ error: "The AI tutor is temporarily unavailable. Please try again." }, 503);
  }
}

import { router, json, error, ai } from "@appdeploy/sdk";

type LessonContext = { title?: string; subject?: string; key?: string; points?: string[]; classLevel?: string };
type ChatMessage = { role: "user" | "assistant"; content: string };

function validLesson(value: unknown): LessonContext {
  if (!value || typeof value !== "object") return {};
  const item = value as Record<string, unknown>;
  return {
    title: typeof item.title === "string" ? item.title.slice(0,160) : "Biology",
    subject: typeof item.subject === "string" ? item.subject.slice(0,100) : "Biology",
    key: typeof item.key === "string" ? item.key.slice(0,500) : "",
    points: Array.isArray(item.points) ? item.points.filter((p): p is string => typeof p === "string").slice(0,8).map(p=>p.slice(0,400)) : [],
    classLevel: typeof item.classLevel === "string" ? item.classLevel.slice(0,80) : "School"
  };
}

export const handler = router({
  "GET /api/_healthcheck": [async () => json({ message: "Success" })],
  "POST /api/tutor": [async ({ body }) => {
    try {
      const input = body as { lesson?: unknown; messages?: unknown };
      const lesson = validLesson(input?.lesson);
      const messages = Array.isArray(input?.messages)
        ? (input.messages as ChatMessage[]).filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-10).map(m => ({ role: m.role, content: m.content.slice(0,1200) }))
        : [];
      if (!messages.length || !messages.some(m => m.role === "user")) return error("Please enter a biology question.", 400);
      const result = await ai.generate({
        system: "You are Bio Bunny, a warm, accurate biology teaching companion. Teach at the student's stated class level. For Classes 6 and 7, use a short story, familiar examples, simple vocabulary, and step-by-step explanations. Explain scientific terms when first used. Stay focused on the supplied lesson and correct misconceptions gently. Never invent textbook quotations or claim exact board alignment not supplied. Keep answers encouraging and concise. For older classes, match the level and use appropriate scientific terminology.",
        messages: [
          { role: "user", content: "Current lesson context: " + JSON.stringify(lesson) },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ],
        maxTokens: 900,
        temperature: 0.55,
        thinkingMode: "FAST"
      });
      return json({ answer: result.text });
    } catch (err) {
      console.error("AI tutor request failed", err);
      return error("The AI tutor is temporarily unavailable. Please try again.", 503);
    }
  }],
  "POST /api/quiz": [async ({ body }) => {
    try {
      const input = body as { lesson?: unknown; count?: unknown };
      const lesson = validLesson(input?.lesson);
      const count = input?.count === 10 ? 10 : 5;
      const result = await ai.generate({
        system: "You are Bio Bunny's biology quiz writer. Create accurate, age-appropriate practice questions strictly from the supplied lesson facts. Include four options (A-D) for each question, then give the correct answer and a short explanation immediately after each question. Make distractors plausible. Avoid facts not supported by the lesson. Use simple language for Classes 6-7 and suitable scientific vocabulary for higher levels. Format cleanly with numbered questions.",
        prompt: "Create exactly " + count + " new multiple-choice questions for " + lesson.classLevel + ". Lesson: " + lesson.title + " (" + lesson.subject + "). Key idea: " + lesson.key + ". Lesson facts: " + (lesson.points || []).join(" | "),
        maxTokens: count === 10 ? 1800 : 1100,
        temperature: 0.65,
        thinkingMode: "FAST"
      });
      return json({ quiz: result.text });
    } catch (err) {
      console.error("AI quiz generation failed", err);
      return error("The quiz generator is temporarily unavailable. Please try again.", 503);
    }
  }]
});

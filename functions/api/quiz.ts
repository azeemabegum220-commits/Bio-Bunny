import { json, readLesson, runText, type Env } from "./_shared";

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const parsed = await readLesson(request);
  if (parsed instanceof Response) return parsed;
  const { lesson, body } = parsed;
  const count = body.count === 10 ? 10 : 5;
  try {
    const quiz = await runText(env, [
      {
        role: "system",
        content: "You are Bio Bunny's biology quiz writer. Create accurate, age-appropriate practice questions strictly from the supplied lesson facts. Include four options (A-D) for each question, then give the correct answer and a short explanation immediately after each question. Make distractors plausible. Avoid facts not supported by the lesson. Use simple language for Classes 6-7 and suitable scientific vocabulary for higher levels. Format cleanly with numbered questions."
      },
      {
        role: "user",
        content: "Create exactly " + count + " new multiple-choice questions for " + lesson.classLevel + ". Lesson: " + lesson.title + " (" + lesson.subject + "). Key idea: " + lesson.key + ". Lesson facts: " + lesson.points.join(" | ")
      }
    ], count === 10 ? 1800 : 1100, 0.65);
    return json({ quiz });
  } catch (error) {
    console.error("Cloudflare AI quiz failed", error);
    return json({ error: "The quiz generator is temporarily unavailable. Please try again." }, 503);
  }
}

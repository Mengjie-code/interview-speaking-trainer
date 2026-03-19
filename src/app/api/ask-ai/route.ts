import { NextRequest, NextResponse } from "next/server";

function buildFallbackAnswer(question: string) {
  const q = question.toLowerCase();

  if (q.includes("tell me about yourself")) {
    return `I’m a software engineer with experience building scalable web applications. Over the past few years, I’ve worked across front-end and full-stack projects, and I’ve enjoyed turning product requirements into reliable user-facing features. More recently, I’ve been especially interested in AI-related applications, particularly tools that improve productivity and learning. What I’m looking for now is an opportunity where I can combine strong engineering fundamentals with practical AI product development.`;
  }

  if (q.includes("why do you want")) {
    return `I’m interested in this role because it combines technical problem-solving with real product impact. I enjoy building tools that people actually use, and I’m especially motivated by environments where I can keep learning while contributing quickly. This role also aligns well with my current focus on becoming stronger in AI-enabled product engineering, so it feels like a strong fit for both my background and my next step.`;
  }

  if (q.includes("strength")) {
    return `One of my main strengths is that I can take an ambiguous problem and break it down into something structured and actionable. I’m comfortable going from requirements to implementation, and I pay a lot of attention to usability and reliability. I also tend to be persistent when debugging or improving a system, which helps me contribute steadily even when problems are not straightforward.`;
  }

  return `I’d answer this by first giving a direct response, then supporting it with one concrete example, and finally connecting it back to the role. In my case, I would focus on my engineering background, the way I approach problem solving, and what I’ve learned from recent projects. I’d also keep the answer conversational so it sounds natural in an interview rather than overly scripted.`;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const question = String(body?.question ?? "").trim();

  if (!question) {
    return NextResponse.json(
      { error: "Question is required." },
      { status: 400 }
    );
  }

  const answer = buildFallbackAnswer(question);
  return NextResponse.json({ answer });
}
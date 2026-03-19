import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = String(body?.question ?? "").trim();

    if (!question) {
      return NextResponse.json(
        { error: "Question is required." },
        { status: 400 }
      );
    }

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text:
                "You are helping a user prepare for interviews. " +
                "Generate a natural spoken English answer. " +
                "Keep it conversational, clear, and suitable for shadowing practice. " +
                "Target length: about 45 to 75 seconds. " +
                "Do not use bullet points. Return plain text only.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `Question: ${question}`,
            },
          ],
        },
      ],
    });

    // Try the SDK helper first
    const answer =
      response.output_text?.trim() ||
      "";

    return NextResponse.json({ answer });
  } catch (error) {
    console.error("ask-ai error:", error);

    return NextResponse.json(
      { error: "Failed to generate AI answer." },
      { status: 500 }
    );
  }
}
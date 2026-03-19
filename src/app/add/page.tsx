"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addQuestion } from "@/lib/storage";
import { InterviewQuestion } from "@/lib/types";

export default function AddQuestionPage() {
  const router = useRouter();


  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [aiReference, setAiReference] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

  const [voice, setVoice] = useState("marin");
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [audioList, setAudioList] = useState<string[]>([]);


  function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function handleGenerateAudio() {
    if (!answer.trim()) return;

    setGeneratingAudio(true);

    try {
      const sentences = answer
        .match(/[^.!?]+[.!?]?/g)
        ?.map((s) => s.trim())
        .filter(Boolean) ?? [];

      const results: string[] = [];

      for (const sentence of sentences) {
        const res = await fetch("/api/generate-audio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: sentence,
            voice,
          }),
        });

        if (!res.ok) {
          throw new Error("Failed to generate audio");
        }

        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        results.push(dataUrl);
      }

      setAudioList(results);
    } catch (error) {
      console.error("Generate audio failed:", error);
      alert("Failed to generate audio.");
    } finally {
      setGeneratingAudio(false);
    }
  }

  async function handleAskAI() {
    if (!question.trim()) return;

    setLoadingAI(true);
    try {
      const res = await fetch("/api/ask-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      const data = await res.json();
      setAiReference(data.answer ?? "");
    } finally {
      setLoadingAI(false);
    }
  }

  function handleSave() {
    if (!question.trim()) return;

    const now = new Date().toISOString();

    const item: InterviewQuestion = {
      id: crypto.randomUUID(),
      question: question.trim(),
      answer: answer.trim(),
      aiReference: aiReference.trim(),
      voice,
      audioList,
      createdAt: now,
      updatedAt: now,
    };

    addQuestion(item);
    router.push(`/question/${item.id}`);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">
            Add Interview Question
          </h1>

          <div className="flex gap-2">
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
          </div>
        </div>

        <div className="mb-5">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Question
          </label>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Tell me about yourself"
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none"
          />
        </div>

        <div className="mb-5">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Your Answer
          </label>
          <textarea
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setAudioList([]);
            }}
            placeholder="Write your answer here..."
            rows={8}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none"
          />
          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Voice
            </label>
            <select
              value={voice}
              onChange={(e) => {
                setVoice(e.target.value);
                setAudioList([]);
              }}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none"
            >
              <option value="marin">Marin</option>
              <option value="alloy">Alloy</option>
              <option value="aria">Aria</option>
              <option value="cedar">Cedar</option>
              <option value="verse">Verse</option>
            </select>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            {audioList && audioList.length > 0
              ? `Audio ready (${audioList.length} clips), do not forget to save if not saved.`
              : "Audio is out of date. Please generate again and save if not saved."}
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-3">
          <button
            onClick={handleAskAI}
            disabled={loadingAI || !question.trim()}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loadingAI ? "Asking AI..." : "Ask AI"}
          </button>

          <button
            onClick={() => setAnswer(aiReference)}
            disabled={!aiReference}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Use AI Reference
          </button>

          <button
            onClick={handleGenerateAudio}
            disabled={generatingAudio || !answer.trim()}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {generatingAudio ? "Generating Audio..." : "Generate Audio"}
          </button>

          <button
            onClick={handleSave}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Save
          </button>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="mb-2 text-sm font-medium text-slate-700">
            AI Reference
          </div>
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {aiReference || "No AI reference yet."}
          </p>
        </div>
      </div>
    </main>
  );
}
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getQuestions } from "@/lib/storage";
import { InterviewQuestion } from "@/lib/types";
import { splitSentences } from "@/lib/sentences";

export default function HomePage() {
  const [items, setItems] = useState<InterviewQuestion[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setItems(getQuestions());
  }, []);

  const filtered = items.filter((item) =>
    item.question.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              Interview Speaking Trainer
            </h1>
            <p className="text-sm text-slate-500">
              Write on desktop, practice on mobile.
            </p>
          </div>

          <Link
            href="/add"
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Add Question
          </Link>
        </div>

        <div className="mb-6">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions..."
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-0 placeholder:text-slate-400"
          />
        </div>

        <div className="grid gap-4">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No questions yet.
            </div>
          ) : (
            filtered.map((item) => {
              const sentenceCount = splitSentences(item.answer).length;

              return (
                <Link
                  key={item.id}
                  href={`/question/${item.id}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
                >
                  <div className="mb-2 text-lg font-medium text-slate-900">
                    {item.question}
                  </div>
                  <div className="text-sm text-slate-500">
                    {sentenceCount} sentence{sentenceCount === 1 ? "" : "s"}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
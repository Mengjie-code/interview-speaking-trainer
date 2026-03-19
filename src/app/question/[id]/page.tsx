"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { deleteQuestion, getQuestionById, updateQuestion } from "@/lib/storage";
import { splitSentences } from "@/lib/sentences";
import { InterviewQuestion } from "@/lib/types";
import Link from "next/link";

export default function QuestionDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();

    const [item, setItem] = useState<InterviewQuestion | null>(null);
    const [practiceMode, setPracticeMode] = useState(false);

    const [saving, setSaving] = useState(false);

    const [playMode, setPlayMode] = useState<"idle" | "playAll" | "loop">("idle");
    const playModeRef = useRef<"idle" | "playAll" | "loop">("idle");
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const loopActiveRef = useRef(false);

    const [isPlaying, setIsPlaying] = useState(false);
    const [isLooping, setIsLooping] = useState(false);
    const [canContinue, setCanContinue] = useState(false);

    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    const lastModeRef = useRef<"idle" | "playAll" | "loop">("idle");
    const playAllIndexRef = useRef(0);
    const loopIndexRef = useRef<number | null>(null);

    const [voice, setVoice] = useState(item?.voice || "marin");
    const [generatingAudio, setGeneratingAudio] = useState(false);



    useEffect(() => {
        playModeRef.current = playMode;
    }, [playMode]);

    useEffect(() => {
        if (item?.voice) {
          setVoice(item.voice);
        }
      }, [item?.voice]);


      useEffect(() => {
        return () => {
          stopSpeaking();
        };
      }, []);





    useEffect(() => {
        const found = getQuestionById(params.id);
        if (found) setItem(found);
    }, [params.id]);

    const sentences = useMemo(() => {
        return splitSentences(item?.answer ?? "");
    }, [item?.answer]);

    function stopSpeaking() {
        loopActiveRef.current = false;
        setIsPlaying(false);
        setIsLooping(false);

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }

        if (lastModeRef.current !== "idle") {
            setCanContinue(true);
        }
    }

    function blobToDataUrl(blob: Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    async function handleGenerateAudio() {
        if (!item?.answer.trim()) return;

        setGeneratingAudio(true);

        try {
            const sentences =
                item.answer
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

            const updated = {
                ...item,
                voice,
                audioList: results,
                updatedAt: new Date().toISOString(),
            };

            setItem(updated);
            updateQuestion(updated);
        } catch (error) {
            console.error("Generate audio failed:", error);
            alert("Failed to generate audio.");
        } finally {
            setGeneratingAudio(false);
        }
    }



    function playAudioSrc(src: string) {
        return new Promise<void>((resolve, reject) => {
            const audio = new Audio(src);
            audioRef.current = audio;

            audio.onended = () => {
                if (audioRef.current === audio) {
                    audioRef.current = null;
                }
                resolve();
            };

            audio.onerror = () => {
                if (audioRef.current === audio) {
                    audioRef.current = null;
                }
                reject(new Error("Audio playback failed"));
            };

            audio.play().catch(reject);
        });
    }

    async function playAll(fromContinue = false) {
        loopActiveRef.current = false;
        setIsLooping(false);
        if (!item?.audioList?.length) return;

        loopActiveRef.current = false;

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }

        setIsPlaying(true);
        setIsLooping(false);
        setCanContinue(false);
        lastModeRef.current = "playAll";

        try {
            let startIndex = 0;

            if (fromContinue) {
                startIndex = playAllIndexRef.current;
            } else if (selectedIndex !== null) {
                startIndex = selectedIndex;
            }

            for (let i = startIndex; i < item.audioList.length; i++) {
                if (lastModeRef.current !== "playAll") {
                    return;
                }

                playAllIndexRef.current = i;
                setSelectedIndex(i);

                await playAudioSrc(item.audioList[i]);
            }

            lastModeRef.current = "idle";
            playAllIndexRef.current = 0;
            setCanContinue(false);
        } catch (error) {
            console.error("Play all failed:", error);
        } finally {
            setIsPlaying(false);
        }
    }

    async function loopSelected(index?: number, fromContinue = false) {
        setIsPlaying(false);
        const targetIndex =
            typeof index === "number"
                ? index
                : fromContinue
                    ? loopIndexRef.current
                    : selectedIndex;

        if (targetIndex === null || targetIndex === undefined) return;

        const src = item?.audioList?.[targetIndex];
        if (!src) return;

        loopActiveRef.current = false;

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }

        setSelectedIndex(targetIndex);
        setIsPlaying(false);
        setIsLooping(true);
        setCanContinue(false);

        lastModeRef.current = "loop";
        loopIndexRef.current = targetIndex;
        loopActiveRef.current = true;

        try {
            while (loopActiveRef.current) {
                await playAudioSrc(src);
            }
        } catch (error) {
            console.error("Loop failed:", error);
        } finally {
            setIsLooping(false);
        }
    }

    function handleContinue() {
        if (!canContinue) return;

        if (lastModeRef.current === "playAll") {
            void playAll(true);
            return;
        }

        if (lastModeRef.current === "loop") {
            void loopSelected(undefined, true);
            return;
        }
    }

    function handleSelectSentence(index: number) {
        setSelectedIndex(index);
        void loopSelected(index, false);
    }




    function handleAnswerChange(value: string) {
        if (!item) return;

        setItem({
            ...item,
            answer: value,
            audioList: [],
            updatedAt: new Date().toISOString(),
        });
    }

    function handleSave() {
        if (!item) return;
        setSaving(true);
        updateQuestion({ ...item, updatedAt: new Date().toISOString() });
        setTimeout(() => setSaving(false), 400);
    }

    function handleDelete() {
        if (!item) return;
        stopSpeaking();
        deleteQuestion(item.id);
        router.push("/");
    }

    async function handleAskAI() {
        if (!item?.question.trim()) return;

        const res = await fetch("/api/ask-ai", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ question: item.question }),
        });

        const data = await res.json();

        setItem((prev) =>
            prev
                ? {
                    ...prev,
                    aiReference: data.answer ?? "",
                    updatedAt: new Date().toISOString(),
                }
                : prev
        );
    }

    if (!item) {
        return (
            <main className="min-h-screen bg-slate-50 p-6">
                <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 text-sm text-slate-500">
                    Question not found.
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50 p-6">
            <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-6 border-b border-slate-100 pb-5">
                    <div className="mb-4">
                        <Link
                            href="/"
                            className="inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            ← Back to Home
                        </Link>
                    </div>

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <div className="mb-2 text-sm text-slate-500">Question</div>
                            <h1 className="text-2xl font-semibold text-slate-900">
                                {item.question}
                            </h1>
                        </div>

                        {!practiceMode && (
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={handleAskAI}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Ask AI
                                </button>

                                <button
                                    onClick={handleGenerateAudio}
                                    disabled={generatingAudio || !item.answer.trim()}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                >
                                    {generatingAudio ? "Generating Audio..." : "Generate Audio"}
                                </button>

                                <button
                                    onClick={handleSave}
                                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    {saving ? "Saved" : "Save"}
                                </button>

                                <button
                                    onClick={handleDelete}
                                    className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                                >
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mb-6 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                    <div>
                        <div className="text-sm font-medium text-slate-700">
                            Practice Mode
                        </div>
                        <div className="text-xs text-slate-500">
                            Off = full answer editable, On = sentence practice
                        </div>
                    </div>

                    <button
                        onClick={() => {
                            stopSpeaking();
                            setPracticeMode((v) => !v);
                        }}
                        className={`relative h-7 w-14 rounded-full transition ${practiceMode ? "bg-blue-600" : "bg-slate-300"
                            }`}
                    >
                        <span
                            className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${practiceMode ? "left-8" : "left-1"
                                }`}
                        />
                    </button>
                </div>

                {!practiceMode ? (
                    <div className="space-y-4">
                        <div>
                            <div className="mb-2 text-sm font-medium text-slate-700">
                                Your Answer
                            </div>
                            <textarea
                                value={item.answer}
                                onChange={(e) => handleAnswerChange(e.target.value)}
                                rows={10}
                                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none"
                            />
                            <div className="mt-4">
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Voice
                                </label>

                                <select
                                    value={voice}
                                    onChange={(e) => {
                                        const newVoice = e.target.value;
                                        setVoice(newVoice);

                                        if (!item) return;

                                        setItem({
                                            ...item,
                                            voice: newVoice,
                                            audioList: [],
                                            updatedAt: new Date().toISOString(),
                                        });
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
                                {item.audioList && item.audioList.length > 0
                                    ? `Audio ready (${item.audioList.length} clips), do not forget to save if not saved.`
                                    : "Audio is out of date. Please generate again and save if not saved."}
                            </div>
                        </div>

                        <div className="rounded-2xl bg-slate-50 p-4">
                            <div className="mb-2 text-sm font-medium text-slate-700">
                                AI Reference
                            </div>
                            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                {item.aiReference || "No AI reference yet."}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-5">
                        <div>
                            <div className="mb-3 text-sm font-medium text-slate-700">
                                Sentences
                            </div>

                            <div className="space-y-3">
                                {sentences.length === 0 ? (
                                    <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                                        Add some answer text first.
                                    </div>
                                ) : (
                                    sentences.map((sentence, index) => {
                                        const active = index === selectedIndex;

                                        return (
                                            <button
                                                key={`${sentence}-${index}`}
                                                onClick={() => handleSelectSentence(index)}
                                                className={`w-full rounded-2xl border px-4 py-4 text-left text-sm leading-6 transition ${active
                                                    ? "border-blue-300 bg-blue-50 text-slate-900"
                                                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                                                    }`}
                                            >
                                                <div className="mb-1 text-xs font-medium text-slate-500">
                                                    Sentence {index + 1}
                                                </div>
                                                {sentence}
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        <div className="sticky bottom-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                            <div className="mb-3 text-xs text-slate-500">
                                Selected: {selectedIndex != null ? (sentences[selectedIndex] ?? "None") : "None"}
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <button
                                    onClick={() => {
                                        if (isPlaying) {
                                            stopSpeaking();
                                        } else {
                                            void playAll(false);
                                        }
                                    }}
                                    disabled={!item?.audioList?.length}
                                    className={`rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-50 ${isPlaying
                                        ? "bg-blue-600 text-white"
                                        : isLooping
                                            ? "border border-slate-200 text-slate-700 bg-white"
                                            : "bg-blue-600 text-white hover:bg-blue-700"
                                        }`}
                                >
                                    {isPlaying ? "Stop" : "Play All"}
                                </button>

                                <button
                                    onClick={() => {
                                        if (isLooping) {
                                            stopSpeaking();
                                        } else {
                                            void loopSelected();
                                        }
                                    }}
                                    disabled={selectedIndex === null || !item?.audioList?.[selectedIndex]}
                                    className={`rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-50 ${isLooping
                                        ? "bg-blue-600 text-white"
                                        : isPlaying
                                            ? "border border-slate-200 text-slate-700 bg-white"
                                            : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                                        }`}
                                >
                                    {isLooping ? "Stop Loop" : "Loop Selected"}
                                </button>


                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
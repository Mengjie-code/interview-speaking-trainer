import { InterviewQuestion } from "./types";

const STORAGE_KEY = "interview-speaking-trainer";

export function getQuestions(): InterviewQuestion[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    return JSON.parse(raw) as InterviewQuestion[];
  } catch {
    return [];
  }
}

export function saveQuestions(items: InterviewQuestion[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function addQuestion(item: InterviewQuestion) {
  const items = getQuestions();
  saveQuestions([item, ...items]);
}

export function getQuestionById(id: string) {
  return getQuestions().find((q) => q.id === id);
}

export function updateQuestion(updated: InterviewQuestion) {
  const items = getQuestions().map((q) => (q.id === updated.id ? updated : q));
  saveQuestions(items);
}

export function deleteQuestion(id: string) {
  const items = getQuestions().filter((q) => q.id !== id);
  saveQuestions(items);
}
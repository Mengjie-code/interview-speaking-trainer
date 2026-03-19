export type InterviewQuestion = {
  id: string;
  question: string;
  answer: string;
  aiReference?: string;
  voice?: string;
  audioList?: string[]; // base64 audio list, one per sentence
  createdAt: string;
  updatedAt: string;
};
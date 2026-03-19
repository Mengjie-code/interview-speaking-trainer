export function splitSentences(text: string): string[] {
    if (!text.trim()) return [];
  
    const matches = text.match(/[^.!?]+[.!?]?/g) ?? [];
    return matches.map((s) => s.trim()).filter(Boolean);
  }
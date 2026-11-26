type StoryBlock = { data?: Record<string, unknown> };

function plainWords(value: string) {
  const text = value.replace(/<[^>]*>/g, " ").replace(/&(?:nbsp|amp|lt|gt|quot|#39);/gi, " ");
  return text.trim() ? text.trim().split(/\s+/u).length : 0;
}

export function countStoryWords(blocks: Array<Record<string, unknown>> | undefined) {
  return (blocks ?? []).reduce((total, block) => {
    const data = ((block as StoryBlock).data ?? {}) as Record<string, unknown>;
    let count = 0;
    if (typeof data.text === "string") count += plainWords(data.text);
    if (typeof data.code === "string") count += plainWords(data.code);
    if (Array.isArray(data.items)) count += data.items.reduce((sum: number, item: unknown) => {
      const text = typeof item === "string" ? item : item && typeof item === "object" && "content" in item && typeof item.content === "string" ? item.content : "";
      return sum + plainWords(text);
    }, 0);
    return total + count;
  }, 0);
}

export function estimateReadingMinutes(words: number) {
  return words === 0 ? 0 : Math.ceil(words / 220);
}

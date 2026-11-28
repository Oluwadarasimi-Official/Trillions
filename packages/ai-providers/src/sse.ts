/** Reads a fetch Response body as Server-Sent Events, yielding each `data:` payload. */
export async function* readSse(res: Response): AsyncGenerator<string> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const flushLine = function* (line: string): Generator<string> {
    const trimmed = line.trim();
    if (trimmed.startsWith('data:')) yield trimmed.slice(5).trim();
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      yield* flushLine(line);
    }
  }
  // Flush the decoder and any trailing partial line (a final chunk with no newline).
  buf += decoder.decode();
  if (buf.trim()) yield* flushLine(buf);
}

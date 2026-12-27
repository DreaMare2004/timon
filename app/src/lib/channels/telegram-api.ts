const TG = (token: string) => `https://api.telegram.org/bot${token}`;

export type TelegramMessage = {
  message_id: number;
  chat: { id: number };
  from?: { id: number; username?: string; language_code?: string };
  date: number;
  text?: string;
  caption?: string;
  document?: { file_id: string; file_name?: string };
  photo?: { file_id: string; file_size?: number }[];
  voice?: { file_id: string };
};

/** The bot's own username, to tell `/new@thisbot` from a command for another bot. */
export async function getBotUsername(token: string): Promise<string | undefined> {
  const res = await fetch(`${TG(token)}/getMe`, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`telegram getMe ${res.status}`);
  const json = (await res.json()) as { ok?: boolean; result?: { username?: string } };
  return json.ok ? json.result?.username : undefined;
}

export type DeliveryProgress = { startPart?: number; onPart?: (nextPart: number) => void };

export async function sendMessage(token: string, chatId: number, text: string, progress: DeliveryProgress = {}): Promise<void> {
  // Telegram caps messages at 4096 chars — chunk if needed.
  const chunks = chunkBy(text, 3800);
  for (let index = progress.startPart ?? 0; index < chunks.length; index++) {
    const part = chunks[index]!;
    const res = await fetch(`${TG(token)}/sendMessage`, {
      method: 'POST', signal: AbortSignal.timeout(15_000),
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: part }),
    });
    if (!res.ok) throw new Error(`telegram sendMessage ${res.status}`);
    const result = await res.json() as { ok?: boolean };
    if (!result.ok) throw new Error('telegram sendMessage failed');
    progress.onPart?.(index + 1);
  }
}

function chunkBy(s: string, n: number): string[] {
  if (s.length <= n) return [s];
  const out: string[] = [];
  for (let i = 0; i < s.length; i += n) out.push(s.slice(i, i + n));
  return out;
}

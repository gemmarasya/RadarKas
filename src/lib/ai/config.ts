/** Konfigurasi AI server-only. Jangan pernah diimpor ke Client Component. */

export const DEFAULT_AI_MODEL = "gemini-3.5-flash-lite";
export const DAILY_AI_LIMIT = 50;

export function getAiModel(): string {
  const configured = process.env["AI_MODEL"]?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_AI_MODEL;
}

export function getGeminiApiKey(): string | null {
  const key = process.env["GEMINI_API_KEY"]?.trim();
  return key && key.length > 0 ? key : null;
}

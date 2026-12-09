// Attached images in the UI (ADR-141): what the thread shows in place of "Attached image: x.png", the size of a
// thumbnail's file, and whether the active model can read pixels. No React here, so it is tested on its own.
import type { PastedImage } from './attach'

// The images of messages sent from this page, by the text that was sent. Bytes are not saved in the thread file, so a
// restored task finds none here and shows the names only.
const sent = new Map<string, PastedImage[]>()
export const rememberSent = (content: string, images: readonly PastedImage[]) => void (images.length && sent.set(content.trim(), [...images]))
export const sentFor = (text: string): PastedImage[] => sent.get(text.trim()) ?? []

/** The person's words and the image names, from a message that carries "Attached image: name" lines. */
export function splitAttached(text: string): { words: string; names: string[] } {
  const names: string[] = []
  const words = text.replace(/^Attached image: (.+)$/gm, (_, name) => (names.push(name.trim()), '')).replace(/\n{3,}/g, '\n\n').trim()
  return { words, names }
}

export const dataUrl = (i: PastedImage) => `data:${i.mediaType};base64,${i.base64}`

/** Bytes of the file inside a base64 string. */
export const bytesOf = (base64: string) => Math.floor((base64.length * 3) / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0)
export const sizeLabel = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

// Models that take image parts. Claude Code reads pixels through its own stdin blocks (a program older than 2.1.332 gets
// the words only, which the server says in its own note).
const SEES = /claude|gpt-(4o|4\.1|5)|\bo\d|gemini|vision|[-_]vl\b|vl[-_]|llava|pixtral|llama-?4|kimi-k2\.?[5-9]|grok-?[2-9]|mistral-(medium|large)|glm-?\d(\.\d)?v/i

/** A sentence when the active model cannot take images, otherwise undefined. */
export function visionNote(provider: string, model: string): string | undefined {
  if (provider === 'claude-local') return undefined
  if (provider === 'flisk') return 'Free Flisk models cannot take images (the request is capped at 64 KB). Pick Claude (this computer), or a vision model such as Claude, GPT-4o or Gemini, then send again.'
  if (SEES.test(model)) return undefined
  return `${model || 'This model'} may not read images. Models that can: Claude (this computer), Claude, GPT-4o and GPT-5, Gemini, Qwen-VL, Llama 4, Kimi K2.5 and Pixtral.`
}

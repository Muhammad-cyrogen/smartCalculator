export default function handler(
  _req: unknown,
  res: { status: (code: number) => { json: (data: unknown) => void } }
) {
  res.status(200).json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    timestamp: new Date().toISOString(),
  });
}

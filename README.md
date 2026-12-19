# Smart Calculator (Full-Stack TypeScript)

Zamonaviy, ko‘p tilli (O‘zbek, Rus, Ingliz) **Smart Calculator** web ilovasi:
- **Oddiy + Ilmiy kalkulyator** (`mathjs` BigNumber — `0.1 + 0.2 = 0.3`, DEG/RAD, klaviatura boshqaruvi)
- **Ovozli boshqaruv (STT/TTS)** — Web Speech API, tahrirlanadigan transkript, `uz-UZ` / `ru-RU` / `en-US`
- **AI / Tabiiy til yechuvchisi** — 3 tilli oflayn lokal NLP parser + xavfsiz server AI proxy (`/api/solve`)
- **Birliklar va Valyuta konvertori** — 8 toifa birliklar (`sotix`, `gektar` bilan) + O‘zbekiston Markaziy Banki (`cbu.uz`) rasmiy kurslari
- **Interaktiv 2D Grafik** — asimptota/uzilish nuqtalari himoyasi (`1/x`, `tan(x)`), Zoom/Pan, `(x, y)` tooltip
- **Tarix (History)** va **Dark / Light** minimalist dizayn

## Ishga tushirish

```bash
npm install
cp .env.example .env   # Ixtiyoriy: GEMINI_API_KEY yoki OPENAI_API_KEY kiriting
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`

## Test va Build

```bash
npm test
npm run build
```

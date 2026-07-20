# Microbyte Engine Changelog

## v1.0.0 (Current)
- Renamed from `godmode` to `microbyte_engine_v1` for better extensibility and AI integration.
- Added `pathways.go` to establish extremely fast, non-blocking bridges to the rest of the site (Followers, Following, Profile Tags).
- Created Deterministic AI DNA Generator (`dna.go`) to convert reels into 1536-dimensional vectors using SHA256 hashes.
- Implemented real-time telemetry (`senses.go`) for watch time tracking and interaction logging.
- Built hybrid Injector API (`injector.go`) mixing 60% ForYou, 20% Viral, 10% Local, 10% New.

## v2.0.0 (Future)
- Integrate real AI LLM APIs (Gemini/OpenAI) for accurate video categorization.
- Expand pathways to analyze search history and comments.

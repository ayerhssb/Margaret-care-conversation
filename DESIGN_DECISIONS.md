# Design Decisions and Trade-offs

## Purpose and architecture

This prototype lets a student practise a person-centred conversation with Margaret, a fictional 82-year-old resident who is reluctant to shower. It uses no real student or resident data.

The Next.js frontend handles the learning flow, transcript display, browser-native speech recognition and speech synthesis. It sends conversation turns to a FastAPI backend. The backend keeps session memory in process, checks messages first with deterministic distress phrases, then calls Groq (`openai/gpt-oss-20b`) for Margaret's response and a second distress assessment. Groq JSON-mode output is validated with Pydantic. If the key is missing or a provider request/output fails, a clearly labelled scripted response keeps the interface testable. The feedback endpoint evaluates the transcript after at least two student turns and clears backend session memory.

## Key choices and trade-offs

- **Browser voice APIs:** avoid a separate speech vendor and support text fallback. Recognition support and voice quality vary by browser, language and microphone permissions.
- **Two-layer safety check:** deterministic phrases provide a fast pause path; the model can identify distress expressed less literally. Both can miss context or trigger incorrectly, so this is not a crisis service and trainer escalation remains explicit.
- **Structured model output:** JSON mode plus Pydantic validation keeps application data typed. It is not a guarantee of clinically correct content; invalid responses use fallback mode.
- **In-memory data:** simple and avoids a database or permanent transcript store. A backend restart loses memory, and multiple instances do not share sessions. Conversation text is sent to Groq when the API is configured; do not enter personal, patient or other sensitive information.

## Cost per session

Groq's Free plan is listed at $0 for building and testing, subject to account/model availability and rate limits. On the paid Developer plan, the listed `openai/gpt-oss-20b` rates are $0.17 per million input tokens and $0.36 per million output tokens. As an illustrative estimate, 10,000 input tokens plus 2,000 output tokens across a short conversation and feedback report costs about **$0.00242**. Actual usage varies with transcript length and generated feedback; measure all API calls for a real estimate. Browser speech features have no separate API charge. See [Groq plans](https://console.groq.com/settings/billing/plans) and [model pricing](https://console.groq.com/docs/model/openai/gpt-oss-20b).

## Next steps

1. **Validate safety and persona quality:** build test conversations for refusal, pressure, memory continuity and ambiguous distress; review them with a qualified care educator and track false positives/negatives.
2. **Improve reliability:** add bounded retries, request/token limits and cumulative usage reporting; test provider errors, rate limits and deployments.
3. **Support durable sessions only if needed:** first define consent, retention and deletion rules; then add shared storage with access controls rather than retaining transcripts by default.
4. **Improve accessibility and evaluation:** test keyboard and screen-reader flows, offer voice/dialect options, and consider instructor reporting based on opt-in, anonymised aggregate data.

This is an educational prototype, not clinical guidance or a substitute for supervised training.

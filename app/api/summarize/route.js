// POST /api/summarize  { title, abstract }
// Returns a 2-3 sentence plain-language "TL;DR" of a paper's abstract.

export async function POST(request) {
  const { title, abstract } = await request.json();

  if (!abstract || abstract.length < 40) {
    return Response.json({ summary: null });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 500 });
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 200,
        messages: [
          {
            role: "user",
            content:
              `Summarize this research abstract in 2-3 plain-language sentences for a ` +
              `general audience with a science background but no jargon knowledge. ` +
              `No preamble, just the summary.\n\nTitle: ${title}\n\nAbstract: ${abstract}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Anthropic API error ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const summary = data.content?.find((c) => c.type === "text")?.text?.trim() || null;

    return Response.json({ summary });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to summarize", detail: String(err) }, { status: 500 });
  }
}

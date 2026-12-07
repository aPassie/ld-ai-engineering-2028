export function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function jsonErrorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON in request body." });
  }
  return next(err);
}

export function extractText(message) {
  if (!message) return "";
  if (typeof message.text === "string" && message.text.trim()) {
    return message.text.trim();
  }
  const { content } = message;
  if (typeof content === "string") {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && part.type === "text" && typeof part.text === "string") return part.text;
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

export function extractFinalAiText(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return "";
  const last = messages.at(-1);
  const msgType = typeof last?.getType === "function" ? last.getType() : last?.type;
  if (msgType !== "ai") return "";
  return extractText(last);
}

export function logToolExecution(messages = []) {
  for (const msg of messages) {
    const msgType = typeof msg?.getType === "function" ? msg.getType() : msg?.type;

    if (Array.isArray(msg?.tool_calls) && msg.tool_calls.length > 0) {
      for (const tc of msg.tool_calls) {
        console.log(`[Tool Call] ${tc.name}:`, JSON.stringify(tc.args ?? {}));
      }
    }

    if (msgType === "tool") {
      const toolName = msg.name || "tool";
      const rawText = extractText(msg);
      let summary = rawText.replace(/\s+/g, " ").trim().slice(0, 140);

      try {
        const parsed = JSON.parse(rawText);
        if (parsed && Array.isArray(parsed.results)) {
          const urls = parsed.results
            .slice(0, 2)
            .map((r) => r?.url)
            .filter(Boolean)
            .join(", ");
          summary = `${parsed.results.length} result(s)${urls ? ` (${urls})` : ""}`;
        } else if (parsed && parsed.error) {
          summary = `error -> ${String(parsed.error).slice(0, 140)}`;
        }
      } catch {
        // Keep trimmed plain-text preview when tool output is not JSON.
      }

      console.log(`[Tool Result] ${toolName}: ${summary}`);
    }
  }
}

import dotenv from "dotenv";
import { ChatGoogle } from "@langchain/google";

dotenv.config();
dotenv.config({ path: new URL("../.env", import.meta.url) });

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in environment variables.");
}

export const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const llm = new ChatGoogle({
  model,
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2,
  maxRetries: 2,
  maxOutputTokens: 1000,
});

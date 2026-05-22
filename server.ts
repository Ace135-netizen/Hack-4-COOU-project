import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser configurations
  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ limit: "25mb", extended: true }));

  // Initialize Gemini AI SDK securely on the server
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // Process Materials API endpoint
  app.post("/api/process", async (req, res) => {
    try {
      const { content } = req.body;
      if (!content || typeof content !== "string" || content.trim().length === 0) {
        return res.status(400).json({ error: "Content field is required and must be non-empty string" });
      }

      const prompt = `Synthesize following student material into a cohesive learning workspace:
1. "study_guide_markdown": Generate a beautiful, structured Markdown guide covering core terms, details, explanations. Use headings (##, ###), ordered and unordered bullets, and blockquotes for highlights or code context.
2. "flashcards": Create a list of proportional active recall flashcards (Q&A style).

Material:
"""
${content}
"""`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an expert tutor. Create dense, helpful, beautifully formatted STUDY GUIDES in markdown and precise FLASHCARDS for active recall from the student text.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              study_guide_markdown: {
                type: Type.STRING,
                description: "Synthesized beautiful study guide written formatted in Markdown.",
              },
              flashcards: {
                type: Type.ARRAY,
                description: "List of flashcard question-and-answers.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    question: { type: Type.STRING, description: "Active recall query" },
                    answer: { type: Type.STRING, description: "Precise answers" },
                  },
                  required: ["id", "question", "answer"],
                },
              },
            },
            required: ["study_guide_markdown", "flashcards"],
          },
        },
      });

      const responseText = response.text;
      if (!responseText) {
        return res.status(500).json({ error: "Empty response from Gemini AI." });
      }

      const structuredResult = JSON.parse(responseText);
      return res.json(structuredResult);
    } catch (err: any) {
      console.error("Gemini execution failed:", err);
      return res.status(500).json({ error: err?.message || "Failed to process text material" });
    }
  });

  // Handle static asset serving or proxy to Vite dev server
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Lecture Recall Pipeline running on http://localhost:${PORT}`);
  });
}

startServer();

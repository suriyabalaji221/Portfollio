/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

// Initialize Gemini SDK with recommended user agent headers and secure secrets
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

app.use(express.json());

// API routes FIRST
app.get("/api/config", (req, res) => {
  return res.json({
    geminiApiKeyConfigured: !!process.env.GEMINI_API_KEY,
  });
});

app.post("/api/send-raven", async (req, res) => {
  try {
    const { name, house, message } = req.body;
    if (!name || !message) {
      return res.status(400).json({ error: "Contact request is incomplete. Name and message are required." });
    }

    const newMessage = {
      id: Date.now().toString(),
      name,
      house: house || "",
      message,
      timestamp: new Date().toISOString(),
    };

    const filePath = path.join(process.cwd(), "messages.json");
    let messages = [];
    if (fs.existsSync(filePath)) {
      try {
        const fileData = fs.readFileSync(filePath, "utf8");
        messages = JSON.parse(fileData);
      } catch (e) {
        console.error("Error reading messages.json ledger:", e);
      }
    }
    messages.push(newMessage);
    fs.writeFileSync(filePath, JSON.stringify(messages, null, 2), "utf8");

    console.log(`[RAVEN INCOMING] Message from ${name} of ${house || "Unknown House"}: "${message}"`);
    return res.json({ success: true, message: "Message received successfully!" });
  } catch (error: any) {
    console.error("Raven Dispatch Error:", error);
    return res.status(500).json({ error: "Failed to record message." });
  }
});

app.post("/api/generate-sigil", async (req, res) => {
  try {
    const { studentName, fieldOfStudy, primaryTrait, nobleSigil } = req.body;

    if (!studentName) {
      return res.status(400).json({ error: "Name is required." });
    }

    // Call Gemini with strict JSON responseSchema to guarantee output match
    const prompt = `Generate a magnificent developer crest and professional profile summary for ${studentName}, who excels in the field of ${fieldOfStudy}, driven by their prominent trait of ${primaryTrait}. Their loyal animal/mascot of choice is the ${nobleSigil}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are a senior software architect and tech branding expert. Your duty is to translate academic fields, traits, and names into professional developer house concepts, complete with inspiring engineering mottos, professional profile stories, and specific visual colors.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            houseName: {
              type: Type.STRING,
              description: "The name of the developer house or team, e.g., 'House Balaji of Silicon Valleys'",
            },
            motto: {
              type: Type.STRING,
              description: "An inspiring engineering motto matching the developer's theme and mascot, e.g. 'Through Logic and Precision, We Build'",
            },
            sigilDescription: {
              type: Type.STRING,
              description: "A detailed description of the crest and developer icon.",
            },
            sigilSVGPath: {
              type: Type.STRING,
              description: "Must match the animal selection exactly. Chosen from: 'Dragon', 'Wolf', 'Kraken', 'Stag', 'Raven', 'Lion', 'Rose', 'Sun', 'Fish', 'Falcon', 'Harpy', 'Throne'.",
            },
            primaryColor: {
              type: Type.STRING,
              description: "Main color. Chosen from: 'Red', 'Blue', 'Green', 'Gold', 'Black', 'Purple', 'Orange', 'Silver', 'Parchment'.",
            },
            secondaryColor: {
              type: Type.STRING,
              description: "Accent color. Chosen from: 'Red', 'Blue', 'Green', 'Gold', 'Black', 'Purple', 'Orange', 'Silver', 'Parchment'.",
            },
            allegianceLore: {
              type: Type.STRING,
              description: "A professional 2-3 sentence profile summary describing how this developer's domain and traits make them valuable to modern technology teams.",
            },
            skillsAssigned: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly three modern technical or professional skill areas. Each 2-4 words.",
            },
          },
          required: [
            "houseName",
            "motto",
            "sigilDescription",
            "sigilSVGPath",
            "primaryColor",
            "secondaryColor",
            "allegianceLore",
            "skillsAssigned",
          ],
        },
      },
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new Error("No response generated by the AI model.");
    }

    const data = JSON.parse(textOutput.trim());
    return res.json(data);
  } catch (error: any) {
    console.error("Backend Heraldry Error:", error);
    return res.status(500).json({
      error: "AI generation system is locked. Generation failed or API key is missing.",
      details: error.message,
    });
  }
});

// Vite middleware for development
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
          res.setHeader("Content-Type", "application/javascript; charset=UTF-8");
        } else if (filePath.endsWith(".css")) {
          res.setHeader("Content-Type", "text/css; charset=UTF-8");
        } else if (filePath.endsWith(".wasm")) {
          res.setHeader("Content-Type", "application/wasm");
        }
      }
    }));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

bootstrap();

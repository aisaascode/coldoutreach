import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import admin from 'firebase-admin';
import fs from 'fs';

// Initialize Firebase Admin if available
const serviceAccountPath = path.join(process.cwd(), 'firebase-applet-config.json');
if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    }
  } catch (e) {
    console.warn("Failed to initialize Firebase Admin:", e);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/generate-emails", async (req, res) => {
    try {
      const { formData, count = 3 } = req.body;
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini API key not configured on server." });
      }

      const ai = new GoogleGenAI({ apiKey });

      const prompt = `
You are an expert SDR, highly skilled in writing B2B cold emails tailored to 2026 best practices.
I need you to generate ${count} variants of a cold email based on the following prospect and sender details.

SENDER DETAILS:
Name: ${formData.senderName}
Company: ${formData.senderCompany}
Role: ${formData.senderRole}
Value Proposition/Offer: ${formData.valueProp}

PROSPECT DETAILS:
Name: ${formData.prospectName}
Title: ${formData.prospectTitle}
Company: ${formData.prospectCompany}
Industry: ${formData.prospectIndustry}
Company Size: ${formData.prospectSize}
Key Signal / Trigger: ${formData.keySignal}
Recent News / LinkedIn Snippet: ${formData.recentNews}
Pain Point: ${formData.painPoint}

GOAL OF EMAIL: ${formData.goal}
TONE: ${formData.tone.join(', ')}

2026 BEST PRACTICES TO STRICTLY FOLLOW:
1. Short & scannable: Keep it between 60 - 120 words.
2. Value-first, problem-focused: Don't blab about your company, focus on their pain.
3. Single clear CTA (Call to action): Low friction. Ensure it aligns with the GOAL OF EMAIL.
4. Lead with relevance: Reference the Key Signal / Trigger / Recent News naturally in the first sentence. Do NOT use fake pleasantries like "I hope this finds you well".
5. Sound human, not a robot. Avoid spammy buzzwords. 
6. Do NOT use emojis unless "Casual & Friendly" is selected in tone.

OUTPUT FORMAT:
Provide the output strictly as a JSON object with a single "variants" array.
Each item in the array must be an object with the following properties:
- "subject": The subject line of the email
- "body": The full body of the email (use \n for line breaks, keep greetings and sign-offs realistic).
- "score": A number out of 10 representing how well personalized it is.
- "insight": A short 1-sentence insight explaining why this exact angle works.
`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });
      
      let responseText = response.text;
      if (!responseText) {
        throw new Error("No response from AI");
      }

      const result = JSON.parse(responseText);
      
      res.json(result);
    } catch (e: any) {
      console.error("Generate error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

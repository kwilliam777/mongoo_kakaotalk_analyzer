
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { stats } = await req.json();

        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json(
                { error: "GEMINI_API_KEY is not set in .env.local" },
                { status: 500 }
            );
        }

        const apiKey = (process.env.GEMINI_API_KEY || "").trim();
        console.log("Using API Key (Length):", apiKey.length, "First 4 chars:", apiKey.substring(0, 4));

        const genAI = new GoogleGenerativeAI(apiKey);
        // User has access to advanced models. Using gemini-2.0-flash.
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        // Sanitize data: sending names and counts is generally safe, avoid sending raw messages for privacy unless consented.
        // The stats object contains: name, messageCount, activeHours, characteristics.
        const prompt = `
      Analyze the following KakaoTalk chat statistics for a group of friends and generate a fun, witty, and personalized personality description for each member.
      
      Data:
      ${JSON.stringify(stats, null, 2)}
      
      Requirements:
      1. Returns a JSON object where keys are member names and values are their "AI Personality Description".
      2. Be humorous and insightful. Use emojis.
      3. For "activeHours", 0 is midnight, 12 is noon.
      4. Language: Korean (since the names/context are Korean).
      
      Example output format:
      {
        "MemberName": "Description..."
      }
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();

        // Cleanup code blocks if Gemini returns markdown
        text = text.replace(/```json/g, "").replace(/```/g, "").trim();

        return NextResponse.json({ result: JSON.parse(text) });
    } catch (error: any) {
        console.error("Gemini API Error:", error);
        return NextResponse.json(
            { error: `AI Error: ${error.message || JSON.stringify(error)}` },
            { status: 500 }
        );
    }
}

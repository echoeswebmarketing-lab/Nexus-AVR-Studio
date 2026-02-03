import { GoogleGenAI, Type } from "@google/genai";
import { ParticleConfig } from "../types";

const createClient = () => {
    if (!process.env.API_KEY) return null;
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateVisualPreset = async (prompt: string): Promise<ParticleConfig | null> => {
  const client = createClient();
  if (!client) {
    console.warn("No API Key found for Gemini Service");
    return null;
  }

  try {
    const response = await client.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a JSON configuration for a WebGL particle system based on this mood/music description: "${prompt}".
      
      Color Theory:
      - Angry/Aggressive -> Reds/Oranges/Blacks, Fast speed.
      - Calm/Ambient -> Blues/Teals/Whites, Slow speed.
      - Tech/Cyber -> Neon Greens/Magentas.
      
      Return ONLY the JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            count: { type: Type.NUMBER, description: "Number of particles (1000-10000)" },
            baseColor: { type: Type.STRING, description: "Hex color 1" },
            secondaryColor: { type: Type.STRING, description: "Hex color 2" },
            size: { type: Type.NUMBER, description: "Particle size (0.5 to 5.0)" },
            speed: { type: Type.NUMBER, description: "Movement speed multiplier (0.1 to 3.0)" },
            spread: { type: Type.NUMBER, description: "Spread radius (1.0 to 10.0)" }
          },
          required: ["count", "baseColor", "secondaryColor", "size", "speed", "spread"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as ParticleConfig;

  } catch (error) {
    console.error("Gemini Preset Generation Failed:", error);
    return null;
  }
};

import { GoogleGenAI, Type } from "@google/genai";
import { PatternConfig } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generatePatternFromPrompt = async (userPrompt: string): Promise<PatternConfig> => {
  const modelId = "gemini-2.5-flash"; // Good for fast, structured JSON responses

  const response = await ai.models.generateContent({
    model: modelId,
    contents: userPrompt,
    config: {
      systemInstruction: `You are a Visual Effects Director for a magical fantasy movie. 
      Your job is to translate natural language descriptions of magic spells into technical configuration parameters for a particle system.
      
      The particle types mean:
      - 'spark': Small, chaotic points of light (good for fire/electricity).
      - 'rune': Geometric lines or symbols (good for magic circles).
      - 'orb': Soft, round glowing circles (good for water/healing).
      - 'shard': Sharp, angular triangles (good for ice/earth).
      
      Default to 'rune' if unspecified.
      Colors should be an array of valid hex codes.
      decaySpeed: 0.01 (slow fade) to 0.1 (fast fade).
      rotationSpeed: 0.01 (slow) to 0.2 (fast).
      emissionRate: 1 (sparse) to 10 (dense).
      glowIntensity: 10 (dim) to 50 (bright).
      `,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "A creative name for the spell" },
          colors: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Array of hex color strings (e.g. ['#ff0000', '#ffa500'])"
          },
          particleType: { 
            type: Type.STRING, 
            enum: ['spark', 'rune', 'orb', 'shard'] 
          },
          decaySpeed: { type: Type.NUMBER },
          rotationSpeed: { type: Type.NUMBER },
          emissionRate: { type: Type.NUMBER },
          glowIntensity: { type: Type.NUMBER },
        },
        required: ["name", "colors", "particleType", "decaySpeed", "rotationSpeed", "emissionRate", "glowIntensity"],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response from Gemini");
  }

  return JSON.parse(text) as PatternConfig;
};

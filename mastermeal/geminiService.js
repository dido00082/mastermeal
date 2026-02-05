
import { GoogleGenAI, Type } from "@google/genai";
import { DayOfWeek, MealType } from "./types.js";

// Helper per ottenere l'API KEY sia in locale che in prod
const getApiKey = () => {
  try {
    return process.env.API_KEY;
  } catch (e) {
    return ""; // Verrà iniettata da Cloudflare o dall'ambiente
  }
};

export async function autoGeneratePlan(recipes) {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  if (recipes.length < 3) throw new Error("Aggiungi almeno 3 ricette.");

  const recipesSummary = recipes.map(r => ({ id: r.id, name: r.name }));
  const prompt = `DATABASE: ${JSON.stringify(recipesSummary)}. Crea un piano pasti settimanale JSON bilanciato.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            day: { type: Type.STRING, enum: Object.values(DayOfWeek) },
            type: { type: Type.STRING, enum: Object.values(MealType) },
            recipeIds: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["day", "type", "recipeIds"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
}

export async function generateShoppingList(recipes, plan, household) {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const activePlan = plan.filter(p => p.recipeIds.length > 0);
  if (activePlan.length === 0) return [];

  const prompt = `Famiglia: ${household.length} persone. Pasti: ${JSON.stringify(activePlan)}. Crea lista spesa JSON categorizzata.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            quantity: { type: Type.STRING },
            category: { type: Type.STRING }
          },
          required: ["name", "quantity", "category"]
        }
      }
    }
  });

  const data = JSON.parse(response.text || "[]");
  return data.map((item, i) => ({ ...item, id: Date.now() + i, checked: false }));
}

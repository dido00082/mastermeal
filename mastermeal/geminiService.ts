
import { GoogleGenAI, Type } from "@google/genai";
import { Recipe, HouseholdMember, MealSlot, ShoppingItem, DayOfWeek, MealType } from "./types";

// L'API KEY viene gestita dall'ambiente di esecuzione
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function autoGeneratePlan(recipes: Recipe[]): Promise<MealSlot[]> {
  if (recipes.length < 3) throw new Error("Aggiungi almeno 3 ricette nel Ricettario.");

  const recipesSummary = recipes.map(r => ({ id: r.id, name: r.name }));
  const prompt = `Database ricette: ${JSON.stringify(recipesSummary)}. Crea un piano settimanale (Lunedì-Domenica) per Colazione, Pranzo e Cena. Usa solo gli ID forniti.`;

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

export async function generateShoppingList(recipes: Recipe[], plan: MealSlot[], household: HouseholdMember[]): Promise<ShoppingItem[]> {
  const activePlan = plan.filter(p => p.recipeIds.length > 0);
  if (activePlan.length === 0) return [];

  const householdInfo = household.map(h => `${h.age} anni`).join(", ");
  const mealData = activePlan.map(p => ({
    day: p.day,
    meal: p.type,
    dishes: p.recipeIds.map(id => recipes.find(r => r.id === id)?.name)
  }));

  const prompt = `Famiglia: ${householdInfo}. Pasti: ${JSON.stringify(mealData)}. Crea lista spesa categorizzata e somma quantità.`;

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
  return data.map((item: any, i: number) => ({ ...item, id: `item-${i}-${Date.now()}`, checked: false }));
}

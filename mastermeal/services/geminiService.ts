
import { GoogleGenAI, Type } from "@google/genai";
import { Recipe, HouseholdMember, MealSlot, ShoppingItem, DayOfWeek, MealType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Genera una proposta di piano settimanale basata sulle ricette dell'utente.
 */
export async function autoGeneratePlan(
  recipes: Recipe[],
  currentPlan: MealSlot[]
): Promise<MealSlot[]> {
  if (recipes.length < 3) {
    throw new Error("Aggiungi almeno 3-5 ricette diverse per permettere all'AI di creare un piano sensato.");
  }

  const recipesSummary = recipes.map(r => ({ id: r.id, name: r.name }));
  
  const prompt = `
    Agisci come un assistente personale per la pianificazione dei pasti.
    Ho queste ricette nel mio database: ${JSON.stringify(recipesSummary)}.
    
    Crea un piano alimentare per una settimana intera (da Lunedì a Domenica) includendo Colazione, Pranzo e Cena.
    Regole:
    1. Usa SOLO gli ID delle ricette fornite sopra.
    2. Cerca di variare i piatti durante la settimana.
    3. Restituisci un array di oggetti MealSlot.
    4. Non lasciare slot vuoti se possibile.
  `;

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
            recipeIds: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["day", "type", "recipeIds"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Errore parsing piano automatico:", e);
    return currentPlan;
  }
}

/**
 * Genera la lista della spesa aggregata.
 */
export async function generateShoppingList(
  recipes: Recipe[],
  plan: MealSlot[],
  household: HouseholdMember[]
): Promise<ShoppingItem[]> {
  const activePlan = plan.filter(p => p.recipeIds.length > 0);
  if (activePlan.length === 0) return [];

  const mealDetails = activePlan.map(p => {
    const slotRecipes = p.recipeIds.map(id => recipes.find(r => r.id === id)).filter(Boolean);
    return {
      day: p.day,
      meal: p.type,
      dishes: slotRecipes.map(r => ({
        name: r?.name,
        ingredients: r?.ingredients
      }))
    };
  });

  const householdDescription = household.map(h => `${h.age} anni`).join(", ");

  const prompt = `
    Agisci come un esperto nutrizionista e assistente per la spesa.
    Pianificazione per: ${householdDescription}.
    Pasti: ${JSON.stringify(mealDetails)}

    Genera una lista della spesa aggregata.
    - Somma le quantità degli ingredienti comuni.
    - Dividi in categorie (Ortofrutta, Carne e Pesce, Latticini, Dispensa, Surgelati, Igiene e Casa).
    - Adatta le quantità al numero di persone (bambini mangiano meno degli adulti).
    - Sii specifico nelle unità di misura.
  `;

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

  try {
    const data = JSON.parse(response.text || "[]");
    return data.map((item: any, index: number) => ({
      ...item,
      id: `item-${index}-${Date.now()}`,
      checked: false
    }));
  } catch (e) {
    console.error("Errore parsing lista spesa:", e);
    return [];
  }
}

export async function getDietaryFeedback(
  recipes: Recipe[],
  plan: MealSlot[],
  household: HouseholdMember[]
): Promise<string> {
  const activePlan = plan.filter(p => p.recipeIds.length > 0);
  if (activePlan.length < 5) return "Pianifica qualche pasto in più per ricevere consigli personalizzati.";

  const mealSummaries = activePlan.map(p => {
    const names = p.recipeIds.map(id => recipes.find(r => r.id === id)?.name).filter(Boolean).join(" + ");
    return `${p.day} (${p.type}): ${names}`;
  }).join(", ");

  const prompt = `
    Analizza questo menu: ${mealSummaries}.
    Fornisci 3 brevi consigli nutrizionali per questa famiglia (${household.length} persone). Sii motivazionale e conciso.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt
  });

  return response.text || "";
}


export enum MealType {
  BREAKFAST = 'Colazione',
  LUNCH = 'Pranzo',
  DINNER = 'Cena'
}

export enum DayOfWeek {
  MONDAY = 'Lunedì',
  TUESDAY = 'Martedì',
  WEDNESDAY = 'Mercoledì',
  THURSDAY = 'Giovedì',
  FRIDAY = 'Venerdì',
  SATURDAY = 'Sabato',
  SUNDAY = 'Domenica'
}

export type AppIconType = 
  | 'classic' | 'chef' | 'healthy' | 'shopping' | 'pizza' 
  | 'bio' | 'pasta' | 'meat' | 'sushi' | 'dessert' 
  | 'coffee' | 'green' | 'cutlery';

export interface AppIcon {
  id: AppIconType;
  emoji: string;
  label: string;
  color: string;
  accent: string; // Classe tailwind per gli accenti di testo
  url: string;
}

export interface HouseholdMember {
  id: string;
  age: number;
}

export interface Recipe {
  id: string;
  name: string;
  ingredients: string; 
}

export interface MealSlot {
  day: DayOfWeek;
  type: MealType;
  recipeIds: string[]; 
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
  isManual?: boolean;
}

export interface AppState {
  household: HouseholdMember[];
  recipes: Recipe[];
  plan: MealSlot[];
  shoppingList: ShoppingItem[];
  selectedIcon: AppIconType;
}

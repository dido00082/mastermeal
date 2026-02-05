
export const MealType = {
  BREAKFAST: 'Colazione',
  LUNCH: 'Pranzo',
  DINNER: 'Cena'
};

export const DayOfWeek = {
  MONDAY: 'Lunedì',
  TUESDAY: 'Martedì',
  WEDNESDAY: 'Mercoledì',
  THURSDAY: 'Giovedì',
  FRIDAY: 'Venerdì',
  SATURDAY: 'Sabato',
  SUNDAY: 'Domenica'
};

export const INITIAL_PLAN = Object.values(DayOfWeek).flatMap(day => 
  Object.values(MealType).map(type => ({ day, type, recipeIds: [] }))
);

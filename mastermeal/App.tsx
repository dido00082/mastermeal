
import React, { useState, useEffect, useMemo } from 'react';
import { 
  DayOfWeek, 
  MealType, 
  Recipe, 
  HouseholdMember, 
  MealSlot, 
  ShoppingItem,
  AppIconType,
  AppIcon
} from './types';
import { generateShoppingList, autoGeneratePlan } from './geminiService';

const STORAGE_KEYS = {
  HOUSEHOLD: 'mm_h_v10',
  RECIPES: 'mm_r_v10',
  PLAN: 'mm_p_v10',
  SHOPPING: 'mm_s_v10'
};

const INITIAL_PLAN: MealSlot[] = Object.values(DayOfWeek).flatMap(day => 
  Object.values(MealType).map(type => ({ day, type, recipeIds: [] }))
);

const App: React.FC = () => {
  const [view, setView] = useState<'planner' | 'recipes' | 'setup' | 'shopping'>('planner');
  const [recipes, setRecipes] = useState<Recipe[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || '[]'));
  const [plan, setPlan] = useState<MealSlot[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.PLAN) || JSON.stringify(INITIAL_PLAN)));
  const [household, setHousehold] = useState<HouseholdMember[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.HOUSEHOLD) || '[{"id":"1","age":30}]'));
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>(() => JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOPPING) || '[]'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECIPES, JSON.stringify(recipes));
    localStorage.setItem(STORAGE_KEYS.PLAN, JSON.stringify(plan));
    localStorage.setItem(STORAGE_KEYS.HOUSEHOLD, JSON.stringify(household));
    localStorage.setItem(STORAGE_KEYS.SHOPPING, JSON.stringify(shoppingList));
  }, [recipes, plan, household, shoppingList]);

  const handleAutoPlan = async () => {
    setLoading(true);
    try {
      const newPlan = await autoGeneratePlan(recipes);
      setPlan(newPlan);
    } catch (e: any) { alert(e.message); }
    setLoading(false);
  };

  const handleGenerateShopping = async () => {
    setLoading(true);
    try {
      const list = await generateShoppingList(recipes, plan, household);
      setShoppingList(list);
      setView('shopping');
    } catch (e) { alert("Errore AI"); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white pb-20">
      <header className="p-4 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-[#020617]/80 backdrop-blur-md z-40">
        <h1 className="text-xl font-black tracking-tighter">MASTERMEAL</h1>
        {loading && <div className="text-xs text-indigo-400 animate-pulse font-bold">AI IN CORSO...</div>}
      </header>

      <main className="p-4 max-w-2xl mx-auto">
        {view === 'planner' && (
          <div className="space-y-6">
            <div className="flex gap-2">
              <button onClick={handleAutoPlan} className="flex-1 bg-slate-800 p-4 rounded-2xl font-bold text-indigo-400 border border-indigo-500/30">Menu Automatico</button>
              <button onClick={handleGenerateShopping} className="flex-1 bg-indigo-600 p-4 rounded-2xl font-bold shadow-lg shadow-indigo-500/20">Crea Spesa</button>
            </div>
            {Object.values(DayOfWeek).map(day => (
              <div key={day} className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
                <h3 className="text-xs font-black text-slate-500 uppercase mb-3">{day}</h3>
                <div className="space-y-4">
                  {Object.values(MealType).map(type => {
                    const slot = plan.find(p => p.day === day && p.type === type);
                    return (
                      <div key={type} className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-indigo-400/60">{type}</span>
                        <div className="flex flex-wrap gap-1">
                          {slot?.recipeIds.map(rid => (
                            <div key={rid} className="bg-indigo-500/20 text-indigo-200 px-2 py-1 rounded-lg text-xs font-medium border border-indigo-500/30">
                              {recipes.find(r => r.id === rid)?.name}
                            </div>
                          ))}
                        </div>
                        <select 
                          className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs mt-1"
                          onChange={(e) => {
                            const rid = e.target.value;
                            if (!rid) return;
                            setPlan(prev => prev.map(p => (p.day === day && p.type === type) ? { ...p, recipeIds: [...new Set([...p.recipeIds, rid])] } : p));
                          }}
                          value=""
                        >
                          <option value="">+ Aggiungi piatto</option>
                          {recipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {view === 'recipes' && (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <h3 className="font-bold mb-3">Nuova Ricetta</h3>
              <input 
                id="recipeName"
                placeholder="Nome piatto (es. Pasta al forno)" 
                className="w-full bg-slate-950 border border-slate-800 p-3 rounded-xl mb-2"
              />
              <button 
                onClick={() => {
                  const input = document.getElementById('recipeName') as HTMLInputElement;
                  if (!input.value) return;
                  setRecipes([{ id: Math.random().toString(), name: input.value, ingredients: '' }, ...recipes]);
                  input.value = '';
                }}
                className="w-full bg-indigo-600 p-3 rounded-xl font-bold"
              >
                Aggiungi al Ricettario
              </button>
            </div>
            <div className="grid gap-2">
              {recipes.map(r => (
                <div key={r.id} className="bg-slate-900/40 p-4 rounded-2xl border border-slate-800 flex justify-between items-center">
                  <span className="font-bold">{r.name}</span>
                  <button onClick={() => setRecipes(recipes.filter(x => x.id !== r.id))} className="text-red-400 text-xs font-bold uppercase">Elimina</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'shopping' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-black">Lista Spesa</h2>
            <div className="bg-slate-900 rounded-3xl overflow-hidden border border-slate-800">
              {shoppingList.map(item => (
                <div 
                  key={item.id} 
                  onClick={() => setShoppingList(shoppingList.map(i => i.id === item.id ? {...i, checked: !i.checked} : i))}
                  className={`p-4 border-b border-slate-800 flex items-center gap-3 transition-opacity ${item.checked ? 'opacity-30' : ''}`}
                >
                  <div className={`w-5 h-5 rounded border-2 ${item.checked ? 'bg-indigo-500 border-indigo-500' : 'border-slate-700'}`} />
                  <span className={`flex-1 font-bold ${item.checked ? 'line-through' : ''}`}>{item.name}</span>
                  <span className="text-xs text-slate-500">{item.quantity}</span>
                </div>
              ))}
              {shoppingList.length === 0 && <div className="p-10 text-center text-slate-500 font-bold">Nessun ingrediente trovato. Genera la spesa dall'agenda!</div>}
            </div>
          </div>
        )}

        {view === 'setup' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-black">Membri Famiglia</h2>
            {household.map((m, i) => (
              <div key={m.id} className="bg-slate-900 p-4 rounded-2xl flex items-center gap-4">
                <span className="font-bold">Membro {i+1}</span>
                <input 
                  type="number" 
                  value={m.age} 
                  onChange={e => setHousehold(household.map(h => h.id === m.id ? {...h, age: parseInt(e.target.value)} : h))}
                  className="bg-slate-950 border border-slate-800 p-2 rounded-xl w-20 text-center font-black"
                />
              </div>
            ))}
            <button onClick={() => setHousehold([...household, {id: Math.random().toString(), age: 30}])} className="w-full border-2 border-dashed border-slate-800 p-4 rounded-2xl text-slate-500 font-bold">+ Aggiungi Persona</button>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 h-20 bg-slate-950/80 backdrop-blur-xl border-t border-slate-800 flex justify-around items-center px-6 z-50">
        <NavBtn icon="🗓️" active={view === 'planner'} onClick={() => setView('planner')} label="Agenda" />
        <NavBtn icon="📚" active={view === 'recipes'} onClick={() => setView('recipes')} label="Ricette" />
        <NavBtn icon="🛒" active={view === 'shopping'} onClick={() => setView('shopping')} label="Spesa" />
        <NavBtn icon="👤" active={view === 'setup'} onClick={() => setView('setup')} label="Famiglia" />
      </nav>
    </div>
  );
};

const NavBtn = ({icon, active, onClick, label}: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all ${active ? 'scale-110' : 'opacity-40'}`}>
    <span className="text-xl">{icon}</span>
    <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
  </button>
);

export default App;

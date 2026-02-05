
import React, { useState, useEffect } from 'react';
import { DayOfWeek, MealType, INITIAL_PLAN } from './types.js';
import { generateShoppingList, autoGeneratePlan } from './geminiService.js';

const App = () => {
  const [view, setView] = useState('planner');
  const [recipes, setRecipes] = useState(() => JSON.parse(localStorage.getItem('mm_recipes') || '[]'));
  const [plan, setPlan] = useState(() => JSON.parse(localStorage.getItem('mm_plan') || JSON.stringify(INITIAL_PLAN)));
  const [household, setHousehold] = useState(() => JSON.parse(localStorage.getItem('mm_house') || '[{"id":"1","age":30}]'));
  const [shoppingList, setShoppingList] = useState(() => JSON.parse(localStorage.getItem('mm_shop') || '[]'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem('mm_recipes', JSON.stringify(recipes));
    localStorage.setItem('mm_plan', JSON.stringify(plan));
    localStorage.setItem('mm_house', JSON.stringify(household));
    localStorage.setItem('mm_shop', JSON.stringify(shoppingList));
  }, [recipes, plan, household, shoppingList]);

  const handleAutoPlan = async () => {
    setLoading(true);
    try {
      const newPlan = await autoGeneratePlan(recipes);
      setPlan(newPlan);
    } catch (e) { alert(e.message); }
    setLoading(false);
  };

  const handleGenerateShopping = async () => {
    setLoading(true);
    try {
      const list = await generateShoppingList(recipes, plan, household);
      setShoppingList(list);
      setView('shopping');
    } catch (e) { alert("Assicurati di avere l'API Key configurata."); }
    setLoading(false);
  };

  const addRecipe = () => {
    const name = prompt("Nome del piatto:");
    if (name) setRecipes([{ id: Math.random().toString(36).substr(2, 9), name }, ...recipes]);
  };

  return React.createElement('div', { className: 'min-h-screen bg-[#020617] text-slate-100 flex flex-col' },
    // Header
    React.createElement('header', { className: 'p-4 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-[#020617]/95 backdrop-blur-md z-50' },
      React.createElement('h1', { className: 'text-lg font-black tracking-tighter' }, '🍴 MASTERMEAL'),
      loading && React.createElement('div', { className: 'text-[10px] text-indigo-400 font-bold animate-pulse uppercase' }, 'AI in azione...')
    ),

    // Content
    React.createElement('main', { className: 'flex-1 p-4 max-w-xl mx-auto w-full pb-32' },
      view === 'planner' && React.createElement('div', { className: 'space-y-6' },
        React.createElement('div', { className: 'grid grid-cols-2 gap-3' },
          React.createElement('button', { onClick: handleAutoPlan, className: 'bg-slate-800 p-4 rounded-3xl font-bold text-indigo-400 border border-indigo-500/20 active:scale-95' }, 'AI Auto-Menu'),
          React.createElement('button', { onClick: handleGenerateShopping, className: 'bg-indigo-600 p-4 rounded-3xl font-bold shadow-lg shadow-indigo-500/30 active:scale-95' }, 'Crea Spesa')
        ),
        Object.values(DayOfWeek).map(day => 
          React.createElement('div', { key: day, className: 'bg-slate-900/40 p-5 rounded-[2.5rem] border border-slate-800/60' },
            React.createElement('h3', { className: 'text-[10px] font-black text-slate-500 uppercase mb-4 tracking-widest' }, day),
            React.createElement('div', { className: 'space-y-4' },
              Object.values(MealType).map(type => {
                const slot = plan.find(p => p.day === day && p.type === type);
                return React.createElement('div', { key: type },
                  React.createElement('div', { className: 'text-[9px] text-indigo-400 font-bold mb-1 uppercase' }, type),
                  React.createElement('div', { className: 'flex flex-wrap gap-1 mb-2' },
                    slot?.recipeIds.map(rid => 
                      React.createElement('div', { key: rid, className: 'bg-indigo-500/10 text-indigo-200 px-2 py-1 rounded-lg text-xs font-medium border border-indigo-500/20' },
                        recipes.find(r => r.id === rid)?.name
                      )
                    )
                  ),
                  React.createElement('select', { 
                    className: 'w-full bg-slate-950 border border-slate-800 p-3 rounded-2xl text-xs outline-none focus:border-indigo-500/50',
                    onChange: (e) => {
                      const rid = e.target.value;
                      if (!rid) return;
                      setPlan(prev => prev.map(p => (p.day === day && p.type === type) ? { ...p, recipeIds: [...new Set([...p.recipeIds, rid])] } : p));
                    },
                    value: ''
                  },
                    React.createElement('option', { value: '' }, '+ Aggiungi piatto'),
                    recipes.map(r => React.createElement('option', { key: r.id, value: r.id }, r.name))
                  )
                );
              })
            )
          )
        )
      ),

      view === 'recipes' && React.createElement('div', { className: 'space-y-4' },
        React.createElement('button', { onClick: addRecipe, className: 'w-full bg-indigo-600 p-5 rounded-[2rem] font-black shadow-xl' }, '+ NUOVA RICETTA'),
        recipes.map(r => 
          React.createElement('div', { key: r.id, className: 'bg-slate-900/60 p-5 rounded-[2rem] border border-slate-800 flex justify-between items-center' },
            React.createElement('span', { className: 'font-bold' }, r.name),
            React.createElement('button', { onClick: () => setRecipes(recipes.filter(x => x.id !== r.id)), className: 'text-red-400 text-[10px] font-black uppercase tracking-tighter' }, 'Elimina')
          )
        )
      ),

      view === 'shopping' && React.createElement('div', { className: 'space-y-4' },
        React.createElement('h2', { className: 'text-3xl font-black mb-6' }, 'La Tua Spesa'),
        React.createElement('div', { className: 'bg-slate-900/60 rounded-[2.5rem] border border-slate-800 overflow-hidden' },
          shoppingList.map(item => 
            React.createElement('div', { 
              key: item.id, 
              onClick: () => setShoppingList(shoppingList.map(i => i.id === item.id ? {...i, checked: !i.checked} : i)),
              className: `p-5 border-b border-slate-800/50 flex items-center gap-4 transition-all ${item.checked ? 'opacity-25' : ''}`
            },
              React.createElement('div', { className: `w-6 h-6 rounded-lg border-2 ${item.checked ? 'bg-indigo-500 border-indigo-500' : 'border-slate-700'}` }),
              React.createElement('div', { className: 'flex-1' },
                React.createElement('div', { className: `font-bold ${item.checked ? 'line-through' : ''}` }, item.name),
                React.createElement('div', { className: 'text-[9px] text-slate-500 font-bold uppercase' }, item.category)
              ),
              React.createElement('span', { className: 'text-xs font-black text-indigo-400' }, item.quantity)
            )
          ),
          shoppingList.length === 0 && React.createElement('div', { className: 'p-20 text-center opacity-30 font-bold' }, 'Agenda vuota.')
        )
      ),

      view === 'setup' && React.createElement('div', { className: 'space-y-4' },
        React.createElement('h2', { className: 'text-3xl font-black mb-6' }, 'Famiglia'),
        household.map((m, i) => 
          React.createElement('div', { key: m.id, className: 'bg-slate-900/60 p-5 rounded-[2rem] border border-slate-800 flex justify-between items-center' },
            React.createElement('span', { className: 'font-bold' }, `Persona ${i+1}`),
            React.createElement('input', { 
              type: 'number', 
              value: m.age, 
              onChange: e => setHousehold(household.map(h => h.id === m.id ? {...h, age: parseInt(e.target.value)} : h)),
              className: 'bg-slate-950 border border-slate-800 p-2 rounded-xl w-16 text-center font-black text-indigo-400'
            })
          )
        ),
        React.createElement('button', { 
          onClick: () => setHousehold([...household, {id: Math.random().toString(), age: 30}]),
          className: 'w-full mt-4 border-2 border-dashed border-slate-800 p-4 rounded-[2rem] text-slate-500 font-bold' 
        }, '+ Aggiungi Persona')
      )
    ),

    // Footer Nav
    React.createElement('nav', { className: 'fixed bottom-0 inset-x-0 h-24 bg-[#020617]/90 backdrop-blur-xl border-t border-slate-800 flex justify-around items-center px-4 z-50 safe-bottom pb-4' },
      React.createElement(NavBtn, { icon: '🗓️', active: view === 'planner', onClick: () => setView('planner'), label: 'Agenda' }),
      React.createElement(NavBtn, { icon: '📚', active: view === 'recipes', onClick: () => setView('recipes'), label: 'Ricette' }),
      React.createElement(NavBtn, { icon: '🛒', active: view === 'shopping', onClick: () => setView('shopping'), label: 'Spesa' }),
      React.createElement(NavBtn, { icon: '👤', active: view === 'setup', onClick: () => setView('setup'), label: 'Profilo' })
    )
  );
};

const NavBtn = ({icon, active, onClick, label}) => 
  React.createElement('button', { onClick, className: `flex flex-col items-center gap-1 transition-all ${active ? 'scale-110' : 'opacity-30 grayscale'}` },
    React.createElement('span', { className: 'text-xl' }, icon),
    React.createElement('span', { className: 'text-[9px] font-black uppercase tracking-tighter' }, label)
  );

export default App;

Zobacz poniżej mam taki PoC UI wygenerowany - chciałbym nasz obecny ui rerevampować nieco. Przede wszystkim chodzi o layout menu. 

Każdy menu item na desktopie też powinien mieć ikonę. Chcę główne strony: domowa (tak jak jest, na razie placeholder), Planer (Kalendarz), Lista zakupów (Koszyk), i tyle - kiedyś dojdzie spiżarnia. I do tego ten Katalog - też z ikonką. Fajnie że jest tak z boku wydzielony Może tam być własnie dropdown menu i w nim Przepisy, Produkty, Kategorie produktów i później dojdą inne rzeczy. Każda z nich też powinna mieć ikonkę. W wersji mobilnej to będą bottom tabs tak jak teraz. I ten katalog będzie po prostu kolejnym tabem ale tu nie będzie otwierać dropdowna tylko po prostu taką podstronę tak jak w mobilnej wersji tego sample poniżej. I tam takie duże tiles dla każdego admin itema (katalogu) które po kliknięciu po prostu przenoszą dalej. 


Z małych dodatkowych rzeczy - dorzućmy te ikonki też do headerów stron które mamy (ale tylko w wersji nie mobile) 

No i moc mi się podoba ten brand napis - poprawmy to co jest teraz - teraz mamy emoji + napis Food Assistant a powinniśmy mieć tam ikonkę aplikacji (obecnie to jest ikonka reacta, nie szkodzi podmienie), i stylizowane FoodAssistant pisane razem ale słowo Assistant wpisane w kolorze zgodnym z motywem.

```tsx
import React, { useState } from 'react';
import { 
  CalendarDays, 
  ShoppingCart, 
  ChefHat, 
  Package, 
  Library, 
  ChevronDown,
  X,
  Plus,
  Search,
  MoreHorizontal,
  CheckCircle2,
  Circle,
  GripVertical,
  Clock,
  Flame,
  Utensils,
  Filter,
  Tag,
  MapPin,
  Store,
  Home,
  ArrowRightLeft
} from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState('planer');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // --- MOCK DATA ---
  
  // Dane do planera
  const days = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
  const mealSlots = ['Śniadanie', 'Obiad', 'Kolacja'];
  
  const plannerData = {
    'Poniedziałek': { 'Śniadanie': 'Owsianka królewska', 'Obiad': 'Kurczak Tikka Masala' },
    'Wtorek': { 'Obiad': 'Spaghetti Carbonara', 'Kolacja': 'Sałatka Grecka' },
    'Środa': { 'Śniadanie': 'Jajecznica na maśle', 'Obiad': 'Resztki z wtorku', 'Kolacja': 'Tosty z awokado' },
    'Piątek': { 'Obiad': 'Pizza domowa' }
  };

  // Dane do Listy Zakupów
  const shoppingList = [
    { category: 'Warzywa i Owoce', items: [
      { id: 1, name: 'Pomidory', amount: '5 szt', checked: false },
      { id: 2, name: 'Banany', amount: '1 kiść', checked: true },
      { id: 3, name: 'Szpinak świeży', amount: '200g', checked: false },
    ]},
    { category: 'Nabiał i Jaja', items: [
      { id: 4, name: 'Mleko 3.2%', amount: '2L', checked: false },
      { id: 5, name: 'Jaja "L"', amount: '10 szt', checked: false },
      { id: 6, name: 'Ser Cheddar', amount: '1 op.', checked: true },
    ]},
    { category: 'Mięso', items: [
      { id: 7, name: 'Pierś z kurczaka', amount: '500g', checked: false },
    ]}
  ];

  // Dane do Przepisów
  const recipes = [
    { id: 1, title: 'Kurczak Tikka Masala', time: '45min', kcal: 650, tags: ['Obiad', 'Mięso'], color: 'bg-orange-500' },
    { id: 2, title: 'Owsianka z borówkami', time: '10min', kcal: 320, tags: ['Śniadanie', 'Wege'], color: 'bg-amber-400' },
    { id: 3, title: 'Sałatka z tuńczykiem', time: '15min', kcal: 400, tags: ['Kolacja', 'Fit'], color: 'bg-emerald-500' },
    { id: 4, title: 'Spaghetti Carbonara', time: '30min', kcal: 800, tags: ['Obiad', 'Włoskie'], color: 'bg-yellow-500' },
    { id: 5, title: 'Krem z pomidorów', time: '40min', kcal: 250, tags: ['Obiad', 'Wege'], color: 'bg-red-500' },
    { id: 6, title: 'Burger wołowy', time: '25min', kcal: 900, tags: ['Obiad', 'Cheat'], color: 'bg-amber-700' },
  ];

  // Dane do Spiżarni
  const pantryItems = [
    { name: 'Makaron Penne', qty: '2 kg', status: 80, color: 'bg-green-500' },
    { name: 'Ryż Basmati', qty: '400 g', status: 20, color: 'bg-red-500' },
    { name: 'Oliwa z oliwek', qty: '0.5 L', status: 50, color: 'bg-yellow-500' },
    { name: 'Mąka pszenna', qty: '1 kg', status: 90, color: 'bg-green-500' },
    { name: 'Kawa ziarnista', qty: '200 g', status: 15, color: 'bg-red-500' },
  ];

  // Dane do Katalogu: Produkty
  const productsCatalog = [
    { id: 1, name: 'Awokado Hass', cat: 'Warzywa i Owoce', kcal: 160, macro: 'B:2 T:15 W:9', unit: 'szt.' },
    { id: 2, name: 'Kurczak (pierś)', cat: 'Mięso', kcal: 165, macro: 'B:31 T:3.6 W:0', unit: 'kg' },
    { id: 3, name: 'Makaron Pełne Ziarno', cat: 'Produkty suche', kcal: 350, macro: 'B:12 T:2 W:65', unit: 'kg' },
    { id: 4, name: 'Oliwa z oliwek', cat: 'Tłuszcze', kcal: 884, macro: 'B:0 T:100 W:0', unit: 'L' },
    { id: 5, name: 'Pomidory Malinowe', cat: 'Warzywa i Owoce', kcal: 18, macro: 'B:0.9 T:0.2 W:3.9', unit: 'kg' },
    { id: 6, name: 'Twaróg Półtłusty', cat: 'Nabiał', kcal: 133, macro: 'B:18 T:4 W:3.5', unit: 'kg' },
  ];

  // Dane do Katalogu: Kategorie
  const categoriesCatalog = [
    { id: 1, name: 'Warzywa i Owoce', count: 45, color: 'text-green-500', bg: 'bg-green-500/10' },
    { id: 2, name: 'Nabiał i Jaja', count: 23, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
    { id: 3, name: 'Mięso i Ryby', count: 18, color: 'text-red-500', bg: 'bg-red-500/10' },
    { id: 4, name: 'Pieczywo', count: 8, color: 'text-orange-400', bg: 'bg-orange-500/10' },
    { id: 5, name: 'Mrożonki', count: 12, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { id: 6, name: 'Napoje', count: 15, color: 'text-purple-400', bg: 'bg-purple-500/10' },
  ];

  // Dane do Katalogu: Lokalizacje
  const locationsCatalog = [
    { type: 'home', items: ['Lodówka (Góra)', 'Lodówka (Szuflady)', 'Zamrażarka', 'Szafka #1 (Przyprawy)', 'Szafka #2 (Suche)', 'Piwnica'] },
    { type: 'store', items: ['Lidl (Aleja 1)', 'Lidl (Aleja 2)', 'Biedronka (Wejście)', 'Warzywniak'] },
  ];

  // --- SUB-VIEWS ---

  const PlanerView = () => (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-180px)] min-h-[600px]">
      <div className="flex-1 bg-gray-900/50 border border-gray-800 rounded-2xl overflow-hidden flex flex-col shadow-inner">
        <div className="grid grid-cols-[100px_1fr_1fr_1fr] bg-gray-800/80 border-b border-gray-700 text-sm font-semibold text-gray-400">
          <div className="p-4 flex items-center justify-center">Dzień</div>
          {mealSlots.map(slot => (
            <div key={slot} className="p-4 border-l border-gray-700/50 text-center uppercase tracking-wider text-xs">
              {slot}
            </div>
          ))}
        </div>
        <div className="overflow-y-auto flex-1 custom-scrollbar">
          {days.map(day => (
            <div key={day} className="grid grid-cols-[100px_1fr_1fr_1fr] border-b border-gray-800 min-h-[100px] group hover:bg-gray-800/20 transition-colors">
              <div className="p-4 flex flex-col justify-center items-center text-gray-500 font-medium bg-gray-900/30 group-hover:bg-gray-800/30 transition-colors">
                <span className="text-2xl font-bold text-gray-600 group-hover:text-emerald-500/50">{day.substring(0, 3)}</span>
                <span className="text-xs">{day}</span>
              </div>
              {mealSlots.map(slot => {
                const mealName = plannerData[day]?.[slot];
                return (
                  <div key={`${day}-${slot}`} className="p-2 border-l border-gray-800 relative">
                    <div className={`
                      h-full rounded-xl border-2 border-dashed border-transparent transition-all duration-200 flex flex-col justify-center
                      ${!mealName ? 'hover:border-gray-700 hover:bg-gray-800/30' : ''}
                    `}>
                      {mealName ? (
                        <div className="bg-gray-800 border border-gray-700 p-3 rounded-lg shadow-sm cursor-grab active:cursor-grabbing group/card relative hover:border-emerald-500/50 transition-colors">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-gray-200 text-sm leading-tight">{mealName}</span>
                            <button className="text-gray-600 hover:text-red-400 opacity-0 group-hover/card:opacity-100 transition-opacity">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-gray-500">
                             <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> 30m</span>
                             <span className="flex items-center gap-1"><Flame className="w-3 h-3"/> 450</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                          <Plus className="w-5 h-5 text-gray-600" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="w-full lg:w-80 bg-gray-900/50 border border-gray-800 rounded-2xl flex flex-col shadow-xl">
        <div className="p-4 border-b border-gray-800 bg-gray-900/80 backdrop-blur rounded-t-2xl">
          <h3 className="font-bold text-gray-200 flex items-center gap-2 mb-3">
            <Library className="w-4 h-4 text-emerald-500" />
            Twoje Przepisy
          </h3>
          <div className="relative">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
            <input 
              type="text" 
              placeholder="Szukaj..." 
              className="w-full bg-gray-800 text-sm text-gray-300 rounded-lg pl-9 pr-3 py-2 border border-gray-700 focus:border-emerald-500 outline-none transition-colors"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {recipes.map(recipe => (
            <div key={recipe.id} className="bg-gray-800 hover:bg-gray-750 border border-gray-700 rounded-xl p-3 cursor-grab active:cursor-grabbing group transition-all hover:shadow-lg hover:border-emerald-500/30 flex gap-3">
               <div className={`w-12 h-12 rounded-lg ${recipe.color} opacity-80 flex-shrink-0 flex items-center justify-center`}>
                  <ChefHat className="w-6 h-6 text-white/50" />
               </div>
               <div className="flex-1 min-w-0">
                 <h4 className="text-sm font-medium text-gray-200 truncate group-hover:text-emerald-400 transition-colors">{recipe.title}</h4>
                 <div className="flex items-center gap-2 mt-1">
                   <span className="text-[10px] bg-gray-900 px-1.5 py-0.5 rounded text-gray-400 border border-gray-700">{recipe.kcal} kcal</span>
                   <span className="text-[10px] bg-gray-900 px-1.5 py-0.5 rounded text-gray-400 border border-gray-700">{recipe.time}</span>
                 </div>
               </div>
               <div className="flex flex-col items-center justify-center text-gray-600">
                  <GripVertical className="w-4 h-4" />
               </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const RecipesView = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-gray-900/50 p-4 rounded-xl border border-gray-800">
        <div className="flex gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
          <button className="px-4 py-2 bg-emerald-600 text-white text-sm rounded-lg font-medium shadow-lg shadow-emerald-900/20 whitespace-nowrap">Wszystkie</button>
          <button className="px-4 py-2 hover:bg-gray-800 text-gray-400 hover:text-white text-sm rounded-lg transition-colors whitespace-nowrap">Śniadania</button>
          <button className="px-4 py-2 hover:bg-gray-800 text-gray-400 hover:text-white text-sm rounded-lg transition-colors whitespace-nowrap">Obiady</button>
          <button className="px-4 py-2 hover:bg-gray-800 text-gray-400 hover:text-white text-sm rounded-lg transition-colors whitespace-nowrap">Ulubione ❤️</button>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg border border-transparent hover:border-gray-700 transition-colors">
            <Filter className="w-5 h-5" />
          </button>
          <div className="relative flex-1 sm:w-64">
             <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
             <input type="text" placeholder="Szukaj przepisu..." className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white focus:border-emerald-500 outline-none" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {recipes.map((recipe) => (
          <div key={recipe.id} className="group bg-gray-900 border border-gray-800 hover:border-emerald-500/50 rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-900/10 cursor-pointer flex flex-col">
            <div className={`h-48 ${recipe.color} relative overflow-hidden`}>
               <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent opacity-90" />
               <div className="absolute inset-0 flex items-center justify-center">
                 <ChefHat className="w-16 h-16 text-white/20 transform group-hover:scale-110 transition-transform duration-500" />
               </div>
               <div className="absolute top-3 right-3 flex gap-1">
                 {recipe.tags.map(tag => (
                   <span key={tag} className="bg-black/40 backdrop-blur-md px-2 py-1 rounded-md text-[10px] font-bold text-white uppercase tracking-wider border border-white/10">
                     {tag}
                   </span>
                 ))}
               </div>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <h3 className="font-bold text-lg text-gray-100 mb-2 group-hover:text-emerald-400 transition-colors">{recipe.title}</h3>
              <div className="mt-auto pt-4 border-t border-gray-800 flex justify-between items-center text-sm text-gray-500">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-500/70" />
                  {recipe.kcal} kcal
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-500/70" />
                  {recipe.time}
                </div>
              </div>
            </div>
          </div>
        ))}
        <div className="border-2 border-dashed border-gray-800 hover:border-emerald-500/50 rounded-2xl flex flex-col items-center justify-center p-8 cursor-pointer group transition-all bg-gray-900/20 hover:bg-gray-900/50 min-h-[300px]">
           <div className="w-16 h-16 rounded-full bg-gray-800 group-hover:bg-emerald-500/20 flex items-center justify-center mb-4 transition-colors">
             <Plus className="w-8 h-8 text-gray-500 group-hover:text-emerald-400" />
           </div>
           <span className="font-medium text-gray-400 group-hover:text-gray-200">Stwórz nowy przepis</span>
        </div>
      </div>
    </div>
  );

  const ShoppingView = () => (
    <div className="max-w-4xl mx-auto space-y-8">
       <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-emerald-900/20 border border-emerald-500/20 p-4 rounded-xl flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-bold text-emerald-400">12</span>
            <span className="text-xs text-emerald-200/60 uppercase font-semibold tracking-wider mt-1">Do kupienia</span>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center text-center">
             <span className="text-2xl font-bold text-gray-300">~145 zł</span>
             <span className="text-xs text-gray-500 uppercase font-semibold tracking-wider mt-1">Szacowany koszt</span>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col items-center justify-center text-center col-span-2 sm:col-span-2">
             <div className="w-full bg-gray-700 h-2 rounded-full mb-2 overflow-hidden">
                <div className="bg-emerald-500 h-full w-[35%]"></div>
             </div>
             <span className="text-xs text-gray-400">Postęp: 4/12 produktów (35%)</span>
          </div>
       </div>
       <div className="space-y-6">
          {shoppingList.map((category, idx) => (
             <div key={idx} className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
                <div className="bg-gray-800/50 px-6 py-3 flex justify-between items-center border-b border-gray-800">
                   <h3 className="font-bold text-gray-200">{category.category}</h3>
                   <span className="text-xs bg-gray-800 px-2 py-1 rounded text-gray-500 font-mono">{category.items.length} poz.</span>
                </div>
                <div className="divide-y divide-gray-800">
                   {category.items.map(item => (
                      <div key={item.id} className={`group flex items-center p-4 hover:bg-gray-800/30 transition-colors cursor-pointer ${item.checked ? 'opacity-50' : ''}`}>
                         <div className="mr-4 text-gray-500 group-hover:text-emerald-400 transition-colors">
                            {item.checked ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <Circle className="w-6 h-6" />}
                         </div>
                         <div className="flex-1">
                            <span className={`text-sm sm:text-base font-medium ${item.checked ? 'text-gray-500 line-through' : 'text-gray-200'}`}>
                               {item.name}
                            </span>
                            {item.checked && <span className="ml-2 text-xs text-emerald-500 font-medium">Kupione</span>}
                         </div>
                         <div className="text-right">
                            <span className="block font-mono text-emerald-400 font-medium">{item.amount}</span>
                         </div>
                         <button className="ml-4 p-2 text-gray-600 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="w-5 h-5" />
                         </button>
                      </div>
                   ))}
                </div>
             </div>
          ))}
          <div className="relative group">
             <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Plus className="h-5 w-5 text-gray-500 group-focus-within:text-emerald-500 transition-colors" />
             </div>
             <input 
               type="text" 
               className="block w-full pl-12 pr-4 py-4 bg-gray-900 border-2 border-gray-800 border-dashed rounded-xl text-gray-300 placeholder-gray-600 focus:border-emerald-500 focus:ring-0 transition-all outline-none" 
               placeholder="Szybkie dodawanie (np. Mleko 2L)..." 
             />
          </div>
       </div>
    </div>
  );

  const PantryView = () => (
    <div className="max-w-5xl mx-auto">
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pantryItems.map((item, index) => (
             <div key={index} className="bg-gray-900 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-colors">
                <div className="flex justify-between items-start mb-4">
                   <div className="flex items-center gap-3">
                      <div className="bg-gray-800 p-2.5 rounded-lg text-gray-400">
                         <Package className="w-5 h-5" />
                      </div>
                      <div>
                         <h4 className="font-bold text-gray-200">{item.name}</h4>
                         <p className="text-xs text-gray-500">Spiżarnia / Szafka Górna</p>
                      </div>
                   </div>
                   <button className="text-gray-600 hover:text-white">
                      <MoreHorizontal className="w-5 h-5" />
                   </button>
                </div>
                <div className="space-y-2">
                   <div className="flex justify-between text-sm font-medium">
                      <span className="text-gray-400">Stan: {item.qty}</span>
                      <span className={`${item.status < 30 ? 'text-red-400' : 'text-emerald-400'}`}>
                         {item.status < 30 ? 'Niski stan' : 'W normie'}
                      </span>
                   </div>
                   <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${item.color}`} 
                        style={{ width: `${item.status}%` }}
                      ></div>
                   </div>
                </div>
                <div className="mt-5 flex gap-2">
                   <button className="flex-1 bg-gray-800 hover:bg-gray-750 text-xs font-medium text-gray-300 py-2 rounded-lg border border-gray-700 transition-colors">
                      Użyj
                   </button>
                   <button className="flex-1 bg-gray-800 hover:bg-gray-750 text-xs font-medium text-gray-300 py-2 rounded-lg border border-gray-700 transition-colors">
                      Edytuj
                   </button>
                </div>
             </div>
          ))}
          <div className="border-2 border-dashed border-gray-800 rounded-2xl flex flex-col items-center justify-center p-6 text-gray-500 hover:text-gray-300 hover:border-gray-700 hover:bg-gray-900/30 transition-all cursor-pointer min-h-[180px]">
             <Plus className="w-10 h-10 mb-2 opacity-50" />
             <span className="font-medium">Dodaj produkt</span>
          </div>
       </div>
    </div>
  );

  const ProductsView = () => (
    <div className="space-y-6">
       <div className="bg-gray-900/50 p-4 rounded-xl border border-gray-800 flex flex-col sm:flex-row gap-4 justify-between items-center">
         <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-500" />
            <input type="text" placeholder="Szukaj produktu..." className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg focus:ring-emerald-500 focus:border-emerald-500 block pl-10 p-2.5 outline-none" />
         </div>
         <div className="flex gap-2 w-full sm:w-auto">
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-800 text-gray-300 px-4 py-2 rounded-lg border border-gray-700 hover:text-white hover:border-gray-600 transition-colors">
               <Filter className="w-4 h-4" /> Filtruj
            </button>
            <button className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-500 transition-colors shadow-lg shadow-emerald-900/20">
               <Plus className="w-4 h-4" /> Dodaj
            </button>
         </div>
       </div>

       <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-400">
               <thead className="text-xs text-gray-500 uppercase bg-gray-800/80 border-b border-gray-700">
                  <tr>
                     <th scope="col" className="px-6 py-4">Nazwa</th>
                     <th scope="col" className="px-6 py-4">Kategoria</th>
                     <th scope="col" className="px-6 py-4 text-center">Makro (100g)</th>
                     <th scope="col" className="px-6 py-4 text-center">Kcal</th>
                     <th scope="col" className="px-6 py-4 text-right">Akcje</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-800">
                  {productsCatalog.map((product) => (
                     <tr key={product.id} className="hover:bg-gray-800/30 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-200">
                           {product.name}
                           <span className="ml-2 text-xs text-gray-600">({product.unit})</span>
                        </td>
                        <td className="px-6 py-4">
                           <span className="bg-gray-800 text-gray-400 text-xs font-medium px-2.5 py-0.5 rounded border border-gray-700">
                              {product.cat}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-xs text-gray-500">
                           {product.macro}
                        </td>
                        <td className="px-6 py-4 text-center">
                           <span className="text-emerald-400 font-bold">{product.kcal}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <button className="font-medium text-emerald-500 hover:underline">Edytuj</button>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
          </div>
       </div>
    </div>
  );

  const CategoriesView = () => (
     <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {categoriesCatalog.map((cat) => (
           <div key={cat.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col items-center text-center hover:border-emerald-500/30 transition-all cursor-pointer group">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${cat.bg} group-hover:scale-110 transition-transform duration-300`}>
                 <Tag className={`w-8 h-8 ${cat.color}`} />
              </div>
              <h3 className="font-bold text-lg text-gray-200 mb-1">{cat.name}</h3>
              <p className="text-sm text-gray-500 mb-4">{cat.count} produktów</p>
              <button className="text-sm text-emerald-500 hover:text-emerald-400 font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                 Zarządzaj <ArrowRightLeft className="w-3 h-3" />
              </button>
           </div>
        ))}
        <div className="border-2 border-dashed border-gray-800 rounded-xl flex flex-col items-center justify-center p-6 text-gray-500 hover:text-gray-300 hover:border-gray-700 hover:bg-gray-900/30 transition-all cursor-pointer min-h-[200px]">
           <Plus className="w-10 h-10 mb-2 opacity-50" />
           <span className="font-medium">Nowa kategoria</span>
        </div>
     </div>
  );

  const LocationsView = () => (
    <div className="max-w-5xl mx-auto space-y-10">
       {/* Sekcja Dom */}
       <div>
          <h2 className="text-xl font-bold text-gray-200 mb-4 flex items-center gap-2">
             <Home className="w-6 h-6 text-blue-500" /> Miejsca w domu
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
             {locationsCatalog[0].items.map((loc, i) => (
                <div key={i} className="bg-gray-900 border border-gray-800 p-4 rounded-xl flex justify-between items-center group cursor-pointer hover:bg-gray-800/50 transition-colors">
                   <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <span className="text-gray-300 font-medium">{loc}</span>
                   </div>
                   <MoreHorizontal className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100" />
                </div>
             ))}
             <button className="border border-dashed border-gray-700 p-4 rounded-xl flex items-center justify-center text-gray-500 hover:text-blue-400 hover:border-blue-500/30 transition-colors gap-2">
                <Plus className="w-4 h-4" /> Dodaj miejsce
             </button>
          </div>
       </div>

       {/* Sekcja Sklep */}
       <div>
          <h2 className="text-xl font-bold text-gray-200 mb-4 flex items-center gap-2">
             <Store className="w-6 h-6 text-orange-500" /> Układ sklepu
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
             {locationsCatalog[1].items.map((loc, i) => (
                <div key={i} className="bg-gray-900 border border-gray-800 p-4 rounded-xl flex justify-between items-center group cursor-pointer hover:bg-gray-800/50 transition-colors">
                   <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-md bg-orange-500/10 flex items-center justify-center text-orange-500 text-xs font-bold border border-orange-500/20">
                         {i + 1}
                      </div>
                      <span className="text-gray-300 font-medium">{loc}</span>
                   </div>
                   <MoreHorizontal className="w-4 h-4 text-gray-600 opacity-0 group-hover:opacity-100" />
                </div>
             ))}
             <button className="border border-dashed border-gray-700 p-4 rounded-xl flex items-center justify-center text-gray-500 hover:text-orange-400 hover:border-orange-500/30 transition-colors gap-2">
                <Plus className="w-4 h-4" /> Dodaj alejkę
             </button>
          </div>
       </div>
    </div>
  );

  const adminItems = [
    { id: 'produkty', label: 'Produkty' },
    { id: 'kategorie', label: 'Kategorie' },
    { id: 'lokalizacje', label: 'Lokalizacje' },
  ];
  
  const navItems = [
    { id: 'planer', label: 'Planer', icon: CalendarDays, description: 'Jadłospis na tydzień' },
    { id: 'zakupy', label: 'Lista Zakupów', icon: ShoppingCart, description: 'Co kupić' },
    { id: 'przepisy', label: 'Przepisy', icon: ChefHat, description: 'Książka kucharska' },
    { id: 'spizarnia', label: 'Spiżarnia', icon: Package, description: 'Twoje zapasy' },
  ];

  // Helper to get current display title
  const getCurrentTitle = () => {
     const nav = navItems.find(i => i.id === activeTab);
     if (nav) return nav;
     const admin = adminItems.find(i => i.id === activeTab);
     if (admin) return { ...admin, icon: Library, description: 'Zarządzanie katalogiem' };
     return { label: '', icon: null, description: '' };
  };

  const currentViewInfo = getCurrentTitle();

  // --- RENDER ---
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans flex flex-col relative selection:bg-emerald-500/30">

      {/* DESKTOP NAVIGATION */}
      <nav className="sticky top-0 z-40 bg-gray-900/95 backdrop-blur-md border-b border-gray-800 shadow-2xl hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            <div className="flex-shrink-0 flex items-center gap-3 cursor-pointer group">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/20 group-hover:shadow-emerald-900/40 transition-all">
                <ChefHat className="text-white w-5 h-5" />
              </div>
              <span className="font-bold text-xl tracking-tight text-gray-100">
                Food<span className="text-emerald-500">Assistant</span>
              </span>
            </div>

            <div className="flex-1 flex justify-center items-center px-8">
              <div className="flex space-x-1 bg-black/20 p-1.5 rounded-xl border border-white/5 backdrop-blur-sm">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`
                        relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                        ${isActive 
                          ? 'bg-gray-800 text-emerald-400 shadow-sm border border-gray-700/50' 
                          : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'}
                      `}
                    >
                      <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative group">
                <button className={`flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg transition-colors ${['produkty', 'kategorie', 'lokalizacje'].includes(activeTab) ? 'text-emerald-400 bg-gray-800' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'}`}>
                  <Library className="w-4 h-4" />
                  <span className="hidden lg:inline">Katalog</span>
                  <ChevronDown className="w-3 h-3 opacity-50" />
                </button>
                <div className="absolute right-0 top-full mt-2 w-56 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right z-50 overflow-hidden ring-1 ring-black ring-opacity-5">
                   <div className="px-4 py-3 bg-gray-800/50 border-b border-gray-800">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Zarządzanie bazą</p>
                   </div>
                   <div className="p-1">
                    {adminItems.map((sub) => (
                      <button 
                        key={sub.id} 
                        onClick={() => setActiveTab(sub.id)}
                        className={`w-full flex items-center px-4 py-2.5 text-sm transition-colors rounded-lg group/item ${activeTab === sub.id ? 'bg-gray-800 text-emerald-400' : 'text-gray-300 hover:bg-gray-800 hover:text-emerald-400'}`}
                      >
                        <div className={`w-1.5 h-1.5 rounded-full mr-3 transition-colors ${activeTab === sub.id ? 'bg-emerald-500' : 'bg-gray-700 group-hover/item:bg-emerald-500'}`}></div>
                        {sub.label}
                      </button>
                    ))}
                   </div>
                </div>
              </div>

              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-emerald-900 to-gray-800 border border-emerald-500/30 flex items-center justify-center text-emerald-400 cursor-pointer hover:border-emerald-500 transition-all shadow-lg shadow-black/20">
                <span className="text-sm font-bold">Ł</span>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* MOBILE HEADER */}
      <div className="md:hidden flex justify-between items-center p-4 bg-gray-900 border-b border-gray-800 sticky top-0 z-30 backdrop-blur-md bg-opacity-90">
        <div className="flex items-center gap-2">
           <div className="w-8 h-8 bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-lg flex items-center justify-center">
              <ChefHat className="text-white w-5 h-5" />
           </div>
           <span className="font-bold text-lg text-gray-100">FoodAssistant</span>
        </div>
        <button className="text-gray-400 p-2 hover:bg-gray-800 rounded-lg transition-colors" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Library className="w-6 h-6" />}
        </button>
      </div>

       {/* Mobile Admin Menu Overlay */}
       {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-20 bg-gray-950/95 backdrop-blur-md pt-20 px-6 animate-in slide-in-from-top-10">
          <h3 className="text-emerald-500 font-bold uppercase text-xs tracking-wider mb-4">Katalog i Ustawienia</h3>
          <div className="grid grid-cols-2 gap-3">
             {adminItems.map((item) => (
               <button 
                key={item.id} 
                onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }}
                className={`bg-gray-900 border border-gray-800 p-4 rounded-xl flex flex-col items-center justify-center gap-2 active:scale-95 transition-all ${activeTab === item.id ? 'border-emerald-500 text-emerald-400' : 'text-gray-300'}`}
               >
                 <Library className="w-6 h-6 text-gray-500" />
                 <span className="text-sm font-medium">{item.label}</span>
               </button>
             ))}
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-24 md:pb-8">
        
        {/* Page Title & Context Action */}
        {!isMobileMenuOpen && (
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white capitalize flex items-center gap-3 tracking-tight">
                {currentViewInfo.icon && React.createElement(currentViewInfo.icon, { className: "w-8 h-8 text-emerald-500" })}
                {currentViewInfo.label}
              </h1>
              <p className="text-gray-500 text-sm mt-1 ml-11">
                {currentViewInfo.description}
              </p>
            </div>
            
            <button className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2 font-medium transition-all hover:scale-[1.02] active:scale-95 border border-emerald-500/20">
              <Plus className="w-5 h-5" />
              <span>
                {activeTab === 'planer' ? 'Nowe wydarzenie' : 
                 activeTab === 'zakupy' ? 'Dodaj produkt' : 
                 activeTab === 'przepisy' ? 'Nowy przepis' : 
                 activeTab === 'spizarnia' ? 'Dodaj zapas' : 'Nowa pozycja'}
              </span>
            </button>
          </div>
        )}

        {/* Content Switcher */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {activeTab === 'planer' && <PlanerView />}
          {activeTab === 'przepisy' && <RecipesView />}
          {activeTab === 'zakupy' && <ShoppingView />}
          {activeTab === 'spizarnia' && <PantryView />}
          {activeTab === 'produkty' && <ProductsView />}
          {activeTab === 'kategorie' && <CategoriesView />}
          {activeTab === 'lokalizacje' && <LocationsView />}
        </div>

      </main>

      {/* MOBILE BOTTOM NAV */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-xl border-t border-gray-800 pb-safe-area z-50">
        <div className="flex justify-around items-center h-16">
          {navItems.map((item) => {
             const Icon = item.icon;
             const isActive = activeTab === item.id;
             return (
               <button 
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-emerald-400' : 'text-gray-500 hover:text-gray-300'}`}
               >
                 <Icon className={`w-6 h-6 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
                 <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
               </button>
             )
          })}
        </div>
      </div>

    </div>
  );
};

export default App;
```

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { NavLink, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  seedEvents,
  seedFoods,
  seedFoodSets,
  seedPantry,
  seedPlan,
  seedRecipes,
  seedRotation,
  seedShopping,
} from "./data";
import type {
  EatingEvent,
  Food,
  FoodSet,
  MealOccurrence,
  PantryItem,
  Recipe,
  Rotation,
  ShoppingList,
} from "./types";

const mealLabels: Record<string, string> = {
  breakfast: "Aamiainen",
  lunch: "Lounas",
  dinner: "Päivällinen",
  supper: "Ilta",
  snack: "Välipala",
  other: "Muu",
};

const weekDayLabels = ["Ma", "Ti", "Ke", "To", "Pe", "La", "Su"];

function newId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}
function formatDate(date: string): string {
  return new Intl.DateTimeFormat("fi-FI", { day: "numeric", month: "short" }).format(
    new Date(`${date}T12:00:00`),
  );
}

function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Siirry sisältöön</a>
      <aside className="sidebar" aria-label="Päävalikko">
        <NavLink className="brand" to="/" end>
          <span className="brand-mark" aria-hidden="true">F</span>
          <span>Foodistador</span>
        </NavLink>
        <nav className="nav-list">
          <NavLink to="/" end><span aria-hidden="true">◎</span><span>Tänään</span></NavLink>
          <NavLink to="/shopping"><span aria-hidden="true">⌑</span><span>Ostokset</span></NavLink>
          <NavLink to="/foods"><span aria-hidden="true">◉</span><span>Ruoka</span></NavLink>
          <NavLink to="/rotations"><span aria-hidden="true">↻</span><span>Kierto</span></NavLink>
          <NavLink to="/history"><span aria-hidden="true">◷</span><span>Historia</span></NavLink>
        </nav>
      </aside>
      <main id="main" className="main-content">{children}</main>
      <nav className="mobile-nav" aria-label="Päävalikko">
        <NavLink to="/" end><span aria-hidden="true">◎</span><span>Tänään</span></NavLink>
        <NavLink to="/shopping"><span aria-hidden="true">⌑</span><span>Ostokset</span></NavLink>
        <NavLink to="/foods"><span aria-hidden="true">◉</span><span>Ruoka</span></NavLink>
        <NavLink to="/rotations"><span aria-hidden="true">↻</span><span>Kierto</span></NavLink>
        <NavLink to="/history"><span aria-hidden="true">◷</span><span>Historia</span></NavLink>
      </nav>
    </div>
  );
}

function PageHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {action}
    </header>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">○</div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="loading-grid" aria-label="Sisältöä ladataan" role="status">
      <div className="skeleton skeleton-title" />
      <div className="skeleton" />
      <div className="skeleton" />
      <span className="sr-only">Ladataan…</span>
    </div>
  );
}

export default function App() {
  const [foods, setFoods] = useState<Food[]>(seedFoods);
  const [recipes, setRecipes] = useState<Recipe[]>(seedRecipes);
  const [foodSets, setFoodSets] = useState<FoodSet[]>(seedFoodSets);
  const [rotations, setRotations] = useState<Rotation[]>([seedRotation]);
  const [plan, setPlan] = useState<MealOccurrence[]>(seedPlan);
  const [events, setEvents] = useState<EatingEvent[]>(seedEvents);
  const [shopping, setShopping] = useState<ShoppingList>(seedShopping);
  const [pantry, setPantry] = useState<PantryItem[]>(seedPantry);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 180);
    return () => window.clearTimeout(timer);
  }, []);

  function saveFood(food: Food) {
    setFoods((current) => current.some((item) => item.id === food.id)
      ? current.map((item) => item.id === food.id ? food : item)
      : [...current, food]);
  }

  function saveRecipe(recipe: Recipe) {
    setRecipes((current) => current.some((item) => item.id === recipe.id)
      ? current.map((item) => item.id === recipe.id ? recipe : item)
      : [...current, recipe]);
  }

  function saveFoodSet(foodSet: FoodSet) {
    setFoodSets((current) => current.some((item) => item.id === foodSet.id)
      ? current.map((item) => item.id === foodSet.id ? foodSet : item)
      : [...current, foodSet]);
  }

  function recordEvent(
    items: EatingEvent["items"],
    source: EatingEvent["source"],
    mealOccurrenceId?: string,
  ) {
    const event: EatingEvent = {
      id: newId("event"),
      occurredAt: new Date().toISOString(),
      items,
      source,
      ...(mealOccurrenceId ? { mealOccurrenceId } : {}),
    };
    setEvents((current) => [event, ...current]);
  }

  if (loading) {
    return <AppShell><LoadingState /></AppShell>;
  }

  return (
    <AppShell>
      {error && (
        <div className="alert error" role="alert">
          <span>{error}</span>
          <button type="button" className="icon-button" aria-label="Sulje virheilmoitus" onClick={() => setError("")}>×</button>
        </div>
      )}
      <Routes>
        <Route path="/" element={
          <TodayPage
            plan={plan}
            setPlan={setPlan}
            recipes={recipes}
            foodSets={foodSets}
            recordEvent={recordEvent}
          />
        } />
        <Route path="/foods" element={<FoodsPage foods={foods} />} />
        <Route path="/foods/new" element={<FoodFormPage foods={foods} saveFood={saveFood} />} />
        <Route path="/foods/:foodId" element={<FoodDetailPage foods={foods} />} />
        <Route path="/foods/:foodId/edit" element={<FoodFormPage foods={foods} saveFood={saveFood} />} />
        <Route path="/recipes" element={<RecipesPage recipes={recipes} />} />
        <Route path="/recipes/new" element={<RecipeFormPage recipes={recipes} foods={foods} saveRecipe={saveRecipe} />} />
        <Route path="/recipes/:recipeId" element={<RecipeDetailPage recipes={recipes} foods={foods} />} />
        <Route path="/recipes/:recipeId/edit" element={<RecipeFormPage recipes={recipes} foods={foods} saveRecipe={saveRecipe} />} />
        <Route path="/food-sets" element={<FoodSetsPage foodSets={foodSets} foods={foods} />} />
        <Route path="/food-sets/new" element={<FoodSetFormPage foodSets={foodSets} foods={foods} saveFoodSet={saveFoodSet} />} />
        <Route path="/food-sets/:foodSetId/edit" element={<FoodSetFormPage foodSets={foodSets} foods={foods} saveFoodSet={saveFoodSet} />} />
        <Route path="/rotations" element={<RotationsPage rotations={rotations} setRotations={setRotations} recipes={recipes} foodSets={foodSets} />} />
        <Route path="/shopping" element={<ShoppingPage shopping={shopping} setShopping={setShopping} setError={setError} />} />
        <Route path="/pantry" element={<PantryPage pantry={pantry} setPantry={setPantry} foods={foods} />} />
        <Route path="/history" element={<HistoryPage events={events} foods={foods} recipes={recipes} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

function TodayPage({
  plan,
  setPlan,
  recipes,
  foodSets,
  recordEvent,
}: {
  plan: MealOccurrence[];
  setPlan: React.Dispatch<React.SetStateAction<MealOccurrence[]>>;
  recipes: Recipe[];
  foodSets: FoodSet[];
  recordEvent: (items: EatingEvent["items"], source: EatingEvent["source"], mealOccurrenceId?: string) => void;
}) {
  const navigate = useNavigate();
  const [unplannedOpen, setUnplannedOpen] = useState(false);
  const [unplannedName, setUnplannedName] = useState("");
  const [editId, setEditId] = useState("");
  const [replacementId, setReplacementId] = useState("");
  const today = new Date();
  const weekStart = new Date(today);
  const day = today.getDay();
  weekStart.setDate(today.getDate() - (day === 0 ? 6 : day - 1));

  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return date.toISOString().slice(0, 10);
  });

  function itemName(item: MealOccurrence["item"]): string {
    if (item.type === "recipe") return recipes.find((recipe) => recipe.id === item.recipeId)?.name ?? "Resepti";
    return foodSets.find((foodSet) => foodSet.id === item.foodSetId)?.name ?? "Ruokaset";
  }

  function ateThis(meal: MealOccurrence) {
    recordEvent(
      meal.item.type === "recipe"
        ? [{ type: "recipe", recipeId: meal.item.recipeId, ...(meal.servings !== undefined ? { servings: meal.servings } : {}) }]
        : [{ type: "food_set", foodSetId: meal.item.foodSetId, ...(meal.servings !== undefined ? { servings: meal.servings } : {}) }],
      "planned",
      meal.id,
    );
    setPlan((current) => current.map((item) => item.id === meal.id
      ? { ...item, eatingEventId: newId("eating") }
      : item));
  }

  function replaceMeal(meal: MealOccurrence, value: string) {
    recordEvent([{ type: "free_text", description: value }], "partially_planned", meal.id);
  }

  function skipMeal(meal: MealOccurrence) {
    setPlan((current) => current.map((item) => item.id === meal.id ? { ...item, status: "skipped" } : item));
  }

  function recordUnplanned(event: FormEvent) {
    event.preventDefault();
    if (!unplannedName.trim()) return;
    recordEvent([{ type: "free_text", description: unplannedName.trim() }], "unplanned");
    setUnplannedName("");
    setUnplannedOpen(false);
  }

  function editMeal(meal: MealOccurrence, kind: "recipe" | "food_set", id: string) {
    setPlan((current) => current.map((item) => item.id === meal.id
      ? { ...item, item: kind === "recipe" ? { type: "recipe", recipeId: id } : { type: "food_set", foodSetId: id } }
      : item));
    setEditId("");
  }

  return (
    <>
      <PageHeader
        eyebrow="Tämä viikko"
        title="Tänään"
        action={<button className="primary-button" type="button" onClick={() => setUnplannedOpen(true)}>+ Söimme muuta</button>}
      />

      {unplannedOpen && (
        <form className="quick-panel" onSubmit={recordUnplanned}>
          <label htmlFor="unplanned">Mitä ruokaa syöttiin?</label>
          <div className="inline-form">
            <input id="unplanned" autoFocus value={unplannedName} onChange={(event) => setUnplannedName(event.target.value)} placeholder="Esim. keitto" />
            <button className="primary-button" type="submit">Tallenna</button>
            <button className="text-button" type="button" onClick={() => setUnplannedOpen(false)}>Peruuta</button>
          </div>
        </form>
      )}

      <section className="week-strip" aria-label="Viikonäkymä">
        {dates.map((date, index) => {
          const isToday = date === today.toISOString().slice(0, 10);
          const count = plan.filter((meal) => meal.date === date).length;
          return (
            <button key={date} type="button" className={`day-chip ${isToday ? "active" : ""}`} aria-label={`${weekDayLabels[index]} ${formatDate(date)}, ${count} ateriaa`}>
              <span>{weekDayLabels[index]}</span>
              <strong>{new Date(`${date}T12:00:00`).getDate()}</strong>
              {count > 0 && <i aria-label={`${count} ateriaa`} />}
            </button>
          );
        })}
      </section>

      <section className="section-block" aria-labelledby="meals-title">
        <div className="section-heading">
          <h2 id="meals-title">Ateriat</h2>
          <button className="text-button" type="button" onClick={() => navigate("/rotations")}>Katso kierto</button>
        </div>
        {plan.length === 0 ? (
          <EmptyState title="Ei suunniteltuja aterioita" text="Lisää ateria kalenteriin." />
        ) : (
          <div className="meal-list">
            {plan.map((meal) => (
              <article className={`meal-card ${meal.status === "skipped" ? "is-skipped" : ""}`} key={meal.id}>
                <div className="meal-date">
                  <span>{formatDate(meal.date)}</span>
                  <strong>{mealLabels[meal.mealType]}</strong>
                </div>
                <div className="meal-info">
                  <h3>{itemName(meal.item)}</h3>
                  {meal.status === "skipped"
                    ? <p>Ohitettu</p>
                    : meal.eatingEventId
                      ? <p className="ate-label">Syöty</p>
                      : <p>{meal.notes || `${meal.servings ?? 2} annosta`}</p>}
                </div>
                {meal.status !== "skipped" ? (
                  <div className="meal-actions">
                    <button className="primary-button compact" type="button" disabled={Boolean(meal.eatingEventId)} onClick={() => ateThis(meal)}>
                      {meal.eatingEventId ? "✓ Tallennettu" : "✓ Söimme tämän"}
                    </button>
                    <button className="text-button" type="button" onClick={() => setReplacementId(replacementId === meal.id ? "" : meal.id)}>Toisin meni</button>
                    <button className="text-button" type="button" onClick={() => setEditId(editId === meal.id ? "" : meal.id)}>Muokkaa</button>
                    <button className="text-button danger" type="button" onClick={() => skipMeal(meal)}>Ohita</button>
                  </div>
                ) : (
                  <button className="text-button" type="button" onClick={() => setPlan((current) => current.map((item) => item.id === meal.id ? { ...item, status: "planned" } : item))}>Palauta</button>
                )}
                {replacementId === meal.id && (
                  <form className="inline-panel" onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    const value = String(form.get("replacement") ?? "").trim();
                    if (value) replaceMeal(meal, value);
                    setReplacementId("");
                  }}>
                    <label htmlFor={`replacement-${meal.id}`}>Mitä syötiin suunnitellun sijaan?</label>
                    <div className="inline-form">
                      <input id={`replacement-${meal.id}`} name="replacement" placeholder="Esim. kanakeitto" required />
                      <button className="secondary-button" type="submit">Tallenna poikkeama</button>
                    </div>
                  </form>
                )}
                {editId === meal.id && (
                  <div className="inline-panel">
                    <label htmlFor={`meal-edit-${meal.id}`}>Vaihda ateria</label>
                    <div className="inline-form">
                      <select id={`meal-edit-${meal.id}`} onChange={(event) => {
                        const [kind, id] = event.target.value.split(":");
                        if (kind === "recipe" || kind === "food_set") editMeal(meal, kind, id ?? "");
                      }} defaultValue="">
                        <option value="" disabled>Valitse</option>
                        {recipes.map((recipe) => <option key={recipe.id} value={`recipe:${recipe.id}`}>{recipe.name}</option>)}
                        {foodSets.map((set) => <option key={set.id} value={`food_set:${set.id}`}>{set.name}</option>)}
                      </select>
                      <button className="text-button" type="button" onClick={() => setEditId("")}>Peruuta</button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
function FoodsPage({ foods }: { foods: Food[] }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const filtered = foods.filter((food) => food.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeader title="Ruoka" eyebrow="Katalogi" action={<button className="primary-button" type="button" onClick={() => navigate("/foods/new")}>+ Lisää ruoka</button>} />
      <label className="search-field">
        <span className="sr-only">Hae ruokaa</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Hae ruokia" />
      </label>
      <div className="subnav" aria-label="Katalogiavataukset">
        <NavLink to="/foods" end>Ruoat</NavLink>
        <NavLink to="/recipes">Reseptit</NavLink>
        <NavLink to="/food-sets">Ruuatsetit</NavLink>
      </div>
      {filtered.length === 0 ? (
        <EmptyState title="Ei hakutuloksia" text="Kokeile toista nimeä tai lisää uusi ruoka." />
      ) : (
        <div className="card-grid">
          {filtered.map((food) => (
            <button className="catalog-card" type="button" key={food.id} onClick={() => navigate(`/foods/${food.id}`)}>
              <span className="food-icon" aria-hidden="true">●</span>
              <span><strong>{food.name}</strong><small>{food.category} · {food.baseUnit}</small></span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function FoodDetailPage({ foods }: { foods: Food[] }) {
  const { foodId } = useParams();
  const navigate = useNavigate();
  const food = foods.find((item) => item.id === foodId);
  if (!food) return <EmptyState title="Ruokaa ei löytynyt" text="Se saattaa olla poistettu." />;
  return (
    <>
      <PageHeader title={food.name} eyebrow="Ruoka" action={<button className="secondary-button" type="button" onClick={() => navigate(`/foods/${food.id}/edit`)}>Muokkaa</button>} />
      <dl className="detail-list">
        <div><dt>Luokka</dt><dd>{food.category}</dd></div>
        <div><dt>Perusyksikkö</dt><dd>{food.baseUnit}</dd></div>
        <div><dt>Ostosluokka</dt><dd>{food.shoppingCategory ?? "Ei asetettu"}</dd></div>
        {food.preferredBrand && <div><dt>Suosikkimerkki</dt><dd>{food.preferredBrand}</dd></div>}
      </dl>
    </>
  );
}

function FoodFormPage({ foods, saveFood }: { foods: Food[]; saveFood: (food: Food) => void }) {
  const { foodId } = useParams();
  const navigate = useNavigate();
  const existing = foods.find((food) => food.id === foodId);
  const [name, setName] = useState(existing?.name ?? "");
  const [category, setCategory] = useState(existing?.category ?? "");
  const [baseUnit, setBaseUnit] = useState(existing?.baseUnit ?? "g");
  const [shoppingCategory, setShoppingCategory] = useState(existing?.shoppingCategory ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    const food: Food = {
      id: existing?.id ?? newId("food"),
      name: name.trim(),
      category: category.trim() || "Muu",
      baseUnit,
      ...(shoppingCategory.trim() ? { shoppingCategory: shoppingCategory.trim() } : {}),
      isPersonal: true,
      archived: false,
    };
    saveFood(food);
    navigate(`/foods/${food.id}`);
  }

  return (
    <form className="form-layout" onSubmit={submit}>
      <PageHeader title={existing ? "Muokkaa ruokaa" : "Lisää ruoka"} eyebrow="Ruoka" />
      <label htmlFor="food-name">Nimi</label>
      <input id="food-name" value={name} onChange={(event) => setName(event.target.value)} required />
      <label htmlFor="food-category">Luokka</label>
      <input id="food-category" value={category} onChange={(event) => setCategory(event.target.value)} />
      <label htmlFor="base-unit">Perusyksikkö</label>
      <select id="base-unit" value={baseUnit} onChange={(event) => setBaseUnit(event.target.value)}>
        <option value="g">Gramma (g)</option>
        <option value="ml">Millilitra (ml)</option>
        <option value="piece">Kappale</option>
      </select>
      <label htmlFor="shopping-category">Ostosluokka</label>
      <input id="shopping-category" value={shoppingCategory} onChange={(event) => setShoppingCategory(event.target.value)} />
      <div className="form-actions">
        <button className="primary-button" type="submit">Tallenna ruoka</button>
        <button className="text-button" type="button" onClick={() => navigate(-1)}>Peruuta</button>
      </div>
    </form>
  );
}

function RecipesPage({ recipes }: { recipes: Recipe[] }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const filtered = recipes.filter((recipe) => recipe.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeader title="Reseptit" eyebrow="Ruoka" action={<button className="primary-button" type="button" onClick={() => navigate("/recipes/new")}>+ Uusi resepti</button>} />
      <label className="search-field">
        <span className="sr-only">Hae reseptiä</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Hae reseptejä" />
      </label>
      <div className="subnav" aria-label="Katalogiavataukset">
        <NavLink to="/foods">Ruoat</NavLink>
        <NavLink to="/recipes" end>Reseptit</NavLink>
        <NavLink to="/food-sets">Ruuatsetit</NavLink>
      </div>
      {filtered.length === 0 ? (
        <EmptyState title="Ei reseptejä" text="Lisää ensimmäinen resepti." action={<button className="secondary-button" type="button" onClick={() => navigate("/recipes/new")}>Lisää resepti</button>} />
      ) : (
        <div className="card-grid">
          {filtered.map((recipe) => (
            <button className="catalog-card recipe-card" type="button" key={recipe.id} onClick={() => navigate(`/recipes/${recipe.id}`)}>
              <span className="recipe-icon" aria-hidden="true">R</span>
              <span>
                <strong>{recipe.name}</strong>
                <small>{recipe.ingredients.length} raaka-ainetta · {recipe.defaultServings} annosta</small>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function RecipeDetailPage({ recipes, foods }: { recipes: Recipe[]; foods: Food[] }) {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const recipe = recipes.find((item) => item.id === recipeId);
  if (!recipe) return <EmptyState title="Reseptiä ei löytynyt" text="Se saattaa olla arkistoitu." />;
  function foodName(foodId: string): string {
    return foods.find((food) => food.id === foodId)?.name ?? "Tuntematon ruoka";
  }
  return (
    <>
      <PageHeader title={recipe.name} eyebrow="Resepti" action={<button className="secondary-button" type="button" onClick={() => navigate(`/recipes/${recipe.id}/edit`)}>Muokkaa</button>} />
      {recipe.description && <p className="lede">{recipe.description}</p>}
      <div className="recipe-meta">
        <span>{recipe.defaultServings} annosta</span>
        {recipe.preparationMinutes !== undefined && <span>Valmistelu {recipe.preparationMinutes} min</span>}
        {recipe.cookingMinutes !== undefined && <span>Keitto {recipe.cookingMinutes} min</span>}
      </div>
      <div className="detail-columns">
        <section>
          <h2>Ainekset</h2>
          <ul className="ingredient-list">
            {recipe.ingredients.map((ingredient, index) => (
              <li key={`${ingredient.foodId}-${index}`}>
                <strong>{ingredient.quantity.amount} {ingredient.quantity.unit}</strong>
                <span>{foodName(ingredient.foodId)}{ingredient.preparation ? ` · ${ingredient.preparation}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Ohje</h2>
          <ol className="step-list">
            {recipe.steps
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((step) => (
                <li key={step.position}>
                  <span>{step.instruction}</span>
                  {step.durationMinutes !== undefined && <small>{step.durationMinutes} min</small>}
                </li>
              ))}
          </ol>
        </section>
      </div>
      {recipe.source && <p className="source-note">Lähde: {recipe.source}</p>}
    </>
  );
}

function RecipeFormPage({
  recipes,
  foods,
  saveRecipe,
}: {
  recipes: Recipe[];
  foods: Food[];
  saveRecipe: (recipe: Recipe) => void;
}) {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const existing = recipes.find((recipe) => recipe.id === recipeId);
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [servings, setServings] = useState(existing?.defaultServings ?? 4);
  const [ingredientFoodId, setIngredientFoodId] = useState(existing?.ingredients[0]?.foodId ?? foods[0]?.id ?? "");
  const [ingredientAmount, setIngredientAmount] = useState(existing?.ingredients[0]?.quantity.amount ?? 1);
  const [ingredientUnit, setIngredientUnit] = useState(existing?.ingredients[0]?.quantity.unit ?? "g");
  const [stepsText, setStepsText] = useState(existing?.steps.map((step) => step.instruction).join("\n") ?? "");
  const [source, setSource] = useState(existing?.source ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !ingredientFoodId) return;
    const instructions = stepsText.split("\n").map((instruction) => instruction.trim()).filter(Boolean);
    const recipe: Recipe = {
      id: existing?.id ?? newId("recipe"),
      name: name.trim(),
      ...(description.trim() ? { description: description.trim() } : {}),
      ingredients: [{
        foodId: ingredientFoodId,
        quantity: { amount: ingredientAmount, unit: ingredientUnit },
        optional: false,
      }],
      steps: instructions.map((instruction, index) => ({ position: index + 1, instruction })),
      defaultServings: servings,
      ...(source.trim() ? { source: source.trim() } : {}),
    };
    saveRecipe(recipe);
    navigate(`/recipes/${recipe.id}`);
  }

  return (
    <form className="form-layout" onSubmit={submit}>
      <PageHeader title={existing ? "Muokkaa reseptiä" : "Uusi resepti"} eyebrow="Resepti" />
      <label htmlFor="recipe-name">Nimi</label>
      <input id="recipe-name" value={name} onChange={(event) => setName(event.target.value)} required />
      <label htmlFor="recipe-description">Kuvaus</label>
      <textarea id="recipe-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
      <label htmlFor="recipe-servings">Annosmäärä</label>
      <input id="recipe-servings" type="number" min="1" step="0.5" value={servings} onChange={(event) => setServings(Number(event.target.value))} />
      <fieldset className="form-fieldset">
        <legend>Pääaines</legend>
        <div className="field-row">
          <label>
            <span>Ruoka</span>
            <select value={ingredientFoodId} onChange={(event) => setIngredientFoodId(event.target.value)}>
              {foods.map((food) => <option key={food.id} value={food.id}>{food.name}</option>)}
            </select>
          </label>
          <label>
            <span>Määrä</span>
            <input type="number" min="0.1" step="0.1" value={ingredientAmount} onChange={(event) => setIngredientAmount(Number(event.target.value))} />
          </label>
          <label>
            <span>Yksikkö</span>
            <select value={ingredientUnit} onChange={(event) => setIngredientUnit(event.target.value)}>
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="piece">kpl</option>
            </select>
          </label>
        </div>
      </fieldset>
      <label htmlFor="recipe-steps">Vaiheet (yksi rivi = yksi vaihe)</label>
      <textarea id="recipe-steps" value={stepsText} onChange={(event) => setStepsText(event.target.value)} rows={6} />
      <label htmlFor="recipe-source">Lähde</label>
      <input id="recipe-source" value={source} onChange={(event) => setSource(event.target.value)} />
      <div className="form-actions">
        <button className="primary-button" type="submit">Tallenna resepti</button>
        <button className="text-button" type="button" onClick={() => navigate(-1)}>Peruuta</button>
      </div>
    </form>
  );
}

function FoodSetsPage({ foodSets, foods }: { foodSets: FoodSet[]; foods: Food[] }) {
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title="Ruuatsetit" eyebrow="Ruoka" action={<button className="primary-button" type="button" onClick={() => navigate("/food-sets/new")}>+ Uusi ruuatsetti</button>} />
      <div className="subnav" aria-label="Katalogiavataukset">
        <NavLink to="/foods">Ruoat</NavLink>
        <NavLink to="/recipes">Reseptit</NavLink>
        <NavLink to="/food-sets" end>Ruuatsetit</NavLink>
      </div>
      {foodSets.length === 0 ? (
        <EmptyState title="Ei ruuatsetteja" text="Luo ruuatsetti aamiaiseksi, välipalaksi tai illaksi." />
      ) : (
        <div className="card-grid">
          {foodSets.map((set) => (
            <button className="catalog-card" type="button" key={set.id} onClick={() => navigate(`/food-sets/${set.id}/edit`)}>
              <span className="food-icon" aria-hidden="true">S</span>
              <span>
                <strong>{set.name}</strong>
                <small>{mealLabels[set.mealType]} · {set.items.map((item) => foods.find((food) => food.id === item.foodId)?.name).filter(Boolean).join(", ")}</small>
              </span>
              <span aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function FoodSetFormPage({
  foodSets,
  foods,
  saveFoodSet,
}: {
  foodSets: FoodSet[];
  foods: Food[];
  saveFoodSet: (foodSet: FoodSet) => void;
}) {
  const { foodSetId } = useParams();
  const navigate = useNavigate();
  const existing = foodSets.find((set) => set.id === foodSetId);
  const [name, setName] = useState(existing?.name ?? "");
  const [mealType, setMealType] = useState(existing?.mealType ?? "breakfast");
  const [foodId, setFoodId] = useState(existing?.items[0]?.foodId ?? foods[0]?.id ?? "");
  const [amount, setAmount] = useState(existing?.items[0]?.quantity.amount ?? 1);
  const [unit, setUnit] = useState(existing?.items[0]?.quantity.unit ?? "piece");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !foodId) return;
    const foodSet: FoodSet = {
      id: existing?.id ?? newId("food-set"),
      name: name.trim(),
      mealType,
      items: [{ foodId, quantity: { amount, unit }, optional: false }],
    };
    saveFoodSet(foodSet);
    navigate("/food-sets");
  }

  return (
    <form className="form-layout" onSubmit={submit}>
      <PageHeader title={existing ? "Muokkaa ruuatsettiä" : "Uusi ruuatsetti"} eyebrow="Ruuatsetti" />
      <label htmlFor="set-name">Nimi</label>
      <input id="set-name" value={name} onChange={(event) => setName(event.target.value)} required />
      <label htmlFor="set-meal-type">Ateriatyyppi</label>
      <select id="set-meal-type" value={mealType} onChange={(event) => setMealType(event.target.value as FoodSet["mealType"])}>
        {Object.entries(mealLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <fieldset className="form-fieldset">
        <legend>Ruoka</legend>
        <div className="field-row">
          <label>
            <span>Ruoka</span>
            <select value={foodId} onChange={(event) => setFoodId(event.target.value)}>
              {foods.map((food) => <option key={food.id} value={food.id}>{food.name}</option>)}
            </select>
          </label>
          <label>
            <span>Määrä</span>
            <input type="number" min="0.1" step="0.1" value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
          </label>
          <label>
            <span>Yksikkö</span>
            <select value={unit} onChange={(event) => setUnit(event.target.value)}>
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="piece">kpl</option>
            </select>
          </label>
        </div>
      </fieldset>
      <div className="form-actions">
        <button className="primary-button" type="submit">Tallenna ruuatsetti</button>
        <button className="text-button" type="button" onClick={() => navigate(-1)}>Peruuta</button>
      </div>
    </form>
  );
}

function RotationsPage({
  rotations,
  setRotations,
  recipes,
  foodSets,
}: {
  rotations: Rotation[];
  setRotations: React.Dispatch<React.SetStateAction<Rotation[]>>;
  recipes: Recipe[];
  foodSets: FoodSet[];
}) {
  const [selectedId, setSelectedId] = useState(rotations[0]?.id ?? "");
  const selected = rotations.find((rotation) => rotation.id === selectedId) ?? rotations[0];

  function changeLength(length: number) {
    if (!selected) return;
    setRotations((current) => current.map((rotation) => rotation.id === selected.id
      ? { ...rotation, lengthWeeks: length as 1 | 2 | 3 | 4 }
      : rotation));
  }

  function changeSlot(slotIndex: number, value: string) {
    if (!selected) return;
    const [kind, id] = value.split(":");
    setRotations((current) => current.map((rotation) => rotation.id === selected.id
      ? {
          ...rotation,
          slots: rotation.slots.map((slot, index) => index === slotIndex
            ? {
                ...slot,
                fixed: true,
                item: kind === "recipe" ? { type: "recipe", recipeId: id ?? "" } : { type: "food_set", foodSetId: id ?? "" },
              }
            : slot),
        }
      : rotation));
  }

  function createRotation() {
    const rotation: Rotation = {
      id: newId("rotation"),
      name: "Uusi kierto",
      lengthWeeks: 1,
      mealTypes: ["dinner"],
      slots: [],
      active: false,
    };
    setRotations((current) => [...current, rotation]);
    setSelectedId(rotation.id);
  }

  if (!selected) {
    return (
      <>
        <PageHeader title="Kierto" action={<button className="primary-button" type="button" onClick={createRotation}>+ Uusi kierto</button>} />
        <EmptyState title="Ei kiertoa" text="Luo yhden tai useamman viikon ateriamalli." />
      </>
    );
  }

return (
    <>
      <PageHeader title="Kierto" eyebrow="Suunnitelma" action={<button className="primary-button" type="button" onClick={createRotation}>+ Uusi kierto</button>} />
      <div className="toolbar">
        {rotations.map((rotation) => (
          <button key={rotation.id} type="button" className={`segment ${rotation.id === selected.id ? "active" : ""}`} onClick={() => setSelectedId(rotation.id)}>
            {rotation.name}
          </button>
        ))}
      </div>
      <div className="rotation-controls">
        <label htmlFor="rotation-length">Pituus</label>
        <select id="rotation-length" value={selected.lengthWeeks} onChange={(event) => changeLength(Number(event.target.value))}>
          {[1, 2, 3, 4].map((length) => <option key={length} value={length}>{length} viikko{length === 1 ? "" : "a"}</option>)}
        </select>
        <span className={selected.active ? "status-pill active" : "status-pill"}>{selected.active ? "Aktiivinen" : "Luonnos"}</span>
      </div>
      <div className="rotation-grid" role="table" aria-label={`${selected.lengthWeeks} viikon kierto`}>
        {Array.from({ length: selected.lengthWeeks }, (_, weekIndex) => (
          <section className="rotation-week" key={weekIndex} role="row">
            <h2>{weekIndex + 1}. viikko</h2>
            {Array.from({ length: 7 }, (_, dayIndex) => {
              const slotIndex = selected.slots.findIndex((slot) => slot.week === weekIndex + 1 && slot.weekday === dayIndex + 1);
              const slot = slotIndex >= 0 ? selected.slots[slotIndex] : undefined;
              return (
                <div className="rotation-slot" role="cell" key={dayIndex}>
                  <strong>{weekDayLabels[dayIndex]}</strong>
                  {slot ? (
                    <>
                      <span>{mealLabels[slot.mealType]}</span>
                      <select aria-label={`Muokkaa ${weekDayLabels[dayIndex]} ateriaa`} value={slot.item.type === "recipe" ? `recipe:${slot.item.recipeId}` : `food_set:${slot.item.foodSetId}`} onChange={(event) => changeSlot(slotIndex, event.target.value)}>
                        {recipes.map((recipe) => <option key={recipe.id} value={`recipe:${recipe.id}`}>{recipe.name}</option>)}
                        {foodSets.map((set) => <option key={set.id} value={`food_set:${set.id}`}>{set.name}</option>)}
                      </select>
                      {slot.fixed && <small>Kiinnitetty</small>}
                    </>
                  ) : (
                    <select aria-label={`Lisää ${weekDayLabels[dayIndex]} ateria`} defaultValue="" onChange={(event) => {
                      if (!event.target.value) return;
                      const [kind, id] = event.target.value.split(":");
                      setRotations((current) => current.map((rotation) => rotation.id === selected.id
                        ? {
                            ...rotation,
                            slots: [...rotation.slots, {
                              week: weekIndex + 1,
                              weekday: dayIndex + 1,
                              mealType: "dinner",
                              item: kind === "recipe" ? { type: "recipe", recipeId: id ?? "" } : { type: "food_set", foodSetId: id ?? "" },
                              fixed: true,
                            }],
                          }
                        : rotation));
                    }}>
                      <option value="" disabled>Lisää</option>
                      {recipes.map((recipe) => <option key={recipe.id} value={`recipe:${recipe.id}`}>{recipe.name}</option>)}
                      {foodSets.map((set) => <option key={set.id} value={`food_set:${set.id}`}>{set.name}</option>)}
                    </select>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </div>
      {selected.slots.length === 0 && <EmptyState title="Tässä kierrossa ei ole vielä paikkoja" text="Valitse ateriapaikkaan resepti tai ruuatsetti." />}
    </>
  );
}

function ShoppingPage({
  shopping,
  setShopping,
  setError,
}: {
  shopping: ShoppingList;
  setShopping: React.Dispatch<React.SetStateAction<ShoppingList>>;
  setError: (message: string) => void;
}) {
  const [manualOpen, setManualOpen] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualAmount, setManualAmount] = useState(1);
  const [manualUnit, setManualUnit] = useState("piece");
  const [rangeFrom, setRangeFrom] = useState(shopping.from);
  const [rangeTo, setRangeTo] = useState(shopping.to);

  function togglePurchased(itemId: string) {
    setShopping((current) => ({
      ...current,
      items: current.items.map((item) => item.id === itemId ? { ...item, purchased: !item.purchased } : item),
    }));
  }

  function addManual(event: FormEvent) {
    event.preventDefault();
    if (!manualName.trim()) return;
    setShopping((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          id: newId("shopping"),
          name: manualName.trim(),
          requiredQuantity: { amount: manualAmount, unit: manualUnit },
          purchased: false,
          manual: true,
          sources: ["Lisätty käsin"],
        },
      ],
    }));
    setManualName("");
    setManualAmount(1);
    setManualOpen(false);
  }

  function removeItem(itemId: string) {
    setShopping((current) => ({ ...current, items: current.items.filter((item) => item.id !== itemId) }));
  }

  function generateList() {
    if (rangeTo < rangeFrom) {
      setError("Loppupäivä ei voi olla ennen alkupäivää.");
      return;
    }
    setShopping((current) => ({ ...current, from: rangeFrom, to: rangeTo, status: "open" }));
  }

  const purchasedCount = shopping.items.filter((item) => item.purchased).length;
  return (
    <>
      <PageHeader title="Ostoslista" eyebrow="Ostokset" action={<button className="primary-button" type="button" onClick={() => setManualOpen(true)}>+ Lisää tuote</button>} />
      <div className="shopping-toolbar">
        <label>
          <span>Alkaen</span>
          <input type="date" value={rangeFrom} onChange={(event) => setRangeFrom(event.target.value)} />
        </label>
        <label>
          <span>Päättyen</span>
          <input type="date" value={rangeTo} onChange={(event) => setRangeTo(event.target.value)} />
        </label>
        <button className="secondary-button" type="button" onClick={generateList}>Päivitä lista</button>
      </div>
      {manualOpen && (
        <form className="quick-panel" onSubmit={addManual}>
          <h2>Lisää käsin</h2>
          <div className="field-row">
            <label>
              <span>Tuote</span>
              <input autoFocus value={manualName} onChange={(event) => setManualName(event.target.value)} placeholder="Esim. maito" required />
            </label>
            <label>
              <span>Määrä</span>
              <input type="number" min="0.1" step="0.1" value={manualAmount} onChange={(event) => setManualAmount(Number(event.target.value))} />
            </label>
            <label>
              <span>Yksikkö</span>
              <select value={manualUnit} onChange={(event) => setManualUnit(event.target.value)}>
                <option value="piece">kpl</option>
                <option value="g">g</option>
                <option value="ml">ml</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="primary-button" type="submit">Lisää</button>
            <button className="text-button" type="button" onClick={() => setManualOpen(false)}>Peruuta</button>
          </div>
        </form>
      )}
      <div className="progress-row">
        <strong>{purchasedCount}/{shopping.items.length} ostettu</strong>
        <div className="progress-track" aria-label={`Ostoslistan edistyminen ${purchasedCount}/${shopping.items.length}`} role="progressbar" aria-valuemin={0} aria-valuemax={shopping.items.length} aria-valuenow={purchasedCount}>
          <span style={{ width: `${shopping.items.length ? (purchasedCount / shopping.items.length) * 100 : 0}%` }} />
        </div>
      </div>
      {shopping.items.length === 0 ? (
        <EmptyState title="Ostoslista on tyhjä" text="Lisää tuote käsin tai luo lista ateriasuunnitelmasta." />
      ) : (
        <ul className="shopping-list">
          {shopping.items.map((item) => (
            <li key={item.id} className={item.purchased ? "purchased" : ""}>
              <label>
                <input type="checkbox" checked={item.purchased} onChange={() => togglePurchased(item.id)} />
                <span className="custom-check" aria-hidden="true" />
                <span className="shopping-name">
                  <strong>{item.name}</strong>
                  <small>{item.requiredQuantity.amount} {item.requiredQuantity.unit} · {item.sources?.join(", ") ?? "Lisätty käsin"}</small>
                </span>
              </label>
              <button className="icon-button" type="button" aria-label={`Poista ${item.name}`} onClick={() => removeItem(item.id)}>×</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function PantryPage({
  pantry,
  setPantry,
  foods,
}: {
  pantry: PantryItem[];
  setPantry: React.Dispatch<React.SetStateAction<PantryItem[]>>;
  foods: Food[];
}) {
  const [editingId, setEditingId] = useState("");
  const [foodId, setFoodId] = useState(foods[0]?.id ?? "");
  const [amount, setAmount] = useState(1);
  const [unit, setUnit] = useState("g");
  const [location, setLocation] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  function openAdd() {
    setAddOpen(true);
    setEditingId("");
  }

  function editItem(item: PantryItem) {
    setEditingId(item.id);
    setFoodId(item.foodId);
    setAmount(item.quantity.amount);
    setUnit(item.quantity.unit);
    setLocation(item.location ?? "");
    setAddOpen(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (editingId) {
      setPantry((current) => current.map((item) => item.id === editingId
        ? { ...item, quantity: { amount, unit }, ...(location.trim() ? { location: location.trim() } : {}) }
        : item));
      setEditingId("");
      return;
    }
    setPantry((current) => [
      ...current,
      {
        id: newId("pantry"),
        foodId,
        quantity: { amount, unit },
        ...(location.trim() ? { location: location.trim() } : {}),
      },
    ]);
    setAddOpen(false);
  }

  function removeItem(itemId: string) {
    setPantry((current) => current.filter((item) => item.id !== itemId));
  }

  return (
    <>
      <PageHeader title="Kaappi" eyebrow="Pantry" action={<button className="primary-button" type="button" onClick={openAdd}>+ Lisää tavara</button>} />
      {(addOpen || editingId) && (
        <form className="quick-panel" onSubmit={submit}>
          <h2>{editingId ? "Muokkaa varastoa" : "Lisää varastoon"}</h2>
          {!editingId && (
            <label htmlFor="pantry-food">Ruoka</label>
          )}
          {!editingId && (
            <select id="pantry-food" value={foodId} onChange={(event) => setFoodId(event.target.value)}>
              {foods.map((food) => <option key={food.id} value={food.id}>{food.name}</option>)}
            </select>
          )}
          <div className="field-row">
            <label>
              <span>Määrä</span>
              <input type="number" min="0.1" step="0.1" value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
            </label>
            <label>
              <span>Yksikkö</span>
              <select value={unit} onChange={(event) => setUnit(event.target.value)}>
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="piece">kpl</option>
              </select>
            </label>
            <label>
              <span>Sijainti</span>
              <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Kaappi" />
            </label>
          </div>
          <div className="form-actions">
            <button className="primary-button" type="submit">Tallenna</button>
            <button className="text-button" type="button" onClick={() => { setEditingId(""); setAddOpen(false); }}>Peruuta</button>
          </div>
        </form>
      )}
      {pantry.length === 0 ? (
        <EmptyState title="Kaappi on tyhjä" text="Lisää käytettävissä oleva ruoka." />
      ) : (
        <div className="pantry-grid">
          {pantry.map((item) => (
            <article className="pantry-card" key={item.id}>
              <div>
                <h2>{foods.find((food) => food.id === item.foodId)?.name ?? "Ruoka"}</h2>
                <p>{item.quantity.amount} {item.quantity.unit} · {item.location ?? "Sijainti ei määritelty"}</p>
              </div>
              <div className="card-actions">
                <button className="text-button" type="button" onClick={() => editItem(item)}>Muokkaa</button>
                <button className="text-button danger" type="button" onClick={() => removeItem(item.id)}>Poista</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}



function HistoryPage({
  events,
  foods,
  recipes,
}: {
  events: EatingEvent[];
  foods: Food[];
  recipes: Recipe[];
}) {
  const [tab, setTab] = useState<"history" | "frequency" | "underused">("history");
  const activeEvents = events.filter((event) => !event.voidedAt);

  function itemName(item: EatingEvent["items"][number]): string {
    if (item.type === "recipe") return recipes.find((recipe) => recipe.id === item.recipeId)?.name ?? "Resepti";
    if (item.type === "food_set") return "Ruuatsetti";
    if (item.type === "food") return foods.find((food) => food.id === item.foodId)?.name ?? "Ruoka";
    return item.description;
  }

  function latestFor(itemType: "recipe" | "food", id: string): EatingEvent | undefined {
    return activeEvents.find((event) => event.items.some((item) => {
      if (itemType === "recipe") return item.type === "recipe" && item.recipeId === id;
      return item.type === "food" && item.foodId === id;
    }));
  }

  function daysSince(event?: EatingEvent): number | null {
    if (!event) return null;
    return Math.max(0, Math.floor((Date.now() - new Date(event.occurredAt).getTime()) / 86400000));
  }

  const subjects = [
    ...recipes.map((recipe) => ({
      id: recipe.id,
      type: "recipe" as const,
      name: recipe.name,
      category: recipe.categories?.[0] ?? "Resepti",
      latest: latestFor("recipe", recipe.id),
    })),
    ...foods.map((food) => ({
      id: food.id,
      type: "food" as const,
      name: food.name,
      category: food.category,
      latest: latestFor("food", food.id),
    })),
  ];

  return (
    <>
      <PageHeader title="Historia" eyebrow="Mitäs söimme" />
      <div className="subnav history-tabs" role="tablist" aria-label="Historian näkymät">
        <button type="button" role="tab" aria-selected={tab === "history"} className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>Viimeisimmät</button>
        <button type="button" role="tab" aria-selected={tab === "frequency"} className={tab === "frequency" ? "active" : ""} onClick={() => setTab("frequency")}>Syödyn määrä</button>
        <button type="button" role="tab" aria-selected={tab === "underused"} className={tab === "underused" ? "active" : ""} onClick={() => setTab("underused")}>Ei viime aikoina</button>
      </div>

      {tab === "history" && (
        activeEvents.length === 0 ? (
          <EmptyState title="Ei ruokahistoriaa" text="Palaa suunnitelmaan ja tallenna, mitä oikeasti syötiin." />
        ) : (
          <div className="history-list">
            {activeEvents.map((event) => (
              <article className="history-card" key={event.id}>
                <time dateTime={event.occurredAt}>
                  {new Intl.DateTimeFormat("fi-FI", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(event.occurredAt))}
                </time>
                <div>
                  <h2>{event.items.map(itemName).join(", ")}</h2>
                  <p>{event.source === "planned" ? "Suunniteltu ateria" : event.source === "unplanned" ? "Tallennettu ilman suunnitelmaa" : "Korvaava ateria"}</p>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {tab === "frequency" && (
        <div className="stat-list">
          {subjects.map((subject) => {
            const occurrenceCount = activeEvents.filter((event) => event.items.some((item) =>
              subject.type === "recipe"
                ? item.type === "recipe" && item.recipeId === subject.id
                : item.type === "food" && item.foodId === subject.id
            )).length;
            const last = daysSince(subject.latest);
            return (
              <article className="stat-card" key={`${subject.type}-${subject.id}`}>
                <div>
                  <h2>{subject.name}</h2>
                  <p>{subject.category}</p>
                </div>
                <div className="stat-value">
                  <strong>{occurrenceCount}</strong>
                  <span>{occurrenceCount === 1 ? "kerta" : "kertaa"}</span>
                </div>
                <p className="recency">{last === null ? "Ei koskaan tallennettu" : `${last} päivää sitten`}</p>
              </article>
            );
          })}
        </div>
      )}

      {tab === "underused" && (
        <div className="underused-list">
          {subjects
            .filter((subject) => subject.latest === undefined)
            .concat(subjects.filter((subject) => subject.latest !== undefined && (daysSince(subject.latest) ?? 0) >= 14))
            .map((subject) => (
              <article className="stat-card underused-card" key={`${subject.type}-${subject.id}`}>
                <div>
                  <h2>{subject.name}</h2>
                  <p>{subject.category}</p>
                </div>
                <p className="recency">
                  {subject.latest === undefined
                    ? "Ei koskaan tallennettu"
                    : `Ei syöty ${daysSince(subject.latest)} päivään`}
                </p>
              </article>
            ))}
          {subjects.every((subject) => subject.latest !== undefined && (daysSince(subject.latest) ?? 0) < 14) && (
            <EmptyState title="Kaikki on vielä tuoreessa käytössä" text="Ei 14 päivän aikaväliin perustuvaa alikäyttöä." />
          )}
        </div>
      )}
    </>
  );
}

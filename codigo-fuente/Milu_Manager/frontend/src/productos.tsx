function Catalog({
  recipes,
  go,
  markup,
  top,
  setTop,
  toppings,
  update,
}: {
  recipes: Recipe[];
  go: Navigate;
  markup: string;
  top: boolean;
  setTop: (v: boolean) => void;
  toppings: Topping[];
  update: (t: Topping) => void;
}) {
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState("Activos");
  const list = recipes.filter(
    (r) =>
      (r.name + " " + r.flavor).toLowerCase().includes(q.toLowerCase()) &&
      (filter === "Todos" || r.active === (filter === "Activos")),
  );
  return (
    <>
      <Heading
        title="Productos"
        desc="Recetas por variante, precios y toppings del negocio."
      >
        {!top && (
          <Btn kind="primary" icon="plus" onClick={() => go("receta")}>
            Nueva variante
          </Btn>
        )}
      </Heading>
      <Tabs
        current={top ? "Toppings" : "Productos y recetas"}
        names={["Productos y recetas", "Toppings"]}
        set={(s) => setTop(s === "Toppings")}
      />
      {top ? (
        <Toppings recipes={recipes} items={toppings} update={update} />
      ) : (
        <section className="card">
          <div className="filters">
            <Search value={q} set={setQ} label="Buscar producto o sabor" />
            <select
              aria-label="Disponibilidad"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {["Activos", "Inactivos", "Todos"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Producto y sabor",
                    "Unidad",
                    "Costo base",
                    "Precio base",
                    "Estado",
                    "Receta",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <b>{r.name}</b>
                      <small>{r.flavor}</small>
                    </td>
                    <td>{r.unit}</td>
                    <td>{money(base(r))}</td>
                    <td>{money(r.manual || withMarkup(base(r), markup))}</td>
                    <td>{r.active ? "Activo" : "Inactivo"}</td>
                    <td>
                      <button
                        className="link"
                        onClick={() => go("receta", r.id)}
                      >
                        Editar receta <Icon name="right" size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!list.length && (
            <Empty title="Sin variantes para mostrar">
              <Btn onClick={() => go("receta")}>Registrar producto</Btn>
            </Empty>
          )}
        </section>
      )}
    </>
  );
}
function AmountField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  required?: boolean;
}) {
  return (
    <Field label={label}>
      <DecimalInput
        value={value ? String(value / 100) : ""}
        required={required}
        positive={required}
        placeholder="0"
        change={(v) => onChange(toCents(v))}
      />
    </Field>
  );
}
const units: Measure[] = ["g", "kg", "ml", "L", "und"];
function RecipeEditor({
  source,
  recipes,
  markup,
  save,
  go,
}: {
  source?: Recipe;
  recipes: Recipe[];
  markup: string;
  save: (r: Recipe) => void;
  go: Navigate;
}) {
  const [r, set] = useState<Recipe>(() =>
    source
      ? { ...source, ingredients: source.ingredients.map((i) => ({ ...i })) }
      : {
          id: 0,
          name: "",
          flavor: "",
          unit: "unidad",
          ingredients: [{ name: "", qty: "", unit: "g", buy: "kg", price: 0 }],
          manual: 0,
          labor: 0,
          other: 0,
          active: true,
          version: 0,
        },
  );
  const [error, fail] = useState("");
  const [keys, setKeys] = useState(r.ingredients.map((_, i) => i));
  const nextKey = useRef(keys.length);
  const focusRow = useRef<number | null>(null);
  React.useLayoutEffect(() => {
    if (focusRow.current !== null) {
      document.getElementById("ingrediente-" + focusRow.current)?.focus();
      focusRow.current = null;
    }
  }, [keys]);
  const patch = (d: Partial<Recipe>) => {
    set({ ...r, ...d });
    fail("");
  };
  const edit = (index: number, d: Partial<Ingredient>) =>
    patch({
      ingredients: r.ingredients.map((v, i) =>
        i === index ? { ...v, ...d } : v,
      ),
    });
  const suggested = withMarkup(base(r), markup),
    applied = r.manual || suggested;
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!r.name.trim() || !r.flavor.trim())
      return fail("Escribe el nombre del producto y del sabor.");
    if (
      recipes.some(
        (v) =>
          v.id !== r.id &&
          v.name.toLowerCase() === r.name.trim().toLowerCase() &&
          v.flavor.toLowerCase() === r.flavor.trim().toLowerCase(),
      )
    )
      return fail("Ya existe esta combinación de producto y sabor.");
    if (
      !r.ingredients.length ||
      r.ingredients.some(
        (i) =>
          !i.name.trim() ||
          Number(i.qty) <= 0 ||
          dimension(i.unit) !== dimension(i.buy),
      )
    )
      return fail(
        "Revisa los ingredientes. Las unidades de uso y compra deben ser compatibles.",
      );
    if (applied <= 0) return fail("El precio de venta debe ser positivo.");
    save({
      ...r,
      name: r.name.trim(),
      flavor: r.flavor.trim(),
      version: r.version + 1,
    });
  }
  return (
    <>
      <button className="link back" onClick={() => go("productos")}>
        <Icon name="back" size={15} /> Productos
      </button>
      <Heading
        title={source ? "Editar receta" : "Nueva variante"}
        desc={
          source
            ? "Versión de muestra " +
              source.version +
              " · " +
              source.name +
              " / " +
              source.flavor
            : "Configura la receta para una unidad comercial."
        }
      />
      <form onSubmit={submit} className="work-grid">
        <div className="stack">
          <section className="card recipe-identity">
            <h2>Producto y sabor</h2>
            <div className="fields">
              <Field label="Producto">
                <input
                  list="nombres"
                  required
                  value={r.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
                <datalist id="nombres">
                  {[...new Set(recipes.map((v) => v.name))].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </datalist>
              </Field>
              <Field label="Sabor">
                <input
                  required
                  list="sabores"
                  value={r.flavor}
                  onChange={(e) => patch({ flavor: e.target.value })}
                />
                <datalist id="sabores">
                  {[...new Set(recipes.map((v) => v.flavor))].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </datalist>
              </Field>
              <Field label="Unidad comercial">
                <select
                  value={r.unit}
                  onChange={(e) => patch({ unit: e.target.value })}
                >
                  {["unidad", "docena", "evento"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <label className="check">
                <input
                  type="checkbox"
                  checked={r.active}
                  onChange={(e) => patch({ active: e.target.checked })}
                />
                Variante activa
              </label>
            </div>
          </section>
          <section className="card">
            <div className="card-head">
              <div>
                <h2>Ingredientes</h2>
                <p>
                  {r.ingredients.length} ingredientes por {r.unit} comercial.
                </p>
              </div>
              <Btn
                icon="plus"
                onClick={() => {
                  focusRow.current = nextKey.current;
                  setKeys([...keys, nextKey.current++]);
                  patch({
                    ingredients: [
                      ...r.ingredients,
                      { name: "", qty: "", unit: "g", buy: "kg", price: 0 },
                    ],
                  });
                }}
              >
                Ingrediente
              </Btn>
            </div>
            <div
              className="ingredient-scroll"
              role="region"
              aria-label="Tabla de ingredientes"
              tabIndex={0}
            >
              <table className="ingredient-table">
                <thead>
                  <tr>
                    {[
                      "Ingrediente",
                      "Cantidad",
                      "Uso",
                      "Precio compra ($)",
                      "Compra",
                      "Costo (COP)",
                      "",
                    ].map((title, i) => (
                      <th key={i} scope="col" aria-label={title || "Acciones"}>
                        {title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.ingredients.map((item, i) => {
                    const n = " · fila " + (i + 1);
                    const compatible =
                      dimension(item.unit) === dimension(item.buy);
                    return (
                      <tr key={keys[i]}>
                        <td>
                          <input
                            required
                            aria-label={"Nombre" + n}
                            id={"ingrediente-" + keys[i]}
                            value={item.name}
                            onChange={(e) => edit(i, { name: e.target.value })}
                          />
                        </td>
                        <td>
                          <DecimalInput
                            required
                            positive
                            precision={12}
                            aria-label={"Cantidad utilizada" + n}
                            value={item.qty}
                            change={(qty) => edit(i, { qty })}
                          />
                        </td>
                        <td>
                          <select
                            aria-label={"Unidad de uso" + n}
                            value={item.unit}
                            onChange={(e) =>
                              edit(i, { unit: e.target.value as Measure })
                            }
                          >
                            {units.map((u) => (
                              <option key={u}>{u}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <DecimalInput
                            required
                            aria-label={"Precio de compra" + n}
                            placeholder="0"
                            value={String(item.price / 100)}
                            change={(v) => edit(i, { price: toCents(v) })}
                          />
                        </td>
                        <td>
                          <select
                            aria-label={"Unidad de compra" + n}
                            value={item.buy}
                            aria-invalid={!compatible}
                            onChange={(e) =>
                              edit(i, { buy: e.target.value as Measure })
                            }
                          >
                            {units.map((u) => (
                              <option key={u}>{u}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {compatible ? (
                            money(ingredientCost(item))
                          ) : (
                            <small className="error">
                              Unidades incompatibles
                            </small>
                          )}
                        </td>
                        <td>
                          <Btn
                            icon="trash"
                            aria-label={"Quitar ingrediente " + (i + 1)}
                            onClick={() => {
                              focusRow.current =
                                keys[i + 1] ?? keys[i - 1] ?? null;
                              setKeys(keys.filter((_, j) => i !== j));
                              patch({
                                ingredients: r.ingredients.filter(
                                  (_, j) => i !== j,
                                ),
                              });
                            }}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <section className="card">
            <h2>Otros costos</h2>
            <div className="fields">
              <AmountField
                label="Mano de obra (COP)"
                value={r.labor}
                onChange={(v) => patch({ labor: v })}
              />
              <AmountField
                label="Indirectos (COP)"
                value={r.other}
                onChange={(v) => patch({ other: v })}
              />
            </div>
          </section>
        </div>
        <aside className="summary card">
          <h2>Precio de la variante</h2>
          {[
            ["Ingredientes", sum(r.ingredients.map(ingredientCost))],
            ["Costo base", base(r)],
            ["Sugerido (+" + markup.replace(".", ",") + " %)", suggested],
          ].map(([k, v]) => (
            <div key={k} className="line-between">
              <span>{k}</span>
              <b>{money(Number(v))}</b>
            </div>
          ))}
          <AmountField
            label="Precio manual opcional (COP)"
            value={r.manual}
            onChange={(v) => patch({ manual: v })}
          />
          <div className="balance">
            <span>Precio base</span>
            <strong>{money(applied)}</strong>
            <small>
              Utilidad por {r.unit}: {money(applied - base(r))}
            </small>
          </div>
          {applied < base(r) && (
            <p className="error">El precio está por debajo del costo.</p>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <Btn kind="primary" type="submit">
            Guardar versión de demo
          </Btn>
        </aside>
      </form>
    </>
  );
}
function Toppings({
  items,
  recipes,
  update,
}: {
  items: Topping[];
  recipes: Recipe[];
  update: (t: Topping) => void;
}) {
  const [id, select] = useState(items[0]?.id || 0),
    [q, search] = useState("");
  const item = items.find((t) => t.id === id);
  return (
    <div className="catalog-grid">
      <section className="card">
        <div className="card-head">
          <h2>Toppings universales</h2>
          <Btn
            icon="plus"
            aria-label="Nuevo topping"
            onClick={() => select(0)}
          />
        </div>
        <Search value={q} set={search} label="Buscar topping" />
        {items
          .filter((t) => t.name.toLowerCase().includes(q.toLowerCase()))
          .map((t) => (
            <button
              key={t.id}
              className={"choice " + (id === t.id ? "chosen" : "")}
              onClick={() => select(t.id)}
            >
              <span>
                <b>{t.name}</b>
                <small>{t.active ? "Universal" : "Inactivo"}</small>
              </span>
              {money(t.cost)}
            </button>
          ))}
      </section>
      <ToppingEditor
        key={id}
        item={item}
        recipes={recipes}
        save={(t) => {
          const next = {
            ...t,
            id: t.id || Math.max(0, ...items.map((v) => v.id)) + 1,
          };
          update(next);
          select(next.id);
        }}
      />
    </div>
  );
}
function ToppingEditor({
  item,
  recipes,
  save,
}: {
  item?: Topping;
  recipes: Recipe[];
  save: (t: Topping) => void;
}) {
  const [t, set] = useState<Topping>(
    item
      ? { ...item, rules: { ...item.rules } }
      : { id: 0, name: "", cost: 0, active: true, rules: {} },
  );
  const products = [...new Set(recipes.map((v) => v.name))];
  const [resetCost, resetInput] = useState(0);
  const [p, choose] = useState(products[0] || ""),
    [q, search] = useState(""),
    [msg, say] = useState("");
  const rule = t.rules[p],
    filtered = products.filter((n) =>
      n.toLowerCase().includes(q.toLowerCase()),
    );
  function patch(v: Partial<Topping>) {
    say("");
    set({ ...t, ...v });
  }
  function setRule(value: { available: boolean; cost: number | null } | null) {
    const rules = { ...t.rules };
    if (value) rules[p] = value;
    else delete rules[p];
    patch({ rules });
  }
  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          !t.name.trim() ||
          !t.cost ||
          Object.values(t.rules).some((r) => r.cost !== null && r.cost <= 0)
        ) {
          say("Revisa el nombre y los costos positivos.");
          return;
        }
        save(t);
        say("Cambios aplicados en esta demo.");
      }}
    >
      <div>
        <h2>{item ? "Editar topping" : "Nuevo topping"}</h2>
        <p>El costo universal se usa en todos los productos compatibles.</p>
      </div>
      <div className="fields">
        <Field label="Nombre del topping">
          <input
            required
            value={t.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </Field>
        <AmountField
          label="Costo universal (COP)"
          required
          value={t.cost}
          onChange={(v) => patch({ cost: v })}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={t.active}
            onChange={(e) => patch({ active: e.target.checked })}
          />
          Topping activo
        </label>
      </div>
      <hr />
      <div>
        <h2>Excepciones por producto</h2>
        <p>Deja el costo especial vacío para heredar el universal.</p>
      </div>
      <Search
        value={q}
        set={(v) => {
          search(v);
          choose(
            products.find((n) => n.toLowerCase().includes(v.toLowerCase())) ||
              "",
          );
        }}
        label="Buscar producto para la excepción"
      />
      {filtered.length > 0 ? (
        <>
          <div
            className="rule-list"
            role="group"
            aria-label="Costos por producto"
          >
            {filtered.map((name) => {
              const custom = t.rules[name]?.cost;
              const unavailable =
                !t.active || t.rules[name]?.available === false || !t.cost;
              const status = unavailable
                ? "No disponible"
                : custom != null
                  ? "Personalizado"
                  : "Universal";
              return (
                <button
                  type="button"
                  className="rule-row"
                  key={name}
                  aria-pressed={p === name}
                  onClick={() => choose(name)}
                >
                  <b>{name}</b>
                  <span
                    className={
                      "rule-state " +
                      (unavailable ? "blocked" : custom != null ? "custom" : "")
                    }
                  >
                    <Icon
                      size={14}
                      name={
                        unavailable
                          ? "stop"
                          : custom != null
                            ? "edit"
                            : "layers"
                      }
                    />
                    {status}
                  </span>
                  <span>{unavailable ? "—" : money(effective(t, name))}</span>
                </button>
              );
            })}
          </div>
          <h3>Excepción para {p}</h3>
          <label className="check">
            <input
              type="checkbox"
              checked={rule?.available !== false}
              onChange={(e) =>
                setRule({
                  cost: rule?.cost ?? null,
                  available: e.target.checked,
                })
              }
            />
            Disponible en este producto
          </label>
          <Field label="Costo especial opcional (COP)">
            <DecimalInput
              key={p + "-" + resetCost}
              positive
              value={rule?.cost != null ? String(rule.cost / 100) : ""}
              placeholder="Usar costo universal"
              change={(v) =>
                setRule({
                  available: rule?.available ?? true,
                  cost: v ? toCents(v) : null,
                })
              }
            />
          </Field>
          {rule && (
            <Btn
              onClick={() => {
                setRule(null);
                resetInput(resetCost + 1);
              }}
            >
              Quitar excepción
            </Btn>
          )}
        </>
      ) : (
        <p>Sin productos coincidentes.</p>
      )}
      <p>
        Los cambios aplican a líneas nuevas. Cada pedido conserva sus importes
        históricos.
      </p>
      {msg && <p role="status">{msg}</p>}
      <Btn kind="primary" type="submit">
        {item ? "Aplicar cambios en la demo" : "Agregar a la demo"}
      </Btn>
    </form>
  );
}

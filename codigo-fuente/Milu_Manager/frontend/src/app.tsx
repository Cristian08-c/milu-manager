declare const ReactDOM: {
  render: (ui: React.ReactElement, root: HTMLElement) => void;
};
const sections = [
  ["inicio", "Inicio", "home"],
  ["pedidos", "Pedidos", "bag"],
  ["productos", "Productos", "cake"],
  ["finanzas", "Finanzas", "chart"],
  ["ajustes", "Ajustes", "settings"],
];
function App() {
  const [done, setDone] = useState(() => readDemo("asistente", false)),
    [page, setPage] = useState(() =>
      readDemo("asistente", false) ? "inicio" : "asistente",
    ),
    [id, select] = useState(0);
  const [theme, setTheme] = useState<Theme>(() => readDemo("tema", "claro")),
    [collapsed, collapse] = useState(false),
    [settings, setSettings] = useState<Settings>(() =>
      readDemo("preferencias", standard),
    );
  const [empty, setEmpty] = useState(() => readDemo("vacio", false)),
    [orders, setOrders] = useState<Order[]>(() => (empty ? [] : seedOrders())),
    [recipes, setRecipes] = useState<Recipe[]>(empty ? [] : demoRecipes),
    [toppings, setToppings] = useState<Topping[]>(empty ? [] : demoToppings);
  const [top, setTop] = useState(false),
    [month, setMonth] = useState("2026-11"),
    [notice, notify] = useState(""),
    [lastCopy, recordCopy] = useState("");
  const drafts = useRef<Record<string, Draft>>({}),
    main = useRef<HTMLElement>(null);
  const module = ["nuevo", "editar", "ficha"].includes(page)
    ? "pedidos"
    : page === "receta"
      ? "productos"
      : page;
  const label =
    sections.find((s) => s[0] === module)?.[1] || "Asistente inicial";
  function preference(key: string, v: unknown) {
    if (!writeDemo(key, v))
      notify("La preferencia se aplicó solo durante esta sesión.");
  }
  function change(t: Theme) {
    setTheme(t);
    preference("tema", t);
  }
  React.useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  function go(p: string, i = 0) {
    setPage(p);
    select(i);
    notify("");
    if (p === "productos") setTop(false);
  }
  React.useLayoutEffect(() => {
    if (main.current) {
      main.current.scrollTop = 0;
      main.current.focus({ preventScroll: true });
    }
    document.title = label + " · Milú Manager";
  }, [page, id]);
  function swapScene(b: boolean) {
    setEmpty(b);
    preference("vacio", b);
    setOrders(b ? [] : seedOrders());
    setRecipes(b ? [] : demoRecipes);
    setToppings(b ? [] : demoToppings);
    drafts.current = {};
    recordCopy("");
    go("inicio");
  }
  function saveSettings(s: Settings) {
    setSettings(s);
    preference("preferencias", s);
  }
  function changeOrder(next: Order) {
    if (!active(next)) delete drafts.current[String(next.id)];
    setOrders((v) => v.map((o) => (o.id === next.id ? next : o)));
    notify("Ficha de demostración actualizada.");
  }
  function saveOrder(d: Draft, o?: Order) {
    const orderId = o?.id ?? Math.max(100, ...orders.map((v) => v.id)) + 1;
    const next: Order = {
      id: orderId,
      client: d.client.trim(),
      phone: d.phone,
      date: d.date,
      state: o?.state || "Pendiente",
      notes: d.notes,
      lines: d.lines,
      moves: o?.moves || [],
      history: [
        ...(o?.history || []),
        o ? "Pedido editado en la demo." : "Pedido creado en la demo.",
      ],
    };
    if (!o && toCents(d.advance) > 0)
      next.moves = [
        { date: TODAY, amount: toCents(d.advance), method: d.method },
      ];
    setOrders((v) =>
      o ? v.map((a) => (a.id === o.id ? next : a)) : [...v, next],
    );
    go("ficha", orderId);
    notify("Pedido confirmado en esta sesión de demo.");
  }
  const current = orders.find((o) => o.id === id);
  const themeButton = (
    <Btn
      aria-label={
        theme === "claro" ? "Cambiar a tema oscuro" : "Cambiar a tema claro"
      }
      title="Cambiar tema"
      icon={theme === "claro" ? "moon" : "sun"}
      kind="icon-only"
      onClick={() => change(theme === "claro" ? "oscuro" : "claro")}
    />
  );
  if (page === "asistente")
    return (
      <div className="first-run">
        <div className="first-bar">
          <span>
            <Icon name="spark" /> Milú Manager
          </span>
          {themeButton}
        </div>
        <Wizard
          initialEmpty={empty}
          settings={settings}
          theme={theme}
          change={change}
          cancel={done ? () => go("inicio") : undefined}
          finish={(s, b) => {
            saveSettings(s);
            setDone(true);
            preference("asistente", true);
            if (empty !== b) swapScene(b);
            else go("inicio");
          }}
        />
      </div>
    );
  return (
    <div className={"shell " + (collapsed ? "collapsed" : "")}>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <aside className="rail">
        <div className="rail-brand">
          <div className="brand-seal">
            <img src="__SELLO__" alt="" />
          </div>
          <div>
            <b>
              Milú <em>Manager</em>
            </b>
            <small>Un hechizo dulce</small>
          </div>
        </div>
        <div className="rail-divider" />
        <nav aria-label="Navegación principal">
          {sections.map(([p, l, icon]) => (
            <button
              key={p}
              title={l}
              aria-label={l}
              aria-current={p === module ? "page" : undefined}
              className={p === module ? "active" : ""}
              onClick={() => go(p)}
            >
              <Icon name={icon} size={20} />
              <span>{l}</span>
              {p === module && <i />}
            </button>
          ))}
        </nav>
        <div className="rail-end">
          <div className="demo-indicator">
            <span className="demo-icon">
              <Icon name="flask" />
            </span>
            <div>
              <b>Modo demostración</b>
              <small>Datos ficticios · sesión local</small>
            </div>
          </div>
          <button
            className="rail-toggle"
            aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
            onClick={() => collapse(!collapsed)}
          >
            <Icon name="panel" size={16} />
            <span>Contraer menú</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="toolbar">
          <div className="crumb">
            <Icon name="store" size={17} />
            <span>Mi repostería</span>
            <Icon name="right" size={13} />
            <b>{label}</b>
          </div>
          <div className="toolbar-right">
            <span className="demo-tag">
              <i />
              Demo
            </span>
            <span className="today">
              <Icon name="calendar" size={15} /> Jueves, 26 de noviembre de 2026
            </span>
            {themeButton}
          </div>
        </header>
        <main tabIndex={-1} ref={main} id="contenido">
          <div className="content">
            {page === "inicio" && (
              <Home
                orders={orders}
                recipes={recipes}
                month={month}
                setMonth={setMonth}
                go={go}
                name={settings.name}
              />
            )}
            {page === "pedidos" && (
              <Orders
                orders={orders}
                go={go}
                hasDraft={!!drafts.current.nuevo}
              />
            )}
            {(page === "nuevo" || (page === "editar" && current)) && (
              <FormOrder
                key={page + id}
                original={page === "editar" ? current : undefined}
                recipes={recipes}
                toppings={toppings}
                go={go}
                settings={settings}
                save={saveOrder}
                drafts={drafts.current}
              />
            )}
            {page === "ficha" && current && (
              <Detail
                key={id}
                o={current}
                go={go}
                change={changeOrder}
                methods={settings.methods}
              />
            )}
            {page === "productos" && (
              <Catalog
                go={go}
                recipes={recipes}
                markup={settings.markup}
                top={top}
                setTop={setTop}
                toppings={toppings}
                update={(t) =>
                  setToppings((v) =>
                    v.some((old) => old.id === t.id)
                      ? v.map((old) => (old.id === t.id ? t : old))
                      : [...v, t],
                  )
                }
              />
            )}
            {page === "receta" && (
              <RecipeEditor
                key={id}
                source={recipes.find((r) => r.id === id)}
                recipes={recipes}
                markup={settings.markup}
                go={go}
                save={(r) => {
                  setRecipes((v) =>
                    r.id
                      ? v.map((old) => (old.id === r.id ? r : old))
                      : [
                          ...v,
                          { ...r, id: Math.max(0, ...v.map((x) => x.id)) + 1 },
                        ],
                  );
                  go("productos");
                  notify("Receta aplicada en la demostración.");
                }}
              />
            )}
            {page === "finanzas" && (
              <Finance
                go={go}
                orders={orders}
                month={month}
                setMonth={setMonth}
              />
            )}
            {page === "ajustes" && (
              <SettingsScreen
                s={settings}
                theme={theme}
                change={change}
                save={saveSettings}
                go={go}
                empty={empty}
                lastCopy={lastCopy}
                recordCopy={recordCopy}
                switchScene={swapScene}
              />
            )}
          </div>
        </main>
        {notice && (
          <div role="status" className="toast">
            {notice}
            <button aria-label="Cerrar aviso" onClick={() => notify("")}>
              <Icon name="close" size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
ReactDOM.render(<App />, document.getElementById("root")!);

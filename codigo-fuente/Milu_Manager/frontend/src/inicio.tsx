type Navigate = (page: string, id?: number) => void;
function metrics(orders: Order[], month: string) {
  const sales = orders.filter(
    (o) => o.state === "Entregado" && o.delivered?.startsWith(month),
  );
  const moves = orders.flatMap((o) =>
    o.moves
      .filter((m) => m.date.startsWith(month))
      .map((m) => ({ ...m, id: o.id })),
  );
  const revenue = sum(sales.map(total)),
    cost = sum(sales.map(costOf));
  return {
    sales,
    moves,
    revenue,
    cost,
    profit: revenue - cost,
    cash: sum(moves.map((m) => m.amount)),
    debt: sum(orders.map(balance)),
    active: orders.filter(active).length,
  };
}
function SalesChart({ orders, month }: { orders: Order[]; month: string }) {
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(month + "-15T12:00:00Z");
    date.setUTCMonth(date.getUTCMonth() - 5 + i);
    return date.toISOString().slice(0, 7);
  });
  const values = months.map((m) => {
    const v = metrics(orders, m);
    return [v.revenue, v.cost, v.profit];
  });
  return <FinancialChart months={months} values={values}/>;
}
function Home({
  orders,
  recipes,
  month,
  setMonth,
  go,
  name,
}: {
  orders: Order[];
  recipes: Recipe[];
  month: string;
  setMonth: (s: string) => void;
  go: Navigate;
  name: string;
}) {
  const m = metrics(orders, month),
    upcoming = orders
      .filter(active)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const products = new Map<string, number>(),
    methods = new Map<string, number[]>();
  m.sales.forEach((o) =>
    o.lines.forEach((l) =>
      products.set(l.name, (products.get(l.name) || 0) + l.price * l.qty),
    ),
  );
  m.moves.forEach((m) => {
    const v = methods.get(m.method) || [0, 0];
    v[m.amount < 0 ? 1 : 0] += m.amount;
    methods.set(m.method, v);
  });
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="gold-rule" />
            {name}
          </span>
          <h1>Resumen de la repostería</h1>
          <p>Pedidos, entregas y cuentas de tu repostería.</p>
          <Btn
            kind="primary"
            icon={recipes.length ? "plus" : "cake"}
            onClick={() => go(recipes.length ? "nuevo" : "receta")}
          >
            {recipes.length ? "Nuevo pedido" : "Registrar primer producto"}
          </Btn>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit" />
          <div className="orbit second" />
          <span className="twinkle tw1">✧</span>
          <span className="twinkle tw2">✧</span>
          <span className="twinkle tw3">✦</span>
          <div className="medallion">
            <img src="__MARCA__" alt="" />
          </div>
        </div>
      </section>
      <div className="scope-grid">
        <section>
          <div className="section-title">
            <h2>Resumen del período</h2>
            <Period month={month} set={setMonth} />
          </div>
          <div className="stats period-stats">
            <Stat
              name="Ventas realizadas"
              value={money(m.revenue)}
              note="Por entrega real"
              icon="trend"
              tone="purple"
            />
            <Stat
              name="Utilidad realizada"
              value={money(m.profit)}
              note="Ventas menos costos"
              icon="leaf"
              tone="green"
            />
            <Stat
              name="Caja neta"
              value={money(m.cash)}
              note="Por fecha de movimiento"
              icon="wallet"
              tone="ochre"
            />
          </div>
        </section>
        <section className="global-scope">
          <div className="section-title">
            <h2>Situación global</h2>
          </div>
          <div className="stats global-stats">
            <Stat
              name="Saldo por cobrar"
              value={money(m.debt)}
              note="Cartera global"
              icon="coins"
              tone="rose"
            />
            <Stat
              name="Pedidos activos"
              value={String(m.active)}
              note="Todas las fechas"
              icon="bag"
              tone="blue"
            />
          </div>
        </section>
      </div>
      <div className="home-grid">
        <SalesChart orders={orders} month={month} />
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Próximas entregas</h2>
              <p>Por fecha programada</p>
            </div>
            <button className="link" onClick={() => go("pedidos")}>
              Ver pedidos <Icon name="arrow" size={15} />
            </button>
          </div>
          {upcoming.length ? (
            <div className="deliveries">
              {upcoming.slice(0, 4).map((o) => (
                <button key={o.id} onClick={() => go("ficha", o.id)}>
                  <span className="date-tile">
                    <b>{o.date.slice(-2)}</b>
                    <small>
                      {dayLabel(o.date, { month: "short" }).replace(".", "")}
                    </small>
                  </span>
                  <span className="delivery-label">
                    <b>{o.client}</b>
                    <small>{idText(o.id)}</small>
                  </span>
                  <Pill state={o.state} />
                  <Icon name="right" size={14} />
                </button>
              ))}
            </div>
          ) : (
            <Empty title="Sin entregas programadas">
              Aquí aparecerán los pedidos activos.
            </Empty>
          )}
        </section>
      </div>
      <div className="three">
        <section className="card">
          <h2>Estado de los pedidos</h2>
          <p>Por entrega programada</p>
          {STATES.map((s, i) => {
            const list = orders.filter((o) => o.date.startsWith(month));
            const n = list.filter((o) => o.state === s).length;
            return (
              <div className="meter-row" key={s}>
                <span>{s}</span>
                <span className="status-track" aria-hidden="true">
                  <i style={{ width: (n * 100) / (list.length || 1) + "%" }} />
                </span>
                <b>{n}</b>
              </div>
            );
          })}
        </section>
        <section className="card">
          <h2>Ventas por producto</h2>
          <p>Nombres al momento de la entrega</p>
          {products.size ? (
            [...products]
              .sort((a, b) => b[1] - a[1])
              .map(([n, v]) => (
                <div className="metric-breakdown" key={n}>
                  <div className="line-between">
                    <span>{n}</span>
                    <b>{money(v)}</b>
                  </div>
                  <div className="metric-track" aria-hidden="true">
                    <i
                      style={{
                        width:
                          (v * 100) / Math.max(1, ...products.values()) + "%",
                      }}
                    />
                  </div>
                </div>
              ))
          ) : (
            <Empty title="Sin ventas realizadas" />
          )}
        </section>
        <section className="card">
          <h2>Caja por método</h2>
          <p>Entradas y devoluciones del período</p>
          {methods.size ? (
            [...methods].map(([n, v]) => (
              <div key={n} className="metric-breakdown">
                <b>{n}</b>
                {v.map((value, i) => (
                  <div className="movement-line" key={i}>
                    <small>
                      <span>{i ? "Devoluciones" : "Entradas"}</span>
                      <b className={value < 0 ? "negative" : ""}>
                        {money(value)}
                      </b>
                    </small>
                    <div
                      className={"metric-track " + (i ? "out" : "")}
                      aria-hidden="true"
                    >
                      <i
                        style={{
                          width:
                            (Math.abs(value) * 100) /
                              Math.max(
                                1,
                                ...Array.from(methods.values())
                                  .flat()
                                  .map(Math.abs),
                              ) +
                            "%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ))
          ) : (
            <Empty title="Sin movimientos" />
          )}
        </section>
      </div>
    </>
  );
}

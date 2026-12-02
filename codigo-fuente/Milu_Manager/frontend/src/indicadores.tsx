function Stat({
  name,
  value,
  note,
  icon,
  tone,
}: {
  name: string;
  value: string;
  note: string;
  icon: string;
  tone: string;
}) {
  return (
    <div className={"stat " + tone}>
      <div className="stat-label">
        <span className="tile">
          <Icon name={icon} />
        </span>
        <span>{name}</span>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
const series = ["Ventas", "Costos", "Utilidad"];
function FinancialChart({months,values}:{months:string[];values:number[][]}) {
  const max = Math.max(10000, ...values.flat());
  const step = 10 ** Math.floor(Math.log10(max / 4));
  const top = Math.ceil(max / (4 * step)) * 4 * step;
  const bottom = Math.min(
    0,
    Math.floor(Math.min(...values.flat()) / (top / 4)) * (top / 4),
  );
  const range = top - bottom;
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Ventas, costos y utilidad</h2>
          <p>Por fecha real de entrega · últimos 6 meses</p>
        </div>
        <span className="subtle-unit">COP</span>
      </div>
      <div className="legend">
        {series.map((s, i) => (
          <span key={s}>
            <i className={"color" + i} />
            {s}
          </span>
        ))}
      </div>
      {values.flat().some((v) => v !== 0) ? (
        <div
          className="chart"
          role="img"
          aria-label={
            "Importes mensuales en COP. " +
            months
              .map(
                (m, i) =>
                  monthName(m) +
                  ", " +
                  series
                    .map((s, j) => s + " " + money(values[i][j]))
                    .join(", "),
              )
              .join(". ")
          }
        >
          <div className="axis">
            {[4, 3, 2, 1, 0].map((i) => (
              <span key={i}>
                {formatMoney.format((bottom + (range * i) / 4) / 100000)} mil
              </span>
            ))}
          </div>
          <div className="plot">
            <div className="gridlines">
              {[0, 1, 2, 3, 4].map((i) => (
                <i key={i} />
              ))}
            </div>
            {bottom < 0 && (
              <i
                className="chart-zero"
                style={{ bottom: (-bottom * 100) / range + "%" }}
              />
            )}
            {months.map((m, i) => (
              <div className="bar-group" key={m}>
                {values[i].map((v, j) => (
                  <div className="bar-column" key={j}>
                    <div
                      className={"bar color" + j}
                      style={{
                        height: (Math.abs(v) * 100) / range + "%",
                        bottom: ((Math.min(0, v) - bottom) * 100) / range + "%",
                      }}
                      title={series[j] + " · " + money(v)}
                    />
                  </div>
                ))}
                <small>
                  {dayLabel(m + "-01", { month: "short" }).replace(".", "")}
                </small>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <Empty title="Aún no hay entregas en este período" />
      )}
    </section>
  );
}

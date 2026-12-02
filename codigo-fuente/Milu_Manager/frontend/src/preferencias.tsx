type Theme = "claro" | "oscuro";
function Appearance({
  theme,
  change,
}: {
  theme: Theme;
  change: (t: Theme) => void;
}) {
  return (
    <div className="theme-options">
      {(["claro", "oscuro"] as Theme[]).map((t) => (
        <button
          type="button"
          aria-pressed={theme === t}
          className={"theme-choice " + t}
          key={t}
          onClick={() => change(t)}
        >
          <span className="mini">
            <i />
            <b />
            <b />
          </span>
          <span>
            <Icon name={t === "claro" ? "sun" : "moon"} size={15} />
            {t === "claro" ? "Claro" : "Oscuro"}
            {theme === t && <Icon name="check" size={15} />}
          </span>
        </button>
      ))}
    </div>
  );
}
function ConfigFields({
  step,
  s,
  set,
  theme,
  change,
}: {
  step: number;
  s: Settings;
  set: (v: Settings) => void;
  theme: Theme;
  change: (v: Theme) => void;
}) {
  const [method, edit] = useState("");
  const patch = (d: Partial<Settings>) => set({ ...s, ...d });
  if (step === 0)
    return (
      <div className="fields">
        <Field label="Nombre comercial">
          <input
            required
            value={s.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </Field>
        <Field label="Contacto (opcional)">
          <input
            value={s.contact}
            onChange={(e) => patch({ contact: e.target.value })}
          />
        </Field>
      </div>
    );
  if (step === 1)
    return (
      <div className="stack">
        <Field label="Recargo general sobre costo (%)">
          <DecimalInput
            required
            precision={4}
            value={s.markup}
            change={(markup) => patch({ markup })}
          />
        </Field>
        <div>
          <h3>Métodos de pago</h3>
          <div className="checks">
            {s.methods.map((m) => (
              <span className="method" key={m}>
                {m}
                <button
                  type="button"
                  aria-label={"Desactivar " + m}
                  onClick={() =>
                    patch({ methods: s.methods.filter((v) => v !== m) })
                  }
                >
                  <Icon name="close" size={13} />
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="actions">
          <input
            aria-label="Nombre del método"
            placeholder="Nuevo método"
            value={method}
            onChange={(e) => edit(e.target.value)}
          />
          <Btn
            disabled={
              !method.trim() ||
              s.methods.some(
                (v) => v.toLowerCase() === method.trim().toLowerCase(),
              )
            }
            onClick={() => {
              patch({ methods: [...s.methods, method.trim()] });
              edit("");
            }}
          >
            Agregar
          </Btn>
        </div>
      </div>
    );
  if (step === 2) return <Appearance theme={theme} change={change} />;
  return (
    <div className="stack">
      <p>
        Las copias locales previstas son diarias cuando hay cambios. Se
        conservarán siete diarias y cuatro semanales.
      </p>
      <FolderChoice
        backup
        value={s.backup}
        change={(backup) => patch({ backup })}
      />
      <small>
        Una copia en otra unidad ayuda ante la pérdida del disco principal.
      </small>
    </div>
  );
}

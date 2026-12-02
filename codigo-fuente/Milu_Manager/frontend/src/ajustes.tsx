function Wizard({
  settings,
  initialEmpty,
  theme,
  change,
  finish,
  cancel,
}: {
  settings: Settings;
  initialEmpty: boolean;
  theme: Theme;
  change: (t: Theme) => void;
  finish: (s: Settings, empty: boolean) => void;
  cancel?: () => void;
}) {
  const [step, move] = useState(0),
    [s, set] = useState({ ...settings }),
    [empty, choose] = useState(initialEmpty),
    [reset, askReset] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  React.useLayoutEffect(() => {
    if (previousStep.current !== step) stepHeading.current?.focus();
    previousStep.current = step;
  }, [step]);
  const labels = [
    "Tu repostería",
    "Precios y pagos",
    "Apariencia",
    "Copias y apertura",
  ];
  return (
    <div className="wizard">
      <div className="wizard-brand">
        <div className="wizard-seal">
          <img src="__MARCA__" alt="Logo de La Magia de Milú" />
        </div>
        <div>
          <span className="eyebrow">LA MAGIA DE MILÚ</span>
          <h1>Un hechizo dulce</h1>
          <p>Configuración inicial de tu repostería</p>
        </div>
      </div>
      <div className="wizard-body">
        <div className="wizard-steps">
          {labels.map((n, i) => (
            <span
              key={n}
              aria-current={i === step ? "step" : undefined}
              className={i <= step ? "done" : ""}
            >
              <i />
              {n}
            </span>
          ))}
        </div>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (step < 3) move(step + 1);
            else if (cancel && initialEmpty !== empty) askReset(true);
            else finish(s, empty);
          }}
        >
          <div>
            <span className="eyebrow">Paso {step + 1} de 4</span>
            <h2 tabIndex={-1} ref={stepHeading}>
              {
                [
                  "Bienvenida a Milú Manager",
                  "Precios y métodos de pago",
                  "Elige la apariencia",
                  "Respaldos y escenario",
                ][step]
              }
            </h2>
            <p>
              {
                [
                  "Usa datos ficticios para recorrer el prototipo.",
                  "El recargo se aplica sobre el costo de la receta.",
                  "Puedes cambiarlo después desde cualquier pantalla.",
                  "Elige cómo quieres empezar la revisión visual.",
                ][step]
              }
            </p>
          </div>
          <ConfigFields
            step={step}
            s={s}
            set={set}
            theme={theme}
            change={change}
          />
          {step === 3 && (
            <Field label="Escenario del prototipo">
              <select
                value={empty ? "empty" : "demo"}
                onChange={(e) => choose(e.target.value === "empty")}
              >
                <option value="demo">Repostería con datos ficticios</option>
                <option value="empty">Repostería vacía</option>
              </select>
            </Field>
          )}
          <div className="wizard-actions">
            {step > 0 ? (
              <Btn icon="back" onClick={() => move(step - 1)}>
                Atrás
              </Btn>
            ) : cancel ? (
              <Btn onClick={cancel}>Volver al inicio</Btn>
            ) : (
              <span />
            )}
            <Btn kind="primary" type="submit">
              {step < 3 ? "Continuar" : "Abrir Milú Manager"}{" "}
              <Icon name="arrow" size={16} />
            </Btn>
          </div>
        </form>
        {reset && (
          <Modal title="Cambiar escenario" close={() => askReset(false)}>
            <p>
              Se perderán los pedidos, las recetas y los borradores de esta
              sesión de demostración.
            </p>
            <div className="actions">
              <Btn onClick={() => askReset(false)}>Volver</Btn>
              <Btn kind="destructive" onClick={() => finish(s, empty)}>
                Reiniciar escenario
              </Btn>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}
function SettingsScreen({
  s,
  save,
  theme,
  change,
  go,
  switchScene,
  empty,
  lastCopy,
  recordCopy,
}: {
  s: Settings;
  save: (s: Settings) => void;
  theme: Theme;
  change: (v: Theme) => void;
  go: Navigate;
  switchScene: (b: boolean) => void;
  empty: boolean;
  lastCopy: string;
  recordCopy: (s: string) => void;
}) {
  const [edit, set] = useState({ ...s }),
    [msg, say] = useState(""),
    [modal, show] = useState("");
  return (
    <>
      <Heading
        title="Ajustes"
        desc="Preferencias de la repostería de demostración."
      />
      <div className="settings-grid">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            save(edit);
            say("Preferencias aplicadas en esta demo.");
          }}
        >
          {["Información del negocio", "Precios y métodos de pago"].map(
            (title, i) => (
              <section className="card stack" key={title}>
                <h2>{title}</h2>
                <ConfigFields
                  step={i}
                  s={edit}
                  set={(v) => {
                    set(v);
                    say("");
                  }}
                  theme={theme}
                  change={change}
                />
              </section>
            ),
          )}
          <section className="card stack" id="respaldos">
            <h2>Respaldos y restauración</h2>
            <ConfigFields
              step={3}
              s={edit}
              set={set}
              theme={theme}
              change={change}
            />
            <div className="backup-info">
              <small>Ubicación local prevista</small>
              <b>%LOCALAPPDATA%\MiluManager\backups</b>
              <small>Última simulación de respaldo</small>
              <b>{lastCopy || "Aún no se ha simulado una copia"}</b>
            </div>
            <div className="actions">
              <Btn icon="shield" onClick={() => show("Crear respaldo")}>
                Crear respaldo
              </Btn>
              <Btn kind="danger" onClick={() => show("Restaurar respaldo")}>
                Restaurar respaldo
              </Btn>
            </div>
          </section>
          <div className="actions">
            <Btn kind="primary" type="submit">
              Aplicar preferencias de demo
            </Btn>
            <small role="status">{msg}</small>
          </div>
        </form>
        <div className="stack">
          <section className="card stack">
            <h2>Apariencia</h2>
            <Appearance theme={theme} change={change} />
          </section>
          <section className="card stack">
            <h2>Revisión del prototipo</h2>
            <p>
              Fase visual 1.1 · datos de operación temporales. Usa únicamente
              ejemplos ficticios.
            </p>
            <Btn icon="book" onClick={() => go("asistente")}>
              Recorrer asistente inicial
            </Btn>
            <Btn icon="flask" onClick={() => show("Cambiar escenario")}>
              {empty ? "Ver repostería con ejemplos" : "Ver repostería vacía"}
            </Btn>
          </section>
        </div>
      </div>
      {modal && (
        <Modal title={modal} close={() => show("")}>
          {modal === "Cambiar escenario" ? (
            <>
              <p>
                Se reiniciarán los pedidos, recetas y borradores de esta sesión
                de demostración.
              </p>
              <Btn kind="destructive" onClick={() => switchScene(!empty)}>
                Abrir {empty ? "ejemplos" : "repostería vacía"}
              </Btn>
            </>
          ) : (
            <>
              <p>
                Vista previa de la fase visual. Los archivos son de ejemplo.
              </p>
              {modal === "Restaurar respaldo" ? (
                <div className="danger-note">
                  <b>Restaurar reemplazaría los datos de la repostería.</b>
                  <p>
                    Antes del reemplazo se validaría la copia y se crearía un
                    respaldo previo.
                  </p>
                </div>
              ) : (
                <p>Destino de la copia simulada</p>
              )}
              <div className="balance">
                <span>
                  {modal === "Restaurar respaldo"
                    ? "Archivo de ejemplo"
                    : "Ubicación de ejemplo"}
                </span>
                <b>
                  {edit.backup || "%LOCALAPPDATA%\\MiluManager\\backups"}
                  \Milú-demo.copia
                </b>
              </div>
              <div className="actions">
                <Btn onClick={() => show("")}>Cerrar vista previa</Btn>
                <Btn
                  kind={
                    modal === "Restaurar respaldo" ? "destructive" : "primary"
                  }
                  onClick={() => {
                    if (modal === "Crear respaldo")
                      recordCopy(
                        dayLabel(TODAY) +
                          " · " +
                          (edit.backup || "Carpeta local"),
                      );
                    say(
                      modal === "Crear respaldo"
                        ? "Copia simulada. No se creó un archivo."
                        : "Restauración simulada. Los datos de la sesión se conservan.",
                    );
                    show("");
                  }}
                >
                  {modal === "Restaurar respaldo"
                    ? "Simular restauración"
                    : "Simular copia"}
                </Btn>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}

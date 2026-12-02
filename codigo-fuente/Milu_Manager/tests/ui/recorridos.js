// Se inyecta solo en una copia de prueba, después del montaje de React.
function textContrast() {
  const context = document.createElement("canvas").getContext("2d");
  function rgb(color) {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return Array.from(context.getImageData(0, 0, 1, 1).data);
  }
  function luminance(c) {
    return c
      .slice(0, 3)
      .map((v) => v / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
  }
  const root = document.querySelector("dialog[open]") || document.body;
  const ratios = [],
    cache = new Map();
  for (const el of root.querySelectorAll("*")) {
    if (
      !el.getClientRects().length ||
      el.closest("[aria-hidden=true],:disabled,option,svg,script,style,.skip")
    )
      continue;
    if (
      !Array.from(el.childNodes).some(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
      ) &&
      !el.matches("input:not([type=checkbox]),select")
    )
      continue;
    const style = getComputedStyle(el);
    let bg = "";
    for (let parent = el; parent; parent = parent.parentElement) {
      const color = getComputedStyle(parent).backgroundColor;
      if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") {
        bg = color;
        break;
      }
    }
    const key = style.color + "-" + bg;
    if (!cache.has(key)) {
      const a = luminance(rgb(style.color)),
        b = luminance(rgb(bg || "white"));
      cache.set(key, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
    }
    const ratio = cache.get(key);
    const large =
      parseFloat(style.fontSize) >= 24 ||
      (parseFloat(style.fontSize) >= 18.67 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5))
      throw Error(
        "Contraste " +
          ratio.toFixed(2) +
          " en " +
          el.tagName +
          " " +
          el.textContent.slice(0, 35) +
          " " +
          key,
      );
    ratios.push(ratio);
  }
  return {
    elementos: ratios.length,
    minimo: Number(Math.min(...ratios).toFixed(2)),
  };
}
function exercise(view, dark, zoom) {
  const assertions = [];
  const assert = (test, label) => {
    if (!test) throw Error(label);
    assertions.push(label);
  };
  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const buttons = (root = document) =>
    Array.from(root.querySelectorAll("button"));
  function btn(s, root = document) {
    const b = buttons(root).find(
      (b) => norm(b.textContent) === s || b.getAttribute("aria-label") === s,
    );
    if (!b) throw Error("Botón ausente: " + s);
    return b;
  }
  function click(s, root) {
    const b = btn(s, root);
    if (b.disabled) throw Error("Botón deshabilitado: " + s);
    b.focus();
    b.click();
  }
  function field(s) {
    const label = Array.from(document.querySelectorAll("label")).find(
      (l) => l.firstElementChild?.textContent === s,
    );
    if (!label) {
      const input = document.querySelector(`[aria-label="${s}"]`);
      if (input) return input;
      throw Error("Falta campo " + s);
    }
    return label.querySelector("input,select");
  }
  function edit(el, value) {
    el.focus();
    const proto =
      el.tagName === "SELECT"
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(
      new Event(el.tagName === "SELECT" ? "change" : "input", {
        bubbles: true,
      }),
    );
  }
  const find = (s) => document.body.textContent.includes(s);
  const nav = (s) => click(s, document.querySelector("nav"));
  const form = () => document.querySelector("main form");
  const snap = () => {
    const node = document.querySelector("main");
    if (node) node.scrollTop = 0;
  };
  function key(el, value) {
    el.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: value,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  function chooseVariant(query) {
    const combo = field("Producto y sabor");
    combo.focus();
    edit(combo, query);
    key(combo, "Enter");
    assert(combo.value.includes(query), "Selección con Enter: " + query);
  }
  function chooseRule(name) {
    const row = Array.from(document.querySelectorAll(".rule-row")).find(
      (b) => b.querySelector("b").textContent === name,
    );
    row.click();
    return row;
  }
  try {
    if (zoom !== 1) document.documentElement.style.zoom = String(zoom);
    if (dark) click("Cambiar a tema oscuro");
    assert(find("Bienvenida a Milú Manager"), "Asistente inicial visible");
    if (view.startsWith("asistente")) {
      const step = Number(view.split("-")[1] || "1");
      for (let i = 1; i < step; i++) click("Continuar");
      assert(find("Paso " + step + " de 4"), "Paso solicitado del asistente");
      if (step === 4)
        edit(field("Carpeta externa de ejemplo (opcional)"), backupFolders[0]);
    } else {
      click("Continuar");
      click("Atrás");
      assert(
        field("Nombre comercial").value === "La Magia de Milú",
        "Retroceso conserva el nombre",
      );
      click("Continuar");
      click("Continuar");
      click("Continuar");
      if (view === "inicio-vacio")
        edit(field("Escenario del prototipo"), "empty");
      click("Abrir Milú Manager");
      assert(find("Resumen de la repostería"), "Asistente abre Inicio");
      if (view === "inicio-vacio")
        assert(
          find("Registrar primer producto") && find("Sin entregas programadas"),
          "Estado vacío y acción al catálogo",
        );
      if (
        [
          "pedidos",
          "ficha",
          "regresion",
          "abono",
          "cancelacion",
          "editar",
          "confirmar-edicion",
          "confirmar-entrega",
          "filtros-pedidos",
        ].includes(view)
      ) {
        nav("Pedidos");
        if (["filtros-pedidos", "regresion"].includes(view)) {
          edit(field("Entrega programada"), "Rango de fechas");
          edit(field("Desde"), "26/11/2026");
          edit(field("Hasta"), "28/11/2026");
          edit(field("Ordenar por"), "Mayor saldo");
          assert(
            document.querySelectorAll("tbody tr").length === 4,
            "Rango inclusivo por fecha programada",
          );
          const totals = [...document.querySelectorAll("tbody tr")].map((row) =>
            Number(row.lastChild.textContent.replace(/[^0-9]/g, "")),
          );
          assert(
            totals.every((n, i) => !i || n <= totals[i - 1]),
            "Saldo en orden descendente",
          );
        }
        if (!["pedidos", "filtros-pedidos"].includes(view)) {
          edit(document.querySelector("input[type=search]"), "Casa Magnolia");
          click("Activos");
          click(document.querySelector("tbody button").textContent);
          assert(find("Gestión del pedido"), "Búsqueda y apertura de ficha");
          if (view === "abono") {
            click("Registrar abono");
            edit(field("Valor del abono (COP)"), "12.500,50");
            edit(field("Método"), "Efectivo");
          }
          if (view === "confirmar-entrega") click("Marcar como entregado");
          if (view === "cancelacion") {
            click("Cancelar pedido");
            assert(
              btn("Confirmar cancelación").disabled,
              "Exige confirmar la devolución",
            );
            document.querySelector("dialog input[type=checkbox]").click();
          }
          if (["editar", "confirmar-edicion"].includes(view)) {
            click("Editar pedido");
            edit(field("Cantidad línea 1"), "3");
            if (view === "confirmar-edicion") click("Revisar pedido");
          }
        }
      }
      if (
        ["nuevo-mixto", "regresion", "confirmar-pedido", "selector"].includes(
          view,
        )
      ) {
        nav("Pedidos");
        click("Nuevo pedido");
        const name = field("Nombre del cliente");
        name.focus();
        for (const c of "Casa de muestra") edit(name, name.value + c);
        assert(
          name === document.activeElement && name.value === "Casa de muestra",
          "Escritura continua conserva nodo y foco",
        );
        document.querySelector("fieldset input").click();
        click("Agregar línea");
        chooseVariant("Chocolate");
        edit(field("Cantidad (docena)"), "2");
        click("Agregar línea");
        edit(field("Anticipo recibido (COP)"), "25000");
        edit(field("Método de pago"), "Transferencia");
        assert(
          document.querySelectorAll(".cart-line").length === 2,
          "Pedido mixto con topping y dos líneas",
        );
        if (view === "confirmar-pedido") click("Revisar pedido");
        if (view === "selector") {
          const combo = field("Producto y sabor");
          combo.focus();
          edit(combo, "a");
          key(combo, "ArrowDown");
        }
        if (view === "regresion") {
          edit(field("Cantidad (docena)"), "3");
          document.querySelector("fieldset input").click();
          assert(
            find("Borrador guardado") && find("Guardado simulado"),
            "Guardado del borrador señalado como simulado",
          );
          nav("Inicio");
          click("Nuevo pedido");
          assert(
            field("Nombre del cliente").value === "Casa de muestra",
            "Recuperación del borrador en sesión",
          );
          assert(
            field("Cantidad (docena)").value === "3" &&
              document.querySelector("fieldset input").checked &&
              find("Borrador recuperado"),
            "Selección parcial recuperada con el borrador",
          );
          click("Revisar pedido");
          const trigger = btn("Revisar pedido");
          click("Cerrar diálogo");
          assert(
            trigger === document.activeElement,
            "Cerrar la confirmación devuelve el foco a Revisar pedido",
          );
          click("Revisar pedido");
          click("Confirmar en la demo");
          assert(
            find("Casa de muestra") && find("Abonado"),
            "Confirmación abre ficha",
          );
          click("Registrar abono");
          edit(field("Valor del abono (COP)"), "1.000,25");
          edit(field("Método"), "Efectivo");
          click("Confirmar abono");
          assert(find(money(100025)), "Abono con miles y centavos colombianos");
          assert(find("Abono · Efectivo"), "Movimiento visible desde la ficha");
          click("Marcar como entregado");
          click("Confirmar entrega");
          assert(
            !buttons().some((b) => b.textContent === "Editar pedido") &&
              !!btn("Registrar abono"),
            "Entrega bloquea edición y permite cobrar saldo",
          );
          nav("Pedidos");
          click("Activos");
          click(document.querySelector("tbody button").textContent);
          click("Cancelar pedido");
          click("Volver a la ficha");
          assert(
            !!btn("Editar pedido"),
            "Volver desde cancelación conserva el pedido activo",
          );
          click("Cancelar pedido");
          document.querySelector("dialog input[type=checkbox]").click();
          click("Confirmar cancelación");
          assert(
            find("No aplica") && find("Devolución"),
            "Cancelación muestra devolución y estado financiero",
          );
          nav("Productos");
          click("Editar receta");
          edit(field("Cantidad utilizada · fila 1"), "750");
          edit(field("Unidad de compra · fila 1"), "L");
          assert(
            find("Unidades incompatibles"),
            "Unidades incompatibles visibles en la fila",
          );
          click("Guardar versión de demo");
          assert(
            find("Revisa los ingredientes"),
            "No se confirma una receta incompatible",
          );
          edit(field("Unidad de compra · fila 1"), "kg");
          click("Guardar versión de demo");
          click("Editar receta");
          assert(
            find("Versión de muestra 2"),
            "Edición de receta de demostración",
          );
          nav("Productos");
          click("Toppings");
          chooseRule("Ponqué");
          assert(
            chooseRule("Ponqué").textContent.includes("Personalizado"),
            "Excepción por producto",
          );
          click("Quitar excepción");
          click("Aplicar cambios en la demo");
          assert(
            chooseRule("Ponqué").textContent.includes("Universal"),
            "Retorno al costo universal",
          );
          nav("Finanzas");
          click("Caja");
          assert(find("Devolución"), "Informe de caja con salidas");
          click("Cuentas por cobrar");
          assert(find("Cartera global"), "Cartera global etiquetada");
          nav("Ajustes");
          click("Restaurar respaldo");
          assert(
            find("Vista previa de la fase visual"),
            "Restauración señalizada como vista previa",
          );
          click("Cerrar vista previa");
          click("Crear respaldo");
          click("Simular copia");
          assert(
            find("Copia simulada") && find("Carpeta local"),
            "Estado de la copia simulada",
          );
          nav("Finanzas");
          click("Exportar Excel");
          click("Simular exportación");
          click("Exportar Excel");
          click("Simular exportación");
          assert(
            find("¿Reemplazar el archivo de ejemplo?"),
            "Reemplazo exige confirmación",
          );
          click("Volver");
          click("Cerrar vista previa");
          nav("Pedidos");
          click("Nuevo pedido");
          click("Revisar pedido");
          assert(
            !form().checkValidity() && !document.querySelector("dialog"),
            "Campo obligatorio inválido impide confirmar",
          );
          edit(
            field("Nombre del cliente"),
            "Negocio con un nombre de demostración extenso para comprobar el espacio disponible",
          );
          click("Revisar pedido");
          assert(
            find("Añade al menos una línea"),
            "Error accesible por falta de líneas",
          );
          nav("Inicio");
          click("Período del informe: Noviembre de 2026");
          edit(field("Año"), "2027");
          click("Aplicar período");
          assert(
            find("Noviembre de 2027") &&
              find("Aún no hay entregas en este período"),
            "Período entre años con cartera global conservada",
          );
          click("Contraer menú");
          assert(
            document.querySelector(".shell").classList.contains("collapsed"),
            "Menú colapsable",
          );
        }
      }
      if (
        [
          "catalogo",
          "receta",
          "receta-15",
          "receta-30",
          "excepciones",
        ].includes(view)
      ) {
        nav("Productos");
        if (view.startsWith("receta")) {
          click("Editar receta");
          assert(
            field("Nombre · fila 1").value === "Harina de trigo",
            "Editor con desglose",
          );
          const n = Number(view.split("-")[1] || "5");
          const names = [
            "Leche",
            "Cacao",
            "Almendras",
            "Vainilla",
            "Canela",
            "Miel",
            "Nueces",
            "Coco",
            "Avena",
            "Arequipe",
            "Pasas",
            "Avellanas",
            "Pistachos",
            "Yogur",
            "Chocolate",
            "Panela",
            "Café",
            "Limón",
            "Naranja",
            "Fresas",
            "Moras",
            "Uvas",
            "Crema",
            "Sal",
            "Maicena",
          ];
          for (let row = 6; row <= n; row++) {
            click("Ingrediente");
            assert(
              field("Nombre · fila " + row) === document.activeElement,
              "Foco en nueva fila " + row,
            );
            edit(field("Nombre · fila " + row), names[row - 6]);
            edit(field("Cantidad utilizada · fila " + row), "25,5");
            edit(field("Precio de compra · fila " + row), "5.000");
          }
          assert(
            document.querySelectorAll(".ingredient-table tbody tr").length ===
              n,
            "Receta de " + n + " ingredientes",
          );
          if (n > 5) {
            const cell = field("Cantidad utilizada · fila " + n);
            cell.focus();
            assert(cell.value === "25,5", "Cantidad decimal colombiana");
            const table = document.querySelector(".ingredient-scroll");
            assert(
              table.scrollTop > 0,
              "Última fila visible mediante desplazamiento local",
            );
          }
        } else if (view === "excepciones") {
          click("Toppings");
          chooseRule("Ponqué");
          assert(
            ["No disponible", "Universal", "Personalizado"].every((t) =>
              document.querySelector(".rule-list").textContent.includes(t),
            ),
            "Tres estados de costo por producto",
          );
        }
      }
      if (["finanzas", "exportar", "exportar-consolidado"].includes(view)) {
        nav("Finanzas");
        if (view.startsWith("exportar")) {
          click("Informes y exportaciones");
          click("Exportar Excel");
          if (view === "exportar-consolidado")
            edit(field("Modalidad"), "Consolidada");
        }
      }
      if (["ajustes", "respaldos", "restaurar"].includes(view)) {
        nav("Ajustes");
        if (view !== "ajustes")
          edit(
            field("Carpeta externa de ejemplo (opcional)"),
            backupFolders[0],
          );
        if (view === "restaurar") click("Restaurar respaldo");
      }
    }
    snap();
    if (view === "nuevo-mixto")
      document.querySelector(".cart-line")?.scrollIntoView({ block: "center" });
    if (view.startsWith("receta-"))
      document
        .querySelector(".ingredient-scroll")
        .scrollIntoView({ block: "center" });
    if (view === "respaldos")
      document.querySelector("#respaldos").scrollIntoView({ block: "center" });
    if (view === "selector")
      field("Producto y sabor").scrollIntoView({ block: "center" });
    if (view === "excepciones") {
      const list = document.querySelector(".rule-list").getBoundingClientRect();
      if (list.bottom > innerHeight - 16)
        document.querySelector("main").scrollTop +=
          list.bottom - innerHeight + 24;
    }
    if (["nuevo-mixto", "receta-15", "receta-30"].includes(view)) {
      const rect = document
        .querySelector(".summary .balance")
        .getBoundingClientRect();
      assert(
        rect.top >= 0 && rect.bottom <= innerHeight,
        "Resumen económico visible durante el desplazamiento",
      );
    }
    const main = document.querySelector("main");
    assert(
      !/\btaller(?:es)?\b/i.test(document.body.innerText),
      "Terminología de repostería",
    );
    assert(
      document.documentElement.scrollWidth <= window.innerWidth + 1 &&
        (!main || main.scrollWidth <= main.clientWidth + 1),
      "Sin desbordamiento horizontal general",
    );
    requestAnimationFrame(() => {
      try {
        assert(
          document.documentElement.dataset.theme ===
            (dark ? "oscuro" : "claro"),
          "Tema solicitado activo",
        );
        if (view === "exportar")
          assert(
            document.querySelector("dialog")?.open,
            "Diálogo de exportación abierto",
          );
        const contraste = textContrast();
        dump(
          "MILU_RESULT " +
            JSON.stringify({
              view,
              dark,
              zoom,
              assertions,
              contraste,
              ok: true,
            }) +
            "\n",
        );
      } catch (e) {
        dump(
          "MILU_RESULT " +
            JSON.stringify({ view, error: String(e), ok: false }) +
            "\n",
        );
      }
    });
  } catch (e) {
    dump(
      "MILU_RESULT " +
        JSON.stringify({ view, error: String(e), assertions, ok: false }) +
        "\n",
    );
  }
}

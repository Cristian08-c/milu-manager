Attribute VB_Name = "mdlMiluOperaciones"
Option Explicit

Private Function Campo(ByVal s As Worksheet, ByVal fila As Long) As Variant
    Campo = s.Cells(fila, 2).Value
End Function

Private Function Activo(ByVal dato As Variant) As String
    Select Case CStr(dato)
        Case "Sí": Activo = "Disponible"
        Case "No": Activo = "Inactivo"
        Case Else: Fallar "Seleccione Sí o No."
    End Select
End Function

Public Function NombreTabla(ByVal tipo As String) As String
    Select Case tipo
        Case "Productos": NombreTabla = "tblProductos"
        Case "Sabores": NombreTabla = "tblSabores"
        Case "Toppings": NombreTabla = "tblToppings"
        Case "Métodos de pago": NombreTabla = "tblMetodosPago"
        Case Else: Fallar "Seleccione un catálogo."
    End Select
End Function

Public Sub CargarCatalogo()
    Dim s As Worksheet, r As Range
    Set s = Hoja("F Catalogos")
    Set r = Exigir(NombreTabla(CStr(Campo(s, 8))), Id(Campo(s, 9)))
    s.Range("B10").Value = r.Cells(1, 2).Value2
    s.Range("B11").Value = IIf(r.Cells(1, 3).Value2 = "Disponible", "Sí", "No")
    s.Range("B12").ClearContents
    If NombreTabla(CStr(Campo(s, 8))) = "tblToppings" Then s.Range("B12").Value = r.Cells(1, 4).Value2
    LimpiarMarca s.Name
End Sub

Public Sub GuardarCatalogo()
    Dim s As Worksheet, t As ListObject, r As Range, lr As ListRow
    Dim nombre As String, codigo As String, estado As String, universal As Currency
    Set s = Hoja("F Catalogos")
    Set t = Tabla(NombreTabla(CStr(Campo(s, 8))))
    nombre = Trim$(CStr(Campo(s, 10)))
    If Len(nombre) = 0 Or Len(nombre) > 150 Then Fallar "Escriba un nombre de hasta 150 caracteres."
    If t.Name = "tblToppings" And LCase$(nombre) = "sin topping" Then Fallar "Sin topping se representa con una selección vacía."
    codigo = Id(Campo(s, 9))
    estado = Activo(Campo(s, 11))
    If t.Name = "tblToppings" Then
        universal = Monto(Campo(s, 12), False)
        If universal <= 0 Then Fallar "El costo universal debe ser mayor que cero."
    ElseIf Len(Trim$(CStr(Campo(s, 12)))) > 0 Then
        Fallar "El costo universal se usa únicamente en Toppings."
    End If
    For Each lr In t.ListRows
        If StrComp(CStr(lr.Range.Cells(1, 2).Value2), nombre, vbTextCompare) = 0 And lr.Range.Cells(1, 1).Value2 <> codigo Then Fallar "El nombre ya existe."
    Next lr
    IniciarCambio
    If Len(codigo) = 0 Then
        codigo = NuevoId(t, "CAT")
        Set r = NuevaFila(t)
    Else
        Set r = Exigir(t.Name, codigo)
        RegistrarCambio r
    End If
    Escribir r, codigo, nombre, estado
    If t.Name = "tblToppings" Then r.Cells(1, 4).Value = universal
    ConfirmarCambio "Catálogo " & codigo
    LimpiarCatalogo
End Sub

Public Sub LimpiarCatalogo()
    With Hoja("F Catalogos")
        .Range("B9:B10,B12").ClearContents
        .Range("B11").Value = "Sí"
    End With
    LimpiarMarca "F Catalogos"
End Sub

Public Sub CargarCompat()
    Dim s As Worksheet, r As Range, p As Range, top As Range
    Set s = Hoja("F Compat")
    Set p = Exigir("tblProductos", Id(Campo(s, 8)))
    Set top = Exigir("tblToppings", Id(Campo(s, 9)))
    Set r = Buscar(Tabla("tblRecargoTopping"), CStr(p.Cells(1, 1).Value2), CStr(top.Cells(1, 1).Value2))
    s.Range("B10").ClearContents
    s.Range("B11").Value = "Sí"
    If Not r Is Nothing Then
        s.Range("B10").Value = r.Cells(1, 3).Value2
        s.Range("B11").Value = IIf(r.Cells(1, 4).Value2 = "Disponible", "Sí", "No")
    End If
    LimpiarMarca s.Name
End Sub

Public Sub GuardarCompat()
    Dim s As Worksheet, p As Range, top As Range, t As ListObject, r As Range, valor As Variant, estado As String
    Set s = Hoja("F Compat")
    Set p = Exigir("tblProductos", Id(Campo(s, 8)))
    Set top = Exigir("tblToppings", Id(Campo(s, 9)))
    estado = Activo(Campo(s, 11))
    valor = Empty
    If Len(Trim$(CStr(Campo(s, 10)))) > 0 Then
        valor = Monto(Campo(s, 10), False)
        If valor <= 0 Then Fallar "El costo especial debe ser mayor que cero o quedar vacío."
    End If
    ' El costo universal debe existir antes de habilitar una combinación.
    If estado = "Disponible" Then
        If Monto(top.Cells(1, 4).Value2, False) <= 0 Then Fallar "Configure primero un costo universal positivo."
    End If
    Set t = Tabla("tblRecargoTopping")
    Set r = Buscar(t, CStr(p.Cells(1, 1).Value2), CStr(top.Cells(1, 1).Value2))
    IniciarCambio
    If r Is Nothing Then
        Set r = NuevaFila(t)
    Else
        RegistrarCambio r
    End If
    Escribir r, p.Cells(1, 1).Value2, top.Cells(1, 1).Value2, valor, estado, p.Cells(1, 2).Value2, top.Cells(1, 2).Value2
    ConfirmarCambio "Compatibilidad " & CStr(p.Cells(1, 1).Value2) & " / " & CStr(top.Cells(1, 1).Value2)
    LimpiarCompat
End Sub

Public Sub LimpiarCompat()
    With Hoja("F Compat")
        .Range("B8:B10").ClearContents
        .Range("B11").Value = "Sí"
    End With
    LimpiarMarca "F Compat"
End Sub

Public Sub CargarVariante()
    Dim s As Worksheet, r As Range, p As Range, sabor As Range
    Set s = Hoja("F Costos")
    Set r = Exigir("tblCostoProductoSabor", Id(Campo(s, 8)))
    Set p = Exigir("tblProductos", r.Cells(1, 2).Value2)
    Set sabor = Exigir("tblSabores", r.Cells(1, 3).Value2)
    s.Range("B9").Value = p.Cells(1, 1).Value2 & " | " & p.Cells(1, 2).Value2
    s.Range("B10").Value = sabor.Cells(1, 1).Value2 & " | " & sabor.Cells(1, 2).Value2
    s.Range("B21").Value = r.Cells(1, 8).Value2
    s.Range("B22").Value = IIf(r.Cells(1, 9).Value2 = "Disponible", "Sí", "No")
    s.Range("B23").Value = "Sí"
    s.Range("B17:B20").ClearContents
    BorrarBorrador "BorradorCostos"
    PreverCosto
    LimpiarMarca s.Name
End Sub

Public Sub BorrarBorrador(ByVal nombre As String)
    Dim s As Worksheet
    Set s = Hoja(nombre)
    If Ultima(s) > 1 Then s.Rows("2:" & Ultima(s)).ClearContents
End Sub

Public Sub AnadirIngrediente()
    Dim s As Worksheet, b As Worksheet, n As Variant, u As String, v As Variant, nombre As String
    Set s = Hoja("F Costos")
    Set b = Hoja("BorradorCostos")
    nombre = Trim$(CStr(Campo(s, 12)))
    If Len(nombre) = 0 Or Len(nombre) > 150 Then Fallar "Introduzca el nombre del ingrediente."
    n = Numero(Campo(s, 13), False)
    If n <= 0 Then Fallar "La cantidad debe ser mayor que cero."
    u = CStr(Campo(s, 14))
    If u <> "g" And u <> "kg" And u <> "ml" And u <> "L" And u <> "und" Then Fallar "Seleccione la unidad."
    v = Numero(Campo(s, 15), False)
    Escribir b.Cells(Ultima(b) + 1, 1), nombre, n, u, v, Moneda(n * v)
    s.Range("B12:B15").ClearContents
    PreverCosto
End Sub

Public Sub QuitarIngrediente()
    EliminarBorrador "BorradorCostos", Hoja("F Costos").Range("B30")
    PreverCosto
End Sub

Private Sub Componentes(ByVal s As Worksheet, ByVal anterior As Range, ByRef mp As Currency, ByRef mo As Currency, ByRef ci As Currency)
    Dim b As Worksheet
    If Not anterior Is Nothing Then
        If Campo(s, 23) = "Sí" Then
            mp = anterior.Cells(1, 4).Value2
            mo = anterior.Cells(1, 5).Value2
            ci = anterior.Cells(1, 6).Value2
            Exit Sub
        End If
    End If
    Set b = Hoja("BorradorCostos")
    If Ultima(b) > 1 Then mp = Moneda(Application.Sum(b.Range("E2:E" & Ultima(b))))
    mo = Monto(Campo(s, 17))
    ci = Monto(Campo(s, 18)) + Monto(Campo(s, 19)) + Monto(Campo(s, 20))
End Sub

Public Sub PreverCosto()
    Dim s As Worksheet, r As Range, mp As Currency, mo As Currency, ci As Currency, costoBase As Currency, sugerido As Currency, definitivo As Currency
    Dim b As Worksheet, i As Long, fila As Long
    Set s = Hoja("F Costos")
    Set r = Buscar(Tabla("tblCostoProductoSabor"), Id(Campo(s, 8)))
    Componentes s, r, mp, mo, ci
    costoBase = Moneda(mp + mo + ci)
    sugerido = Moneda(CDec(costoBase) * (1 + Margen()))
    definitivo = sugerido
    If Len(CStr(Campo(s, 21))) > 0 Then definitivo = Monto(Campo(s, 21), False)
    s.Range("B25").Value = mp
    s.Range("B26").Value = costoBase
    s.Range("B27").Value = sugerido
    s.Range("B28").Value = definitivo
    s.Range("B29").Value = definitivo - costoBase
    Set b = Hoja("BorradorCostos")
    fila = Ultima(s, 4)
    If fila >= 26 Then s.Range("D26:H" & fila).ClearContents
    For i = 2 To Ultima(b)
        s.Cells(24 + i, 4).Resize(1, 5).Value = b.Cells(i, 1).Resize(1, 5).Value
    Next i
    If Ultima(b) > 1 Then s.Range("G26:H" & 24 + Ultima(b)).NumberFormat = "[$$-es-CO] #,##0.00"
End Sub

Public Sub GuardarVariante()
    Dim s As Worksheet, t As ListObject, r As Range, p As Range, sabor As Range, codigo As String
    Dim mp As Currency, mo As Currency, ci As Currency, costoBase As Currency, manual As Variant, definitivo As Currency
    Set s = Hoja("F Costos")
    Set t = Tabla("tblCostoProductoSabor")
    codigo = Id(Campo(s, 8))
    Set p = Exigir("tblProductos", Id(Campo(s, 9)), IIf(Len(codigo) = 0, 3, 0))
    Set sabor = Exigir("tblSabores", Id(Campo(s, 10)), IIf(Len(codigo) = 0, 3, 0))
    Set r = Buscar(t, p.Cells(1, 1).Value2, sabor.Cells(1, 1).Value2, 2)
    If r Is Nothing Then
        If Len(codigo) > 0 Then Fallar "La combinación de una variante guardada es permanente."
    Else
        If r.Cells(1, 1).Value2 <> codigo Then Fallar "La combinación ya existe. Cárguela para editar."
    End If
    If Application.CountA(s.Range("B12:B15")) > 0 Then Fallar "Añada o limpie el ingrediente que está editando."
    Componentes s, r, mp, mo, ci
    costoBase = Moneda(mp + mo + ci)
    manual = Campo(s, 21)
    If Len(CStr(manual)) > 0 Then manual = Monto(manual, False)
    definitivo = Precio(costoBase, 0, manual)
    IniciarCambio
    If r Is Nothing Then
        codigo = NuevoId(t, "VAR")
        Set r = NuevaFila(t)
    Else
        RegistrarCambio r
    End If
    Escribir r, codigo, p.Cells(1, 1).Value2, sabor.Cells(1, 1).Value2, mp, mo, ci, costoBase, manual, Activo(Campo(s, 22)), p.Cells(1, 2).Value2, sabor.Cells(1, 2).Value2
    ConfirmarCambio "Variante " & codigo
    LimpiarVariante
End Sub

Public Sub LimpiarVariante()
    Dim s As Worksheet
    Set s = Hoja("F Costos")
    s.Range("B8:B23,B30").ClearContents
    s.Range("B22").Value = "Sí"
    s.Range("B23").Value = "No"
    BorrarBorrador "BorradorCostos"
    PreverCosto
    LimpiarMarca s.Name
End Sub

Public Sub PreverAbono()
    Dim s As Worksheet, r As Range, pagado As Currency, total As Currency, lr As ListRow, i As Long
    Set s = Hoja("F Abono")
    If Ultima(s, 4) > 20 Then s.Range("D21:G" & Ultima(s, 4)).ClearContents
    If Len(Id(Campo(s, 8))) = 0 Then
        s.Range("B9:B12,B16").ClearContents
        Exit Sub
    End If
    Set r = Exigir("tblPedidos", Id(Campo(s, 8)))
    If r.Cells(1, 7).Value2 = "Cancelado" Then Fallar "El pedido está cancelado y no admite abonos."
    pagado = TotalPagos(r.Cells(1, 1).Value2)
    total = r.Cells(1, 8).Value2
    s.Range("B9").Value = "'" & r.Cells(1, 3).Value2
    s.Range("B10").Value = total
    s.Range("B11").Value = pagado
    s.Range("B12").Value = total - pagado
    s.Range("B16").Value = total - pagado - Monto(Campo(s, 14))
    i = 21
    For Each lr In Tabla("tblPagos").ListRows
        If lr.Range.Cells(1, 2).Value2 = r.Cells(1, 1).Value2 Then
            Escribir s.Cells(i, 4), lr.Range.Cells(1, 3).Value, lr.Range.Cells(1, 7).Value2, lr.Range.Cells(1, 6).Value2, lr.Range.Cells(1, 4).Value2
            i = i + 1
        End If
    Next lr
    If i > 21 Then
        s.Range("D21:D" & i - 1).NumberFormat = "dd/mm/yyyy"
        s.Range("G21:G" & i - 1).NumberFormat = "[$$-es-CO] #,##0.00"
    End If
End Sub

Public Sub GuardarAbono()
    Dim s As Worksheet, r As Range, codigo As String, v As Currency
    Set s = Hoja("F Abono")
    codigo = Id(Campo(s, 8))
    Set r = Exigir("tblPedidos", codigo)
    If r.Cells(1, 7).Value2 = "Cancelado" Then Fallar "El pedido está cancelado y no admite abonos."
    v = Monto(Campo(s, 14), False)
    If v <= 0 Or v > CCur(r.Cells(1, 8).Value2) - TotalPagos(codigo) Then Fallar "El abono debe ser positivo y no superar el saldo."
    IniciarCambio
    EscribirPago codigo, v, Id(Campo(s, 15)), "Abono"
    ConfirmarCambio "Abono del pedido " & codigo
    LimpiarAbono
End Sub

Public Sub LimpiarAbono()
    Hoja("F Abono").Range("B8:B17").ClearContents
    RefrescarPedidos "F Abono"
    PreverAbono
    LimpiarMarca "F Abono"
End Sub

Public Sub ConsultarEstado()
    Dim s As Worksheet, r As Range, total As Currency, abono As Currency
    Set s = Hoja("F Estados")
    Set r = Buscar(Tabla("tblPedidos"), Id(Campo(s, 8)))
    s.Range("B11:B14").ClearContents
    If r Is Nothing Then Exit Sub
    total = r.Cells(1, 8).Value2
    abono = TotalPagos(r.Cells(1, 1).Value2)
    s.Range("B11").Value = r.Cells(1, 7).Value2
    If r.Cells(1, 7).Value2 = "Cancelado" Then
        s.Range("B12").ClearContents
        s.Range("B14").Value = 0
    Else
        s.Range("B12").Value = EstadoPago(total, abono)
        s.Range("B14").Value = total - abono
    End If
    s.Range("B13").Value = r.Cells(1, 6).Value
End Sub

Public Sub GuardarEstado()
    Dim s As Worksheet, r As Range, t As ListObject, fila As Range, codigo As String, nuevo As String, anterior As String
    Set s = Hoja("F Estados")
    codigo = Id(Campo(s, 8))
    Set r = Exigir("tblPedidos", codigo)
    nuevo = CStr(Campo(s, 9))
    anterior = r.Cells(1, 7).Value2
    Select Case nuevo
        Case "Pendiente", "En preparación", "Listo para entregar", "Entregado", "Cancelado"
        Case Else: Fallar "Seleccione un estado operativo válido."
    End Select
    If anterior = nuevo Then
        LimpiarMarca s.Name
        Exit Sub
    End If
    If anterior = "Cancelado" Then Fallar "Un pedido cancelado no puede reactivarse."
    If Len(CStr(r.Cells(1, 6).Value2)) > 0 Then Fallar "La entrega registrada es definitiva en esta versión."
    If nuevo = "Cancelado" Then
        If MsgBox("Cancelar definitivamente el pedido. Confirme que ya devolvió todo el dinero recibido (" & FormatCurrency(TotalPagos(codigo)) & "). Excel solo registra la devolución. ¿Continuar?", vbYesNo + vbExclamation + vbDefaultButton2, "Confirmar cancelación") <> vbYes Then Exit Sub
    End If
    IniciarCambio
    RegistrarCambio r
    If nuevo = "Cancelado" Then RegistrarDevolucion codigo
    r.Cells(1, 7).Value = nuevo
    If nuevo = "Entregado" Then r.Cells(1, 6).Value = Date
    Set t = Tabla("tblEstados")
    Set fila = NuevaFila(t)
    Escribir fila, NuevoId(t, "EST"), codigo, Date, anterior, nuevo
    ConfirmarCambio "Estado del pedido " & codigo
    ConsultarEstado
    s.Range("B9").ClearContents
    LimpiarMarca s.Name
End Sub

Public Sub GuardarConfiguracion()
    Dim s As Worksheet, r As Range, y As Long, mes As Long, recargo As Variant, lr As ListRow
    Set s = Hoja("F Config")
    y = Cantidad(Campo(s, 8))
    mes = Cantidad(Campo(s, 9))
    If y < 1900 Or y > 9999 Or mes > 12 Then Fallar "Revise el año y el mes."
    recargo = Numero(Campo(s, 10), False)
    If recargo * CDec(10000) <> Fix(recargo * CDec(10000)) Then Fallar "El recargo admite cuatro decimales."
    IniciarCambio
    Set r = Hoja("Configuracion").Range("B7:B9")
    RegistrarCambio r
    r.Cells(1, 1).Value = recargo / CDec(100)
    r.Cells(2, 1).Value = y
    r.Cells(3, 1).Value = mes
    For Each lr In Tabla("tblCostoProductoSabor").ListRows
        If Len(CStr(lr.Range.Cells(1, 1).Value2)) > 0 Then
            recargo = Precio(CCur(lr.Range.Cells(1, 7).Value2), 0, lr.Range.Cells(1, 8).Value2)
        End If
    Next lr
    ConfirmarCambio "Configuración"
    LimpiarMarca s.Name
End Sub

Public Sub EliminarBorrador(ByVal hojaNombre As String, ByVal selector As Range)
    Dim b As Worksheet, fila As Long
    Set b = Hoja(hojaNombre)
    fila = Ultima(b)
    If fila = 1 Then Exit Sub
    If Len(CStr(selector.Value2)) > 0 Then
        fila = Cantidad(selector.Value2) + 1
        If fila > Ultima(b) Then Fallar "Ese número no está en el borrador."
    End If
    b.Rows(fila).Delete
    selector.ClearContents
End Sub

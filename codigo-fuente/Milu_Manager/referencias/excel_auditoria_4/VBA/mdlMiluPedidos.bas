Attribute VB_Name = "mdlMiluPedidos"
Option Explicit

Public Function Adicional(ByVal producto As String, ByVal topping As String) As Currency
    Dim r As Range, top As Range, p As Range, universal As Currency
    Set p = Exigir("tblProductos", producto, 3)
    Set top = Exigir("tblToppings", topping, 3)
    universal = Monto(top.Cells(1, 4).Value2, False)
    If universal <= 0 Then Fallar "Configure un costo universal positivo para este topping."
    Adicional = universal
    Set r = Buscar(Tabla("tblRecargoTopping"), producto, topping)
    If Not r Is Nothing Then
        If r.Cells(1, 4).Value2 <> "Disponible" Then Fallar "El topping no está disponible para este producto."
        If Len(Trim$(CStr(r.Cells(1, 3).Value2))) > 0 Then
            Adicional = Monto(r.Cells(1, 3).Value2, False)
            If Adicional <= 0 Then Fallar "El costo especial debe ser positivo."
        End If
    End If
End Function

Public Function ToppingDisponible(ByVal producto As String, ByVal topping As String) As Boolean
    Dim importe As Currency
    On Error GoTo NoDisponible
    importe = Adicional(producto, topping)
    ToppingDisponible = (importe > 0)
NoDisponible:
End Function

Private Function VariantePedido(ByVal codigo As String) As Range
    Dim r As Range, verificador As Range
    Set r = Exigir("tblCostoProductoSabor", codigo, 9)
    Set verificador = Buscar(Tabla("tblCostoProductoSabor"), r.Cells(1, 2).Value2, r.Cells(1, 3).Value2, 2)
    Set verificador = Exigir("tblProductos", r.Cells(1, 2).Value2, 3)
    Set verificador = Exigir("tblSabores", r.Cells(1, 3).Value2, 3)
    Set VariantePedido = r
End Function

Private Function SumaToppings(ByVal producto As String, ByVal ids As String) As Currency
    Dim t As Variant, vistos As String
    If Len(ids) = 0 Then Exit Function
    For Each t In Split(ids, ",")
        If InStr(vistos, "," & t & ",") > 0 Then Fallar "No repita un topping en la misma línea."
        vistos = vistos & "," & t & ","
        SumaToppings = SumaToppings + Adicional(producto, CStr(t))
    Next t
    SumaToppings = Moneda(SumaToppings)
End Function

Public Sub AnadirTopping()
    Dim s As Worksheet, v As Range, idTop As String, actual As String, importe As Currency
    Set s = Hoja("F Pedido")
    Set v = VariantePedido(Id(s.Range("B14").Value2))
    idTop = Id(s.Range("B16").Value2)
    If Len(idTop) = 0 Then Fallar "Seleccione un topping."
    actual = CStr(s.Range("H17").Value2)
    If InStr("," & actual & ",", "," & idTop & ",") > 0 Then Fallar "El topping ya está seleccionado."
    importe = Adicional(CStr(v.Cells(1, 2).Value2), idTop)
    If Len(actual) > 0 Then actual = actual & ","
    s.Range("H17").Value = actual & idTop
    s.Range("B16").ClearContents
    PreverPedido
End Sub

Public Sub QuitarTopping()
    Dim s As Worksheet, ids As String, pos As Long
    Set s = Hoja("F Pedido")
    ids = CStr(s.Range("H17").Value2)
    pos = InStrRev(ids, ",")
    If pos > 0 Then
        s.Range("H17").Value = Left$(ids, pos - 1)
    Else
        s.Range("H17").ClearContents
    End If
    PreverPedido
End Sub

Public Sub AnadirLinea()
    Dim s As Worksheet, b As Worksheet, r As Range, n As Long, pu As Currency, ids As String
    Set s = Hoja("F Pedido")
    Set b = Hoja("BorradorPedido")
    Set r = VariantePedido(Id(s.Range("B14").Value2))
    n = Cantidad(s.Range("B15").Value2)
    ids = CStr(s.Range("H17").Value2)
    If Len(CStr(s.Range("B16").Value2)) > 0 Then Fallar "Añada el topping seleccionado o borre su selección."
    pu = Precio(Monto(r.Cells(1, 7).Value2, False), SumaToppings(CStr(r.Cells(1, 2).Value2), ids), r.Cells(1, 8).Value2)
    Escribir b.Cells(Ultima(b) + 1, 1), r.Cells(1, 1).Value2, n, ids, s.Range("B14").Value2, pu, Moneda(CDec(pu) * n)
    s.Range("B14:B16,H17").ClearContents
    RefrescarCompatibles
    PreverPedido
End Sub

Public Sub QuitarLinea()
    EliminarBorrador "BorradorPedido", Hoja("F Pedido").Range("B24")
    PreverPedido
End Sub

Private Function NombresTop(ByVal ids As String) As String
    Dim t As Variant, r As Range
    If Len(ids) = 0 Then
        NombresTop = "Sin topping"
        Exit Function
    End If
    For Each t In Split(ids, ",")
        Set r = Exigir("tblToppings", CStr(t))
        If Len(NombresTop) > 0 Then NombresTop = NombresTop & ", "
        NombresTop = NombresTop & r.Cells(1, 2).Value2
    Next t
End Function

Public Sub PreverPedido()
    Dim s As Worksheet, b As Worksheet, r As Range, total As Currency, anticipo As Currency
    Dim unitario As Currency, ids As String, i As Long, destino As Long, n As Long
    Set s = Hoja("F Pedido")
    Set b = Hoja("BorradorPedido")
    s.Range("B17").Value = "'" & NombresTop(CStr(s.Range("H17").Value2))
    s.Range("B22").ClearContents
    Set r = Buscar(Tabla("tblCostoProductoSabor"), Id(s.Range("B14").Value2))
    If Not r Is Nothing Then
        ids = CStr(s.Range("H17").Value2)
        unitario = Precio(Monto(r.Cells(1, 7).Value2, False), SumaToppings(CStr(r.Cells(1, 2).Value2), ids), r.Cells(1, 8).Value2)
        s.Range("B22").Value = unitario
    End If
    For i = 2 To Ultima(b)
        Set r = VariantePedido(CStr(b.Cells(i, 1).Value2))
        n = Cantidad(b.Cells(i, 2).Value2)
        unitario = Precio(Monto(r.Cells(1, 7).Value2, False), SumaToppings(CStr(r.Cells(1, 2).Value2), CStr(b.Cells(i, 3).Value2)), r.Cells(1, 8).Value2)
        b.Cells(i, 5).Value = unitario
        b.Cells(i, 6).Value = Moneda(CDec(unitario) * n)
        total = total + CCur(b.Cells(i, 6).Value2)
    Next i
    anticipo = Monto(s.Range("B19").Value2)
    s.Range("B18").Value = total
    s.Range("B21").Value = total - anticipo
    destino = Ultima(s, 4)
    If destino > 26 Then s.Range("D27:H" & destino).ClearContents
    For i = 2 To Ultima(b)
        Escribir s.Cells(25 + i, 4), b.Cells(i, 4).Value2, b.Cells(i, 2).Value2, NombresTop(CStr(b.Cells(i, 3).Value2)), b.Cells(i, 5).Value2, b.Cells(i, 6).Value2
    Next i
    If Ultima(b) > 1 Then s.Range("G27:H" & (25 + Ultima(b))).NumberFormat = "[$$-es-CO] #,##0.00"
End Sub

Public Sub LimpiarPedido()
    Dim s As Worksheet
    Set s = Hoja("F Pedido")
    s.Range("B8:B24,H17").ClearContents
    BorrarBorrador "BorradorPedido"
    RefrescarCompatibles
    PreverPedido
    LimpiarMarca s.Name
End Sub

Public Sub GuardarPedido()
    Dim s As Worksheet, b As Worksheet, v As Range, r As Range, p As Range, sa As Range, top As Range
    Dim tp As ListObject, td As ListObject, tt As ListObject, i As Long, n As Long, entrega As Date
    Dim cliente As String, tel As String, obs As String, codigo As String, d As String, ids As String, t As Variant
    Dim total As Currency, costo As Currency, cb As Currency, ct As Currency, cu As Currency, pu As Currency, ini As Currency
    Set s = Hoja("F Pedido")
    Set b = Hoja("BorradorPedido")
    cliente = Trim$(CStr(s.Range("B8").Value2))
    tel = Trim$(CStr(s.Range("B9").Value2))
    obs = Trim$(CStr(s.Range("B11").Value2))
    If Len(cliente) = 0 Or Len(cliente) > 200 Then Fallar "Introduzca el nombre del cliente."
    If Len(tel) > 50 Then Fallar "Revise el teléfono."
    If Not IsDate(s.Range("B10").Value) Then Fallar "Introduzca la fecha programada."
    entrega = DateValue(s.Range("B10").Value)
    If entrega < Date Then Fallar "La entrega programada no puede ser anterior al registro."
    If Ultima(b) = 1 Then Fallar "Añada al menos un producto."
    If Application.CountA(s.Range("B14:B16")) > 0 Then Fallar "Añada o limpie la línea que está editando."
    PreverPedido
    total = Monto(s.Range("B18").Value2, False)
    ini = Monto(s.Range("B19").Value2)
    If ini > total Then Fallar "El anticipo no puede superar el total."
    Set tp = Tabla("tblPedidos")
    Set td = Tabla("tblDetallePedidos")
    Set tt = Tabla("tblDetalleToppings")
    IniciarCambio
    codigo = NuevoId(tp, "PED")
    Set r = NuevaFila(tp)
    Escribir r, codigo, Date, cliente, tel, entrega, Empty, "Pendiente", total, 0, obs
    For i = 2 To Ultima(b)
        Set v = VariantePedido(CStr(b.Cells(i, 1).Value2))
        Set p = Exigir("tblProductos", v.Cells(1, 2).Value2, 3)
        Set sa = Exigir("tblSabores", v.Cells(1, 3).Value2, 3)
        n = Cantidad(b.Cells(i, 2).Value2)
        ids = CStr(b.Cells(i, 3).Value2)
        cb = Monto(v.Cells(1, 7).Value2, False)
        ct = SumaToppings(CStr(p.Cells(1, 1).Value2), ids)
        cu = Moneda(cb + ct)
        pu = Precio(cb, ct, v.Cells(1, 8).Value2)
        d = NuevoId(td, "DET")
        Dim dr As Range, lt As Range
        Set dr = NuevaFila(td)
        Escribir dr, d, codigo, v.Cells(1, 1).Value2, p.Cells(1, 2).Value2, sa.Cells(1, 2).Value2, n, cb, ct, cu, pu, Margen(), Moneda(CDec(cu) * n), Moneda(CDec(pu) * n), Moneda(CDec(pu - cu) * n)
        costo = costo + Moneda(CDec(cu) * n)
        If Len(ids) > 0 Then
            For Each t In Split(ids, ",")
                Set top = Exigir("tblToppings", CStr(t), 3)
                Set lt = NuevaFila(tt)
                Escribir lt, NuevoId(tt, "ADT"), d, CStr(t), top.Cells(1, 2).Value2, Adicional(CStr(p.Cells(1, 1).Value2), CStr(t))
            Next t
        End If
    Next i
    r.Cells(1, 9).Value = Moneda(costo)
    If ini > 0 Then EscribirPago codigo, ini, Id(s.Range("B20").Value2), "Anticipo"
    ConfirmarCambio "Pedido " & codigo
    LimpiarPedido
End Sub

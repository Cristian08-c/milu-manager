Attribute VB_Name = "mdlMiluInformes"
Option Explicit

Private Function MesEn(ByVal fecha As Variant, ByVal y As Long, ByVal mes As Long) As Boolean
    If Len(CStr(fecha)) = 0 Then Exit Function
    If IsDate(fecha) Then
        MesEn = Year(CDate(fecha)) = y And Month(CDate(fecha)) = mes
    End If
End Function

Private Sub LimpiarVista(ByVal t As ListObject)
    If Not t.DataBodyRange Is Nothing Then t.DataBodyRange.ClearContents
    t.Resize t.HeaderRowRange.Resize(2, t.ListColumns.Count)
End Sub

Private Function FilaVista(ByVal t As ListObject, ByVal i As Long) As Range
    If i > t.ListRows.Count Then t.ListRows.Add
    Set FilaVista = t.ListRows(i).Range
    FilaVista.Interior.Color = IIf(i Mod 2 = 0, RGB(245, 239, 246), RGB(255, 255, 255))
End Function

Private Function ToppingsHistoricos(ByVal clave As String) As String
    Dim lr As ListRow
    For Each lr In Tabla("tblDetalleToppings").ListRows
        If CStr(lr.Range.Cells(1, 2).Value2) = clave Then
            If Len(ToppingsHistoricos) > 0 Then ToppingsHistoricos = ToppingsHistoricos & ", "
            ToppingsHistoricos = ToppingsHistoricos & lr.Range.Cells(1, 4).Value2
        End If
    Next lr
    If Len(ToppingsHistoricos) = 0 Then ToppingsHistoricos = "Sin topping"
End Function

Private Function Corte(ByVal fecha As Variant, ByVal mes As Long, ByVal y As Long) As Boolean
    If IsDate(fecha) Then Corte = Month(CDate(fecha)) = mes And Year(CDate(fecha)) = y
End Function

Private Sub FormatoHoja(ByVal t As ListObject, ByVal fechas As String, ByVal moneda As String)
    Dim k As Variant
    If Len(fechas) > 0 Then
        For Each k In Split(fechas, ",")
            t.ListColumns(CLng(k)).DataBodyRange.NumberFormat = "dd/mm/yyyy"
        Next k
    End If
    If Len(moneda) > 0 Then
        For Each k In Split(moneda, ",")
            t.ListColumns(CLng(k)).DataBodyRange.NumberFormat = "[$$-es-CO] #,##0.00;[Red]-[$$-es-CO] #,##0.00"
        Next k
    End If
End Sub

Private Sub ConfigurarFormulas()
    Dim s As Worksheet
    Set s = Hoja("Dashboard")
    s.Range("A15").Formula = "=SUMIFS(tblVentas[Venta total],tblVentas[Fecha venta],"">=""&DATE(Configuracion!B8,Configuracion!B9,1),tblVentas[Fecha venta],""<=""&EOMONTH(DATE(Configuracion!B8,Configuracion!B9,1),0))"
    s.Range("C15").Formula = "=SUMIFS(tblVentas[Costo total],tblVentas[Fecha venta],"">=""&DATE(Configuracion!B8,Configuracion!B9,1),tblVentas[Fecha venta],""<=""&EOMONTH(DATE(Configuracion!B8,Configuracion!B9,1),0))"
    s.Range("E15").Formula = "=ROUND(A15-C15,2)"
    s.Range("G15").Formula = "=IF(A15=0,0,E15/A15)"
    s.Range("I15").Formula = "=SUMIFS(tblPagos[Valor abono],tblPagos[Fecha pago],"">=""&DATE(Configuracion!B8,Configuracion!B9,1),tblPagos[Fecha pago],""<=""&EOMONTH(DATE(Configuracion!B8,Configuracion!B9,1),0))"
    s.Range("K15").Formula = "=SUM(tblResumenMes[Saldo])"
    s.Range("A20").Formula = "=COUNTA(tblResumenMes[ID_Pedido])"
    s.Range("C20").Formula = "=COUNTIF(tblResumenMes[Estado operativo],""Pendiente"")"
    s.Range("E20").Formula = "=COUNTIF(tblResumenMes[Estado operativo],""En preparación"")"
    s.Range("G20").Formula = "=COUNTIF(tblResumenMes[Estado operativo],""Listo para entregar"")"
    s.Range("I20").Formula = "=COUNTIF(tblResumenMes[Estado operativo],""Entregado"")"
    s.Range("K20").Formula = "=COUNTIF(tblResumenMes[Estado financiero],""Abonado"")"
    s.Range("A22").Formula = "=COUNTIF(tblResumenMes[Estado operativo],""Cancelado"")"
End Sub

Public Sub ActualizarInformes()
    Dim rv As ListObject, rm As ListObject, dm As ListObject, tp As ListObject, lr As ListRow, r As Range, p As Range, d As Range
    Dim cfg As Worksheet, y As Long, mes As Long, vi As Long, ri As Long, di As Long, entrega As Variant, real As Variant
    Dim total As Currency, costo As Currency, abonado As Currency, st As String, leyenda As String, top As String, idPedido As String
    Dim cancelado As Boolean, tipoUtilidad As String, utilidadReal As Currency
    Set cfg = Hoja("Configuracion")
    y = cfg.Range("B8").Value2
    mes = cfg.Range("B9").Value2
    Set rv = Tabla("tblVentas")
    Set rm = Tabla("tblResumenMes")
    Set dm = Tabla("tblDetalleMes")
    Set tp = Tabla("tblPedidos")
    LimpiarVista rv
    LimpiarVista rm
    LimpiarVista dm
    leyenda = Format$(DateSerial(y, mes, 1), "mmmm yyyy")
    Hoja("Dashboard").Range("A5").Value = leyenda & "  /  Cambiar período y recargo"
    rm.Parent.Range("A3").Value = leyenda & "  /  Entrega programada  /  Utilidad solo de entregados"
    dm.Parent.Range("A3").Value = leyenda & "  /  Entrega programada  /  Cancelados: costo, subtotal y utilidad en cero"
    For Each lr In Tabla("tblCostoProductoSabor").ListRows
        Set r = lr.Range
        If Len(CStr(r.Cells(1, 1).Value2)) > 0 Then
            Set p = Exigir("tblProductos", r.Cells(1, 2).Value2)
            Set d = Exigir("tblSabores", r.Cells(1, 3).Value2)
            Escribir r.Cells(1, 10), p.Cells(1, 2).Value2, d.Cells(1, 2).Value2
            r.Cells(1, 12).Formula = "=ROUND([@[Costo base]]*(1+Margen),2)"
            r.Cells(1, 13).Formula = "=IF(ISNUMBER([@[Precio manual]]),[@[Precio manual]],[@[Precio sugerido]])"
            r.Cells(1, 14).Formula = "=ROUND([@[Precio definitivo]]-[@[Costo base]],2)"
        End If
    Next lr
    For Each lr In Tabla("tblRecargoTopping").ListRows
        Set r = lr.Range
        If Len(CStr(r.Cells(1, 1).Value2)) > 0 Then
            Set p = Exigir("tblProductos", r.Cells(1, 1).Value2)
            Set d = Exigir("tblToppings", r.Cells(1, 2).Value2)
            Escribir r.Cells(1, 5), p.Cells(1, 2).Value2, d.Cells(1, 2).Value2
        End If
    Next lr
    For Each lr In tp.ListRows
        Set p = lr.Range
        idPedido = CStr(p.Cells(1, 1).Value2)
        If Len(idPedido) > 0 Then
            entrega = p.Cells(1, 5).Value
            total = p.Cells(1, 8).Value2
            costo = p.Cells(1, 9).Value2
            abonado = TotalPagos(idPedido)
            cancelado = (p.Cells(1, 7).Value2 = "Cancelado")
            st = EstadoPago(total, abonado)
            If cancelado Then st = ""
            p.Cells(1, 11).Formula = "=IF([@[Estado operativo]]=""Cancelado"","""",IF([@Saldo]=0,""Pagado"",IF([@[Total abonado]]>0,""Abonado"",""Sin pagar"")))"
            p.Cells(1, 12).Formula = "=ROUND(SUMIF(tblPagos[ID_Pedido],[@ID_Pedido],tblPagos[Valor abono]),2)"
            p.Cells(1, 13).Formula = "=IF([@[Estado operativo]]=""Cancelado"",0,ROUND([@[Valor total]]-[@[Total abonado]],2))"
            p.Cells(1, 14).Formula = "=IF([@[Estado operativo]]=""Cancelado"",0,ROUND([@[Valor total]]-[@[Costo total]],2))"
            If cancelado Then
                total = 0
                costo = 0
            End If
            If MesEn(entrega, y, mes) Then
                ri = ri + 1
                Set r = FilaVista(rm, ri)
                utilidadReal = 0
                If p.Cells(1, 7).Value2 = "Entregado" And IsDate(p.Cells(1, 6).Value) Then utilidadReal = total - costo
                Escribir r, idPedido, entrega, p.Cells(1, 3).Value2, p.Cells(1, 7).Value2, st, total, costo, utilidadReal, abonado, total - abonado
            End If
        End If
    Next lr
    For Each lr In Tabla("tblDetallePedidos").ListRows
        Set d = lr.Range
        If Len(CStr(d.Cells(1, 1).Value2)) > 0 Then
            idPedido = CStr(d.Cells(1, 2).Value2)
            Set p = Exigir("tblPedidos", idPedido)
            entrega = p.Cells(1, 5).Value
            real = p.Cells(1, 6).Value
            top = ToppingsHistoricos(CStr(d.Cells(1, 1).Value2))
            total = d.Cells(1, 13).Value2
            costo = d.Cells(1, 12).Value2
            cancelado = (p.Cells(1, 7).Value2 = "Cancelado")
            If IsDate(real) And p.Cells(1, 7).Value2 = "Entregado" Then
                vi = vi + 1
                Set r = FilaVista(rv, vi)
                Escribir r, d.Cells(1, 1).Value2, real, idPedido, p.Cells(1, 3).Value2, d.Cells(1, 4).Value2, d.Cells(1, 5).Value2, top, d.Cells(1, 6).Value2, d.Cells(1, 10).Value2, d.Cells(1, 9).Value2, costo, total
                r.Cells(1, 13).Formula = "=ROUND([@[Venta total]]-[@[Costo total]],2)"
                r.Cells(1, 14).Formula = "=IF([@[Venta total]]=0,0,[@Utilidad]/[@[Venta total]])"
            End If
            If MesEn(entrega, y, mes) Then
                di = di + 1
                Set r = FilaVista(dm, di)
                st = EstadoPago(CCur(p.Cells(1, 8).Value2), TotalPagos(idPedido))
                tipoUtilidad = IIf(p.Cells(1, 7).Value2 = "Entregado", "Realizada", "Estimada")
                If cancelado Then
                    st = ""
                    total = 0
                    costo = 0
                    tipoUtilidad = "No aplica"
                End If
                Escribir r, idPedido, entrega, p.Cells(1, 3).Value2, d.Cells(1, 4).Value2, d.Cells(1, 5).Value2, top, d.Cells(1, 6).Value2, d.Cells(1, 10).Value2, total, costo, total - costo, tipoUtilidad, p.Cells(1, 7).Value2, st
            End If
        End If
    Next lr
    FormatoHoja tp, "2,5,6", "8,9,12,13,14"
    FormatoHoja Tabla("tblPagos"), "3", "4"
    FormatoHoja Tabla("tblEstados"), "3", ""
    FormatoHoja Tabla("tblCostoProductoSabor"), "", "4,5,6,7,8,12,13,14"
    FormatoHoja Tabla("tblRecargoTopping"), "", "3"
    FormatoHoja Tabla("tblToppings"), "", "4"
    FormatoHoja Tabla("tblDetallePedidos"), "", "7,8,9,10,12,13,14"
    Tabla("tblDetallePedidos").ListColumns(11).DataBodyRange.NumberFormat = "0.00%"
    FormatoHoja Tabla("tblDetalleToppings"), "", "5"
    FormatoHoja rv, "2", "9,10,11,12,13"
    rv.ListColumns(14).DataBodyRange.NumberFormat = "0.00%"
    FormatoHoja rm, "2", "6,7,8,9,10"
    FormatoHoja dm, "2", "8,9,10,11"
    ConfigurarFormulas
    ActualizarGraficos y, mes
    Application.Calculate
End Sub

Private Sub Acumular(ByVal s As Worksheet, ByVal col As Long, ByVal etiqueta As String, ByVal valor As Double)
    Dim i As Long
    For i = 2 To Ultima(s, col)
        If s.Cells(i, col).Value2 = etiqueta Then
            s.Cells(i, col + 1).Value = CDbl(s.Cells(i, col + 1).Value2) + valor
            Exit Sub
        End If
    Next i
    Escribir s.Cells(Application.Max(2, Ultima(s, col) + 1), col), etiqueta, valor
End Sub

Private Sub ActualizarGraficos(ByVal y As Long, ByVal mes As Long)
    Dim s As Worksheet, lr As ListRow, d As Range, v As Range, r As Range, p As Range, i As Long, f As Variant, et As String, fila As Long
    Dim serie As Series, graf As ChartObject, cols As Variant, k As Long, col As Long, ultimaFila As Long
    Set s = Hoja("Series")
    s.UsedRange.ClearContents
    Escribir s.Cells(1, 1), "Mes", "Ventas", "Costos", "Utilidad"
    Escribir s.Cells(1, 6), "Estado", "Pedidos"
    Escribir s.Cells(1, 11), "Método", "COP"
    Escribir s.Cells(1, 16), "Producto", "Unidades"
    Escribir s.Cells(1, 21), "Producto", "COP"
    For i = 1 To 12
        Escribir s.Cells(i + 1, 1), Format$(DateSerial(2000, i, 1), "mmm"), 0, 0, 0
    Next i
    For Each f In Array("Pendiente", "En preparación", "Listo para entregar", "Entregado", "Cancelado")
        Acumular s, 6, CStr(f), 0
    Next f
    For Each lr In Tabla("tblResumenMes").ListRows
        If Len(CStr(lr.Range.Cells(1, 1).Value2)) > 0 Then Acumular s, 6, CStr(lr.Range.Cells(1, 4).Value2), 1
    Next lr
    For Each lr In Tabla("tblPagos").ListRows
        Set r = lr.Range
        If Corte(r.Cells(1, 3).Value, mes, y) Then Acumular s, 11, CStr(r.Cells(1, 6).Value2), CDbl(r.Cells(1, 4).Value2)
    Next lr
    For Each lr In Tabla("tblDetallePedidos").ListRows
        Set d = lr.Range
        If Len(CStr(d.Cells(1, 1).Value2)) > 0 Then
            Set r = Exigir("tblPedidos", d.Cells(1, 2).Value2)
            f = r.Cells(1, 6).Value
            If IsDate(f) And r.Cells(1, 7).Value2 = "Entregado" Then
                If Year(CDate(f)) = y Then
                    fila = Month(CDate(f)) + 1
                    s.Cells(fila, 2).Value = s.Cells(fila, 2).Value2 + d.Cells(1, 13).Value2
                    s.Cells(fila, 3).Value = s.Cells(fila, 3).Value2 + d.Cells(1, 12).Value2
                    s.Cells(fila, 4).Value = s.Cells(fila, 2).Value2 - s.Cells(fila, 3).Value2
                    If Month(CDate(f)) = mes Then
                        et = CStr(d.Cells(1, 4).Value2)
                        Acumular s, 16, et, CDbl(d.Cells(1, 6).Value2)
                        Acumular s, 21, et, CDbl(d.Cells(1, 13).Value2)
                    End If
                End If
            End If
        End If
    Next lr
    cols = Array(1, 6, 11, 16, 21)
    For i = 1 To Hoja("Dashboard").ChartObjects.Count
        Set graf = Hoja("Dashboard").ChartObjects(i)
        col = cols(i - 1)
        If Ultima(s, col) = 1 Then Escribir s.Cells(2, col), "Sin movimientos", 0
        ultimaFila = Ultima(s, col)
        If col = 16 Or col = 21 Then
            If ultimaFila > 2 Then s.Range(s.Cells(2, col), s.Cells(ultimaFila, col + 1)).Sort Key1:=s.Cells(2, col + 1), Order1:=xlDescending, Header:=xlNo
        End If
        graf.Chart.PlotVisibleOnly = False
        For k = 1 To graf.Chart.SeriesCollection.Count
            Set serie = graf.Chart.SeriesCollection(k)
            serie.XValues = s.Range(s.Cells(2, col), s.Cells(ultimaFila, col))
            serie.Values = s.Range(s.Cells(2, col + k), s.Cells(ultimaFila, col + k))
        Next k
    Next i
End Sub

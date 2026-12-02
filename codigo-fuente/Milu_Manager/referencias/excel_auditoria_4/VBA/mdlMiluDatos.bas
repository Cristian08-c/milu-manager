Attribute VB_Name = "mdlMiluDatos"
Option Explicit

Private cambios As Collection
Private guardadoConfirmado As Boolean
Private guardadoIntentado As Boolean
Private bloqueoSeguridad As String
Private referenciaOperacion As String

Public Function BloqueoMilu() As String
    BloqueoMilu = bloqueoSeguridad
End Function

Public Function TransaccionPendiente() As Boolean
    TransaccionPendiente = Not cambios Is Nothing
End Function

Public Function CambioConfirmado() As Boolean
    CambioConfirmado = guardadoConfirmado
End Function

Public Function ReferenciaConfirmada() As String
    ReferenciaConfirmada = referenciaOperacion
End Function

Public Sub BloquearMilu(ByVal motivo As String)
    If Len(bloqueoSeguridad) = 0 Then bloqueoSeguridad = motivo
End Sub

Public Sub PrepararAccion()
    If Len(bloqueoSeguridad) > 0 Then Fallar bloqueoSeguridad
    If Not cambios Is Nothing Then Fallar "Existe una operación sin resolver. No continúe registrando datos."
    guardadoConfirmado = False
    guardadoIntentado = False
    referenciaOperacion = ""
End Sub

Public Function Hoja(ByVal nombre As String) As Worksheet
    Set Hoja = ThisWorkbook.Worksheets(nombre)
End Function

Public Function Tabla(ByVal nombre As String) As ListObject
    Dim s As Worksheet, t As ListObject
    For Each s In ThisWorkbook.Worksheets
        For Each t In s.ListObjects
            If t.Name = nombre Then
                Set Tabla = t
                Exit Function
            End If
        Next t
    Next s
    Fallar "No se encuentra la tabla " & nombre
End Function

Public Sub Fallar(ByVal descripcion As String)
    Err.Raise vbObjectError + 780, "Milu", descripcion
End Sub

Public Function Id(ByVal seleccion As Variant) As String
    Dim texto As String, posicion As Long
    texto = Trim$(CStr(seleccion))
    posicion = InStr(texto, " | ")
    If posicion > 0 Then texto = Left$(texto, posicion - 1)
    Id = texto
End Function

Public Function Buscar(ByVal t As ListObject, ByVal clave As String, Optional ByVal segunda As String = "", Optional ByVal col As Long = 1) As Range
    Dim lr As ListRow, coincide As Boolean, hallada As Range
    If Len(clave) = 0 Then Exit Function
    For Each lr In t.ListRows
        coincide = StrComp(CStr(lr.Range.Cells(1, col).Value2), clave, vbTextCompare) = 0
        If Len(segunda) > 0 Then coincide = coincide And StrComp(CStr(lr.Range.Cells(1, col + 1).Value2), segunda, vbTextCompare) = 0
        If coincide Then
            If Not hallada Is Nothing Then Fallar "Hay registros duplicados en " & t.Name
            Set hallada = lr.Range
        End If
    Next lr
    Set Buscar = hallada
End Function

Public Function Exigir(ByVal tablaNombre As String, ByVal clave As String, Optional ByVal activo As Long = 0) As Range
    Set Exigir = Buscar(Tabla(tablaNombre), clave)
    If Exigir Is Nothing Then Fallar "Seleccione un registro existente."
    If activo > 0 Then
        If Exigir.Cells(1, activo).Value2 <> "Disponible" Then Fallar "El registro seleccionado está inactivo."
    End If
End Function

Public Function Monto(ByVal v As Variant, Optional ByVal vacio As Boolean = True) As Currency
    Monto = Moneda(Numero(v, vacio))
End Function

Public Function Numero(ByVal v As Variant, Optional ByVal vacio As Boolean = True) As Variant
    If IsError(v) Then Fallar "El campo contiene un error de Excel."
    If Len(Trim$(CStr(v))) = 0 Then
        If Not vacio Then Fallar "Introduzca un número."
        Numero = CDec(0)
        Exit Function
    End If
    If Not IsNumeric(v) Then Fallar "Introduzca un número válido."
    Numero = CDec(v)
    If Numero < 0 Or Numero > CDec(9999999999999#) Then Fallar "El importe debe estar dentro del rango válido y ser positivo o cero."
End Function

Public Function Moneda(ByVal valor As Variant) As Currency
    Moneda = CCur(Sgn(valor) * Fix(Abs(CDec(valor)) * CDec(100) + CDec(0.5)) / CDec(100))
    If Abs(Moneda) >= 10000000000000# Then Fallar "Importe fuera de la precisión admitida."
End Function

Public Function Cantidad(ByVal v As Variant) As Long
    Dim n As Variant
    n = Numero(v, False)
    If n < 1 Or n > 2147483647# Or n <> Fix(n) Then Fallar "La cantidad debe ser un entero positivo válido."
    Cantidad = CLng(n)
End Function

Public Function Margen() As Variant
    Margen = CDec(Hoja("Configuracion").Range("B7").Value2)
End Function

Public Function Precio(ByVal costoBase As Currency, ByVal adicional As Currency, ByVal manual As Variant) As Currency
    If Len(CStr(manual)) = 0 Then
        Precio = Moneda((CDec(costoBase) + CDec(adicional)) * (1 + Margen()))
    Else
        Precio = Moneda(CDec(Monto(manual, False)) + CDec(adicional) * (1 + Margen()))
    End If
    If Precio <= 0 Then Fallar "El precio unitario debe ser mayor que cero."
End Function

Public Function Ultima(ByVal s As Worksheet, Optional ByVal col As Long = 1) As Long
    Ultima = s.Cells(s.Rows.Count, col).End(xlUp).Row
End Function

Public Function NuevoId(ByVal t As ListObject, ByVal prefijo As String) As String
    Dim candidato As String, r As Range
    Randomize
    Do
        candidato = prefijo & "-" & Format$(Now, "yymmddhhnnss") & "-" & Right$("000000" & Hex$(CLng(Rnd * 16777215)), 6)
        Set r = Buscar(t, candidato)
    Loop Until r Is Nothing
    NuevoId = candidato
End Function

Public Function NuevaFila(ByVal t As ListObject) As Range
    Dim lr As ListRow
    If t.ListRows.Count = 1 Then
        If Application.CountA(t.ListRows(1).Range) = 0 Then
            Set NuevaFila = t.ListRows(1).Range
            RegistrarCambio NuevaFila
            Exit Function
        End If
    End If
    Dim filasAntes As Long
    filasAntes = t.ListRows.Count
    Set lr = t.ListRows.Add
    cambios.Add Array("fila", lr, filasAntes, t)
    Set NuevaFila = lr.Range
End Function

Public Sub RegistrarCambio(ByVal destino As Range)
    Dim copia() As Variant, c As Range, i As Long
    ReDim copia(1 To destino.Cells.Count, 1 To 2)
    For Each c In destino.Cells
        i = i + 1
        copia(i, 1) = c.HasFormula
        If c.HasFormula Then
            copia(i, 2) = c.Formula
        Else
            copia(i, 2) = c.Value2
        End If
    Next c
    cambios.Add Array("rango", destino, copia)
End Sub

Public Sub Escribir(ByVal destino As Range, ParamArray valores() As Variant)
    Dim i As Long
    For i = LBound(valores) To UBound(valores)
        With destino.Cells(1, i + 1)
            If VarType(valores(i)) = vbString Then
                If Len(valores(i)) = 0 Then
                    .ClearContents
                Else
                    .Value = "'" & valores(i)
                End If
            Else
                .Value = valores(i)
            End If
        End With
    Next i
End Sub

Public Sub ProtegerMilu(ByVal proteger As Boolean)
    Dim s As Worksheet
    For Each s In ThisWorkbook.Worksheets
        If proteger Then
            s.Protect AllowFiltering:=True, UserInterfaceOnly:=True
        Else
            s.Unprotect
        End If
    Next s
End Sub

Public Sub IniciarCambio()
    PrepararAccion
    If ThisWorkbook.ReadOnly Then Fallar "Abra una copia local con permiso de escritura."
    If LCase$(Right$(ThisWorkbook.Name, 5)) <> ".xlsm" Then Fallar "Guarde el libro como XLSM antes de operar."
    Set cambios = New Collection
    ProtegerMilu False
End Sub

Public Sub ConfirmarCambio(Optional ByVal referencia As String = "")
    If cambios Is Nothing Then Fallar "No hay una transacción abierta."
    referenciaOperacion = referencia
    ActualizarInformes
    RefrescarListas
    ProtegerMilu True
    guardadoIntentado = True
    ThisWorkbook.Save
    guardadoConfirmado = True
    Set cambios = Nothing
End Sub

Private Function IgualValor(ByVal actual As Variant, ByVal anterior As Variant) As Boolean
    If IsError(actual) Or IsError(anterior) Then
        If IsError(actual) And IsError(anterior) Then IgualValor = (CStr(actual) = CStr(anterior))
    ElseIf IsEmpty(actual) Or IsEmpty(anterior) Then
        IgualValor = IsEmpty(actual) And IsEmpty(anterior)
    ElseIf VarType(actual) = vbString Or VarType(anterior) = vbString Then
        If VarType(actual) = VarType(anterior) Then IgualValor = (StrComp(CStr(actual), CStr(anterior), vbBinaryCompare) = 0)
    Else
        IgualValor = (actual = anterior)
    End If
End Function

Private Function RestaurarEntrada(ByVal item As Variant, ByRef detalle As String) As Boolean
    Dim obj As Object, tablaOrigen As ListObject, copia As Variant, c As Range, j As Long
    On Error GoTo ErrorEntrada
    Set obj = item(1)
    If item(0) = "fila" Then
        Set tablaOrigen = item(3)
        If tablaOrigen.ListRows.Count <> CLng(item(2)) + 1 Then Fallar "Cantidad inesperada de filas en " & tablaOrigen.Name
        obj.Delete
        If tablaOrigen.ListRows.Count <> CLng(item(2)) Then Fallar "No se verificó la eliminación en " & tablaOrigen.Name
    ElseIf item(0) = "rango" Then
        copia = item(2)
        For Each c In obj.Cells
            j = j + 1
            If copia(j, 1) Then
                c.Formula = copia(j, 2)
            ElseIf IsEmpty(copia(j, 2)) Then
                c.ClearContents
            ElseIf VarType(copia(j, 2)) = vbString Then
                c.Value = "'" & copia(j, 2)
            Else
                c.Value2 = copia(j, 2)
            End If
        Next c
        j = 0
        For Each c In obj.Cells
            j = j + 1
            If CBool(c.HasFormula) <> CBool(copia(j, 1)) Then Fallar "No se restauró el tipo de celda " & c.Address
            If copia(j, 1) Then
                If Not IgualValor(c.Formula, copia(j, 2)) Then Fallar "No se restauró la fórmula " & c.Address
            Else
                If Not IgualValor(c.Value2, copia(j, 2)) Then Fallar "No se restauró el valor " & c.Address
            End If
        Next c
    Else
        Fallar "Tipo de cambio desconocido."
    End If
    RestaurarEntrada = True
    Exit Function
ErrorEntrada:
    detalle = Err.Description
End Function

Private Function PasoRecuperacion(ByVal paso As String, ByRef detalle As String) As Boolean
    On Error GoTo ErrorPaso
    Select Case paso
        Case "Desproteger": ProtegerMilu False
        Case "Informes": ActualizarInformes
        Case "Listas": RefrescarListas
        Case "Proteger": ProtegerMilu True
        Case Else: Fallar "Paso de recuperación desconocido."
    End Select
    PasoRecuperacion = True
    Exit Function
ErrorPaso:
    detalle = paso & ": " & Err.Description
End Function

Public Function RevertirCambio() As String
    Dim i As Long, item As Variant, detalle As String, errores As String
    If cambios Is Nothing Then Exit Function
    On Error GoTo ErrorGeneral
    If Not PasoRecuperacion("Desproteger", detalle) Then
        errores = detalle
    Else
        For i = cambios.Count To 1 Step -1
            item = cambios(i)
            If Not RestaurarEntrada(item, detalle) Then
                errores = "Entrada " & i & ": " & detalle
                ' Detenerse: las referencias restantes pueden depender de esta fila.
                Exit For
            End If
        Next i
        If Len(errores) = 0 Then
            If Not PasoRecuperacion("Informes", detalle) Then errores = detalle
            If Not PasoRecuperacion("Listas", detalle) Then errores = errores & vbCrLf & detalle
        End If
    End If
    If Not PasoRecuperacion("Proteger", detalle) Then errores = errores & vbCrLf & detalle
    If guardadoIntentado Then errores = errores & vbCrLf & "El guardado se intentó; el estado del archivo en disco debe comprobarse."
    If Len(errores) = 0 Then
        Set cambios = Nothing
        RevertirCambio = "Se restauraron las entradas registradas y se reconstruyeron informes y listas. No se guardó la operación."
    Else
        BloquearMilu "Recuperación no garantizada. No guarde ni repita operaciones. Cierre sin guardar y revise el último archivo y el respaldo."
        RevertirCambio = BloqueoMilu() & vbCrLf & errores
        ' Conservar el diario completo, incluso si hubo restauración parcial. No reintentar a ciegas.
    End If
    Exit Function
ErrorGeneral:
    detalle = Err.Description
    BloquearMilu "Recuperación interrumpida. No guarde ni repita operaciones. Cierre sin guardar y revise el respaldo."
    RevertirCambio = BloqueoMilu() & vbCrLf & detalle
    If Not PasoRecuperacion("Proteger", detalle) Then RevertirCambio = RevertirCambio & vbCrLf & detalle
End Function

Public Function TotalPagos(ByVal pedido As String) As Currency
    Dim lr As ListRow
    For Each lr In Tabla("tblPagos").ListRows
        If CStr(lr.Range.Cells(1, 2).Value2) = pedido Then
            TotalPagos = TotalPagos + CCur(lr.Range.Cells(1, 4).Value2)
        End If
    Next lr
End Function

Public Function EstadoPago(ByVal total As Currency, ByVal abonado As Currency) As String
    If abonado = total Then
        EstadoPago = "Pagado"
    ElseIf abonado > 0 Then
        EstadoPago = "Abonado"
    Else
        EstadoPago = "Sin pagar"
    End If
End Function

Public Sub EscribirPago(ByVal pedido As String, ByVal importe As Currency, ByVal metodo As String, ByVal tipo As String)
    Dim t As ListObject, r As Range, met As Range, codigo As String
    Set met = Exigir("tblMetodosPago", metodo, 3)
    Set t = Tabla("tblPagos")
    codigo = NuevoId(t, "PAG")
    Set r = NuevaFila(t)
    Escribir r, codigo, pedido, Date, importe, metodo, met.Cells(1, 2).Value2, tipo
End Sub

Public Sub RegistrarDevolucion(ByVal pedido As String)
    Dim t As ListObject, r As Range, origen As Range, i As Long, n As Long, importe As Currency, neto As Currency
    Set t = Tabla("tblPagos")
    n = t.ListRows.Count
    neto = TotalPagos(pedido)
    If neto < 0 Then Fallar "El historial de pagos tiene un saldo inválido."
    For i = 1 To n
        Set origen = t.ListRows(i).Range
        If CStr(origen.Cells(1, 2).Value2) = pedido Then
            importe = CCur(origen.Cells(1, 4).Value2)
            If importe < 0 Then Fallar "Ya existe una devolución para este pedido. Revise su historial."
            If importe > 0 Then
                Set r = NuevaFila(t)
                Escribir r, NuevoId(t, "PAG"), pedido, Date, -importe, origen.Cells(1, 5).Value2, origen.Cells(1, 6).Value2, "Devolución"
            End If
        End If
    Next i
    If TotalPagos(pedido) <> 0 Then Fallar "La devolución no compensa todos los abonos."
End Sub

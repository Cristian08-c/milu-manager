Attribute VB_Name = "mdlMiluInterfaz"
Option Explicit

Private eventosEnCurso As Boolean
Private bases(1 To 7) As String
Private basesListas As Boolean

Private Function IndiceFormulario(ByVal nombre As String) As Long
    Select Case nombre
        Case "F Pedido": IndiceFormulario = 1
        Case "F Costos": IndiceFormulario = 2
        Case "F Abono": IndiceFormulario = 3
        Case "F Estados": IndiceFormulario = 4
        Case "F Catalogos": IndiceFormulario = 5
        Case "F Compat": IndiceFormulario = 6
        Case "F Config": IndiceFormulario = 7
    End Select
End Function

Private Function CamposEdicion(ByVal nombre As String) As String
    Select Case nombre
        Case "F Pedido": CamposEdicion = "B8:B11,B15,B19:B20"
        Case "F Costos": CamposEdicion = "B12:B15,B17:B23"
        Case "F Abono": CamposEdicion = "B14:B15"
        Case "F Estados": CamposEdicion = "B9"
        Case "F Catalogos": CamposEdicion = "B10:B12"
        Case "F Compat": CamposEdicion = "B10:B11"
        Case "F Config": CamposEdicion = "B8:B10"
    End Select
End Function

Private Function FirmaEdicion(ByVal nombre As String) As String
    Dim c As Range, dato As String, campos As String
    campos = CamposEdicion(nombre)
    If Len(campos) = 0 Then Exit Function
    For Each c In Hoja(nombre).Range(campos).Cells
        dato = CStr(c.Value2)
        FirmaEdicion = FirmaEdicion & CStr(VarType(c.Value2)) & ":" & Len(dato) & ":" & dato & ";"
    Next c
End Function

Public Sub LimpiarMarca(ByVal nombre As String)
    Dim i As Long
    i = IndiceFormulario(nombre)
    If i > 0 Then bases(i) = FirmaEdicion(nombre)
End Sub

Public Function HayBorradores() As Boolean
    Dim nombre As Variant, i As Long
    If Not basesListas Then Fallar "No se inicializó la detección de borradores."
    For Each nombre In Array("F Pedido", "F Costos", "F Abono", "F Estados", "F Catalogos", "F Compat", "F Config")
        i = IndiceFormulario(CStr(nombre))
        If bases(i) <> FirmaEdicion(CStr(nombre)) Then
            HayBorradores = True
            Exit Function
        End If
    Next nombre
    HayBorradores = (Ultima(Hoja("BorradorPedido")) > 1 Or Ultima(Hoja("BorradorCostos")) > 1 Or Len(CStr(Hoja("F Pedido").Range("H17").Value2)) > 0)
End Function

Public Sub ReiniciarMarcas()
    Dim nombre As Variant
    basesListas = False
    For Each nombre In Array("F Pedido", "F Costos", "F Abono", "F Estados", "F Catalogos", "F Compat", "F Config")
        LimpiarMarca CStr(nombre)
    Next nombre
    basesListas = True
End Sub

Public Sub InstalarMilu()
    Dim s As Worksheet, matriz As Variant, i As Long, j As Long, boton As Shape, eventos As Boolean, descripcion As String
    eventos = Application.EnableEvents
    On Error GoTo ErrorInstalar
    PrepararAccion
    Application.EnableEvents = False
    If LCase$(Right$(ThisWorkbook.Name, 5)) <> ".xlsm" Then Fallar "Primero guarde como XLSM."
    ProtegerMilu False
    matriz = Array( _
      Array("F Pedido", "AnadirTopping", "QuitarTopping", "AnadirLinea", "QuitarLinea", "GuardarPedido", "LimpiarPedido", "PreverPedido"), _
      Array("F Costos", "CargarVariante", "AnadirIngrediente", "QuitarIngrediente", "GuardarVariante", "LimpiarVariante", "PreverCosto"), _
      Array("F Abono", "PreverAbono", "GuardarAbono", "LimpiarAbono"), _
      Array("F Estados", "ConsultarEstado", "GuardarEstado"), _
      Array("F Catalogos", "CargarCatalogo", "GuardarCatalogo", "LimpiarCatalogo"), _
      Array("F Compat", "CargarCompat", "GuardarCompat", "LimpiarCompat"), _
      Array("F Config", "GuardarConfiguracion"))
    For i = LBound(matriz) To UBound(matriz)
        Set s = Hoja(CStr(matriz(i)(0)))
        For j = s.Shapes.Count To 1 Step -1
            If Left$(s.Shapes(j).Name, 4) = "Milu" Then s.Shapes(j).Delete
        Next j
        For j = 1 To UBound(matriz(i))
            With s.Cells(7 + j, 4).MergeArea
                Set boton = s.Shapes.AddShape(msoShapeRoundedRectangle, .Left + 3, .Top + 2, .Width - 6, .Height - 4)
                boton.Name = "Milu" & j
                boton.AlternativeText = CStr(matriz(i)(j))
                boton.OnAction = "'" & Replace(ThisWorkbook.Name, "'", "''") & "'!EjecutarMilu"
                boton.TextFrame.Characters.Text = CStr(.Cells(1, 1).Value2)
                With boton
                    .Fill.Solid
                    .Line.Visible = msoTrue
                    .Line.Weight = 0.75
                    .TextFrame.Characters.Font.Name = "Aptos"
                    .TextFrame.Characters.Font.Size = 10
                    .TextFrame.Characters.Font.Bold = True
                    .TextFrame.VerticalAlignment = xlVAlignCenter
                    Select Case CStr(matriz(i)(j))
                        Case "GuardarPedido", "GuardarVariante", "GuardarAbono", "GuardarEstado", _
                             "GuardarCatalogo", "GuardarCompat", "GuardarConfiguracion", "AnadirLinea", "AnadirIngrediente"
                            .Fill.ForeColor.RGB = RGB(128, 80, 150)
                            .Line.ForeColor.RGB = RGB(128, 80, 150)
                            .TextFrame.Characters.Font.Color = RGB(255, 255, 255)
                        Case "QuitarTopping", "QuitarLinea", "QuitarIngrediente"
                            .Fill.ForeColor.RGB = RGB(244, 228, 235)
                            .Line.ForeColor.RGB = RGB(227, 201, 215)
                            .TextFrame.Characters.Font.Color = RGB(74, 45, 84)
                        Case Else
                            .Fill.ForeColor.RGB = RGB(255, 255, 255)
                            .Line.ForeColor.RGB = RGB(223, 213, 226)
                            .TextFrame.Characters.Font.Color = RGB(74, 45, 84)
                    End Select
                End With
                boton.TextFrame.HorizontalAlignment = xlHAlignCenter
                boton.Placement = xlMoveAndSize
            End With
        Next j
    Next i
    With Hoja("F Config")
        .Range("B8").Value = Hoja("Configuracion").Range("B8").Value2
        .Range("B9").Value = Hoja("Configuracion").Range("B9").Value2
        .Range("B10").Value = Margen() * 100
    End With
    ActualizarInformes
    RefrescarListas
    ReiniciarMarcas
    ProtegerMilu True
    IrInicioMilu
    ThisWorkbook.Save
    Application.EnableEvents = eventos
    MsgBox "Instalación aplicada. Reabra el libro para probar su funcionamiento.", vbInformation
    Exit Sub
ErrorInstalar:
    descripcion = Err.Description
    ProtegerMilu True
    Application.EnableEvents = eventos
    MsgBox descripcion, vbExclamation
End Sub

Public Sub EjecutarMilu()
    Dim accion As String, descripcion As String, eventos As Boolean, recuperacion As String, detalle As String
    eventos = Application.EnableEvents
    On Error GoTo ErrorAccion
    If Len(BloqueoMilu()) > 0 Then
        MsgBox BloqueoMilu(), vbCritical, "La magia de Milú"
        Exit Sub
    End If
    PrepararAccion
    accion = ActiveSheet.Shapes(CStr(Application.Caller)).AlternativeText
    Application.EnableEvents = False
    ProtegerMilu False
    Select Case accion
        Case "AnadirTopping": AnadirTopping
        Case "QuitarTopping": QuitarTopping
        Case "AnadirLinea": AnadirLinea
        Case "QuitarLinea": QuitarLinea
        Case "GuardarPedido": GuardarPedido
        Case "LimpiarPedido": LimpiarPedido
        Case "PreverPedido": PreverPedido
        Case "CargarVariante": CargarVariante
        Case "AnadirIngrediente": AnadirIngrediente
        Case "QuitarIngrediente": QuitarIngrediente
        Case "GuardarVariante": GuardarVariante
        Case "LimpiarVariante": LimpiarVariante
        Case "PreverCosto": PreverCosto
        Case "PreverAbono": PreverAbono
        Case "GuardarAbono": GuardarAbono
        Case "LimpiarAbono": LimpiarAbono
        Case "ConsultarEstado": ConsultarEstado
        Case "GuardarEstado": GuardarEstado
        Case "CargarCatalogo": CargarCatalogo
        Case "GuardarCatalogo": GuardarCatalogo
        Case "LimpiarCatalogo": LimpiarCatalogo
        Case "CargarCompat": CargarCompat
        Case "GuardarCompat": GuardarCompat
        Case "LimpiarCompat": LimpiarCompat
        Case "GuardarConfiguracion": GuardarConfiguracion
        Case Else: Fallar "Acción de formulario desconocida."
    End Select
    ProtegerMilu True
    Application.EnableEvents = eventos
    If CambioConfirmado() Then MsgBox "Operación guardada correctamente: " & ReferenciaConfirmada(), vbInformation, "La magia de Milú"
    Exit Sub
ErrorAccion:
    descripcion = Err.Description
    If CambioConfirmado() Then
        BloquearMilu "La operación ya se guardó. No repita el registro. Cierre sin guardar y vuelva a abrir el libro."
        recuperacion = "GUARDADO CONFIRMADO: " & ReferenciaConfirmada() & vbCrLf & BloqueoMilu() & vbCrLf & "Fallo posterior de interfaz: " & descripcion
    Else
        recuperacion = RevertirCambio()
        If Len(recuperacion) = 0 Then recuperacion = "Operación no guardada."
        recuperacion = "Error original: " & descripcion & vbCrLf & recuperacion
    End If
    If Not RestaurarProteccionInterfaz(detalle) Then
        BloquearMilu "No se pudo verificar la protección. Cierre sin guardar y revise el libro."
        recuperacion = recuperacion & vbCrLf & detalle & vbCrLf & BloqueoMilu()
    End If
    Application.EnableEvents = eventos
    MsgBox recuperacion, vbExclamation, "La magia de Milú"
End Sub

Private Function RestaurarProteccionInterfaz(ByRef detalle As String) As Boolean
    On Error GoTo ErrorProteccion
    ProtegerMilu True
    RestaurarProteccionInterfaz = True
    Exit Function
ErrorProteccion:
    detalle = "Error al proteger hojas: " & Err.Description
End Function

Public Sub CambioFormulario(ByVal s As Object, ByVal r As Range)
    Dim detalle As String, errorVista As String
    If eventosEnCurso Or Left$(s.Name, 2) <> "F " Then Exit Sub
    If Len(BloqueoMilu()) > 0 Then Exit Sub
    If Application.Intersect(r, s.Range("B8:B30")) Is Nothing Then Exit Sub
    On Error GoTo Terminar
    eventosEnCurso = True
    ProtegerMilu False
    Select Case s.Name
        Case "F Pedido"
            If Not Application.Intersect(r, s.Range("B13")) Is Nothing Then
                s.Range("B14:B16,H17").ClearContents
                RefrescarVariantes
            End If
            If Not Application.Intersect(r, s.Range("B13:B14")) Is Nothing Then
                s.Range("B16,H17").ClearContents
                RefrescarCompatibles
            End If
            PreverPedido
        Case "F Costos": PreverCosto
        Case "F Abono", "F Estados"
            If Not Application.Intersect(r, s.Range("B17")) Is Nothing Then
                s.Range("B8").ClearContents
                RefrescarPedidos s.Name
            End If
            If s.Name = "F Abono" Then PreverAbono Else ConsultarEstado
        Case "F Catalogos"
            If Not Application.Intersect(r, s.Range("B8")) Is Nothing Then
                LimpiarCatalogo
                RefrescarRegistros
            End If
        Case "F Compat"
            If Not Application.Intersect(r, s.Range("B8:B9")) Is Nothing Then
                s.Range("B10").ClearContents
                s.Range("B11").Value = "Sí"
                If Len(Id(s.Range("B8").Value2)) > 0 And Len(Id(s.Range("B9").Value2)) > 0 Then CargarCompat
            End If
    End Select
Terminar:
    errorVista = Err.Description
    If Not RestaurarProteccionInterfaz(detalle) Then
        BloquearMilu "No se pudo verificar la protección. Cierre sin guardar y revise el libro."
        MsgBox detalle & vbCrLf & BloqueoMilu(), vbCritical
    End If
    eventosEnCurso = False
    If Len(errorVista) > 0 Then MsgBox "No se pudo actualizar la vista previa: " & errorVista, vbExclamation
End Sub

Private Sub ValidarLista(ByVal destino As Range, ByVal nombre As String, ByVal col As Long)
    Dim s As Worksheet, r As Range, letra As String
    Set s = Hoja("Listas Excel")
    Set r = s.Range(s.Cells(2, col), s.Cells(Application.Max(2, Ultima(s, col)), col))
    On Error Resume Next
    ThisWorkbook.Names(nombre).Delete
    On Error GoTo 0
    ThisWorkbook.Names.Add Name:=nombre, RefersTo:="='" & s.Name & "'!" & r.Address
    With destino.Validation
        .Delete
        .Add Type:=xlValidateList, AlertStyle:=xlValidAlertStop, Formula1:="=" & nombre
        .IgnoreBlank = True
        .InCellDropdown = True
        .ShowError = True
        .ErrorMessage = "Seleccione un valor de la lista."
    End With
End Sub

Private Sub ListaFija(ByVal destino As Range, ByVal opciones As String)
    With destino.Validation
        .Delete
        .Add Type:=xlValidateList, AlertStyle:=xlValidAlertStop, Formula1:=opciones
        .InCellDropdown = True
        .ShowError = True
    End With
End Sub

Private Sub Poblar(ByVal nombre As String, ByVal col As Long, Optional ByVal todos As Boolean = False)
    Dim s As Worksheet, t As ListObject, lr As ListRow, i As Long
    Set s = Hoja("Listas Excel")
    Set t = Tabla(nombre)
    If Ultima(s, col) > 1 Then s.Range(s.Cells(2, col), s.Cells(Ultima(s, col), col)).ClearContents
    i = 2
    For Each lr In t.ListRows
        If Len(CStr(lr.Range.Cells(1, 1).Value2)) > 0 Then
            If todos Or lr.Range.Cells(1, 3).Value2 = "Disponible" Or nombre = "tblPedidos" Then
                s.Cells(i, col).Value = lr.Range.Cells(1, 1).Value2 & " | " & lr.Range.Cells(1, IIf(nombre = "tblPedidos", 3, 2)).Value2
                i = i + 1
            End If
        End If
    Next lr
End Sub

Public Sub RefrescarRegistros()
    Dim s As Worksheet
    Set s = Hoja("F Catalogos")
    If Len(CStr(s.Range("B8").Value2)) > 0 Then
        Poblar NombreTabla(CStr(s.Range("B8").Value2)), 7, True
    Else
        With Hoja("Listas Excel")
            If Ultima(Hoja("Listas Excel"), 7) > 1 Then .Range("G2:G" & Ultima(Hoja("Listas Excel"), 7)).ClearContents
        End With
    End If
    ValidarLista s.Range("B9"), "MiluRegistros", 7
End Sub

Public Sub RefrescarVariantes()
    Dim s As Worksheet, v As Range, lr As ListRow, p As Range, sabor As Range, i As Long, j As Long, filtro As String, descripcion As String
    Set s = Hoja("Listas Excel")
    filtro = Id(Hoja("F Pedido").Range("B13").Value2)
    If Ultima(s, 1) > 1 Then s.Range("A2:A" & Ultima(s, 1)).ClearContents
    If Ultima(s, 9) > 1 Then s.Range("I2:I" & Ultima(s, 9)).ClearContents
    i = 2
    j = 2
    For Each lr In Tabla("tblCostoProductoSabor").ListRows
        Set v = lr.Range
        If Len(CStr(v.Cells(1, 1).Value2)) > 0 Then
            Set p = Exigir("tblProductos", v.Cells(1, 2).Value2)
            Set sabor = Exigir("tblSabores", v.Cells(1, 3).Value2)
            descripcion = v.Cells(1, 1).Value2 & " | " & p.Cells(1, 2).Value2 & " / " & sabor.Cells(1, 2).Value2
            s.Cells(j, 9).Value = descripcion
            j = j + 1
            If (filtro = "" Or filtro = p.Cells(1, 1).Value2) And v.Cells(1, 9).Value2 = "Disponible" _
                And p.Cells(1, 3).Value2 = "Disponible" And sabor.Cells(1, 3).Value2 = "Disponible" Then
                s.Cells(i, 1).Value = descripcion
                i = i + 1
            End If
        End If
    Next lr
    ValidarLista Hoja("F Pedido").Range("B14"), "MiluVariantes", 1
    ValidarLista Hoja("F Costos").Range("B8"), "MiluTodasVariantes", 9
End Sub

Public Sub RefrescarCompatibles()
    Dim s As Worksheet, v As Range, lr As ListRow, top As Range, i As Long, idTop As String
    Set s = Hoja("Listas Excel")
    If Ultima(s, 8) > 1 Then s.Range("H2:H" & Ultima(s, 8)).ClearContents
    Set v = Buscar(Tabla("tblCostoProductoSabor"), Id(Hoja("F Pedido").Range("B14").Value2))
    If Not v Is Nothing Then
        i = 2
        For Each lr In Tabla("tblToppings").ListRows
            Set top = lr.Range
            idTop = CStr(top.Cells(1, 1).Value2)
            If Len(idTop) > 0 Then
                If ToppingDisponible(CStr(v.Cells(1, 2).Value2), idTop) Then
                    s.Cells(i, 8).Value = idTop & " | " & top.Cells(1, 2).Value2
                    i = i + 1
                End If
            End If
        Next lr
    End If
    ValidarLista Hoja("F Pedido").Range("B16"), "MiluCompatibles", 8
End Sub

Public Sub RefrescarListas()
    Dim sep As String
    sep = Application.International(xlListSeparator)
    Poblar "tblProductos", 2, True
    Poblar "tblSabores", 3, True
    Poblar "tblToppings", 4, True
    Poblar "tblMetodosPago", 5
    ValidarLista Hoja("F Costos").Range("B9"), "MiluProductos", 2
    ValidarLista Hoja("F Pedido").Range("B13"), "MiluProductos", 2
    ValidarLista Hoja("F Compat").Range("B8"), "MiluProductos", 2
    ValidarLista Hoja("F Compat").Range("B9"), "MiluToppings", 4
    ValidarLista Hoja("F Costos").Range("B10"), "MiluSabores", 3
    ValidarLista Hoja("F Abono").Range("B15"), "MiluMetodos", 5
    ValidarLista Hoja("F Pedido").Range("B20"), "MiluMetodos", 5
    RefrescarPedidos "F Estados"
    RefrescarPedidos "F Abono"
    ListaFija Hoja("F Estados").Range("B9"), Join(Array("Pendiente", "En preparación", "Listo para entregar", "Entregado", "Cancelado"), sep)
    ListaFija Hoja("F Costos").Range("B14"), Join(Array("g", "kg", "ml", "L", "und"), sep)
    ListaFija Hoja("F Catalogos").Range("B8"), Join(Array("Productos", "Sabores", "Toppings", "Métodos de pago"), sep)
    RefrescarRegistros
    RefrescarVariantes
    RefrescarCompatibles
End Sub

Public Sub RefrescarPedidos(ByVal nombre As String)
    Dim s As Worksheet, lr As ListRow, r As Range, c As Long, i As Long, idPedido As String
    Dim criterio As String, descripcion As String, incluir As Boolean
    Set s = Hoja("Listas Excel")
    c = IIf(nombre = "F Abono", 10, 6)
    criterio = Trim$(CStr(Hoja(nombre).Range("B17").Value2))
    If Ultima(s, c) > 1 Then s.Range(s.Cells(2, c), s.Cells(Ultima(s, c), c)).ClearContents
    i = 2
    For Each lr In Tabla("tblPedidos").ListRows
        Set r = lr.Range
        idPedido = CStr(r.Cells(1, 1).Value2)
        If Len(idPedido) > 0 Then
            descripcion = idPedido & " | " & r.Cells(1, 3).Value2
            incluir = True
            If nombre = "F Abono" Then incluir = (r.Cells(1, 7).Value2 <> "Cancelado" And CCur(r.Cells(1, 8).Value2) > TotalPagos(idPedido))
            If incluir And (Len(criterio) = 0 Or InStr(1, descripcion, criterio, vbTextCompare) > 0) Then
                s.Cells(i, c).Value = descripcion
                i = i + 1
            End If
        End If
    Next lr
    ValidarLista Hoja(nombre).Range("B8"), IIf(c = 10, "MiluPedidosConSaldo", "MiluPedidos"), c
End Sub

' Navegación del libro; no cambia visibilidad de hojas ni datos.
Public Sub IrInicioMilu()
    Dim ventana As Window
    If ThisWorkbook.Windows.Count = 0 Then Exit Sub
    ThisWorkbook.Activate
    Hoja("Inicio").Activate
    For Each ventana In ThisWorkbook.Windows
        ventana.DisplayWorkbookTabs = False
    Next ventana
    ActiveWindow.DisplayHeadings = False
    ActiveWindow.DisplayGridlines = False
End Sub

Public Sub MostrarPestanasMilu()
    ' Acceso de mantenimiento mediante Alt+F8; no desprotege las hojas.
    Dim ventana As Window
    For Each ventana In ThisWorkbook.Windows
        ventana.DisplayWorkbookTabs = True
    Next ventana
End Sub

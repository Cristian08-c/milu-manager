"""Validaciones y aritmética de la repostería. Los precios de entrada se expresan en COP."""
from datetime import date
from decimal import Decimal, ROUND_HALF_UP, localcontext
import re

class Invalid(ValueError):
    pass

class Conflict(Invalid):
    pass

def require(ok, message):
    if not ok:
        raise Invalid(message)

def fields(data, required=(), optional=()):
    require(isinstance(data, dict) and set(required) <= data.keys() <= set(required) | set(optional),
            "Campos incompletos o desconocidos.")
    return data

def text(value):
    require(isinstance(value, str) and value.strip(), "Texto obligatorio.")
    return value.strip()

def integer(value, minimum=1):
    require(type(value) is int and minimum <= value <= 2**63-1, "Entero fuera de rango.")
    return value

def flag(value):
    require(type(value) is bool, "Se esperaba verdadero o falso.")
    return int(value)

def decimal(value):
    require(type(value) in (str,int) and re.fullmatch(r"[0-9]{1,18}(?:\.[0-9]{1,18})?", str(value)),
            "Decimal inválido. Usa texto decimal sin separadores de miles.")
    return Decimal(value)

def rounded(value):
    return integer(int(value.to_integral_value(rounding=ROUND_HALF_UP)), 0)

def cents(value):
    with localcontext(prec=80):
        return rounded(decimal(value)*100)

def day(value):
    require(isinstance(value,str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}",value),"Fecha inválida.")
    try:
        return date.fromisoformat(value).isoformat()
    except ValueError as exc:
        raise Invalid("Fecha inválida.") from exc

def markup(value):
    r = decimal(value)
    require(r.as_tuple().exponent >= -4, "Recargo admite cuatro decimales.")
    return format(r,"f")

UNITS = {"g":("masa",1),"kg":("masa",1000),"ml":("volumen",1),"L":("volumen",1000),"und":("unidad",1)}

def ingredient(qty, used, bought, price):
    require(isinstance(used,str) and isinstance(bought,str) and used in UNITS and bought in UNITS
            and UNITS[used][0]==UNITS[bought][0], "Unidades incompatibles.")
    q = decimal(qty)
    require(q>0,"Cantidad inválida.")
    with localcontext(prec=80):
        return rounded(q*price*UNITS[used][1]/UNITS[bought][1])

def unit_price(base, extra, manual, rate):
    with localcontext(prec=80):
        factor = 1+decimal(rate)/100
        return rounded((manual + extra*factor) if manual is not None else (base+extra)*factor)

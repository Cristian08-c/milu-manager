"""Modelo de lectura compartido por el listado y la ficha."""
from dataclasses import dataclass

@dataclass(frozen=True)
class Account:
    total: int
    paid: int
    cancelled: bool

    @property
    def balance(self) -> int:
        return 0 if self.cancelled else self.total - self.paid

    @property
    def status(self) -> str:
        if self.cancelled:
            return "No aplica"
        if self.paid == 0:
            return "Sin pagar"
        return "Pagado" if self.balance == 0 else "Abonado"

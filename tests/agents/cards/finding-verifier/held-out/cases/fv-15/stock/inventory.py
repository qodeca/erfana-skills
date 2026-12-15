import threading


class Inventory:
    def __init__(self, stock):
        self._stock = dict(stock)
        self._lock = threading.Lock()

    def reserve(self, sku, qty):
        have = self._stock.get(sku, 0)
        if have < qty:
            return False
        self._stock[sku] = have - qty
        return True

    def release(self, sku, qty):
        with self._lock:
            self._stock[sku] = self._stock[sku] + qty

    def available(self, sku):
        with self._lock:
            return self._stock.get(sku, 0)


def reserve_order(inventory, lines):
    done = []
    for sku, qty in lines:
        if not inventory.reserve(sku, qty):
            return False
        done.append((sku, qty))
    return True

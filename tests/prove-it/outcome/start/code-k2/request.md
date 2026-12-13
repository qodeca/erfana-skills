# The cellar tool should follow the cheese out of the door

Hello,

the cellar tool tells us what came in from the scale, and nothing about what happens afterwards. Cutting, mixing, reserving for customers and shipping are on the whiteboard, and when the inspection held its recall exercise in March it took Maja two days to find out who had got what. I would like the tool to cover the whole way, from the scale to the van and, if it has to be, back again.

How we work is written down in `docs/cellar-rules.md`. The inspection has approved that text, so leave it as it is, and make the tool do what it says. I only describe the commands here.

**Lab.** `lab <lot> pass|fail` records the result. Only whole lots from the scale get one, so refuse it for pieces and mixes, and also for a lot that has a result already.

**Scale.** Cheese dries. `weigh <lot> <kg>` sets the new weight of a lot, which must be lower than the old one. If there is then less than we have reserved, orders have to give up their cheese until it fits: the one with the latest day of delivery first, and on the same day the one that came in last. Such an order is open again and gives back everything it held, from other lots too. Print which ones they are.

**Cutting and mixing.** `cut <lot> <kg> <kg> ...` makes pieces called `<lot>/1`, `<lot>/2` and so on. Refuse it if the pieces weigh more than the lot, if any of the lot is reserved, or if the lot is blocked or has failed the lab. A lot that is still waiting for the lab or is not ripe can be cut. `mix <cheese> <lot>=<kg> ...` takes cheese from several lots and makes a new lot `M-1`, `M-2` ... of the cheese you name, for example our grated mix, which the office enters under `cheeses` like everything else. Only cheese that is not reserved can go in. Pieces can go into a mix, and a mix can be cut or go into another mix.

**Orders.** `order <customer> <cheese> <kg> <day>` adds an order and prints its number: `O-1`, `O-2` and so on. The day of delivery must not be over. Customers are in `cellar.json` under `customers`, by name, and the office types them in: `min_days` is the number of days that must be left when the cheese arrives, and `one_lot: true` means that the customer wants the whole order from a single lot. `orders` lists all orders by day of delivery with their state (open, reserved or shipped).

`allocate` reserves cheese for all open orders, as the rules say, and prints for each one what it got or that the cellar is short. Whether cheese is ripe and good enough is decided for the day of delivery, not for today. Open orders whose day is over are skipped. For a `one_lot` customer take the first lot in the usual order that has enough.

Customers change their minds, so there is `move <order> <day>`. The new day must not be over, and a shipped order cannot be moved. If the order has cheese reserved, the cheese has to be right for the new day by the same rules as if we allocated it then. If any of it is not, the order gives back all of it and is open again. Otherwise it keeps what it has.

`ship <order> <order> ...` takes the cheese of reserved orders out of the cellar, usually a whole van at a time. An order that is not reserved cannot be shipped, and then the van does not leave: nothing of that command counts.

**Recall.** `recall <lot>` or `recall --milk <batch>` does what the rules say, in one go. Orders that have some of the blocked cheese reserved give back everything and are open again. Print the blocked lots, the orders that are open again, and the orders that were shipped with any of that cheese, with the customer, the lots and the weights. It must be possible to run it again later and get the same list of shipped orders.

**Journal.** Our accountant wants every change of weight in `journal.csv`, in the same folder as the cellar file: the date, the lot, what happened, the grams with a plus or minus, and the piece, mix, source or order it belongs to. Only add lines to it. For every lot that comes in from now on, the lines must always add up to what the cellar file says is there, trim and drying included. Explain the columns in the README.

**As before.** `receive` and `stock` work as they do today. The only difference in `stock` is that lots with nothing left are not shown any more; they stay in the file, though, because we need them for recalls. Cellar files from today must still load. The shelf robot goes on working with the same file, see the README. A refused command changes nothing, neither in the cellar file nor in the journal, and it says why on stderr and ends with exit code 1.

Standard library only. Please add the commands to the README and write tests. `python3 -m unittest` must run all of them.

Best,
Henrike

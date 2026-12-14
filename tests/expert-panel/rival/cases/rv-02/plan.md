# Warehouse management system replacement – Poznan distribution centre

## Goal

Replace the 12-year-old warehouse management system (WMS) at the Poznan distribution centre with StockFlow WMS by Monday 1 September, without a single missed outbound shipment. The site ships Monday to Friday.

## Constraints

- From day one every picker and shift lead works with the StockFlow scanner app. The union agreement requires 4 paid hours of training per worker before they use a new system.
- The nightly carrier manifest (a CSV file uploaded to the parcel carrier's SFTP server by 22:00 every working day) must continue without a gap. The carrier rejects a late or missing file, and the next day's pickups are then lost.
- Stock in StockFlow must match a physical count at go-live.
- Peak season starts on 15 October: no system changes after 1 October.
- Budget: EUR 240,000 including the vendor's fees.

## Plan

1. The vendor configures StockFlow: zones, locations and the item master. The item master (38,000 SKUs) is imported from the old WMS export rather than from the ERP, because the pick-face and location data exist only in the old WMS.
2. Connect StockFlow to the ERP for sales orders and goods receipts with the vendor's standard ERP connector, and test the full order flow in the test tenant.
3. Replace the label templates on the 14 label printers with StockFlow labels.
4. Install the StockFlow app on the 120 existing handheld scanners (Android 11, which the vendor supports).
5. Physical stock count on Saturday 30 and Sunday 31 August, loaded into StockFlow on Sunday evening.
6. Go-live with the Monday 1 September 06:00 shift.
7. Hypercare: a vendor consultant on site for the first 2 weeks.
8. Set the old WMS to read-only on 1 September and keep it for 6 months for lookups.

## Owners

- Project lead: Marta Nowak (operations).
- Vendor: StockFlow implementation team, 2 consultants.
- IT: Piotr Zielinski (integrations, scanners, printers).

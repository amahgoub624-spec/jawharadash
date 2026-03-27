# Jawhara Jewellery — Gate Mall Branch
## Professional Luxury Sales Management System

### Project Overview
A high-end, luxury web application for managing daily jewellery sales, profit tracking, and monthly reporting for the Jawhara Jewellery store at Gate Mall. Built with a dark gold theme, fully responsive, and backed by a RESTful table API.

---

## ✅ Completed Features

### 1. Daily Sales Entry
- Date, Gold Profit, Diamond Profit, Notes fields
- **Auto-calculations:**
  - Gold % = (Gold Profit / 418) × 100
  - Diamond % = (Diamond Profit / 418) × 100
  - Total Profit = Gold + Diamond Profit
  - Total % = Gold % + Diamond %
- Live calculation preview before saving
- Full CRUD (Create, Read, Update, Delete)
- Inline editing with auto-update of all calculations
- Filter by month and search by notes
- Pagination (10 records per page)

### 2. Monthly Sold Pieces
- Date, Item Name, Quantity, Notes fields
- Full CRUD (Create, Read, Update, Delete)
- Filter by month and search by item name/notes
- Pagination

### 3. Monthly Report
- Selectable month via date picker
- Daily breakdown: Gold %, Diamond %, Total %, Contribution %
- **Final Monthly % Adjustment:** Last day proportionally adjusted so all daily contributions sum to exactly 100%
- Monthly totals: Total Gold Profit, Total Diamond Profit, Total Profit
- Monthly averages: Avg Gold %, Avg Diamond %
- Includes sold pieces table for the selected month
- A4 print-friendly layout with elegant spacing
- One-click Print / PDF via browser print dialog

### 4. Dashboard
- Live KPI cards: Total Gold Profit, Total Diamond Profit, Total Profit, Avg Daily %, Total Pieces, Days Recorded
- Filter by month and search by notes
- Paginated recent sales table
- All values update dynamically on filter

### 5. UX/UI
- Luxury dark gold theme (Cormorant Garamond + Montserrat fonts)
- Fully responsive (desktop, tablet, mobile)
- Sidebar navigation with mobile hamburger menu
- Toast notifications for all actions (success, error, info)
- Delete confirmation modal
- Auto-reset forms after save
- Smooth animations and transitions

### 6. Technical
- All % calculations based on **profit**, not sales
- Daily target = **418 KWD**
- Remote backend sync via RESTful Table API
- Local state management for fast filtering/pagination
- XSS protection via HTML escaping
- Pagination with smart page window

---

## 🗺️ Navigation

| Section | Description |
|---------|-------------|
| `/` → Dashboard | Overview KPIs, filter & search, recent sales table |
| Daily Sales | Entry form + full CRUD table |
| Sold Pieces | Entry form + full CRUD table |
| Monthly Report | Generate + print monthly report |

---

## 📊 Data Models

### `daily_sales` Table
| Field | Type | Description |
|-------|------|-------------|
| id | text | UUID (auto) |
| date | text | YYYY-MM-DD |
| gold_profit | number | Gold profit in KWD |
| diamond_profit | number | Diamond profit in KWD |
| notes | text | Optional notes |
| gold_pct | number | (gold_profit / 418) × 100 |
| diamond_pct | number | (diamond_profit / 418) × 100 |
| total_profit | number | gold + diamond profit |
| total_pct | number | gold_pct + diamond_pct |

### `sold_pieces` Table
| Field | Type | Description |
|-------|------|-------------|
| id | text | UUID (auto) |
| date | text | YYYY-MM-DD |
| item_name | text | Name of jewellery item |
| quantity | number | Number of pieces |
| notes | text | Optional notes |

---

## 🔌 API Endpoints Used

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `tables/daily_sales?page=1&limit=100` | Fetch all sales |
| POST | `tables/daily_sales` | Create new sale |
| PUT | `tables/daily_sales/{id}` | Update sale |
| DELETE | `tables/daily_sales/{id}` | Delete sale |
| GET | `tables/sold_pieces?page=1&limit=100` | Fetch all pieces |
| POST | `tables/sold_pieces` | Create new piece |
| PUT | `tables/sold_pieces/{id}` | Update piece |
| DELETE | `tables/sold_pieces/{id}` | Delete piece |

---

## 🚀 Recommended Next Steps

1. **Chart visualizations** — Add Chart.js bar/line charts for profit trends on the dashboard
2. **Export to Excel** — Add CSV/Excel export for monthly data
3. **Staff accounts** — Add user authentication for multi-user access
4. **Target tracking** — Visual progress bar showing daily % vs 100% target
5. **Notifications** — Alert when daily target (418 KWD) is exceeded
6. **Item categories** — Categorize sold pieces (Gold, Diamond, Mixed)
7. **Yearly report** — Cross-month annual profit summary

---

## 📁 File Structure

```
index.html          — Main application shell
css/
  style.css         — Full luxury theme, responsive, print styles
js/
  app.js            — Complete application logic
README.md           — This file
```

---

*Jawhara Jewellery · Gate Mall Branch · Kuwait*

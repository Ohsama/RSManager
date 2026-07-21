# RSManager - Point of Sale & Repair Shop Platform

**Design Aesthetic**: "Nano Banana" theme. Please use a highly polished, modern glassmorphism aesthetic. The color palette should feature deep, rich dark modes (slate/obsidian) contrasted with vibrant, glowing banana-yellow or neon accents. Emphasize micro-animations, soft gradients, and rounded, friendly UI elements that feel extremely premium and lively. Avoid generic flat designs.

**Architecture**: React + Tailwind CSS. The app should use a persistent left sidebar for navigation and a top header for global search, user profile, and notifications.

**Core Pages & Flows**:

1. **Dashboard**: 
   - A high-level overview screen showing key business metrics (Daily Revenue, Open Repairs, Low Stock Alerts).
   - Use beautiful gradient line charts for sales trends and a mini-feed for recent activity.

2. **Repairs (Kanban Board)**: 
   - The heart of the app. A horizontal, scrollable drag-and-drop Kanban board.
   - **Columns**: Received, Diagnosed, Awaiting Parts, In Progress, Testing, Ready, Collected.
   - **Cards**: Each repair card must display the Device Name, Customer Name, an auto-generated Ticket ID (e.g., TKT-1042), and a vibrant status tag.
   - **Interactions**: Dragging a card to the "Ready" column triggers a sleek slide-over or modal asking for the "Total Repair Cost."

3. **POS (Point of Sale)**: 
   - A split-screen layout designed for fast checkouts.
   - **Left Pane**: A visually appealing grid of product categories and items with high-quality icons/images and prices. Also includes a prominent search/barcode scanning bar at the top (which supports scanning repair tickets like "TKT-1234").
   - **Right Pane**: The active cart, showing selected items, a subtotal, tax calculations, and a massive, glowing "Checkout" button.

4. **Inventory Management**: 
   - A data-dense but readable table showing parts, stock levels, and pricing.
   - Include bold, red pill badges for items falling below their low-stock threshold.
   - **Add Item Slide-over**: A panel that slides in from the right edge. It features a unique "Compatible Devices" grid selector where users pick a Brand on the left side, which reveals a grid of Models on the right side. Selected models appear as pill tags at the top.

5. **Purchases (Restocking Wizard)**: 
   - A 3-step wizard UI for adding new stock.
   - **Step 1**: Select Supplier (list of rich cards with supplier contact info).
   - **Step 2**: Add Items (a split view with inventory search on the left and a running order cart on the right).
   - **Step 3**: Review & Confirm (a summary receipt view with a glowing submit button).

6. **Suppliers & Customers Directories**: 
   - Clean, searchable list views on the left with a detailed profile pane on the right. 
   - Profile panes should show contact information, quick action buttons (WhatsApp, Email), and a history timeline (past purchases or past repairs).

Please generate a cohesive, premium UI system (components, typography, and color tokens) based on these flows, and then output the full page mockups.

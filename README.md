# Smart Mini Lead Distribution System (MERN CRM)

A premium, production-ready, SaaS-like automated CRM and Sales Lead Management platform. It features dynamic, intelligent real-time lead routing algorithms using Express and WebSockets, paired with a gorgeous, high-fidelity light/dark glassmorphic React interface.

---

## Key Features

1. **Intelligent Lead Distribution Engine**:
   - **Round Robin**: Equal, circular lead allocation to active sales agents.
   - **Workload Balancing**: Dynamic allocation matching incoming leads to the active agent who currently has the absolute smallest workload queue size.
   - **Priority-Based Routing**: Restricts High-priority leads exclusively to Senior Sales Agents to maximize win rates.
2. **Real-time WebSockets Integration**:
   - Instant web notifications (slide-in glassmorphism alerts) for newly assigned leads, administrative updates, and real-time dashboard chart statistics.
3. **Automated Batch Processing**:
   - High-speed CSV imports (using local FileReader processing and stream parsing) with immediate auto-routing assignment, plus customizable Excel/CSV exporters.
4. **Visual Analytics & KPI Dashboard**:
   - AreaCharts for monthly growth trends, PieCharts for channel lead sources, and detailed BarCharts comparing sales agent close ratios (via Recharts).
5. **Robust Administrative Auditing**:
   - Full chronological system logs tracking all login successes, parameter adjustments, CSV batch uploads, and automatic distribution transactions.
6. **Unified Glassmorphism Theme**:
   - Harmonic HSL tailwind configuration, crisp typography (Inter font), responsive layout overlays, skeletal loaders, and interactive components.

---

## Tech Stack

* **Frontend**: React (Vite-scaffolded), Tailwind CSS, React Router DOM v7, Axios, Context API (Auth & Sockets), Recharts, Lucide Icons.
* **Backend**: Node.js, Express, Socket.IO, Helmet (Security Headers), Morgan, Express-Rate-Limit.
* **Database**: MongoDB & Mongoose (Schema validation, populated relations, indexes).

---

## Installation & Setup

### Prerequisites
* **Node.js** (v18+)
* **MongoDB** (Active local installation running on `mongodb://127.0.0.1:27017` or a MongoDB Atlas Cloud URI)

### 1. Database Seeding

Before starting, seed the database with premium mock data (1 Admin, 4 Senior/Junior agents, 12 detailed leads with comment feeds, settings, and logs):

```bash
cd server
npm install
npm run seed
```

### 2. Start the Backend Server

Create a `server/.env` file in the server directory:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/lead-distribution-system
JWT_SECRET=supersecretjwtkey12345!
```

Start the developer server:
```bash
npm run dev
```
* The API will run on `http://localhost:5000`
* Real-time WebSockets will run on `ws://localhost:5000`

### 3. Start the Frontend Client

Navigate to the `client` directory:

```bash
cd ../client
npm install
npm run dev
```

Create a `client/.env` file if needed (defaults to `http://localhost:5000` for api/sockets):
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

* The React client will run on `http://localhost:5173`

---

## Seeding User Accounts

The database seed script populates the following accounts for system simulations:

| Name | Role | Email | Password | Tier |
| :--- | :--- | :--- | :--- | :--- |
| Super Admin | `admin` | `admin@smartcrm.com` | `password123` | Senior |
| John Doe | `agent` | `john@smartcrm.com` | `password123` | Senior |
| Alice Smith | `agent` | `alice@smartcrm.com` | `password123` | Senior |
| Bob Johnson | `agent` | `bob@smartcrm.com` | `password123` | Junior |
| Emma Watson | `agent` | `emma@smartcrm.com` | `password123` | Junior |

---

## Routing Algorithms In-Depth

### 1. Round Robin
Stateless, circular assignment. The system tracks the timestamp when an agent was last assigned a lead (`lastAssignedAt`). An incoming lead is automatically matched with whichever active agent has the oldest `lastAssignedAt` date.

### 2. Workload Balancing
Workload-sensitive assignment. The engine counts active leads (leads whose statuses are `Assigned`, `Contacted`, or `Interested`) for each active agent. The incoming lead is routed to the active agent who currently holds the minimum active workload size.

### 3. Priority-Based Routing
High-priority routing mechanism. When a lead is marked `High` priority:
1. The engine fetches all active agents belonging to the `Senior` experience tier.
2. If senior agents are available, it assigns the lead to the senior agent with the oldest `lastAssignedAt` (Round Robin amongst Seniors).
3. If no seniors are currently active, it falls back to all active Junior agents.
For `Medium` and `Low` priority leads, they are distributed sequentially among all active agents.

---

## Real-time Notifications Mechanics

* Scoped socket connections join private channels:
  - Admins join the `'admins'` room to capture system-wide distribution logs and setting adjustments in real time.
  - Agents join scoped rooms `'user_<id>'` to receive targeted lead assignment slide-in alert banners.
* Action toggles inside the system settings dashboard immediately broadcast state sync events to keep all connected interfaces updated without manual page reloads.

---

## License

Distributed under the MIT License. Developed with pride.

# Vulnerability Registry MCP Server

An MCP Server that wraps a legacy vulnerability database and exposes it as tools for MCP-compatible LLM clients such as Claude Desktop.

Also includes an optional agent CLI (Phase 2) powered by Groq that accepts natural language questions and synthesizes answers using the same tools.

---

## Setup

### Prerequisites

- Node.js 18+
- TypeScript

### Install dependencies

```bash
npm install
```

### Build

```bash
npm run build
```

### Run

```bash
npm start
```

### Development (no build step)

```bash
npm run dev
```

---

## Agent CLI (Phase 2)

A natural language agent that accepts questions, calls the appropriate tools, and returns synthesized answers.

### Setup

Create a `.env` file in the project root:

```
GROQ_API_KEY=your_key_here
```

### Run

```bash
npm run agent
```

### Example questions

- `How many critical vulnerabilities are there?`
- `What vulnerabilities does Microsoft have?`
- `What is Log4Shell?`
- `Which CVEs are still open?`
- `Show me vulnerabilities published after 2023`

---

## Connecting to Claude Desktop

Add the following to your Claude Desktop config (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "vulnerability-registry": {
      "command": "node",
      "args": ["/absolute/path/to/vulnerability-server/dist/index.js"]
    }
  }
}
```

The server expects the data files at `./data/vendors.db` and `./data/vulnerabilities.db` relative to where the process is started.

---

## Data Format

The server loads two custom pipe-delimited files on startup:

- `vendors.db` — software vendors
- `vulnerabilities.db` — CVEs linked to vendors via `vendor_id`

Each file starts with a metadata block (`# FORMAT`, `# VERSION`) that the parser reads dynamically — no hardcoded schema.

---

## Tools

### `get_all_vendors`
Returns all vendors in the registry.

### `search_vendors_by_name`
Searches vendors by name (partial, case-insensitive).
- `query` (required) — vendor name or partial name

### `get_vulnerabilities_by_severity`
Returns all vulnerabilities at a given severity level.
- `severity` (required) — `critical`, `high`, `medium`, or `low`

### `get_vendor_vulnerabilities`
Returns a vendor and all vulnerabilities associated with them.
- `vendor_id` (required) — vendor ID (e.g. `V1`, `V2`)

### `get_vulnerabilities_by_cve_id`
Returns a specific vulnerability by its CVE ID.
- `cve_id` (required) — e.g. `CVE-2021-44228`

### `get_unpatched_vulnerabilities`
Returns all vulnerabilities with status `open`.

### `search_vulnerabilities_by_title`
Searches vulnerabilities by keyword in their title (partial, case-insensitive).
- `query` (required) — search term

### `get_vulnerabilities_by_date_range`
Returns vulnerabilities published within a date range. Both parameters are optional.
- `startDate` (optional) — `YYYY-MM-DD`
- `endDate` (optional) — `YYYY-MM-DD`

---

## Design Decisions

**In-memory storage**
Both files are loaded once at startup and held in memory. The dataset is small and static, so there is no benefit to querying a database on each request. This keeps the server fast and dependency-free.

**Pre-built indexes**
The registry maintains separate `Map` indexes for vendor ID, severity, and CVE ID. These are built once during load so that all lookups are O(1) rather than scanning the full list on every query. The tradeoff is slightly more memory usage — acceptable at this scale.

**Dynamic schema parsing**
The parser reads the `# FORMAT` metadata line at runtime rather than hardcoding field names. This means the server will adapt automatically if columns are added or reordered in a future version of the format, as signalled by the `# VERSION` field.

**Tool design**
Tools are designed around how a security analyst would naturally ask questions — by vendor name, by severity, by date, or by CVE ID. The `search_vendors_by_name` tool exists specifically so an LLM can resolve a name like "Microsoft" to a vendor ID without requiring the caller to know internal IDs upfront.

---

## What I Would Add With More Time

- **Combined filters** — query by severity + status + vendor in a single tool call
- **CVSS score range filtering** — `cvss_score` is currently stored as a string; parsing it to a number would enable queries like "all vulnerabilities with CVSS > 8.0"
- **A `get_vulnerability_stats` tool** — aggregate counts by severity, status, and vendor for analyst dashboards
- **Proper structured logging** — replace `process.stderr.write` with a lightweight logger
- **Input validation with Zod** — validate and type-narrow tool arguments at the boundary instead of casting with `as string`

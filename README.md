# LLM Agent Studio 🚀

Welcome to **LLM Agent Studio**, a versatile, full-stack prototyping platform for complex multi-agent LLM systems. This developer studio allows you to visually design, step-wise execute, historically version, and iteratively evaluate complex Directed Acyclic Graph (DAG) routing pipelines powered by the latest **Gemini API**.

---

## 🎨 Key Features & Subsystems

### 1. Multi-User Workspace Separations 🔒
*   **Zero-friction onboarding**: There are no default pre-configured test credentials. Users can **Sign Up** instantly on the start screen using any arbitrary email/password combination of choice.
*   **Isolated Sandboxes**: The backend partitions assets, workflows, testing suites, evaluation history, and checkpoint snapshots per email address.

### 2. Flow Designer (Visual Canvas) 🖥️
*   **Drag-and-Drop Editor**: Arrange custom nodes relative to coordinates and connect outputs to inputs by specifying targeted workflow links.
*   **Element Inspector**: Clicking any node opens a right-side configuration panel to define prompt templates, variable mappings, fallback thresholds, and targeted Gemini models.
*   **Piping Variables**: Interpolate node outputs dynamically inside downstream prompts using standard variable formats like `{my_node_variable_name}`.

### 3. Agent Sandbox / Playground 🧪
*   **Execution Monitoring**: Run full workflows step-by-step or completely.
*   **Live Node Highlight**: Watch nodes dynamically light up as they are active during execution. Inspect standard output and errors in real-time from the runtime logs window.

### 4. Regression Tuning & Testing Suite 📊
*   **Test Cases & Assertions**: Define automated suites of inputs paired with expected evaluator keywords (e.g., `contains_any`, `matches_exact`).
*   **Iterative Tuning Reports**: Runs complete batches of evaluation inputs over the active workflow, calculating a pass/fail regression report to prevent safety drift.

### 5. Snapshot Version Control 📑
*   **Immutable Checkpoints**: Commit custom snapshot versions with descriptions and version tags.
*   **Audit Logging**: Display deep-cloned historical workflows, sizing info, and authors on an aesthetic log timeline.
*   **Rollback Engine**: Instantly restore the entire workspace canvas and node routing rules back to any desired historical checkpoint.

### 6. Built-in Preset Templates 💡
*   Provides production-ready blueprints accessible with a single click:
    *   **Customer Service Assistant Router**: Identifies queries (sales, refunds, general), guides actions, and structures smart answers.
    *   **Executive Content Summarizer**: Reduces bulky notes/transcripts into sharp bulleted briefings.
    *   **Quantitative Dataset Analyst**: Combines calculator components for dynamic SWOT trends analysis.

---

## 🛠️ Quick Start

This applet runs in containerized environments and is pre-configured with local setups.

### 1. Environment Configuration

Copy the example configuration to your local `.env`:
```bash
cp .env.example .env
```

Ensure your `.env` contains a valid Gemini API key:
```env
GEMINI_API_KEY="AI_STUDIO_INJECTED_API_KEY"
APP_URL="http://localhost:3000"
```

### 2. Run with Docker Compose 🐳

To spawn an isolated environment matching cloud-deployed specs:
```bash
# Build & start container service in detached mode
docker compose up --build -d

# Access the local dashboard portal
open http://localhost:3000
```

### 3. Local Node Server Setup

If running bare-metal locally:
```bash
# Install package dependencies
npm install

# Boot development server (routes Express API & hot-loads React)
npm run dev
```

---

## 🏗️ Project Architecture

```
├── server.ts                  # Express Backend API, DAG engine, multi-user storage
├── src/                       # Frontend SPA
│   ├── main.tsx               # Primary browser entry point
│   ├── App.tsx                # Principal dashboard router, auth portal, layouts
│   ├── types.ts               # Shared TypeScript models and enums
│   └── components/
│       ├── Canvas.tsx         # Node-link designer canvas
│       ├── NodeSettings.tsx   # Element settings inspector and bindings
│       ├── AgentRunner.tsx   # Interactive playground runner & runner state
│       ├── TestingStudio.tsx  # Dynamic test evaluators and analytics
│       ├── Templates.tsx      # Onboarding blueprints
│       └── VersionControl.tsx # Timelines restore and history commits
├── package.json               # Bundling and runner configuration
└── tsconfig.json              # Compiler options
```

*   **Frontend**: Built with **React 19**, styled with custom **Tailwind CSS 4.0**, containing responsive UI layouts and icons from **Lucide React**.
*   **Backend & Bundler**: Run on Node.js using `tsx` utility in development. Production compilation wraps backend assets inside a bundled, self-contained `dist/server.cjs` via `esbuild` for ultra-fast startup and complete ES/CommonJS compatibility.

---

Have fun building smart LLM routing systems with LLM Agent Studio! 🚀

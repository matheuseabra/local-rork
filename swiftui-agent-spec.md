# SwiftUI Forge — Production-Ready iOS Dev Agent
### Full Product Spec · v1.0

> **Vision:** A local-first AI agent that takes you from idea → TestFlight in a single session. Not a code generator — a full iOS engineering co-pilot that writes production code, provisions infrastructure, manages Xcode automation, and handles the App Store checklist.

---

## Table of Contents

1. [Problem & Scope](#1-problem--scope)
2. [Architecture Overview](#2-architecture-overview)
3. [Module 1 — AI Agent Core](#3-module-1--ai-agent-core)
4. [Module 2 — iOS Code Generation (Production-Grade)](#4-module-2--ios-code-generation-production-grade)
5. [Module 3 — Backend & Database Generation](#5-module-3--backend--database-generation)
6. [Module 4 — Xcode Automation](#6-module-4--xcode-automation)
7. [Module 5 — App Store & TestFlight Pipeline](#7-module-5--app-store--testflight-pipeline)
8. [Module 6 — Control Panel UI](#8-module-6--control-panel-ui)
9. [Data Models & State](#9-data-models--state)
10. [Tech Stack Decisions](#10-tech-stack-decisions)
11. [Phased Rollout](#11-phased-rollout)
12. [Open Questions](#12-open-questions)

---

## 1. Problem & Scope

### What we're solving

Building a consumer iOS app today requires juggling 12+ tools:
Xcode, fastlane, App Store Connect, RevenueCat, Supabase, TestFlight, GitHub Actions, CocoaPods/SPM, Instruments, Figma, Firebase... most of that is boilerplate that AI can handle.

**Current tool (v0):** Generates mocked SwiftUI scaffolding via chat.

**This spec (v1):** A complete local agent that generates *production-ready* iOS apps — real persistence, real backend, real auth, real payments — and automates the mechanical steps of shipping.

### What's in scope

| Area | v0 (current) | v1 (this spec) |
|------|-------------|----------------|
| SwiftUI code | Mocked, templates | Production, SwiftData, real API calls |
| Backend | None | FastAPI or Node auto-generated + deployed |
| Database | None | Supabase provisioned + schema migrated |
| Auth | None | Supabase Auth wired up (Apple Sign-In, email) |
| Payments | Mock RevenueCat | Real RevenueCat + StoreKit 2 entitlements |
| Xcode project | Folder of .swift files | Full `.xcodeproj` with schemes, targets, signing |
| Testing | None | Unit + UI test scaffolding, snapshot tests |
| CI/CD | None | GitHub Actions workflow committed |
| TestFlight | Manual | Automated via fastlane + App Store Connect API |
| App Store | Manual | Metadata generated, screenshots templated |

### Out of scope (v1)

- Android / cross-platform
- App review appeals / rejection handling
- A/B testing framework
- Crash reporting setup (Sentry/Crashlytics) — noted as v2

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                 CONTROL PANEL (React)                │
│  Chat · Files · Preview · Logs · Pipeline · Config  │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP / WebSocket
┌──────────────────────▼──────────────────────────────┐
│               AGENT ORCHESTRATOR (FastAPI)           │
│                                                      │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────┐ │
│  │ Planner  │  │ Executor │  │  Context Manager   │ │
│  │  (LLM)   │  │ (tools)  │  │  (project state)   │ │
│  └──────────┘  └──────────┘  └────────────────────┘ │
│                                                      │
│  Tools:                                              │
│  • code_writer     • xcode_builder                  │
│  • supabase_admin  • fastlane_runner                 │
│  • spm_resolver    • appstore_connect_api            │
│  • git_ops         • simulator_launcher              │
└──────────────────────┬──────────────────────────────┘
                       │
         ┌─────────────┼─────────────┐
         │             │             │
   ┌─────▼────┐  ┌─────▼────┐ ┌─────▼─────┐
   │  Xcode   │  │ Supabase │ │  GitHub   │
   │  (local) │  │  (cloud) │ │  (remote) │
   └──────────┘  └──────────┘ └───────────┘
```

### Agent loop

```
User prompt
    │
    ▼
Planner LLM → task_graph (DAG of steps)
    │
    ▼
for each task:
    Executor picks tool → runs → returns result
    Context Manager updates project_state.json
    WebSocket pushes log line to UI
    │
    ▼
After all tasks: summary + next actions suggested
```

---

## 3. Module 1 — AI Agent Core

### 3.1 Multi-step planner

Rather than one big prompt, the planner breaks work into a **task graph**:

```json
{
  "goal": "Add user authentication with Apple Sign-In",
  "tasks": [
    { "id": "t1", "tool": "supabase_admin", "action": "enable_apple_auth" },
    { "id": "t2", "tool": "code_writer",    "action": "write_auth_viewmodel", "depends_on": ["t1"] },
    { "id": "t3", "tool": "code_writer",    "action": "write_signin_view",    "depends_on": ["t2"] },
    { "id": "t4", "tool": "xcode_builder",  "action": "add_capability_signin_apple" },
    { "id": "t5", "tool": "xcode_builder",  "action": "build_and_verify",    "depends_on": ["t3","t4"] }
  ]
}
```

Tasks with no `depends_on` can run in parallel via `asyncio.gather`.

### 3.2 Context Manager

Persists a `project_state.json` next to the Xcode project:

```json
{
  "app_name": "HabitForge",
  "bundle_id": "com.yourco.habitforge",
  "xcode_version": "16.1",
  "swift_version": "5.10",
  "ios_deployment_target": "17.0",
  "team_id": "ABCD123456",
  "supabase": {
    "project_ref": "xyzabc",
    "url": "https://xyzabc.supabase.co",
    "anon_key": "eyJ..."
  },
  "revenuecat": {
    "api_key": "appl_...",
    "entitlements": ["pro"]
  },
  "features_implemented": ["onboarding", "paywall", "habits_list"],
  "schema_version": 3,
  "last_build": "2025-02-18T14:32:00Z",
  "testflight_build": 7
}
```

Every agent action reads from and writes back to this file. This is the source of truth so the agent always knows what's been done.

### 3.3 Tool definitions

Each tool is a Python class with a schema the LLM can call:

```python
class Tool:
    name: str
    description: str
    parameters: dict  # JSON Schema
    async def run(self, **kwargs) -> ToolResult
```

| Tool | Key actions |
|------|-------------|
| `code_writer` | write_file, patch_file, delete_file, add_spm_package |
| `xcode_builder` | create_project, add_target, set_capability, build, run_tests |
| `supabase_admin` | create_project, run_migration, create_edge_function, get_connection_string |
| `fastlane_runner` | init, match_certs, build_release, upload_testflight |
| `appstore_connect_api` | create_app, upload_metadata, submit_for_review |
| `git_ops` | init, commit, push, create_pr |
| `simulator_launcher` | boot, install_app, screenshot, record_video |

### 3.4 System prompt strategy

The agent uses **four layered prompts**:

1. **Identity prompt** — "You are SwiftUI Forge, an expert iOS engineer..."
2. **Project context** — injected from `project_state.json` each turn
3. **Task-specific prompt** — different instructions for code gen vs. migration vs. CI setup
4. **Output schema** — strict JSON schema enforced via structured outputs

---

## 4. Module 2 — iOS Code Generation (Production-Grade)

### 4.1 Project structure generated

```
HabitForge/
├── HabitForge.xcodeproj/
│   └── project.pbxproj          ← generated by xcode-build-tool / xcodeproj gem
├── HabitForge/
│   ├── HabitForgeApp.swift
│   ├── Configuration/
│   │   ├── Config.swift          ← env vars (Supabase URL, RC key)
│   │   └── Secrets.xcconfig      ← gitignored
│   ├── Core/
│   │   ├── Network/
│   │   │   ├── APIClient.swift   ← async/await Supabase wrapper
│   │   │   └── Endpoints.swift
│   │   ├── Auth/
│   │   │   ├── AuthManager.swift ← @Observable singleton
│   │   │   └── AppleSignIn.swift
│   │   └── Persistence/
│   │       └── Database.swift    ← SwiftData ModelContainer setup
│   ├── Features/
│   │   ├── Onboarding/
│   │   │   ├── OnboardingView.swift
│   │   │   └── OnboardingViewModel.swift
│   │   ├── Paywall/
│   │   │   ├── PaywallView.swift
│   │   │   └── PaywallViewModel.swift  ← real RevenueCat
│   │   └── Habits/
│   │       ├── HabitsListView.swift
│   │       ├── HabitDetailView.swift
│   │       └── HabitsViewModel.swift   ← real Supabase queries
│   ├── Models/
│   │   ├── Habit.swift           ← @Model for SwiftData
│   │   └── UserProfile.swift
│   └── Resources/
│       ├── Assets.xcassets
│       └── Info.plist
├── HabitForgeTests/
│   └── HabitsViewModelTests.swift
├── HabitForgeUITests/
│   └── OnboardingUITests.swift
├── fastlane/
│   ├── Fastfile
│   ├── Appfile
│   └── Matchfile
├── .github/
│   └── workflows/
│       └── ci.yml
├── project_state.json            ← agent context
└── README.md                     ← auto-generated
```

### 4.2 Production patterns enforced

**Real networking — Supabase Swift SDK:**

```swift
// Generated by agent — NOT mocked
@Observable
class HabitsViewModel {
    var habits: [Habit] = []
    var isLoading = false
    var error: Error?

    private let db = DatabaseClient.shared

    func loadHabits() async {
        isLoading = true
        defer { isLoading = false }
        do {
            habits = try await db.from("habits")
                .select()
                .eq("user_id", value: AuthManager.shared.userId)
                .order("created_at", ascending: false)
                .execute()
                .value
        } catch {
            self.error = error
        }
    }

    func createHabit(_ habit: NewHabit) async throws {
        let created: Habit = try await db.from("habits")
            .insert(habit)
            .single()
            .execute()
            .value
        habits.insert(created, at: 0)
    }
}
```

**Real RevenueCat:**

```swift
// PaywallViewModel — wired to live StoreKit
@Observable
class PaywallViewModel {
    var offerings: Offerings?
    var customerInfo: CustomerInfo?

    func loadOfferings() async {
        do {
            offerings = try await Purchases.shared.offerings()
            customerInfo = try await Purchases.shared.customerInfo()
        } catch { ... }
    }

    func purchase(_ package: Package) async throws {
        let result = try await Purchases.shared.purchase(package: package)
        customerInfo = result.customerInfo
    }
}
```

**SwiftData models with CloudKit-ready schema:**

```swift
@Model
final class Habit {
    var id: UUID
    var title: String
    var emoji: String
    var targetDays: [Int]       // weekday bitmask
    var remindAt: Date?
    var createdAt: Date
    var completions: [HabitCompletion]

    // Supabase sync metadata
    var remoteId: String?
    var syncedAt: Date?
    var isDirty: Bool = false
}
```

### 4.3 Onboarding → real personalization

Onboarding answers get persisted to Supabase `user_profiles` table and used to seed initial data:

```swift
// Agent generates this bridge — not mocked
func completeOnboarding(answers: OnboardingAnswers) async throws {
    // 1. Save to Supabase
    try await APIClient.shared.upsertProfile(answers)
    // 2. Seed habits based on answers
    let seededHabits = HabitSeedEngine.habits(for: answers)
    try await db.from("habits").insert(seededHabits).execute()
    // 3. Mark done locally
    UserDefaults.standard.set(true, forKey: "onboardingComplete")
}
```

### 4.4 Offline-first sync

Agent generates a sync layer with SwiftData as local cache:

```
Write → SwiftData (instant UI) → background sync → Supabase
Read  → SwiftData (from cache) ← background pull ← Supabase
```

Conflict resolution: last-write-wins on `updated_at`, with a `SyncQueue` table for retry.

---

## 5. Module 3 — Backend & Database Generation

### 5.1 Supabase auto-provisioning

The `supabase_admin` tool uses the **Supabase Management API** to fully provision from scratch:

```python
async def provision_project(app_name: str, region: str = "us-east-1"):
    # 1. Create Supabase project
    project = await supabase_mgmt.create_project(name=app_name, region=region)
    
    # 2. Wait for project to be ready (~30s)
    await poll_until_ready(project["ref"])
    
    # 3. Run initial migration
    await run_migration(project["ref"], INITIAL_SCHEMA_SQL)
    
    # 4. Enable Row Level Security
    await enable_rls(project["ref"])
    
    # 5. Create Edge Functions
    await deploy_edge_functions(project["ref"])
    
    # 6. Save credentials to project_state.json
    update_project_state(supabase={
        "project_ref": project["ref"],
        "url": f"https://{project['ref']}.supabase.co",
        "anon_key": project["anon_key"],
        "service_key": project["service_key"]  # stored in Secrets.xcconfig
    })
```

### 5.2 Schema generation

The agent generates Supabase migrations from app description:

```sql
-- Generated migration: 001_initial.sql
-- App: HabitForge

create extension if not exists "uuid-ossp";

create table public.user_profiles (
  id          uuid primary key references auth.users on delete cascade,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  username    text unique,
  onboarding_answers  jsonb,
  is_pro      boolean default false
);

create table public.habits (
  id          uuid primary key default uuid_generate_v4(),
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  user_id     uuid references public.user_profiles not null,
  title       text not null,
  emoji       text,
  target_days int[] default '{1,2,3,4,5}',
  remind_at   time,
  is_archived boolean default false
);

create table public.habit_completions (
  id          uuid primary key default uuid_generate_v4(),
  habit_id    uuid references public.habits on delete cascade,
  completed_at date not null,
  note        text,
  unique(habit_id, completed_at)
);

-- RLS Policies
alter table public.habits enable row level security;
create policy "Users can only see own habits"
  on public.habits for all using (auth.uid() = user_id);

-- Realtime
alter publication supabase_realtime add table public.habits;
```

### 5.3 Optional FastAPI backend generation

For apps needing custom business logic beyond Supabase Edge Functions:

```
backend/
├── main.py
├── routers/
│   ├── habits.py
│   └── analytics.py
├── models/
│   └── schemas.py         ← Pydantic models matching Supabase schema
├── services/
│   └── supabase_client.py
├── Dockerfile
├── railway.toml           ← one-click Railway deploy
└── .env.example
```

The agent can deploy this to **Railway** or **Fly.io** via their CLIs and wire the URL into `Config.swift`.

### 5.4 Edge Functions (Supabase Deno)

Auto-generated for:
- `send-welcome-email` — triggered on `user_profiles` insert
- `revenuecat-webhook` — syncs subscription status to `is_pro`
- `calculate-streaks` — scheduled daily via pg_cron

---

## 6. Module 4 — Xcode Automation

### 6.1 Real .xcodeproj generation

Use the **`xcodeproj` Ruby gem** (battle-tested, used by CocoaPods itself) via subprocess:

```python
async def create_xcodeproj(app_name: str, bundle_id: str, team_id: str):
    script = f"""
require 'xcodeproj'

project = Xcodeproj::Project.new('{app_name}.xcodeproj')
target = project.new_target(:application, '{app_name}', :ios, '17.0')

# Build settings
target.build_configurations.each do |config|
  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = '{bundle_id}'
  config.build_settings['DEVELOPMENT_TEAM'] = '{team_id}'
  config.build_settings['SWIFT_VERSION'] = '5.10'
  config.build_settings['MARKETING_VERSION'] = '1.0.0'
  config.build_settings['CURRENT_PROJECT_VERSION'] = '1'
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '17.0'
end

project.save
"""
    await run_ruby_script(script)
```

### 6.2 SPM dependency management

Agent adds packages via `xcodebuild` or direct `Package.resolved` manipulation:

```python
STANDARD_PACKAGES = {
    "supabase-swift": "https://github.com/supabase/supabase-swift",
    "purchases-ios": "https://github.com/RevenueCat/purchases-ios",
    "Nuke": "https://github.com/kean/Nuke",           # async image loading
}

async def add_spm_package(package_url: str, version: str, target: str):
    # Injects into Package.resolved and project.pbxproj
    ...
```

### 6.3 Build & run via xcodebuild

```python
async def build_for_simulator(scheme: str, destination: str = "platform=iOS Simulator,name=iPhone 16 Pro"):
    result = await run(
        f"xcodebuild build -scheme {scheme} -destination '{destination}' "
        f"-resultBundlePath build/result.xcresult "
        f"| xcpretty"
    )
    # Parse xcresult for errors, stream to WebSocket
    return parse_xcresult("build/result.xcresult")

async def run_tests(scheme: str):
    result = await run(f"xcodebuild test -scheme {scheme} -destination '...' | xcpretty")
    return parse_test_results(result)
```

### 6.4 Simulator automation

After each build, the agent can:
- Boot the target simulator
- Install and launch the app
- Take screenshots of each flow (onboarding, paywall, main)
- Feed screenshots back to the LLM for visual QA feedback

---

## 7. Module 5 — App Store & TestFlight Pipeline

### 7.1 Fastlane setup (auto-generated)

```ruby
# fastlane/Fastfile — generated by agent

default_platform(:ios)

platform :ios do

  desc "Sync certificates and provisioning profiles"
  lane :certs do
    match(type: "development")
    match(type: "appstore")
  end

  desc "Run all tests"
  lane :test do
    run_tests(
      scheme: ENV["SCHEME"],
      devices: ["iPhone 16 Pro"],
      result_bundle: true
    )
  end

  desc "Build and upload to TestFlight"
  lane :beta do
    match(type: "appstore", readonly: true)
    increment_build_number(
      build_number: latest_testflight_build_number + 1
    )
    build_app(
      scheme: ENV["SCHEME"],
      configuration: "Release",
      export_method: "app-store"
    )
    upload_to_testflight(
      skip_waiting_for_build_processing: true,
      changelog: generate_changelog
    )
    slack(message: "🚀 New TestFlight build uploaded!")  # optional
  end

  desc "Submit to App Store"
  lane :release do
    deliver(
      submit_for_review: true,
      automatic_release: false,
      force: true,
      metadata_path: "./fastlane/metadata",
      screenshots_path: "./fastlane/screenshots"
    )
  end

end
```

### 7.2 App Store Connect API integration

The agent uses the **App Store Connect API** (JWT auth) to:

| Action | API endpoint | Agent triggers when |
|--------|-------------|---------------------|
| Create app record | `POST /v1/apps` | First run, `bundle_id` not yet registered |
| Upload metadata | `PATCH /v1/appStoreVersions/{id}` | User updates description |
| Add testers | `POST /v1/betaTesters` | User says "invite testers" |
| Submit for review | `POST /v1/appStoreVersionSubmissions` | User says "submit" |
| Check review status | `GET /v1/appStoreVersions/{id}` | Polled every 30min |

### 7.3 Automated checklist

The agent tracks an App Store readiness checklist in `project_state.json`:

```json
{
  "appstore_checklist": {
    "bundle_id_registered":        { "done": true,  "auto": true  },
    "app_record_created":          { "done": true,  "auto": true  },
    "privacy_policy_url":          { "done": false, "auto": false },
    "app_icon_1024":               { "done": true,  "auto": true  },
    "screenshots_6_7_inch":        { "done": false, "auto": true  },
    "screenshots_ipad_13_inch":    { "done": false, "auto": true  },
    "privacy_manifest":            { "done": false, "auto": true  },
    "export_compliance":           { "done": false, "auto": false },
    "age_rating":                  { "done": false, "auto": false },
    "iap_products_configured":     { "done": true,  "auto": true  },
    "testflight_build_uploaded":   { "done": true,  "auto": true  },
    "review_notes":                { "done": false, "auto": false }
  }
}
```

**`auto: true`** items are handled by the agent. **`auto: false`** items are flagged to the user with exact instructions.

### 7.4 App icon + screenshot generation

- **App icon:** Agent prompts a diffusion model (local SDXL or fal.ai) based on app description → resizes to all required sizes via Pillow → commits to `Assets.xcassets`
- **Screenshots:** Agent launches simulator, navigates through each key screen programmatically (using XCUITest automation), captures frames, composites onto device bezels with marketing copy

### 7.5 Privacy Manifest (required since iOS 17)

Auto-generated `PrivacyInfo.xcprivacy` based on which APIs the generated code uses:

```xml
<!-- Agent detects UserDefaults → adds NSPrivacyAccessedAPICategoryUserDefaults -->
<dict>
  <key>NSPrivacyTracking</key><false/>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array><string>CA92.1</string></array>
    </dict>
  </array>
</dict>
```

### 7.6 GitHub Actions CI (auto-committed)

```yaml
# .github/workflows/ci.yml — committed by agent on first push

name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: macos-15
    steps:
      - uses: actions/checkout@v4
      - uses: ruby/setup-ruby@v1
        with: { ruby-version: '3.3', bundler-cache: true }
      - run: bundle exec fastlane test

  beta:
    needs: test
    runs-on: macos-15
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: ruby/setup-ruby@v1
        with: { ruby-version: '3.3', bundler-cache: true }
      - run: bundle exec fastlane beta
        env:
          MATCH_PASSWORD: ${{ secrets.MATCH_PASSWORD }}
          APP_STORE_CONNECT_API_KEY: ${{ secrets.ASC_API_KEY }}
```

---

## 8. Module 6 — Control Panel UI

### 8.1 Tab structure

```
┌─ Chat ─────────────────────────────────────────────┐
│  Conversational interface to the agent.            │
│  Shows task graph execution in real time.          │
└────────────────────────────────────────────────────┘

┌─ Files ────────────────────────────────────────────┐
│  Full project file tree with Swift syntax          │
│  highlighting. Click any file to view/edit.        │
│  Diff view when agent patches existing files.      │
└────────────────────────────────────────────────────┘

┌─ Preview ──────────────────────────────────────────┐
│  Live simulator feed via screencapture -l <id>     │
│  Phone mockup for quickly cycling flows.           │
│  Screenshot gallery from last build.               │
└────────────────────────────────────────────────────┘

┌─ Pipeline ─────────────────────────────────────────┐
│  App Store checklist (auto vs. manual items).      │
│  Build history + TestFlight build numbers.         │
│  One-click "Push to TestFlight" button.            │
│  Review status badge (In Review / Approved).       │
└────────────────────────────────────────────────────┘

┌─ Logs ─────────────────────────────────────────────┐
│  Real-time xcodebuild + fastlane output.           │
│  Filterable by: errors, warnings, info.            │
│  Jump-to-line for build errors.                    │
└────────────────────────────────────────────────────┘

┌─ Config ───────────────────────────────────────────┐
│  project_state.json visual editor.                 │
│  Set: OpenRouter key, Supabase token,              │
│  App Store Connect API key, RevenueCat key,        │
│  Apple Team ID, Match repo URL.                    │
└────────────────────────────────────────────────────┘
```

### 8.2 Real-time log streaming

Backend streams xcodebuild/fastlane output via WebSocket:

```python
@app.websocket("/ws/logs/{session_id}")
async def log_stream(websocket: WebSocket, session_id: str):
    await websocket.accept()
    async for line in tail_process_output(session_id):
        await websocket.send_json({
            "ts": time.time(),
            "level": classify_log_line(line),  # error|warning|info|success
            "text": line
        })
```

### 8.3 Diff view for file patches

When the agent modifies an existing file, the UI shows a side-by-side diff:

```
before                          after
──────────────────────────────────────────────
var habits: [Habit] = []   │  var habits: [Habit] = []
// MOCK: fake data         │
let mock = [               │
  Habit(name: "Run")       │
]                          │
                           │  func loadHabits() async {
                           │    habits = try await db
                           │      .from("habits").execute()
                           │  }
```

---

## 9. Data Models & State

### 9.1 Project state schema

```typescript
interface ProjectState {
  // Identity
  appName: string;
  bundleId: string;
  version: string;
  buildNumber: number;
  
  // Xcode
  xcodeProjectPath: string;
  scheme: string;
  teamId: string;
  deploymentTarget: string;
  
  // Infrastructure
  supabase: {
    projectRef: string;
    url: string;
    anonKey: string;        // safe to commit (RLS enforced)
    serviceKey: string;     // in .env only, never committed
    schemaVersion: number;
    migrations: string[];
  };
  
  backend?: {
    type: "fastapi" | "edge_functions";
    deployUrl: string;
    provider: "railway" | "fly" | "local";
  };
  
  revenuecat: {
    apiKey: string;
    appId: string;
    entitlements: string[];
    products: RevenueCatProduct[];
  };
  
  // Features
  featuresImplemented: Feature[];
  onboardingQuestions: OnboardingQuestion[];
  
  // Pipeline
  githubRepo?: string;
  testflightBuildNumber: number;
  lastBuildAt?: string;
  lastTestflightUpload?: string;
  appStoreStatus?: "notSubmitted" | "waitingForReview" | "inReview" | "approved" | "rejected";
  
  // Checklist
  appstoreChecklist: Record<ChecklistItem, { done: boolean; auto: boolean; note?: string }>;
}
```

---

## 10. Tech Stack Decisions

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Agent LLM | OpenRouter (configurable model) | Model-agnostic, easy to swap Claude/GPT-4o/Gemini |
| Agent framework | FastAPI + asyncio | Already in v0, async tool execution |
| iOS app | SwiftUI + SwiftData | iOS 17+ only simplifies everything |
| Database | Supabase | Postgres + auth + realtime + edge functions + management API |
| Auth | Supabase Auth + Apple Sign-In | Required for App Store apps with accounts |
| Payments | RevenueCat | Best-in-class StoreKit 2 abstraction |
| Xcode automation | xcodeproj gem + xcodebuild CLI | Official tooling, no Xcode.app required for CI |
| Cert management | fastlane match | Industry standard, git-based cert storage |
| CI/CD | GitHub Actions + fastlane | Free for open source, tight fastlane integration |
| Backend optional | FastAPI → Railway | 1-command deploy, free tier |
| Image generation | fal.ai API | Fast, cheap SDXL for app icons & screenshots |
| Control panel | React + Vite | Already in v0 |

---

## 11. Phased Rollout

### Phase 1 — Solid Foundation (weeks 1–3)
- Real `xcodeproj` generation (not just a folder of .swift files)
- SPM package wiring (Supabase SDK, RevenueCat)
- Supabase provisioning via Management API
- Replace all `// MOCK:` with real Supabase queries
- Real RevenueCat integration (not mocked)
- `project_state.json` context management

### Phase 2 — Build Automation (weeks 4–5)
- `xcode_builder` tool: build, test, simulate
- Live log streaming via WebSocket
- Screenshot capture from simulator
- Diff view for file patches in UI

### Phase 3 — Ship Pipeline (weeks 6–8)
- fastlane Fastfile auto-generation
- App Store Connect API: create app, upload metadata
- TestFlight upload with `fastlane beta`
- App Store checklist tracking
- Privacy manifest auto-generation
- GitHub Actions CI committed on first `git push`

### Phase 4 — Polish (weeks 9–10)
- App icon generation via fal.ai
- Marketing screenshot compositor
- Backend generation (FastAPI → Railway)
- Edge function generation + deploy
- Visual QA loop (screenshot → LLM feedback → patch)

---

## 12. Open Questions

| Question | Options | Recommendation |
|----------|---------|----------------|
| How to handle Apple Developer Portal auth? | (a) User provides API key manually (b) OAuth via App Store Connect | Start with (a) — manual key in Config tab |
| Certificate storage for `match`? | Private GitHub repo vs. S3 | Private GitHub repo (simpler setup) |
| What if user doesn't want Supabase? | Firebase alt, CoreData-only, CloudKit | Support `--backend none` flag for CoreData-only apps |
| Multi-app support? | One project per instance vs. project switcher | Project switcher in sidebar (like Xcode's recent projects) |
| LLM context window for large projects? | Full file injection vs. RAG over codebase | RAG with a local vector store (Chroma) once project > 20 files |
| Windows/Linux support? | macOS only (Xcode) vs. remote Mac via SSH | macOS only for v1; remote Mac via SSH is a v2 stretch goal |

---

## Estimated Complexity

| Module | Effort | Risk |
|--------|--------|------|
| Agent core + task graph | Medium | Low — well-understood patterns |
| Real SwiftUI code gen | Medium | Medium — prompt engineering for prod patterns |
| Supabase provisioning | Low | Low — good Management API |
| xcodeproj generation | **High** | **High** — pbxproj is finicky, test heavily |
| fastlane + TestFlight | Medium | Medium — cert management UX is painful |
| App Store Connect API | Medium | Low — well-documented REST API |
| Screenshot automation | Medium | Medium — simulator reliability varies |
| Control panel UI | Medium | Low — React iteration is fast |

**Total estimate: 8–10 weeks solo, 4–5 weeks with 2 engineers.**

The highest-risk item is reliable `xcodeproj` generation — the `project.pbxproj` format is notoriously fragile. Recommend spending a full sprint on this alone with heavy test coverage before moving to the pipeline modules.

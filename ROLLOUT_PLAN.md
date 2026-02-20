# Rollout Plan

Phased approach to build SwiftUI Forge (v1). This plan converts the spec into concrete milestones with scoped deliverables and acceptance criteria.

## Guiding Principles
- Ship in vertical slices: UI + backend + tooling together when possible.
- Keep project_state.json as the source of truth from day one.
- Automate early (tests, CI, lint) to reduce downstream friction.

## Phase 0 - Foundation (Week 0-1)
Goal: Establish the repo, runtime, and basic plumbing so later modules can land quickly.

Deliverables
- FastAPI service skeleton with async tool runner.
- React control panel bootstrapped (Vite) with a simple layout.
- project_state.json schema defined and loaded on startup.
- Shared logging infrastructure (server -> UI).

Tasks
- Define base folder layout: backend, frontend, shared.
- Create FastAPI app with health endpoint and WebSocket echo.
- Implement ProjectState loader and saver with JSON schema validation.
- Add UI shell with nav tabs (Chat, Files, Preview, Pipeline, Logs, Config).
- Add minimal API client in UI and a server status banner.

Acceptance Criteria
- Server boots, UI loads, and can save/load project_state.json.
- WebSocket connects and displays test log messages.

## Phase 1 - Agent Core + Task Graph (Weeks 1-3)
Goal: Multi-step planner with tool execution and context updates.

Deliverables
- Planner that produces a DAG from user goals.
- Executor that runs tools with dependency resolution.
- Tool interface and registry for code_writer, git_ops (mock).

Tasks
- Implement TaskGraph model (id, tool, action, depends_on).
- Build Executor with parallel task support (asyncio.gather).
- Create base Tool interface with JSON schema validation.
- Implement code_writer tool: write_file, patch_file, delete_file.
- Update project_state.json after each tool run.
- Stream task logs to UI with levels (info, warning, error).

Acceptance Criteria
- Given a sample task graph, the executor runs tasks in order.
- A sample code_writer tool produces files and emits logs in UI.

## Phase 2 - SwiftUI Code Generation (Weeks 2-4)
Goal: Production-grade SwiftUI output with real persistence and API calls.

Deliverables
- SwiftUI project template generation (without .xcodeproj yet).
- SwiftData models, networking, and feature modules.

Tasks
- Define SwiftUI project layout per spec.
- Generate core files: App entry, Config, Secrets.xcconfig template.
- Implement Network layer scaffolding for Supabase Swift SDK.
- Implement AuthManager and Apple Sign-In integration stubs.
- Generate feature modules: Onboarding, Habits, Paywall.
- Add SwiftData models and offline-first sync stub.

Acceptance Criteria
- Generated project compiles when manually added to an Xcode project.
- No mocked data in ViewModels; uses real async API calls.

## Phase 3 - Supabase Provisioning + Schema (Weeks 3-5)
Goal: Automated backend provisioning and migrations.

Deliverables
- supabase_admin tool with project provisioning and migration support.
- Auto-generated schema and RLS policies.

Tasks
- Implement Supabase Management API client.
- Create provision_project flow with polling for readiness.
- Generate initial migration SQL from app description.
- Enable RLS and realtime on core tables.
- Store Supabase credentials in project_state.json and Secrets.xcconfig.

Acceptance Criteria
- Running a provisioning task creates a Supabase project and schema.
- Generated app can read/write to the new Supabase backend.

## Phase 4 - Xcode Project Automation (Weeks 4-6)
Goal: Real .xcodeproj creation and SPM wiring.

Deliverables
- xcode_builder tool with create_project and add_spm_package.
- Standard package list: supabase-swift, purchases-ios, Nuke.

Tasks
- Add Ruby xcodeproj invocation for .xcodeproj creation.
- Implement add_spm_package for project.pbxproj and Package.resolved.
- Add build settings (bundle id, team id, deployment target).
- Add capability: Sign in with Apple.

Acceptance Criteria
- Full project is generated with a valid .xcodeproj.
- Opening in Xcode shows buildable targets with packages installed.

## Phase 5 - Build + Test Automation (Weeks 5-7)
Goal: xcodebuild integration and live log streaming.

Deliverables
- xcode_builder tool: build, test, run_tests.
- Log streaming to UI with severity tagging.

Tasks
- Implement xcodebuild build and test command runners.
- Parse xcresult for errors and surface in UI.
- Add UI log filters and jump-to-error behavior.

Acceptance Criteria
- A generated project can be built and tested via tool calls.
- Logs show in UI with correct severity tags.

## Phase 6 - App Store Pipeline (Weeks 6-8)
Goal: Fastlane + App Store Connect integration and checklist tracking.

Deliverables
- fastlane_runner tool: init, match_certs, beta, release.
- appstore_connect_api tool for app creation and metadata.
- App Store readiness checklist in project_state.json.

Tasks
- Generate Fastfile, Appfile, Matchfile templates.
- Implement App Store Connect JWT auth and create_app.
- Auto-generate privacy manifest from project analysis.
- Implement TestFlight upload via fastlane beta.
- Add pipeline UI panel with checklist and build history.

Acceptance Criteria
- One command uploads a build to TestFlight.
- Checklist updates after each pipeline step.

## Phase 7 - Simulator Automation + Screenshots (Weeks 7-9)
Goal: Visual QA and marketing assets.

Deliverables
- simulator_launcher tool for boot, install, screenshot.
- Screenshot gallery in UI.

Tasks
- Implement simulator boot and app launch.
- Capture screenshots for onboarding, paywall, main.
- Add device frame compositing script.
- Store screenshot artifacts and show in UI.

Acceptance Criteria
- Screenshots are captured and displayed in the UI gallery.

## Phase 8 - Optional Backend (Weeks 8-10)
Goal: FastAPI backend generator for custom logic.

Deliverables
- backend template with routers, models, services.
- Deployment to Railway or Fly.io.

Tasks
- Generate backend scaffold from app description.
- Add deploy commands and store URL in project_state.json.
- Wire URL into Config.swift.

Acceptance Criteria
- Generated backend can be deployed and reached by the iOS app.

## Cross-Cutting Work (All Phases)
- Add tests for planner, executor, and tool schema validation.
- Keep docs updated for new tools and config fields.
- Maintain a migration log for project_state.json schema changes.

## Risks and Mitigations
- pbxproj fragility: isolate xcodeproj logic and test with fixtures.
- Cert management UX: provide clear UI prompts and preflight checks.
- Supabase API changes: version pinning and mock tests.

## Milestone Checkpoints
- M1 (end Week 3): Task graph + code_writer + minimal SwiftUI output.
- M2 (end Week 5): Supabase provisioning and schema live.
- M3 (end Week 7): Xcode build/test automation and live logs.
- M4 (end Week 8): TestFlight pipeline and checklist.
- M5 (end Week 10): Visual QA and optional backend.

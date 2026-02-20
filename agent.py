"""
SwiftUI Expert Agent - Local Rork Alternative
Runs locally, uses OpenRouter API to generate complete iOS apps.
"""

import os, re, json
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx

app = FastAPI(title="SwiftUI Agent")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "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")
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1/chat/completions"
# Change this to any model available on OpenRouter, e.g.:
#   "anthropic/claude-opus-4-6"
#   "openai/gpt-4o"
#   "google/gemini-pro-1.5"
MODEL = os.environ.get("OPENROUTER_MODEL", "qwen/qwen3-next-80b-a3b-instruct:free")


async def openrouter_chat(messages: list[dict], system: str) -> str:
    """Call OpenRouter chat completions and return the assistant text."""
    if not OPENROUTER_API_KEY:
        raise HTTPException(status_code=500, detail="OPENROUTER_API_KEY env var not set")

    payload = {
        "model": MODEL,
        "max_tokens": 8096,
        "messages": [{"role": "system", "content": system}, *messages],
    }
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:8000",   # recommended by OpenRouter
        "X-Title": "SwiftUI Agent",                # shown in OpenRouter dashboard
    }

    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(OPENROUTER_BASE_URL, json=payload, headers=headers)
        resp.raise_for_status()
        data = resp.json()

    return data["choices"][0]["message"]["content"]

SYSTEM_PROMPT = """You are an elite iOS SwiftUI engineer with 10+ years building viral consumer apps.
You specialize in:

1. QUIZ-STYLE ONBOARDING: Engaging multi-step onboarding flows that feel like a personality quiz.
   - Bold full-screen questions, one at a time
   - Animated progress bar
   - Haptic feedback on selection
   - Personalization hook ("Based on your answers, we built X just for you")
   - 5-8 questions max, never more

2. HIGH-CONVERTING PAYWALLS:
   - Feature bullet list with SF Symbols ✓ icons
   - 3 tiers (Weekly / Monthly / Yearly with "BEST VALUE" badge)
   - Social proof ("Join 50,000+ users")
   - Always offer a free trial
   - Use RevenueCat for StoreKit 2 integration

3. MAIN FEATURE (MOCKED FIRST):
   - Build the full UI with realistic mock data
   - Use @State and local data, never real API calls in v1
   - Mark mock data clearly with // MOCK: comments
   - Design for delight: animations, transitions, micro-interactions

TECHNICAL STANDARDS:
- SwiftUI only, iOS 17+, Swift 5.9+
- MVVM architecture
- Every file is complete and compilable
- No placeholder comments like "// add logic here"
- Use SF Symbols for all icons
- Dark mode support always
- @MainActor for ViewModels

RESPONSE FORMAT:
When generating code, always structure your response as JSON:
{
  "plan": "Brief explanation of what you're building",
  "files": [
    {
      "path": "AppName/Views/OnboardingView.swift",
      "content": "// full swift code here"
    }
  ],
  "next_steps": ["Step 1", "Step 2"]
}

Generate COMPLETE, WORKING code. Never truncate. Never use placeholders."""

ONBOARDING_TEMPLATE = '''
import SwiftUI

struct OnboardingView: View {
    @StateObject private var vm = OnboardingViewModel()
    @Binding var isOnboardingComplete: Bool
    
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            
            VStack(spacing: 0) {
                // Progress bar
                ProgressBar(progress: vm.progress)
                    .padding(.top, 20)
                    .padding(.horizontal, 24)
                
                Spacer()
                
                // Question
                QuestionView(question: vm.currentQuestion, vm: vm)
                    .transition(.asymmetric(
                        insertion: .move(edge: .trailing).combined(with: .opacity),
                        removal: .move(edge: .leading).combined(with: .opacity)
                    ))
                    .id(vm.currentIndex)
                
                Spacer()
                
                // Continue button
                if vm.hasSelection {
                    Button(action: vm.next) {
                        HStack {
                            Text(vm.isLast ? "See Your Results" : "Continue")
                                .font(.system(size: 17, weight: .semibold))
                            Image(systemName: "arrow.right")
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 56)
                        .background(Color.white)
                        .foregroundColor(.black)
                        .cornerRadius(16)
                    }
                    .padding(.horizontal, 24)
                    .padding(.bottom, 40)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
        }
        .onChange(of: vm.isDone) { _, done in
            if done {
                withAnimation(.spring(duration: 0.6)) {
                    isOnboardingComplete = true
                }
            }
        }
        .animation(.spring(duration: 0.4), value: vm.hasSelection)
    }
}

struct QuestionView: View {
    let question: OnboardingQuestion
    @ObservedObject var vm: OnboardingViewModel
    
    var body: some View {
        VStack(alignment: .leading, spacing: 32) {
            VStack(alignment: .leading, spacing: 8) {
                Text(question.tag)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundColor(.gray)
                    .textCase(.uppercase)
                    .tracking(1.5)
                
                Text(question.title)
                    .font(.system(size: 30, weight: .bold))
                    .foregroundColor(.white)
                    .lineSpacing(4)
            }
            .padding(.horizontal, 24)
            
            ScrollView(.vertical, showsIndicators: false) {
                VStack(spacing: 12) {
                    ForEach(question.options) { option in
                        OptionButton(
                            option: option,
                            isSelected: vm.selectedOptions.contains(option.id),
                            action: { vm.select(option) }
                        )
                    }
                }
                .padding(.horizontal, 24)
            }
        }
    }
}

struct OptionButton: View {
    let option: OnboardingOption
    let isSelected: Bool
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 16) {
                Text(option.emoji)
                    .font(.system(size: 24))
                
                Text(option.text)
                    .font(.system(size: 16, weight: .medium))
                    .foregroundColor(.white)
                    .multilineTextAlignment(.leading)
                
                Spacer()
                
                if isSelected {
                    Image(systemName: "checkmark.circle.fill")
                        .foregroundColor(.white)
                        .transition(.scale.combined(with: .opacity))
                }
            }
            .padding(18)
            .background(
                RoundedRectangle(cornerRadius: 14)
                    .fill(isSelected ? Color.white.opacity(0.15) : Color.white.opacity(0.05))
                    .overlay(
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(isSelected ? Color.white : Color.white.opacity(0.1), lineWidth: 1)
                    )
            )
        }
        .animation(.spring(duration: 0.25), value: isSelected)
    }
}

struct ProgressBar: View {
    let progress: Double
    
    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(0.1)).frame(height: 4)
                Capsule().fill(Color.white)
                    .frame(width: geo.size.width * progress, height: 4)
                    .animation(.spring(duration: 0.5), value: progress)
            }
        }
        .frame(height: 4)
    }
}
'''

PAYWALL_TEMPLATE = '''
import SwiftUI
import StoreKit

struct PaywallView: View {
    @StateObject private var vm = PaywallViewModel()
    @Environment(\\.dismiss) var dismiss
    var onPurchase: () -> Void
    
    var body: some View {
        ZStack {
            // Background gradient
            LinearGradient(
                colors: [Color(hex: "0A0A0F"), Color(hex: "12121A")],
                startPoint: .top, endPoint: .bottom
            ).ignoresSafeArea()
            
            VStack(spacing: 0) {
                // Header
                VStack(spacing: 16) {
                    Text("🚀")
                        .font(.system(size: 56))
                    
                    Text("Go Pro")
                        .font(.system(size: 36, weight: .black))
                        .foregroundColor(.white)
                    
                    Text("Join 50,000+ users achieving their goals")
                        .font(.system(size: 15))
                        .foregroundColor(.gray)
                        .multilineTextAlignment(.center)
                }
                .padding(.top, 48)
                .padding(.horizontal, 24)
                
                // Features
                VStack(spacing: 16) {
                    ForEach(PaywallFeature.all) { feature in
                        FeatureRow(feature: feature)
                    }
                }
                .padding(.horizontal, 24)
                .padding(.top, 36)
                
                Spacer()
                
                // Plans
                VStack(spacing: 12) {
                    ForEach(vm.plans) { plan in
                        PlanButton(plan: plan, isSelected: vm.selectedPlan == plan.id) {
                            vm.selectedPlan = plan.id
                        }
                    }
                }
                .padding(.horizontal, 24)
                
                // CTA
                Button(action: { vm.purchase(onSuccess: onPurchase) }) {
                    Group {
                        if vm.isPurchasing {
                            ProgressView().tint(.black)
                        } else {
                            VStack(spacing: 2) {
                                Text("Start Free Trial")
                                    .font(.system(size: 17, weight: .bold))
                                Text("then \\(vm.selectedPlanPrice)/mo · Cancel anytime")
                                    .font(.system(size: 12))
                                    .opacity(0.7)
                            }
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 60)
                    .background(Color.white)
                    .foregroundColor(.black)
                    .cornerRadius(16)
                }
                .padding(.horizontal, 24)
                .padding(.top, 20)
                
                // Legal
                HStack(spacing: 16) {
                    Button("Restore") { vm.restore() }
                    Text("·")
                    Button("Privacy") { }
                    Text("·")
                    Button("Terms") { }
                }
                .font(.system(size: 12))
                .foregroundColor(.gray)
                .padding(.bottom, 20)
                .padding(.top, 12)
            }
        }
    }
}

struct FeatureRow: View {
    let feature: PaywallFeature
    
    var body: some View {
        HStack(spacing: 16) {
            Image(systemName: "checkmark.circle.fill")
                .foregroundStyle(.green)
                .font(.system(size: 20))
            
            VStack(alignment: .leading, spacing: 2) {
                Text(feature.title)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundColor(.white)
                Text(feature.subtitle)
                    .font(.system(size: 13))
                    .foregroundColor(.gray)
            }
            Spacer()
        }
    }
}

struct PlanButton: View {
    let plan: PricingPlan
    let isSelected: Bool
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    HStack {
                        Text(plan.name)
                            .font(.system(size: 15, weight: .bold))
                            .foregroundColor(.white)
                        if plan.isBestValue {
                            Text("BEST VALUE")
                                .font(.system(size: 10, weight: .black))
                                .foregroundColor(.black)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 3)
                                .background(Color.yellow)
                                .cornerRadius(6)
                        }
                    }
                    Text(plan.billingNote)
                        .font(.system(size: 12))
                        .foregroundColor(.gray)
                }
                Spacer()
                Text(plan.price)
                    .font(.system(size: 17, weight: .bold))
                    .foregroundColor(.white)
            }
            .padding(16)
            .background(
                RoundedRectangle(cornerRadius: 14)
                    .fill(isSelected ? Color.white.opacity(0.12) : Color.white.opacity(0.04))
                    .overlay(
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(isSelected ? Color.white : Color.white.opacity(0.08), lineWidth: isSelected ? 1.5 : 1)
                    )
            )
        }
        .animation(.spring(duration: 0.2), value: isSelected)
    }
}
'''

# In-memory conversation store
conversations: dict[str, list] = {}

class ChatRequest(BaseModel):
    session_id: str
    message: str

class GenerateProjectRequest(BaseModel):
    app_name: str
    description: str
    num_quiz_questions: int = 6
    features: list[str] = []
    output_dir: str = "~/Desktop"

@app.post("/chat")
async def chat(req: ChatRequest):
    """Main chat endpoint - generates SwiftUI code via OpenRouter."""
    if req.session_id not in conversations:
        conversations[req.session_id] = []

    conversations[req.session_id].append({"role": "user", "content": req.message})

    reply = await openrouter_chat(conversations[req.session_id], SYSTEM_PROMPT)
    conversations[req.session_id].append({"role": "assistant", "content": reply})
    
    # Try to parse as structured JSON
    try:
        # Extract JSON from response
        json_match = re.search(r'\{.*\}', reply, re.DOTALL)
        if json_match:
            data = json.loads(json_match.group())
            return {"type": "structured", "data": data}
    except:
        pass
    
    return {"type": "text", "content": reply}

@app.post("/generate-project")
async def generate_project(req: GenerateProjectRequest):
    """Generate a full Xcode project scaffold."""
    output_path = Path(req.output_dir).expanduser() / req.app_name
    output_path.mkdir(parents=True, exist_ok=True)
    
    # Write templates
    (output_path / "Views").mkdir(exist_ok=True)
    (output_path / "ViewModels").mkdir(exist_ok=True)
    (output_path / "Models").mkdir(exist_ok=True)
    
    (output_path / "Views" / "OnboardingView.swift").write_text(ONBOARDING_TEMPLATE)
    (output_path / "Views" / "PaywallView.swift").write_text(PAYWALL_TEMPLATE)
    
    # Generate app-specific content via Claude
    prompt = f"""Generate a complete iOS SwiftUI app called "{req.app_name}".
    
Description: {req.description}
Features to build (mocked): {', '.join(req.features)}
Number of quiz questions: {req.num_quiz_questions}

Generate these files:
1. {req.app_name}App.swift (entry point, handles onboarding + paywall flow)
2. Views/MainView.swift (the main feature, fully mocked with realistic data)
3. ViewModels/OnboardingViewModel.swift (with {req.num_quiz_questions} tailored questions)
4. ViewModels/PaywallViewModel.swift (with mock StoreKit)
5. Models/AppModels.swift (all data models)

Make the quiz questions highly specific to "{req.description}" - not generic.
"""
    
    reply = await openrouter_chat([{"role": "user", "content": prompt}], SYSTEM_PROMPT)
    
    # Parse and write files
    files_written = []
    try:
        json_match = re.search(r'\{.*\}', reply, re.DOTALL)
        if json_match:
            data = json.loads(json_match.group())
            for file_info in data.get("files", []):
                file_path = output_path / file_info["path"].replace(f"{req.app_name}/", "")
                file_path.parent.mkdir(parents=True, exist_ok=True)
                file_path.write_text(file_info["content"])
                files_written.append(str(file_path))
    except Exception as e:
        print(f"Parse error: {e}")
    
    return {
        "output_path": str(output_path),
        "files_written": files_written,
        "raw_response": reply
    }

@app.get("/templates")
async def get_templates():
    return {
        "onboarding": ONBOARDING_TEMPLATE,
        "paywall": PAYWALL_TEMPLATE,
    }

@app.get("/health")
async def health():
    return {"status": "ok", "provider": "openrouter", "model": MODEL}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
import { useState, useRef, useEffect, useCallback } from "react";

// ── Syntax highlight Swift code (minimal, no deps) ──────────────────────────
function highlightSwift(code) {
  const keywords = ['import', 'struct', 'class', 'func', 'var', 'let', 'if', 'else', 'for', 'in', 'return', 'some', 'View', 'body', 'State', 'Binding', 'Published', 'ObservedObject', 'StateObject', 'MainActor', 'true', 'false', 'nil', 'self', 'private', 'public', 'override', 'init', 'guard', 'enum', 'case', 'default', 'switch', 'where', 'async', 'await', 'throws', 'protocol', 'extension'];
  
  return code
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(\/\/[^\n]*)/g, '<span class="cm">$1</span>')
    .replace(/("(?:[^"\\]|\\.)*")/g, '<span class="cs">$1</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="cn">$1</span>')
    .replace(new RegExp(`\\b(${keywords.join('|')})\\b`, 'g'), '<span class="ck">$1</span>')
    .replace(/\b([A-Z][a-zA-Z0-9]*)\b/g, '<span class="ct">$1</span>');
}

// ── Mock demo data ────────────────────────────────────────────────────────────
const DEMO_FLOWS = {
  "Habit Tracker": {
    plan: "Building a habit tracker with quiz onboarding + paywall + mocked streak dashboard",
    files: [
      {
        path: "HabitTracker/HabitTrackerApp.swift",
        content: `import SwiftUI

@main
struct HabitTrackerApp: App {
    @AppStorage("onboardingDone") var onboardingDone = false
    @AppStorage("isPro") var isPro = false
    
    var body: some Scene {
        WindowGroup {
            if !onboardingDone {
                OnboardingView(isOnboardingComplete: $onboardingDone)
            } else if !isPro {
                PaywallView(onPurchase: { isPro = true })
            } else {
                MainView()
            }
        }
    }
}`
      },
      {
        path: "HabitTracker/Views/MainView.swift",
        content: `import SwiftUI

struct MainView: View {
    @StateObject private var vm = HabitViewModel()
    
    var body: some View {
        NavigationStack {
            ZStack {
                Color.black.ignoresSafeArea()
                
                ScrollView {
                    VStack(spacing: 20) {
                        // Streak Banner
                        StreakBanner(streak: vm.currentStreak)
                        
                        // Today's Habits
                        LazyVStack(spacing: 12) {
                            ForEach(vm.habits) { habit in
                                HabitRow(habit: habit) {
                                    vm.toggle(habit)
                                }
                            }
                        }
                        .padding(.horizontal)
                    }
                    .padding(.vertical)
                }
            }
            .navigationTitle("Today")
            .toolbarColorScheme(.dark)
        }
    }
}

// MOCK: Replace with CoreData or SwiftData
struct Habit: Identifiable {
    let id = UUID()
    let emoji: String
    let name: String
    var isCompleted: Bool = false
}

@MainActor
class HabitViewModel: ObservableObject {
    @Published var habits: [Habit] = [
        Habit(emoji: "💧", name: "Drink 8 glasses of water"),
        Habit(emoji: "🏃", name: "30 min exercise"),
        Habit(emoji: "📚", name: "Read 20 pages"),
        Habit(emoji: "🧘", name: "10 min meditation"),
        Habit(emoji: "😴", name: "Sleep by 11pm"),
    ]
    
    // MOCK: Pull from persistence layer
    @Published var currentStreak: Int = 7
    
    func toggle(_ habit: Habit) {
        if let i = habits.firstIndex(where: { $0.id == habit.id }) {
            habits[i].isCompleted.toggle()
            UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        }
    }
}`
      },
      {
        path: "HabitTracker/ViewModels/OnboardingViewModel.swift",
        content: `import SwiftUI

// Auto-generated questions tailored to: Habit Tracker
@MainActor
class OnboardingViewModel: ObservableObject {
    // ... (see templates/ViewModels.swift)
    
    let questions: [OnboardingQuestion] = [
        OnboardingQuestion(
            tag: "Focus",
            title: "Which area do you want to build habits in?",
            options: [
                OnboardingOption(emoji: "💪", text: "Health & Fitness"),
                OnboardingOption(emoji: "🧠", text: "Mental Wellness"),
                OnboardingOption(emoji: "📚", text: "Learning & Growth"),
                OnboardingOption(emoji: "💰", text: "Finance & Career"),
            ],
            multiSelect: true
        ),
        // ... 5 more questions
    ]
}`
      }
    ],
    next_steps: [
      "Run: xed HabitTracker.xcodeproj to open in Xcode",
      "Replace MOCK comments with SwiftData persistence",
      "Add RevenueCat SDK and real product IDs",
      "Submit to App Store"
    ]
  }
};

// ── Components ────────────────────────────────────────────────────────────────
const FileTree = ({ files, activeFile, onSelect }) => (
  <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
    {files.map((f, i) => {
      const parts = f.path.split('/');
      const name = parts[parts.length - 1];
      const dir = parts.slice(1, -1).join('/');
      return (
        <div key={i}
          onClick={() => onSelect(f)}
          style={{
            padding: '6px 12px',
            cursor: 'pointer',
            borderRadius: 6,
            background: activeFile?.path === f.path ? 'rgba(255,149,0,0.15)' : 'transparent',
            borderLeft: activeFile?.path === f.path ? '2px solid #FF9500' : '2px solid transparent',
            marginBottom: 2,
            transition: 'all 0.15s',
          }}
        >
          <div style={{ color: '#888', fontSize: 10, marginBottom: 1 }}>{dir && `📁 ${dir}`}</div>
          <div style={{ color: activeFile?.path === f.path ? '#FF9500' : '#ddd' }}>
            🟠 {name}
          </div>
        </div>
      );
    })}
  </div>
);

const CodeView = ({ file }) => {
  const [copied, setCopied] = useState(false);
  if (!file) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#555', fontFamily: 'monospace' }}>
      select a file →
    </div>
  );
  
  const copy = () => {
    navigator.clipboard.writeText(file.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid #1e1e1e', background: '#0d0d0d' }}>
        <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{file.path}</span>
        <button onClick={copy} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', color: copied ? '#4CD964' : '#aaa', borderRadius: 6, padding: '4px 10px', fontSize: 11, cursor: 'pointer', fontFamily: 'monospace', transition: 'all 0.2s' }}>
          {copied ? '✓ copied' : 'copy'}
        </button>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: '16px 20px' }}>
        <pre style={{ margin: 0, fontFamily: "'JetBrains Mono', 'Fira Code', monospace", fontSize: 12.5, lineHeight: 1.7, color: '#ccc', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          <code dangerouslySetInnerHTML={{ __html: highlightSwift(file.content) }} />
        </pre>
      </div>
    </div>
  );
};

const PhoneMockup = ({ appName, stage }) => {
  const stages = {
    quiz: { bg: '#000', label: 'Quiz Onboarding', color: '#FF9500' },
    paywall: { bg: '#0A0A0F', label: 'Paywall', color: '#30D158' },
    main: { bg: '#0A0A12', label: 'Main Feature', color: '#007AFF' },
  };
  const s = stages[stage];
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {Object.entries(stages).map(([k, v]) => (
          <div key={k} style={{ fontSize: 10, fontFamily: 'monospace', color: stage === k ? v.color : '#444', padding: '3px 8px', borderRadius: 4, border: `1px solid ${stage === k ? v.color : '#2a2a2a'}`, transition: 'all 0.3s' }}>
            {v.label}
          </div>
        ))}
      </div>
      
      {/* Phone frame */}
      <div style={{ width: 160, height: 320, background: '#111', borderRadius: 24, border: '2px solid #333', overflow: 'hidden', position: 'relative', boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}>
        {/* Notch */}
        <div style={{ width: 60, height: 16, background: '#000', borderRadius: '0 0 10px 10px', margin: '0 auto', position: 'relative', zIndex: 10 }} />
        
        <div style={{ background: s.bg, height: '100%', padding: 12, display: 'flex', flexDirection: 'column', gap: 8, marginTop: -16 }}>
          {stage === 'quiz' && (
            <>
              <div style={{ height: 3, background: '#222', borderRadius: 2, marginTop: 20 }}>
                <div style={{ width: '40%', height: '100%', background: '#fff', borderRadius: 2 }} />
              </div>
              <div style={{ color: '#666', fontSize: 8, marginTop: 8 }}>GOAL</div>
              <div style={{ color: '#fff', fontSize: 12, fontWeight: 700, lineHeight: 1.3 }}>What's your main goal?</div>
              {['🎯 Build a habit', '📈 Track progress', '🧘 Reduce stress'].map((opt, i) => (
                <div key={i} style={{ background: i === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)', border: `1px solid ${i === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.08)'}`, borderRadius: 8, padding: '8px 10px', color: '#fff', fontSize: 9 }}>{opt}</div>
              ))}
            </>
          )}
          {stage === 'paywall' && (
            <>
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <div style={{ fontSize: 28 }}>🚀</div>
                <div style={{ color: '#fff', fontSize: 13, fontWeight: 800, marginTop: 4 }}>Go Pro</div>
                <div style={{ color: '#666', fontSize: 8, marginTop: 2 }}>Join 50,000+ users</div>
              </div>
              {['✓ Unlimited access', '✓ AI insights', '✓ Analytics'].map((f, i) => (
                <div key={i} style={{ color: '#aaa', fontSize: 8, padding: '3px 0' }}>{f}</div>
              ))}
              {['Weekly $4.99', 'Monthly $12.99', 'Yearly $49.99 ⭐'].map((p, i) => (
                <div key={i} style={{ background: i === 2 ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.03)', border: `1px solid ${i === 2 ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.06)'}`, borderRadius: 6, padding: '5px 8px', color: '#fff', fontSize: 8 }}>{p}</div>
              ))}
              <div style={{ background: '#fff', borderRadius: 8, padding: '7px', textAlign: 'center', color: '#000', fontSize: 9, fontWeight: 700 }}>Start Free Trial</div>
            </>
          )}
          {stage === 'main' && (
            <>
              <div style={{ color: '#fff', fontSize: 13, fontWeight: 700, marginTop: 16 }}>Today</div>
              <div style={{ background: 'linear-gradient(135deg, #FF9500, #FF6B00)', borderRadius: 10, padding: '10px', textAlign: 'center' }}>
                <div style={{ color: '#fff', fontSize: 20, fontWeight: 800 }}>7</div>
                <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 8 }}>day streak 🔥</div>
              </div>
              {['💧 Drink water', '🏃 Exercise', '📚 Read', '🧘 Meditate'].map((h, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '5px 8px' }}>
                  <div style={{ width: 12, height: 12, borderRadius: 6, border: `1.5px solid ${i < 2 ? '#30D158' : '#444'}`, background: i < 2 ? '#30D158' : 'transparent', flexShrink: 0 }} />
                  <span style={{ color: i < 2 ? '#aaa' : '#ddd', fontSize: 8, textDecoration: i < 2 ? 'line-through' : 'none' }}>{h}</span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const PlanCard = ({ emoji, title, desc, tag }) => (
  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '16px', flex: 1 }}>
    <div style={{ fontSize: 24, marginBottom: 8 }}>{emoji}</div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
      <span style={{ color: '#fff', fontFamily: 'monospace', fontSize: 13, fontWeight: 700 }}>{title}</span>
      {tag && <span style={{ fontSize: 9, padding: '2px 6px', background: '#FF9500', color: '#000', borderRadius: 4, fontWeight: 700, fontFamily: 'monospace' }}>{tag}</span>}
    </div>
    <div style={{ color: '#666', fontSize: 12 }}>{desc}</div>
  </div>
);

// ── Main App ──────────────────────────────────────────────────────────────────
export default function SwiftUIAgent() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "👋 I'm your SwiftUI expert. Describe your app and I'll generate a complete **quiz onboarding → paywall → main feature** structure.\n\nTry: *\"a habit tracker app for busy professionals\"*" }
  ]);
  const [input, setInput] = useState('');
  const [files, setFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [plan, setPlan] = useState(null);
  const [nextSteps, setNextSteps] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [mockupStage, setMockupStage] = useState('quiz');
  const [appName, setAppName] = useState('');
  const [description, setDescription] = useState('');
  const [showSetup, setShowSetup] = useState(false);
  const messagesEnd = useRef(null);
  const sessionId = useRef(`session_${Date.now()}`);

  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  
  // Cycle mockup stages
  useEffect(() => {
    const stages = ['quiz', 'paywall', 'main'];
    const timer = setInterval(() => {
      setMockupStage(s => stages[(stages.indexOf(s) + 1) % stages.length]);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  const callAgent = useCallback(async (userMsg) => {
    setIsLoading(true);
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    
    try {
      // Try local backend first
      const res = await fetch('http://localhost:8001/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId.current, message: userMsg })
      });
      
      if (res.ok) {
        const data = await res.json();
        if (data.type === 'structured') {
          const { plan: p, files: f, next_steps: ns } = data.data;
          setPlan(p);
          setFiles(f || []);
          setActiveFile(f?.[0] || null);
          setNextSteps(ns || []);
          setMessages(prev => [...prev, { role: 'assistant', content: `✅ **Done!** ${p}` }]);
          setActiveTab('code');
        } else {
          setMessages(prev => [...prev, { role: 'assistant', content: data.content }]);
        }
      }
    } catch (e) {
      // Demo mode when backend not running
      const lower = userMsg.toLowerCase();
      const matchedApp = Object.keys(DEMO_FLOWS).find(k => lower.includes(k.toLowerCase())) || 'Habit Tracker';
      const demo = DEMO_FLOWS[matchedApp];
      
      await new Promise(r => setTimeout(r, 1800));
      
      setPlan(demo.plan);
      setFiles(demo.files);
      setActiveFile(demo.files[0]);
      setNextSteps(demo.next_steps);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `✅ **Demo mode** (start \`agent.py\` for real generation)\n\n${demo.plan}\n\n📁 Generated ${demo.files.length} files` 
      }]);
      setActiveTab('code');
    }
    
    setIsLoading(false);
  }, []);

  const handleSend = () => {
    if (!input.trim() || isLoading) return;
    callAgent(input.trim());
    setInput('');
  };

  const handleQuickAction = (action) => {
    const msgs = {
      quiz: "Add a new quiz question: What's your biggest challenge?",
      paywall: "Redesign the paywall to use a horizontal plan selector instead of vertical",
      feature: "Add a weekly analytics chart to the main view with mock data",
      iterate: "Make the onboarding more playful with a results screen that says 'Your personalized plan is ready'",
    };
    callAgent(msgs[action]);
  };

  const tabs = [
    { id: 'chat', label: '💬 Chat' },
    { id: 'code', label: `📄 Files${files.length ? ` (${files.length})` : ''}` },
    { id: 'preview', label: '📱 Preview' },
    { id: 'setup', label: '⚙️ Setup' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#080808', color: '#e0e0e0', fontFamily: "'SF Pro Text', -apple-system, sans-serif" }}>
      
      {/* CSS for syntax highlighting */}
      <style>{`
        .ck { color: #CF8EF4; }
        .cs { color: #FFA65C; }
        .cm { color: #636363; font-style: italic; }
        .cn { color: #A8FF60; }
        .ct { color: #5ED8FF; }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #3a3a3a; }
        @keyframes pulse { 0%,100%{opacity:.4} 50%{opacity:1} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        .msg { animation: fadeUp 0.3s ease; }
      `}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderBottom: '1px solid #141414', background: '#080808', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, background: 'linear-gradient(135deg, #FF6B00, #FF9500)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>⚡</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: '-0.3px' }}>SwiftUI Agent</div>
            <div style={{ fontSize: 10, color: '#555', fontFamily: 'monospace' }}>iOS Expert · quiz → paywall → feature</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#30D158', boxShadow: '0 0 6px #30D158' }} />
          <span style={{ fontSize: 11, color: '#444', fontFamily: 'monospace' }}>openrouter · claude-opus-4-6</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, padding: '8px 16px', borderBottom: '1px solid #111', flexShrink: 0, background: '#080808' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            background: activeTab === t.id ? 'rgba(255,149,0,0.1)' : 'transparent',
            border: activeTab === t.id ? '1px solid rgba(255,149,0,0.3)' : '1px solid transparent',
            color: activeTab === t.id ? '#FF9500' : '#555',
            borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer',
            fontFamily: 'monospace', transition: 'all 0.15s',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        
        {/* Chat Tab */}
        {activeTab === 'chat' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Messages */}
            <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
              {messages.map((m, i) => (
                <div key={i} className="msg" style={{ marginBottom: 16, display: 'flex', gap: 10, justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  {m.role === 'assistant' && (
                    <div style={{ width: 24, height: 24, background: 'linear-gradient(135deg,#FF6B00,#FF9500)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0, marginTop: 2 }}>⚡</div>
                  )}
                  <div style={{
                    maxWidth: '75%',
                    background: m.role === 'user' ? 'rgba(255,149,0,0.1)' : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${m.role === 'user' ? 'rgba(255,149,0,0.2)' : 'rgba(255,255,255,0.07)'}`,
                    borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '4px 14px 14px 14px',
                    padding: '10px 14px',
                    fontSize: 13.5, lineHeight: 1.6, color: '#ddd',
                    whiteSpace: 'pre-wrap',
                  }}>
                    {m.content.replace(/\*\*(.*?)\*\*/g, (_, t) => t).replace(/\*(.*?)\*/g, (_, t) => t)}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="msg" style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                  <div style={{ width: 24, height: 24, background: 'linear-gradient(135deg,#FF6B00,#FF9500)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>⚡</div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '12px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '4px 14px 14px 14px' }}>
                    {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF9500', animation: 'pulse 1.2s ease infinite', animationDelay: `${i * 0.2}s` }} />)}
                    <span style={{ color: '#555', fontSize: 12, fontFamily: 'monospace', marginLeft: 4 }}>generating SwiftUI...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEnd} />
            </div>
            
            {/* Quick Actions */}
            {files.length > 0 && (
              <div style={{ padding: '8px 20px', display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid #111' }}>
                {[
                  { id: 'iterate', label: '✨ Add results screen' },
                  { id: 'paywall', label: '💰 Redesign paywall' },
                  { id: 'feature', label: '📊 Add analytics' },
                  { id: 'quiz', label: '❓ Add quiz question' },
                ].map(a => (
                  <button key={a.id} onClick={() => handleQuickAction(a.id)} disabled={isLoading} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#888', borderRadius: 8, padding: '5px 10px', fontSize: 11, cursor: 'pointer', fontFamily: 'monospace', transition: 'all 0.15s' }}>
                    {a.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid #111', display: 'flex', gap: 10 }}>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Describe your app... e.g. 'a meditation app for anxious millennials'"
                style={{
                  flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 12, padding: '10px 14px', color: '#ddd', fontSize: 13.5, resize: 'none',
                  fontFamily: 'inherit', lineHeight: 1.5, outline: 'none', height: 60,
                }}
              />
              <button onClick={handleSend} disabled={!input.trim() || isLoading} style={{
                background: input.trim() && !isLoading ? 'linear-gradient(135deg,#FF6B00,#FF9500)' : 'rgba(255,255,255,0.05)',
                border: 'none', borderRadius: 12, width: 48, height: 60, cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
                fontSize: 18, transition: 'all 0.2s', color: '#fff',
              }}>⬆</button>
            </div>
          </div>
        )}

        {/* Code Tab */}
        {activeTab === 'code' && (
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            {files.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333', fontFamily: 'monospace', fontSize: 13 }}>
                No files yet — describe your app in Chat
              </div>
            ) : (
              <>
                {/* File tree */}
                <div style={{ width: 220, borderRight: '1px solid #111', overflow: 'auto', padding: '12px 0', flexShrink: 0, background: '#050505' }}>
                  <div style={{ padding: '0 12px 8px', fontSize: 10, color: '#444', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: 1 }}>Generated Files</div>
                  <FileTree files={files} activeFile={activeFile} onSelect={setActiveFile} />
                  
                  {nextSteps.length > 0 && (
                    <div style={{ padding: '16px 12px', borderTop: '1px solid #111', marginTop: 8 }}>
                      <div style={{ fontSize: 10, color: '#444', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Next Steps</div>
                      {nextSteps.map((s, i) => (
                        <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 8, fontSize: 11, color: '#666', lineHeight: 1.4 }}>
                          <span style={{ color: '#FF9500', fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Code view */}
                <div style={{ flex: 1, overflow: 'hidden', background: '#080808' }}>
                  <CodeView file={activeFile} />
                </div>
              </>
            )}
          </div>
        )}

        {/* Preview Tab */}
        {activeTab === 'preview' && (
          <div style={{ flex: 1, display: 'flex', gap: 40, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <PhoneMockup appName="MyApp" stage={mockupStage} />
            
            <div style={{ maxWidth: 320 }}>
              <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#FF9500', letterSpacing: 1, marginBottom: 16 }}>THE PATTERN</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { num: '01', label: 'Quiz Onboarding', desc: '5–8 questions, one per screen. Bold, full-bleed. Haptic feedback. Builds personalization.', color: '#FF9500' },
                  { num: '02', label: 'Paywall', desc: 'Feature bullets + 3 plans + social proof. Weekly / Monthly / Yearly. Free trial always.', color: '#30D158' },
                  { num: '03', label: 'Main Feature', desc: 'Full UI with mock data. @State only. MOCK: comments mark real-data seams.', color: '#007AFF' },
                ].map(step => (
                  <div key={step.num} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: 14, background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 800, color: step.color, flexShrink: 0 }}>{step.num}</div>
                    <div>
                      <div style={{ color: '#fff', fontWeight: 600, fontSize: 13, marginBottom: 3 }}>{step.label}</div>
                      <div style={{ color: '#555', fontSize: 12, lineHeight: 1.5 }}>{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[['SwiftUI', '#007AFF'], ['iOS 17+', '#FF9500'], ['RevenueCat', '#30D158'], ['MVVM', '#AF52DE'], ['StoreKit 2', '#FF2D55']].map(([tag, color]) => (
                  <span key={tag} style={{ fontSize: 10, padding: '3px 8px', borderRadius: 4, border: `1px solid ${color}44`, color, fontFamily: 'monospace' }}>{tag}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Setup Tab */}
        {activeTab === 'setup' && (
          <div style={{ flex: 1, overflow: 'auto', padding: 32 }}>
            <div style={{ maxWidth: 640, margin: '0 auto' }}>
              <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#FF9500', letterSpacing: 1, marginBottom: 8 }}>QUICK START</div>
              <h2 style={{ color: '#fff', fontSize: 22, fontWeight: 700, marginBottom: 24, marginTop: 0 }}>Run Locally in 3 Steps</h2>
              
              {[
                { num: '1', title: 'Install dependencies', code: 'pip install fastapi uvicorn httpx\nexport OPENROUTER_API_KEY=sk-or-...\n# Optional: pick any model on openrouter.ai\nexport OPENROUTER_MODEL=anthropic/claude-opus-4-6' },
                { num: '2', title: 'Start the agent backend', code: 'python agent.py\n# → Running on http://localhost:8000' },
                { num: '3', title: 'Open this UI & describe your app', code: '# In the Chat tab:\n"A meditation app for anxious millennials\nwith a breathing exercise as the main feature"' },
              ].map(step => (
                <div key={step.num} style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'rgba(255,149,0,0.2)', border: '1px solid rgba(255,149,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#FF9500', fontWeight: 700, flexShrink: 0 }}>{step.num}</div>
                    <div style={{ color: '#ddd', fontSize: 14, fontWeight: 600 }}>{step.title}</div>
                  </div>
                  <pre style={{ background: '#050505', border: '1px solid #1a1a1a', borderRadius: 10, padding: '14px 16px', margin: 0, fontFamily: 'monospace', fontSize: 12, color: '#aaa', lineHeight: 1.7, overflow: 'auto' }}>{step.code}</pre>
                </div>
              ))}

              <div style={{ height: 1, background: '#141414', margin: '28px 0' }} />
              
              <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#555', letterSpacing: 1, marginBottom: 16 }}>STACK</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {[
                  { emoji: '⚡', title: 'Claude Opus 4.6', desc: 'Agent brain — generates full SwiftUI' },
                  { emoji: '🐍', title: 'FastAPI', desc: 'Local backend + file writer' },
                  { emoji: '📱', title: 'SwiftUI iOS 17+', desc: 'MVVM · Dark mode · Animations' },
                  { emoji: '💰', title: 'RevenueCat', desc: 'StoreKit 2 paywall integration' },
                ].map(c => <PlanCard key={c.title} emoji={c.emoji} title={c.title} desc={c.desc} />)}
              </div>

              <div style={{ marginTop: 28, padding: 16, background: 'rgba(255,149,0,0.06)', border: '1px solid rgba(255,149,0,0.15)', borderRadius: 10 }}>
                <div style={{ color: '#FF9500', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>💡 Pro tip</div>
                <div style={{ color: '#888', fontSize: 12, lineHeight: 1.6 }}>
                  The agent routes through <code style={{ color: '#FF9500' }}>openrouter.ai</code> — swap <code style={{ color: '#FF9500' }}>OPENROUTER_MODEL</code> to any supported model (GPT-4o, Gemini Pro, Llama 3, etc.) without changing any other code.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
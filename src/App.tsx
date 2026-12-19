import { MessageCircle, Sun, LineChart, Sliders } from 'lucide-react';
import { MentorProvider, useMentor } from './context/MentorContext';
import { ChatView } from './components/ChatView';
import { TodayView } from './components/TodayView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { QuickCheckinDrawer } from './components/QuickCheckinDrawer';
import { RegulationToolkitModal } from './components/RegulationToolkitModal';
import type { AppTab } from './types';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof MessageCircle }> = [
  { id: 'chat', label: 'Mentor', icon: MessageCircle },
  { id: 'today', label: 'Today', icon: Sun },
  { id: 'insights', label: 'Insights', icon: LineChart },
  { id: 'settings', label: 'Settings', icon: Sliders },
];

function WorkspaceShell() {
  const { activeTab, setActiveTab } = useMentor();

  return (
    <div className="h-[100dvh] w-full flex flex-col md:flex-row bg-[#F6F3EC] text-[#282622] overflow-hidden">
      {/* Calm Desktop Side Rail */}
      <aside className="hidden md:flex md:flex-col md:w-56 shrink-0 border-r border-[#E2DBD0] bg-[#F2EEE5] px-4 py-6 justify-between">
        <div className="space-y-8">
          <div className="px-2">
            <div className="font-serif text-2xl text-[#282622] leading-none">Mentor AI</div>
            <p className="text-[11px] text-[#6C665D] mt-1.5">Calm dopamine regulation</p>
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                    active
                      ? 'bg-[#FCFBF7] text-[#282622] font-medium border border-[#E2DBD0]'
                      : 'text-[#6C665D] hover:text-[#282622] hover:bg-[#EAE4D9]/70'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#4B6858]' : ''}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="px-2 text-[11px] text-[#948D82] leading-relaxed">
          No streaks, no loud alerts. Steady focus built one calm choice at a time.
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'chat' && <ChatView />}
        {activeTab === 'today' && <TodayView />}
        {activeTab === 'insights' && <InsightsView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      {/* Mobile-First Bottom Navigation */}
      <nav
        className="md:hidden shrink-0 border-t border-[#E2DBD0] bg-[#FCFBF7]/95 backdrop-blur-sm px-2 pt-2 pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors ${
                  active ? 'text-[#4B6858] font-medium' : 'text-[#6C665D]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2 : 1.75} />
                <span className="text-[11px]">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Overlays */}
      <QuickCheckinDrawer />
      <RegulationToolkitModal />
    </div>
  );
}

export default function App() {
  return (
    <MentorProvider>
      <WorkspaceShell />
    </MentorProvider>
  );
}

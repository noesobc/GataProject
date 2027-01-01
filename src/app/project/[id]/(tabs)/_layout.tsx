import { Tabs } from 'expo-router';
import { Clock, House, ListChecks, MessageSquare } from 'lucide-react-native';

import { BottomBar, type BottomBarItem } from '@/components/BottomBar';
import { strings } from '@/strings';
import { colors } from '@/theme';

// Keys are the route names of this folder.
const tabs: readonly BottomBarItem[] = [
  { key: 'index', label: strings.projectTabs.dashboard, icon: House },
  { key: 'tasks', label: strings.projectTabs.tasks, icon: ListChecks },
  { key: 'chat', label: strings.projectTabs.chat, icon: MessageSquare },
  { key: 'activity', label: strings.projectTabs.activity, icon: Clock },
];

export default function ProjectTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={({ state, navigateToTab }) => (
        <BottomBar
          items={tabs}
          activeKey={state.routes[state.index].name}
          onSelect={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
        />
      )}
    >
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.key} name={tab.key} />
      ))}
    </Tabs>
  );
}

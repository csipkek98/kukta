import AppTabs from '@/components/app-tabs';
import { ActiveCookbookProvider } from '@/hooks/use-active-cookbook';

export default function TabsLayout() {
  return (
    <ActiveCookbookProvider>
      <AppTabs />
    </ActiveCookbookProvider>
  );
}

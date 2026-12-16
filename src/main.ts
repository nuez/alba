import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import '@fontsource-variable/bricolage-grotesque/index.css';
import './styles.css';
import { createApp, type ScreenId, type Screen } from './app';
import { load } from './state/store';
import { homeScreen } from './screens/home';
import { practiceScreen } from './screens/practice';
import { summaryScreen } from './screens/summary';
import { retoScreen } from './screens/reto';
import { parentsScreen } from './screens/parents';
import { preload, ALL_CLIPS } from './audio/speech';
import { keepUpToDate } from './update';

const screens: Record<ScreenId, Screen> = {
  home: homeScreen, practice: practiceScreen, summary: summaryScreen, reto: retoScreen, parents: parentsScreen,
};

const root = document.getElementById('app')!;
const app = createApp(root, load(), screens);
(window as any).__app = app; // handy for debugging from the console

// A new version reloads the page only where that loses nothing: the home screen.
const updater = keepUpToDate(() => !!root.querySelector(':scope > .screen-home'));
const go = app.go;
app.go = (screen, params) => {
  if (screen === 'home' && updater.reloadIfPending()) return;
  go(screen, params);
};
app.go('home');
preload(ALL_CLIPS);

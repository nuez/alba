import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles.css';
import { createApp, type ScreenId, type Screen } from './app';
import { defaultState } from './state/store';

const placeholder: Screen = (root) => { root.append('Provincias de España'); };
const screens: Record<ScreenId, Screen> = {
  home: placeholder, practice: placeholder, summary: placeholder, reto: placeholder, parents: placeholder,
};
createApp(document.getElementById('app')!, defaultState(), screens).go('home');

import { render } from 'preact';
import '@fontsource/yeseva-one';
import '@fontsource-variable/golos-text';
import { App } from './app';
import './styles.css';

render(<App />, document.getElementById('app')!);

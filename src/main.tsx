import { render } from 'preact';
import '@fontsource-variable/unbounded';
import { App } from './app';
import './styles.css';

render(<App />, document.getElementById('app')!);

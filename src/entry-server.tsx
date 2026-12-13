import { renderToString } from 'react-dom/server';
import App, { type PageRoute } from './App';

export function renderPageHtml(route: PageRoute): string {
  return renderToString(<App initialRoute={route} />);
}

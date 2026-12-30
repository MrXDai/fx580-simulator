import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('shows the project identity and makes its unfinished state clear', () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain(
      '<h1 id="project-title">FX-580VN X Simulator</h1>',
    );
    expect(markup).toContain('Các chức năng máy tính chưa được triển khai.');
  });
});

/*
 * The press kit: the key art, screenshots, film, descriptions and facts, on one page in the game's
 * own type and paper. The words match docs/marketing.md; the pictures are made by scripts/press.
 */
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import '@fontsource/bodoni-moda/500.css';
import '@fontsource/bodoni-moda/700.css';
import './style.css';
import './press.css';
import { installTextures } from './art';

installTextures();

/** Each Copy key puts the text of its block on the clipboard, paragraphs apart, and says so. */
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
  const label = button.textContent ?? 'Copy';
  button.addEventListener('click', async () => {
    const source = document.getElementById(button.dataset.copy ?? '');
    if (!source) return;
    const paragraphs = source.matches('p') ? [source] : [...source.querySelectorAll('p')];
    const text = paragraphs.map((p) => (p.textContent ?? '').replace(/\s+/g, ' ').trim()).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Select and copy it';
    }
    window.setTimeout(() => { button.textContent = label; }, 1800);
  });
});

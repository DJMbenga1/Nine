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

// Public links are opt-in so a private Steam candidate never advertises an unpublished app.
const env = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env;
const appId = env.VITE_STEAM_APP_ID?.trim();
const contact = env.VITE_PRESS_EMAIL?.trim();
function pressLink(label: string, href: string): void {
  const link = document.createElement('a');
  link.className = 'press-key';
  link.textContent = label;
  link.href = href;
  document.querySelector('.hero-keys')?.append(link);
}
if (appId && /^[1-9]\d{0,9}$/.test(appId)) pressLink('View on Steam', 'https://store.steampowered.com/app/' + appId + '/');
if (contact && /^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(contact)) pressLink('Press contact', 'mailto:' + contact);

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

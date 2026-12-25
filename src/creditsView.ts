import './secrets.css';

/** Everything not made for Ninefold that is in it. The sound's own list is the file beside the music. */
const OTHERS = `Typefaces • SIL Open Font License 1.1
Bodoni Moda, Caveat, EB Garamond, Grenze Gotisch, IM Fell English

Some small icons • Lucide (ISC License)`;

export async function showCredits(): Promise<void> {
  const dialog = document.createElement('dialog');
  dialog.className = 'secret-leaf credits';
  dialog.setAttribute('aria-labelledby', 'credits-title');
  dialog.innerHTML = '<h2 id="credits-title">Credits</h2><div class="credits-text" tabindex="0"></div><button type="button" autofocus>Close</button>';
  const text = dialog.querySelector<HTMLElement>('.credits-text')!;
  text.textContent = OTHERS;
  dialog.querySelector('button')!.onclick = () => dialog.close();
  dialog.onkeydown = (event) => event.stopPropagation();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  dialog.scrollTop = 0;
  try {
    const reply = await fetch('music/CREDITS.txt');
    if (reply.ok) text.textContent = `${await reply.text()}\n${OTHERS}`;
  } catch { /* The list stays as it is. */ }
}

"""Run against npm run dev with Python Playwright and Chromium installed."""
import os
import shutil

from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("localStorage.setItem('ninefold-opened', '1')")
    page.goto(os.getenv("NINEFOLD_URL", "http://localhost:5173/") + "?debug=1")
    page.wait_for_function("window.__ninefold")

    def click(action):
        page.locator(f'[data-act="{action}"]').first.evaluate("el => el.click()")

    def begin():
        # Seed zero offers an inscription in the first Workshop.
        page.locator("#dbg-seed").evaluate("el => el.value = '0'")
        click("debug-seed")
        click("begin-chosen")
        page.keyboard.press("Space")
        page.keyboard.press("Space")
        page.wait_for_function("!document.querySelector('#world').inert")

    begin()
    page.keyboard.press("Backquote")
    ghost = page.locator(".drag-ghost")
    card = page.locator("#hand .card").first
    actions = page.evaluate("__ninefold.game().actions")
    for interrupt in ("pointercancel", "blur", "pause"):
        card.hover()
        box = card.bounding_box()
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] - 60)
        assert ghost.is_visible()
        # A second finger cannot drop the first finger's stone.
        page.evaluate("window.dispatchEvent(new PointerEvent('pointerup', {pointerId: 99}))")
        assert ghost.is_visible()
        if interrupt == "pause":
            page.keyboard.press("Escape")
            assert not page.evaluate("__ninefold.act('place', 0, 0)")
        elif interrupt == "blur":
            page.evaluate("window.dispatchEvent(new Event('blur'))")
        else:
            page.evaluate("window.dispatchEvent(new PointerEvent('pointercancel', {pointerId: 1}))")
        assert not ghost.is_visible()
        page.mouse.up()
        if interrupt == "pause":
            page.keyboard.press("Escape")
        assert page.evaluate("__ninefold.game().actions") == actions
        assert page.locator("#hand .selected").count() == 0

    # Hurry and leave in a single event turn to exercise an already waking score timer.
    page.evaluate("""() => {
        if (!__ninefold.act('place', 0, 0)) throw Error('placement failed');
        window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
        for (const a of ['menu-leave', 'menu-leave-confirm'])
            document.querySelector('[data-act="' + a + '"]').click();
    }""")
    page.wait_for_timeout(600)
    assert page.locator(".study").is_visible()
    assert page.evaluate("__ninefold.game() === null && !__ninefold.busy()")
    page.keyboard.press("Backquote")
    begin()
    assert page.evaluate("__ninefold.act('place', 0, 0)")
    page.wait_for_function("!__ninefold.busy()")
    assert page.evaluate("__ninefold.game().board.filter(Boolean).length") == 1

    # Close without moving the pointer. Removing the hovered chip need not fire pointerout.
    tip = page.locator("#tip")
    click("bag")
    page.locator('#overlay [data-tip="stone"]').first.hover()
    assert tip.is_visible()
    click("close-bag")
    assert tip.is_hidden(), "bag tooltip survived close"

    page.locator("#dbg-target").evaluate("el => el.value = '0'")
    click("debug-target")
    page.wait_for_timeout(1000)  # Let the Workshop transition finish before hovering.
    # The stand has one buy key, for the ware picked out; on arrival that is the first one affordable.
    inscription = page.locator('[data-act="pick-ware"][data-kind="stone"]')
    assert inscription.count(), "no inscription on the stand"
    for action in ("cancel-pick", "choose-stone"):
        inscription.first.evaluate("el => el.click()")
        page.locator('#ware-detail [data-act="buy-ware"][data-kind="stone"]').first.evaluate("el => el.click()")
        page.locator('#overlay [data-act="choose-stone"]').first.hover()
        assert tip.is_visible()
        if action == "choose-stone":
            page.locator('#overlay [data-act="choose-stone"]').first.click()
        else:
            click(action)
        page.locator("#overlay").wait_for(state="hidden")
        assert tip.is_hidden(), f"inscription tooltip survived {action}"
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as runner:
        browser = runner.chromium.launch(executable_path=shutil.which("chromium"))
        check(browser.new_page(viewport={"width": 1440, "height": 900}))
        browser.close()

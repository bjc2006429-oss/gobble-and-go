export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(target) {
  const keys = new Set();
  let jumpEdge = false;
  let actions = 0;

  const keyName = event => event.key.toLowerCase();

  const onKeyDown = event => {
    const key = keyName(event);
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'a', 'd', 'w', 's', 'p', 'm', 'escape', 'enter'].includes(key)) {
      event.preventDefault();
    }
    if (!keys.has(key)) {
      if (key === ' ' || key === 'arrowup' || key === 'w') jumpEdge = true;
      if (key === 'enter' || key === ' ') actions |= ACTION_CONFIRM;
      if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
      if (key === 'm') actions |= ACTION_MUTE;
    }
    keys.add(key);
  };

  const onKeyUp = event => keys.delete(keyName(event));

  const onPointerDown = event => {
    jumpEdge = true;
    actions |= ACTION_CONFIRM;
  };

  // Keys on window: the canvas has no tabindex, so key events on the
  // canvas itself would only fire after a click. Pointer stays on the
  // canvas (click/tap = jump + confirm).
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  // A key released while the tab is hidden never sends keyup: let go of
  // everything on blur.
  window.addEventListener('blur', () => keys.clear());
  target.addEventListener('pointerdown', onPointerDown);

  return {
    direction() {
      if (keys.has('arrowright') || keys.has('d')) return 1;
      if (keys.has('arrowleft') || keys.has('a')) return -1;
      return 0;
    },
    jumpPressed() {
      const pressed = jumpEdge;
      jumpEdge = false;
      return pressed;
    },
    duckHeld() {
      return keys.has('arrowdown') || keys.has('s');
    },
    takeActions() {
      const result = actions;
      actions = 0;
      return result;
    }
  };
}

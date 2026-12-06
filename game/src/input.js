// Keyboard and mouse input: one place that knows which keys are held, which
// were just pressed, and where the player clicked on the canvas.
export function createInput(canvas) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    clicks: [],
    mouse: { x: 0, y: 0 },
  };

  function keyName(event) {
    if (event.key === 'Enter') return 'enter';
    if (event.key === ' ') return ' ';
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!input.held.has(key)) input.pressed.add(key);
    input.held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.held.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  });

  input.isHeld = function isHeld(...keys) {
    return keys.some((k) => input.held.has(k));
  };
  input.wasPressed = function wasPressed(...keys) {
    return keys.some((k) => input.pressed.has(k));
  };
  input.takeClick = function takeClick() {
    return input.clicks.shift() || null;
  };
  input.endFrame = function endFrame() {
    input.pressed.clear();
  };

  return input;
}

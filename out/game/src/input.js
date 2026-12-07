(function () {
  window.SC = window.SC || {};
  // Keyboard + mouse. Main wires the callbacks; this file only collects input.
  SC.input = { keys: {}, mouseX: 0, mouseY: 0 };
  SC.inputHandlers = { onKey: null, onCanvasClick: null };

  function isGameKey(code) {
    return code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' ||
      code === 'ArrowRight' || code === 'Space';
  }

  window.addEventListener('keydown', function (e) {
    SC.input.keys[e.code] = true;
    if (isGameKey(e.code)) e.preventDefault();
    if (!e.repeat && SC.inputHandlers.onKey) SC.inputHandlers.onKey(e.code);
  });
  window.addEventListener('keyup', function (e) {
    SC.input.keys[e.code] = false;
  });
  window.addEventListener('blur', function () { SC.input.keys = {}; });

  // Thrust vector from held keys, diagonal normalised.
  SC.ctrlFromKeys = function () {
    const k = SC.input.keys;
    let tx = ((k.KeyD || k.ArrowRight) ? 1 : 0) - ((k.KeyA || k.ArrowLeft) ? 1 : 0);
    let ty = ((k.KeyS || k.ArrowDown) ? 1 : 0) - ((k.KeyW || k.ArrowUp) ? 1 : 0);
    const m = Math.hypot(tx, ty);
    if (m > 1) { tx /= m; ty /= m; }
    return { tx: tx, ty: ty };
  };

  SC.bindCanvasClick = function (canvas) {
    canvas.addEventListener('click', function (e) {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      SC.input.mouseX = x; SC.input.mouseY = y;
      if (SC.inputHandlers.onCanvasClick) SC.inputHandlers.onCanvasClick(x, y);
    });
  };
})();

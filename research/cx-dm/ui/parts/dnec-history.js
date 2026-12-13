(() => {
  const source = Array.from('101101010101', Number);
  const original = Array.from('110010101001', Number);
  const mode = document.querySelector('#dnec-alto-mode');
  const step = document.querySelector('#dnec-alto-step');
  const progress = document.querySelector('#dnec-alto-progress');
  const status = document.querySelector('#dnec-alto-status');
  const pixels = document.querySelector('#dnec-alto-pixels');
  let count = 0;
  let result = original.slice();
  function render() {
    progress.value = count;
    status.textContent = `転送 ${count} / ${source.length} 画素、変更 ${result.filter((bit, i) => bit !== original[i]).length} 画素。`;
    pixels.textContent = `転送元  ${source.join(' ')}\n転送先  ${result.join(' ')}`;
    step.disabled = count === source.length;
  }
  function reset() { count = 0; result = original.slice(); render(); }
  step.addEventListener('click', () => {
    const a = source[count];
    const b = original[count];
    result[count] = { Replace: a, OR: a | b, XOR: a ^ b }[mode.value];
    count++;
    render();
  });
  document.querySelector('#dnec-alto-reset').addEventListener('click', reset);
  mode.addEventListener('change', reset);
  render();
})();

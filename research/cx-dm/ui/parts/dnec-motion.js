(() => {
  const shift = document.querySelector('#dnec-motion-shift');
  const target = document.querySelector('#dnec-motion-bar');
  const status = document.querySelector('#dnec-motion-state');
  const press = document.querySelector('#dnec-motion-press');
  document.querySelector('#dnec-motion-aim').addEventListener('click', () => {
    target.dataset.shifted = 'false';
    status.textContent = '記録座標 y=78。次はこの点に押下を送ります。';
    press.disabled = false;
  });
  press.addEventListener('click', () => {
    target.dataset.shifted = String(shift.checked);
    status.textContent = shift.checked ? 'FAIL。押下 y=78、タイトル中央は y=22。入力は背景に届きました。' : 'PASS。押下位置とタイトル中央が一致し、タイトルが入力を受けました。';
  });
})();

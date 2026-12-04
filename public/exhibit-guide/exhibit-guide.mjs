export function bindExhibitGuide(panel, onStageChange) {
  const picker = panel.querySelector('[data-guide-stage]');
  const explanation = panel.querySelector('[data-guide-explanation]');

  picker?.addEventListener('change', () => onStageChange(picker.value));

  return {
    update({ stages, stage, message }) {
      if (picker) {
        for (const option of picker.options) {
          const available = stages.includes(option.value);
          option.hidden = !available;
          option.disabled = !available;
        }
        if (picker.value !== stage) picker.value = stage;
        picker.disabled = stages.length < 2;
      }
      if (explanation.textContent !== message) explanation.textContent = message;
    },
  };
}

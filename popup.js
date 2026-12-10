const checkboxes = document.querySelectorAll('input[type="checkbox"]');
const minimum = document.getElementById('shipMinApprovals');
for (const input of checkboxes) {
  input.addEventListener('change', () => highlighterSettings.write(input.id, input.checked));
}
minimum.addEventListener('change', () => {
  const value = Number(minimum.value);
  const valid = Number.isInteger(value) && value >= 1 && value <= 100;
  if (!valid) minimum.value = '';
  highlighterSettings.write(minimum.id, valid ? value : 0);
});
document.getElementById('reset-animations').addEventListener('click', highlighterSettings.resetAnimations);
highlighterSettings.subscribe(settings => {
  for (const input of checkboxes) input.checked = settings[input.id];
  minimum.value = settings.shipMinApprovals > 0 ? settings.shipMinApprovals : '';
  for (const fieldset of document.querySelectorAll('fieldset')) fieldset.disabled = false;
});

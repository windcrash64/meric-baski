const params = new URLSearchParams(location.search);
const filter = document.querySelector('[data-filter]');
const search = document.querySelector('[data-search]');
if (filter && search) {
  const cards = [...document.querySelectorAll('[data-family]')];
  const empty = document.querySelector('[data-empty]');
  const normalize = value => value.toLocaleLowerCase(document.documentElement.lang).normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('ı','i');
  filter.value = [...filter.options].some(option => option.value === params.get('family')) ? params.get('family') : '';
  function update() {
    const term = normalize(search.value.trim());
    let matches = 0;
    for (const card of cards) {
      card.hidden = (filter.value && card.dataset.family !== filter.value) || !normalize(card.dataset.term).includes(term);
      if (!card.hidden) matches++;
    }
    empty.hidden = matches > 0;
  }
  filter.addEventListener('change',update);
  search.addEventListener('input',update);
  update();
}
const model = document.querySelector('[data-model]');
const request = document.querySelector('[data-request]');
if (model && request) {
  const status = document.querySelector('[data-copy-status]');
  const button = document.querySelector('[data-copy]');
  const id = params.get('model');
  if ([...model.options].some(option => option.value === id)) model.value = id;
  function update() {
    request.value = model.value ? request.dataset.template.replace('{model}',model.selectedOptions[0].textContent) : '';
    status.textContent = '';
    button.disabled = !request.value;
  }
  model.addEventListener('change',update);
  request.addEventListener('input',() => {
    status.textContent = '';
    button.disabled = !request.value.trim();
  });
  button.addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(request.value);
      status.textContent = status.dataset.ok;
    } catch {
      request.focus();
      request.select();
      status.textContent = status.dataset.error;
    }
  });
  update();
}

(() => {
  const buttons = document.querySelectorAll('#study [data-shot]');
  const view = document.querySelector('#study-view');
  const caption = document.createElement('p');
  caption.className = 'study-caption';
  caption.setAttribute('aria-live', 'polite');
  view.before(caption);
  function select(button) {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    caption.textContent = button.querySelector('span').textContent;
    view.href = view.querySelector('img').src = button.dataset.shot;
    view.querySelector('img').alt = button.querySelector('strong').textContent;
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button)));
  select(buttons[0]);
})();

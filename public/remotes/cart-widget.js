// The "remote" for Q91. Imagine another team builds and deploys this file.
// It isn't part of the React bundle, and it doesn't use React at all.
// The contract with the host: mount(element, props) -> { update, unmount }
export function mount(element, props) {
  // Shadow DOM: styles can't leak in or out
  const root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>button { background: seagreen; color: white; padding: 8px; }</style>
    <p></p>
    <button>Add to cart</button>
  `;
  const text = root.querySelector('p');
  let current = props;

  const render = () => {
    text.textContent = `Cart widget for ${current.user}`; // textContent: safe from XSS
  };
  root.querySelector('button').addEventListener('click', () => current.onAdd('Mouse'));
  render();

  return {
    update(nextProps) {
      current = nextProps;
      render();
    },
    unmount() {
      root.innerHTML = '';
    },
  };
}

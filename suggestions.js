(() => {
  const review = {};
  let profile = [];
  let rules = [];
  let choices = new WeakMap();
  let shown = [];
  let timer;

  // Keep saved answers out of the page's DOM and isolate the panel's styles.
  const host = document.createElement('div');
  const root = host.attachShadow({mode: 'closed'});
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host {
      all: initial !important;
      position: fixed !important;
      right: 16px !important;
      bottom: 16px !important;
      z-index: 2147483647 !important;
    }
    section {
      box-sizing: border-box;
      width: min(330px, 100vw - 32px);
      max-height: min(400px, 100vh - 32px);
      display: flex;
      flex-direction: column;
      padding: 14px;
      background: #fff;
      border: 1px solid #cbd7cd;
      box-shadow: 0 8px 32px #153d362b;
      border-radius: 14px;
      color: #183c36;
      font: 14px/1.4 system-ui, sans-serif;
      color-scheme: light;
      direction: ltr;
    }
    header { display: flex; align-items: center; justify-content: space-between }
    button { cursor: pointer; border: 0; border-radius: 8px; font: inherit; font-weight: 600 }
    header button { background: transparent; color: #39574e; font-size: 21px; width: 32px }
    header button:hover, label:hover { background: #f1f6f4 }
    .list { overflow: auto; overscroll-behavior: contain; margin: 8px 0 12px }
    label { display: flex; gap: 8px; padding: 9px 2px; border-top: 1px solid #e2eae5 }
    label, input { cursor: pointer; accent-color: #214f45 }
    input { align-self: flex-start; margin-top: 4px }
    span { font-weight: 600; overflow-wrap: anywhere }
    small { display: block; color: #50645e; font-weight: 400; font-size: 13px }
    section > button { background: #214f45; color: white; padding: 10px }
    button:disabled { opacity: .5; cursor: default }
  `);
  root.adoptedStyleSheets = [styles];
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Form Pocket suggestions');
  const header = document.createElement('header');
  const title = document.createElement('strong');
  title.textContent = 'Form Pocket suggestions';
  const close = document.createElement('button');
  close.textContent = '×';
  close.setAttribute('aria-label', 'Dismiss suggestions');
  const list = document.createElement('div');
  list.className = 'list';
  const fill = document.createElement('button');
  header.append(title, close);
  panel.append(header, list, fill);
  root.append(panel);

  function updateButton() {
    const count = shown.filter(item => item.checkbox.checked).length;
    fill.disabled = count === 0;
    fill.textContent = count === 1 ? 'Fill 1 field' : 'Fill ' + count + ' fields';
  }

  function dismiss() {
    for (const item of shown) choices.set(item.field, {signature: item.signature, dismissed: true});
    shown = [];
    list.replaceChildren();
    host.remove();
  }

  close.onclick = dismiss;
  panel.onkeydown = event => {
    if (event.key === 'Escape') dismiss();
  };
  fill.onclick = event => {
    if (!event.isTrusted || !chrome.runtime.id) return;
    const selected = shown.filter(item => item.checkbox.checked).map(item => ({
      id: item.id, value: profile[item.ruleId].value
    }));
    inspectForm([], selected, 'inline', review);
    dismiss();
    scheduleScan();
  };

  function scan() {
    timer = undefined;
    if (!rules.length || !chrome.runtime.id) {
      host.remove();
      return;
    }
    const matches = inspectForm(rules, null, 'inline', review);
    const next = [];
    for (const match of matches) {
      const {field, signature} = review.items[match.id];
      const choice = choices.get(field);
      if (choice?.signature === signature && choice.dismissed) continue;
      next.push({...match, field, signature});
    }
    // Keep the user's selection, focus and scroll position through unrelated page updates.
    if (next.length === shown.length && next.every((item, index) => {
      const previous = shown[index];
      return previous.field === item.field && previous.signature === item.signature && previous.id === item.id &&
        previous.ruleId === item.ruleId;
    }) && host.isConnected === Boolean(next.length)) return;

    shown = next;
    list.replaceChildren();
    if (!shown.length) {
      host.remove();
      return;
    }
    for (const item of shown) {
      const row = suggestionRow(item, profile[item.ruleId]);
      const checkbox = row.querySelector('input');
      item.checkbox = checkbox;
      const choice = choices.get(item.field);
      if (choice?.signature === item.signature) checkbox.checked = choice.checked;
      checkbox.onchange = () => {
        choices.set(item.field, {signature: item.signature, checked: checkbox.checked});
        updateButton();
      };
      list.append(row);
    }
    updateButton();
    if (!host.isConnected) document.documentElement.append(host);
  }

  function scheduleScan() {
    if (rules.length && timer === undefined) timer = setTimeout(scan, 180);
  }

  const controls = 'input, textarea, select';
  const relevant = controls + ', label, [role="heading"]';
  const observer = new MutationObserver(records => {
    if (timer !== undefined) return;
    for (const record of records) {
      const target = record.target;
      if (record.type === 'attributes') {
        if (target.matches(relevant) || target.querySelector(controls)) return scheduleScan();
      } else if (target.parentElement?.closest('label, [role="heading"]') ||
                 target.matches?.('label, [role="heading"]')) {
        return scheduleScan();
      } else {
        for (const node of [...record.addedNodes, ...record.removedNodes]) {
          if (node.matches?.(relevant) || node.querySelector?.(relevant)) return scheduleScan();
        }
      }
    }
  });

  function setProfile(details) {
    observer.disconnect();
    clearTimeout(timer);
    dismiss();
    choices = new WeakMap();
    profile = details;
    rules = profile.some(detail => detail.value) ? profileRules(profile) : [];
    if (rules.length) {
      observer.observe(document.documentElement, {
        subtree: true, childList: true, attributes: true, characterData: true,
        attributeFilter: ['hidden', 'style', 'class', 'disabled', 'readonly', 'aria-hidden',
          'aria-label', 'aria-labelledby', 'name', 'type', 'accept', 'id', 'placeholder', 'autocomplete', 'value']
      });
    }
    scan();
  }

  for (const event of ['input', 'change', 'focusin', 'reset']) {
    document.addEventListener(event, scheduleScan, true);
  }
  window.addEventListener('pageshow', scheduleScan);
  chrome.storage.local.onChanged.addListener(changes => {
    if (changes.profile) setProfile(changes.profile.newValue || []);
  });
  chrome.storage.local.get('profile').then(({profile = []}) => setProfile(profile));
})();

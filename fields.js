function profileRules(profile) {
  return profile.map((detail, id) => ({
    id, keys: [detail.name, ...detail.keywords.split(',')], hasValue: Boolean(detail.value),
    photo: detail.kind === 'photo' ? {name: detail.value?.name, type: detail.value?.type} : null
  }));
}

function suggestionRow(item, detail) {
  const label = document.createElement('label');
  label.className = 'suggestion';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = detail.kind !== 'photo';
  checkbox.value = item.id;
  const text = document.createElement('span');
  text.textContent = item.label;
  const answer = document.createElement('small');
  answer.textContent = detail.name + ' · ' + (detail.kind === 'photo' ? detail.value.name : detail.value);
  text.append(answer);
  label.append(checkbox, text);
  return label;
}

// Keep this function self-contained so the toolbar popup can inject it on demand.
// The automatic panel passes its own review to keep both selections independent.
function inspectForm(rules, selected, session, review = (globalThis.formPocketReview ??= {})) {
  const normalize = text => (text || '').replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function available(field) {
    return field.isConnected && !field.value && !field.matches(':disabled, [readonly], select[multiple]') &&
      !field.closest('[inert], [aria-hidden="true"]') &&
      field.checkVisibility({checkOpacity: true, checkVisibilityCSS: true}) &&
      field.offsetWidth > 0 && field.offsetHeight > 0;
  }
  function describe(field) {
    const refs = (field.getAttribute('aria-labelledby') || '').split(/\s+/)
      .map(id => document.getElementById(id)?.textContent).filter(Boolean).join(' ');
    const question = field.closest('[role="listitem"]')?.querySelector('[role="heading"]')?.textContent;
    const ariaLabel = field.getAttribute('aria-label');
    // Google Forms can use "Your answer" for every input in a questionnaire.
    const prompt = question && normalize(ariaLabel) === 'your answer' ? question : ariaLabel;
    return [refs, prompt, ...Array.from(field.labels || [], label => label.textContent),
      question, field.placeholder, field.autocomplete?.split(/\s+/).pop(), field.name, field.id,
      ['email', 'tel'].includes(field.type) ? field.type : ''].filter(Boolean);
  }
  function accepts(field, photo) {
    if (field.type !== 'file') return !photo;
    if (!photo?.type) return false;
    const tokens = field.accept.toLowerCase().split(',').map(token => token.trim()).filter(Boolean);
    return !tokens.length || tokens.some(token => token === 'image/*' || token === photo.type ||
      (token.startsWith('.') && photo.name.toLowerCase().endsWith(token)));
  }
  if (selected !== null) {
    if (review.session !== session) return 0;
    let count = 0;
    for (const {id, value} of selected) {
      const item = review.items[id];
      if (!item || !available(item.field) || JSON.stringify(describe(item.field)) !== item.signature) continue;
      const field = item.field;
      if (!accepts(field, item.photo)) continue;
      if (field.type === 'file') {
        const bytes = Uint8Array.from(atob(value.data.split(',')[1]), ch => ch.charCodeAt(0));
        const transfer = new DataTransfer();
        transfer.items.add(new File([bytes], value.name, {type: value.type}));
        field.files = transfer.files;
      } else {
        if (field.tagName === 'INPUT' && !['text','email','tel','url','search','number'].includes(field.type)) continue;
        let answer = value;
        if (field.tagName === 'SELECT') {
          const option = Array.from(field.options).find(opt => !opt.matches(':disabled') && opt.value &&
            [opt.text, opt.value].some(text => normalize(text) === normalize(value)));
          if (!option) continue;
          answer = option.value;
        }
        const prototype = Object.getPrototypeOf(field);
        Object.getOwnPropertyDescriptor(prototype, 'value').set.call(field, answer);
      }
      if (!field.value) continue;
      field.dispatchEvent(new Event('input', {bubbles: true}));
      field.dispatchEvent(new Event('change', {bubbles: true}));
      count++;
    }
    review.items = [];
    review.session = null;
    return count;
  }
  const items = [];
  const matches = [];
  const indexed = rules.map(rule => ({...rule, keys: rule.keys.map(normalize).filter(Boolean)}));
  for (const field of document.querySelectorAll('input, textarea, select:not([multiple])')) {
    if (field.tagName === 'INPUT' && !['text','email','tel','url','search','number','file'].includes(field.type)) continue;
    if (!available(field)) continue;
    const labels = describe(field);
    const hints = labels.map(normalize).map(hint => ({
      padded: ' ' + hint + ' ',
      simple: hint.replace(/^(?:please )?(?:what is your |what s your |enter (?:your )?|your )/, '')
        .replace(/ (?:required|optional)$/, '')
    }));
    const scores = indexed.filter(rule => accepts(field, rule.photo)).map(rule => {
      let score = 0;
      for (const key of rule.keys) {
        for (const {simple, padded} of hints) {
          if (simple === key) score = Math.max(score, 1000 + key.length);
          else if (key.includes(' ') && padded.includes(' ' + key + ' ')) score = Math.max(score, key.length);
        }
      }
      return {rule, score};
    }).sort((a,b) => b.score - a.score);
    const best = scores[0];
    if (!best?.score || best.score === scores[1]?.score || !best.rule.hasValue) continue;
    const id = items.length;
    items.push({field, photo: best.rule.photo, signature: JSON.stringify(labels)});
    matches.push({id, ruleId: best.rule.id, label: labels[0].trim().slice(0,160)});
  }
  review.session = session;
  review.items = items;
  return matches;
}

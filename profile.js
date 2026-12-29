const defaults = [
  ['Full name', 'name, applicant name, candidate name'],
  ['First name', 'given name, forename'],
  ['Last name', 'family name, surname'],
  ['Email', 'email address, e-mail'],
  ['Phone', 'phone number, mobile number, telephone, tel'],
  ['City', 'current city, town, address level2'],
  ['LinkedIn', 'linkedin profile, linkedin url'],
  ['Current employer', 'current company, organization'],
  ['Job title', 'current role, organization title']
].map(([name, keywords]) => ({name, keywords, value: ''}));

const entries = document.querySelector('#entries');
const status = document.querySelector('#status');
const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];
const rowReaders = new WeakMap();
function addRow(detail) {
  const row = document.createElement('fieldset');
  const isPhoto = detail.kind === 'photo';
  for (const [key, title] of [['name', 'Detail name'], ['value', 'Your answer'], ['keywords', 'Other keywords']]) {
    const label = document.createElement('label');
    label.textContent = title;
    const input = document.createElement('input');
    input.name = key;
    if (isPhoto && key === 'value') {
      label.textContent = 'Photo (JPEG, PNG or WebP)';
      input.type = 'file';
      input.accept = photoTypes.join(',');
      input.required = !detail.value;
      const preview = document.createElement('img');
      preview.className = 'photo-preview';
      preview.alt = '';
      const caption = document.createElement('small');
      function showPhoto(src, filename) {
        preview.src = src;
        caption.textContent = filename;
      }
      if (detail.value) showPhoto(detail.value.data, detail.value.name);
      let previewUrl;
      input.onchange = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        preview.removeAttribute('src');
        caption.textContent = '';
        const file = input.files[0];
        input.setCustomValidity(file && !photoTypes.includes(file.type) ? 'Choose a JPEG, PNG or WebP image.' : '');
        if (file && input.validity.valid) {
          previewUrl = URL.createObjectURL(file);
          showPhoto(previewUrl, file.name);
        } else if (detail.value) showPhoto(detail.value.data, detail.value.name);
      };
      rowReaders.set(row, async () => {
        const file = input.files[0];
        if (!file) return detail.value;
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
        return {name: file.name, type: file.type, data};
      });
      label.append(preview, caption);
      row.addEventListener('remove-preview', () => URL.revokeObjectURL(previewUrl));
    } else {
      input.value = detail[key] || '';
      input.required = key === 'name';
    }
    label.append(input);
    row.append(label);
  }
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'quiet';
  remove.textContent = 'Remove';
  remove.onclick = () => { row.dispatchEvent(new Event('remove-preview')); row.remove(); status.textContent = 'Save your changes.'; };
  row.append(remove);
  entries.append(row);
  return row;
}

async function initialize() {
  const {profile = defaults} = await chrome.storage.local.get('profile');
  profile.forEach(addRow);
  document.querySelector('#add').onclick = () => addRow({}).querySelector('input').focus();
  document.querySelector('#add-photo').onclick = () => addRow({kind: 'photo', name: 'Profile photo', keywords: 'headshot, profile picture'}).querySelector('input').focus();
  document.querySelector('#profile').oninput = () => { status.textContent = 'Save your changes.'; };
  document.querySelector('#profile').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.inert) return;
    form.inert = true;
    try {
      const profile = await Promise.all(Array.from(entries.children, async row => {
        const detail = Object.fromEntries(Array.from(row.querySelectorAll('input'), input => [input.name, input.value.trim()]));
        if (rowReaders.has(row)) {
          detail.kind = 'photo';
          detail.value = await rowReaders.get(row)();
        }
        return detail;
      }));
      await chrome.storage.local.set({profile});
      for (const row of entries.children) row.dispatchEvent(new Event('remove-preview'));
      entries.replaceChildren();
      profile.forEach(addRow);
      status.textContent = 'Profile saved.';
    } catch { status.textContent = 'Could not save your profile. Try a smaller photo or remove an entry and save again.'; }
    finally { form.inert = false; }
  };
}
initialize().catch(() => { status.textContent = 'Could not open your saved profile.'; });

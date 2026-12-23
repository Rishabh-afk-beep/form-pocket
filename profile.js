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
function addRow(detail) {
  const row = document.createElement('fieldset');
  for (const [key, title] of [['name', 'Detail name'], ['value', 'Your answer'], ['keywords', 'Other keywords']]) {
    const label = document.createElement('label');
    label.textContent = title;
    const input = document.createElement('input');
    input.name = key;
    input.value = detail[key] || '';
    input.required = key === 'name';
    label.append(input);
    row.append(label);
  }
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'quiet';
  remove.textContent = 'Remove';
  remove.onclick = () => { row.remove(); status.textContent = 'Save your changes.'; };
  row.append(remove);
  entries.append(row);
  return row;
}

async function initialize() {
  const {profile = defaults} = await chrome.storage.local.get('profile');
  profile.forEach(addRow);
  document.querySelector('#add').onclick = () => addRow({}).querySelector('input').focus();
  document.querySelector('#profile').oninput = () => { status.textContent = 'Save your changes.'; };
  document.querySelector('#profile').onsubmit = async event => {
    event.preventDefault();
    const profile = Array.from(entries.children, row =>
      Object.fromEntries(Array.from(row.querySelectorAll('input'), input => [input.name, input.value.trim()])));
    try {
      await chrome.storage.local.set({profile});
      status.textContent = 'Profile saved.';
    } catch { status.textContent = 'Could not save your profile. Try again.'; }
  };
}
initialize().catch(() => { status.textContent = 'Could not open your saved profile.'; });

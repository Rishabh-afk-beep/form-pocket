const status = document.querySelector('#status');
const matches = document.querySelector('#matches');
const fill = document.querySelector('#fill');
const scan = document.querySelector('#scan');
let target, session, suggestions;
document.querySelector('#edit').onclick = () => chrome.runtime.openOptionsPage();
const checked = () => Array.from(matches.querySelectorAll('input:checked'));
matches.onchange = () => { fill.disabled = !checked().length; };

async function review() {
  scan.disabled = true;
  fill.disabled = true;
  matches.replaceChildren();
  status.textContent = 'Checking this page…';
  try {
    const {profile = []} = await chrome.storage.local.get('profile');
    if (!profile.some(detail => detail.value)) {
      status.textContent = 'Open Edit profile and save your first answer to get suggestions.';
      return;
    }
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    session = crypto.randomUUID();
    const rules = profileRules(profile);
    const [frame] = await chrome.scripting.executeScript({
      target: {tabId: tab.id}, func: inspectForm, args: [rules, null, session]
    });
    target = {tabId: tab.id, documentIds: [frame.documentId]};
    suggestions = frame.result.map(item => ({...item, detail: profile[item.ruleId]}));
    for (const item of suggestions) {
      matches.append(suggestionRow(item, item.detail));
    }
    fill.disabled = !suggestions.length;
    status.textContent = suggestions.length ? 'Choose the answers to fill on this page.' :
      'No matching empty fields. Add a question’s wording to your profile keywords, or scan again after the next step.';
  } catch {
    status.textContent = 'This page could not be scanned. Open a form in a regular website tab and try again.';
  } finally { scan.disabled = false; }
}
fill.onclick = async () => {
  const selected = checked().map(input => {
    const {id, detail} = suggestions[Number(input.value)];
    return {id, value: detail.value};
  });
  scan.disabled = true;
  fill.disabled = true;
  matches.replaceChildren();
  try {
    const [frame] = await chrome.scripting.executeScript({target, func: inspectForm, args: [[], selected, session]});
    const skipped = selected.length - frame.result;
    status.textContent = 'Filled ' + frame.result + ' of ' + selected.length + ' selected fields. ' +
      (skipped ? 'Some fields changed or could not accept the answer.' : 'Review your answers on the form.');
  } catch { status.textContent = 'The page changed or is unavailable. Scan again to review its fields.'; }
  finally { scan.disabled = false; }
};
scan.onclick = review;
review();

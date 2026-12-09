(() => {
  const OVERWRITE_EXISTING = false; // Keep false so existing/approved numbers are never touched

  const savedRaw = localStorage.getItem('PORTAL_BATCH_3M_AVG');
  if (!savedRaw) {
    console.error('No extracted data found! Run Code 1 on the Students page for this batch first.');
    return;
  }
  const batchData = JSON.parse(savedRaw);

  // Detect selected subject from the Subject dropdown (supports Math/Maths, CS/Computer Science, etc.)
  const aliases = {
    'maths': 'Math',
    'math': 'Math',
    'cs': 'Computer Science',
    'computer science': 'Computer Science',
    'physics': 'Physics',
    'chemistry': 'Chemistry',
    'biology': 'Biology',
    'botany': 'Botany',
    'zoology': 'Zoology',
    'language 1': 'Language 1',
    'language 2': 'Language 2'
  };

  let rawSubject = null;
  for (const sel of document.querySelectorAll('select')) {
    const txt = (sel.options[sel.selectedIndex]?.text || sel.value || '').trim();
    if (aliases[txt.toLowerCase()]) {
      rawSubject = txt;
      break;
    }
  }

  if (!rawSubject) {
    console.error('Could not detect Subject dropdown. Make sure a subject is selected and students are loaded.');
    return;
  }

  const canonicalSubj = aliases[rawSubject.toLowerCase()] || rawSubject;
  const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;

  let filled = 0;
  let skippedLockedOrFilled = 0;
  let missingInData = 0;

  document.querySelectorAll('tr, div').forEach(row => {
    const inputs = row.querySelectorAll('input');
    if (inputs.length !== 1) return;

    // Match student by any Register Number present in batchData
    const rowTokens = row.innerText.split(/\s+/).map(t => t.trim());
    const reg = rowTokens.find(tok => batchData[tok] !== undefined);
    if (!reg) return;

    const input = inputs[0];

    // Guard 1: Never touch disabled, readOnly, or locked inputs
    if (input.disabled || input.readOnly || row.innerText.toLowerCase().includes('locked')) {
      skippedLockedOrFilled++;
      return;
    }

    // Guard 2: Never overwrite an input that already has a value unless explicitly enabled
    if (!OVERWRITE_EXISTING && input.value.trim() !== '') {
      skippedLockedOrFilled++;
      return;
    }

    const studentMarks = batchData[reg].marks || {};
    const score = studentMarks[rawSubject] ?? studentMarks[canonicalSubj];

    if (score === undefined) {
      missingInData++;
      return;
    }

    nativeSetter.call(input, String(score));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    filled++;
  });

  console.log(
    `Subject [${rawSubject}]: Filled ${filled} students | Skipped (locked/already filled): ${skippedLockedOrFilled} | No marks in 3-mo data: ${missingInData}. Review and click Save!`
  );
})();

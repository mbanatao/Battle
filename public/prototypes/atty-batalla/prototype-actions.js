function openReviewSheet() {
  const d = selectedDecision();
  if (state.choice === 'decline' && state.reason.trim().length < 2) {
    const reason = document.getElementById('decline-reason');
    reason.setAttribute('aria-invalid', 'true');
    reason.focus();
    showToast('Add a short reason before checking this decision.', 'triangle-alert');
    return;
  }
  const labels = {
    clear: 'Clear the conflict and open the matter',
    return: 'Return to Dan for clarification',
    decline: 'Decline the intake'
  };
  sheetContent.innerHTML = `
    <h2 class="sheet-title" id="sheet-title">Check before recording</h2>
    <p class="sheet-copy">This action is recorded in your name. The recommendation remains attributed to its preparer.</p>
    <div class="review-summary">
      <div class="summary-row"><span>Client</span><span>${d.client}</span></div>
      <div class="summary-row"><span>Decision</span><span>${labels[state.choice]}</span></div>
      <div class="summary-row"><span>Prepared by</span><span>${d.preparedBy}</span></div>
      ${state.choice === 'decline' ? `<div class="summary-row"><span>Reason</span><span>${escapeHtml(state.reason.trim())}</span></div>` : ''}
    </div>
    <div class="sheet-actions">
      <button class="primary" id="confirm-record">Record this decision</button>
      <button class="secondary" id="cancel-record">Go back and change it</button>
    </div>`;
  sheetBackdrop.classList.add('open');
  document.getElementById('confirm-record').focus();
}

function closeSheet() {
  sheetBackdrop.classList.remove('open');
  document.getElementById('review-submit')?.focus();
}

function recordDecision() {
  const d = selectedDecision();
  state.recorded.add(d.id);
  closeSheet();
  state.choice = 'clear';
  state.reason = '';
  showToast(`Decision recorded for ${d.client}.`, 'circle-check');
  setRoute('decisions');
}

function openPrintSheet(label = "Today's Decision Packet") {
  sheetContent.innerHTML = `
    <h2 class="sheet-title" id="sheet-title">Ready to print</h2>
    <p class="sheet-copy">${label} is prepared with office identity, confidentiality, page numbers, version date and print timestamp.</p>
    <div class="review-summary">
      <div class="summary-row"><span>Destination</span><span>Android print service</span></div>
      <div class="summary-row"><span>Pages</span><span>${label.includes('Today') ? '12' : 'Selected packet'}</span></div>
      <div class="summary-row"><span>Records</span><span>Synthetic prototype only</span></div>
    </div>
    <div class="sheet-actions">
      <button class="primary" id="confirm-print">Open print service</button>
      <button class="secondary" id="cancel-print">Cancel</button>
    </div>`;
  sheetBackdrop.classList.add('open');
  document.getElementById('confirm-print').focus();
}

function showToast(message, iconName = 'circle-check') {
  toastCopy.textContent = message;
  const existing = toast.querySelector('i');
  existing.setAttribute('data-lucide', iconName);
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3200);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}

function render() {
  sheetBackdrop.classList.remove('open');
  switch (state.route) {
    case 'today': renderToday(); break;
    case 'decisions': renderDecisions(); break;
    case 'review': renderReview(); break;
    case 'print': renderPrint(); break;
    case 'packet': renderPacket(); break;
    case 'matters':
    case 'more': renderPlaceholder(state.route); break;
    default: renderToday();
  }
}

document.addEventListener('click', (event) => {
  const route = event.target.closest('[data-route]');
  if (route) { setRoute(route.dataset.route); return; }

  const review = event.target.closest('[data-review]');
  if (review) {
    state.selectedDecisionId = review.dataset.review;
    state.choice = 'clear';
    state.reason = '';
    setRoute('review');
    return;
  }

  const choice = event.target.closest('[data-choice]');
  if (choice) {
    state.choice = choice.dataset.choice;
    renderReview();
    requestAnimationFrame(() => {
      if (state.choice === 'decline') document.getElementById('decline-reason')?.focus();
    });
    return;
  }

  if (event.target.closest('#review-submit')) { openReviewSheet(); return; }
  if (event.target.closest('#cancel-record')) { closeSheet(); return; }
  if (event.target.closest('#confirm-record')) { recordDecision(); return; }

  const printRecord = event.target.closest('[data-print-record]');
  if (printRecord) {
    const d = decisions.find(item => item.id === printRecord.dataset.printRecord);
    openPrintSheet(`${d.client} intake and conflict packet`);
    return;
  }

  const packetRecord = event.target.closest('[data-packet-record]');
  if (packetRecord) {
    const d = decisions.find(item => item.id === packetRecord.dataset.packetRecord);
    state.selectedDecisionId = d.id;
    setRoute('packet');
    return;
  }

  if (event.target.closest('[data-print-all]')) { openPrintSheet(); return; }
  if (event.target.closest('#cancel-print')) { closeSheet(); return; }
  if (event.target.closest('#confirm-print')) {
    closeSheet();
    showToast('Android print service would open here. No document was sent.', 'printer');
    return;
  }

  if (event.target.closest('#next-page')) {
    state.packetPage = state.packetPage === 12 ? 1 : state.packetPage + 1;
    renderPacket();
    return;
  }

  const placeholder = event.target.closest('[data-placeholder]');
  if (placeholder) { showToast(`${placeholder.dataset.placeholder} is outside this first prototype slice.`, 'info'); }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'decline-reason') state.reason = event.target.value;
});

sheetBackdrop.addEventListener('click', (event) => {
  if (event.target === sheetBackdrop) closeSheet();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sheetBackdrop.classList.contains('open')) closeSheet();
});

render();

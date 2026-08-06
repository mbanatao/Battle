const decisions = [
  {
    id: 'reyes',
    client: 'Marisol Reyes',
    reference: 'INT-2026-0093 / INQ-2026-0117',
    urgency: 'URGENT',
    urgencyClass: 'urgent',
    question: 'Review the recommendation and record the conflict decision',
    preparedBy: 'Dan Tejada',
    waited: '3 days',
    recommendation: 'Ready for Atty. Batalla',
    recommendationText: 'No conflict found against existing client and adverse-party records.',
    revision: 'Revision 2',
    date: '21 July 2026'
  },
  {
    id: 'solano',
    client: 'Ferdinand Solano',
    reference: 'INT-2026-0088 / INQ-2026-0104',
    urgency: 'HIGH',
    urgencyClass: 'high',
    question: 'Review the conflict check and record the intake decision',
    preparedBy: 'Dan Tejada',
    waited: '1 day',
    recommendation: 'Returned for clarification',
    recommendationText: 'One similar adverse-party record needs confirmation before the matter can be opened.',
    revision: 'Revision 1',
    date: '26 July 2026'
  },
  {
    id: 'dizon',
    client: 'Anita Dizon',
    reference: 'INT-2026-0081 / INQ-2026-0098',
    urgency: 'STANDARD',
    urgencyClass: 'standard',
    question: 'Confirm whether the consultation may proceed',
    preparedBy: 'Office secretary',
    waited: '8 hours',
    recommendation: 'Ready for Atty. Batalla',
    recommendationText: 'No exact name, telephone, or email match was found in the current firm records.',
    revision: 'Revision 1',
    date: '27 July 2026'
  }
];

const state = {
  route: 'today',
  selectedDecisionId: 'reyes',
  choice: 'clear',
  reason: '',
  recorded: new Set(),
  packetPage: 1
};

const appHeader = document.getElementById('app-header');
const screen = document.getElementById('screen');
const bottomNav = document.getElementById('bottom-nav');
const stickyActions = document.getElementById('sticky-actions');
const sheetBackdrop = document.getElementById('sheet-backdrop');
const sheetContent = document.getElementById('sheet-content');
const toast = document.getElementById('toast');
const toastCopy = document.getElementById('toast-copy');
const statusTime = document.getElementById('status-time');

function icon(name) {
  return `<i data-lucide="${name}" aria-hidden="true"></i>`;
}

function remainingDecisions() {
  return decisions.filter((decision) => !state.recorded.has(decision.id));
}

function selectedDecision() {
  return decisions.find((decision) => decision.id === state.selectedDecisionId) || decisions[0];
}

function setRoute(route) {
  state.route = route;
  render();
  requestAnimationFrame(() => screen.focus({ preventScroll: true }));
}

function homeHeader(title, subtitle, action = '') {
  appHeader.className = 'app-header';
  appHeader.innerHTML = `
    <div class="header-left">
      <span class="mark" aria-hidden="true">B&amp;A</span>
      <span class="header-copy">
        <span class="header-title">${title}</span>
        <span class="header-subtitle">${subtitle}</span>
      </span>
    </div>
    ${action}`;
}

function backHeader(title, reference, route, action = '') {
  appHeader.className = 'app-header back-header';
  appHeader.innerHTML = `
    <div class="header-left grow">
      <button class="icon-button" data-route="${route}" aria-label="Go back">${icon('arrow-left')}</button>
      <span class="header-copy grow">
        <span class="record-ref">${reference}</span>
        <span class="header-title">${title}</span>
      </span>
    </div>
    ${action}`;
}

function renderNavigation(active) {
  if (state.route === 'packet') {
    bottomNav.hidden = true;
    return;
  }

  const items = [
    ['today', 'house', 'Today'],
    ['decisions', 'clipboard-check', 'Decisions'],
    ['matters', 'briefcase-business', 'Matters'],
    ['print', 'printer', 'Print'],
    ['more', 'menu', 'More']
  ];

  bottomNav.hidden = false;
  bottomNav.innerHTML = items.map(([route, iconName, label]) => `
    <button class="nav-item ${active === route ? 'active' : ''}" data-route="${route}" ${active === route ? 'aria-current="page"' : ''}>
      ${icon(iconName)}<span>${label}</span>
    </button>`).join('');
}

function decisionCard(decision, featured = false) {
  return `
    <article class="card decision-card ${featured ? 'card-gold' : ''}">
      <div class="decision-head">
        <span class="client-stack">
          <span class="client-name">${decision.client}</span>
          <span class="reference">${decision.reference}</span>
        </span>
        <span class="status ${decision.urgencyClass}">${decision.urgency}</span>
      </div>
      <div class="decision-question">${decision.question}</div>
      <div class="decision-meta">
        <span>Prepared by <strong>${decision.preparedBy}</strong></span>
        <span>Waiting <strong>${decision.waited}</strong></span>
      </div>
      <div class="recommendation-state">${decision.recommendation}</div>
      <div class="card-actions">
        <button class="primary" data-review="${decision.id}">Open the review</button>
        <button class="secondary" data-print-record="${decision.id}" aria-label="Print packet for ${decision.client}">${icon('printer')}<span>Print</span></button>
      </div>
    </article>`;
}

function renderToday() {
  const remaining = remainingDecisions();
  const first = remaining[0];

  statusTime.textContent = '8:42';
  homeHeader('Today', 'Monday, 27 July 2026', `<button class="icon-button" aria-label="Notifications">${icon('bell')}</button>`);
  stickyActions.hidden = true;
  screen.className = 'screen';
  screen.innerHTML = `
    <div class="screen-stack">
      <div class="section-stack">
        <h1 class="screen-heading">Good day, Atty. Batalla.</h1>
        <p class="screen-intro">${remaining.length ? `${remaining.length} matters need your decision.` : 'Your decision queue is clear.'} One packet is ready to print.</p>
      </div>

      ${first ? `
        <section class="section-stack" aria-labelledby="first-decision-heading">
          <div class="eyebrow" id="first-decision-heading">FIRST DECISION WAITING</div>
          ${decisionCard(first, true)}
        </section>` : `
        <section class="card card-pad" aria-label="Decision queue empty">
          <div class="row">${icon('circle-check-big')}<div><div class="client-name">Nothing is waiting</div><div class="list-row-subtitle mt-4">New decision items will appear here when they are ready for your authority.</div></div></div>
        </section>`}

      <section class="section-stack" aria-labelledby="also-today-heading">
        <div class="eyebrow" id="also-today-heading">ALSO TODAY</div>
        <button class="list-row" data-route="decisions">
          ${icon('clipboard-check')}
          <span class="list-row-copy">
            <span class="list-row-title">${Math.max(remaining.length - 1, 0)} more decisions waiting</span>
            <span class="list-row-subtitle">${remaining.slice(1).map((decision) => decision.client).join(' / ') || 'Queue is up to date'}</span>
          </span>
          ${icon('chevron-right')}
        </button>
        <button class="list-row" data-route="matters">
          ${icon('folder')}
          <span class="list-row-copy">
            <span class="list-row-title">Estate of C. Villanueva folder is with you</span>
            <span class="list-row-subtitle">Signed out 24 July / 2026-0138</span>
          </span>
          ${icon('chevron-right')}
        </button>
        <button class="list-row warn" data-placeholder="Needs Review queue">
          ${icon('triangle-alert')}
          <span class="list-row-copy">
            <span class="list-row-title">1 item was sent for checking</span>
            <span class="list-row-subtitle">From the Quick Desk / waiting for a reviewer</span>
          </span>
          ${icon('chevron-right')}
        </button>
      </section>

      <button class="packet-callout" data-route="print">
        ${icon('printer')}
        <span class="list-row-copy">
          <span class="list-row-title">Today's Decision Packet</span>
          <span class="list-row-subtitle">3 decisions / 12 pages</span>
        </span>
        <span class="action-label">Print</span>
      </button>
    </div>`;
  renderNavigation('today');
}

function renderDecisions() {
  const remaining = remainingDecisions();

  statusTime.textContent = '8:44';
  homeHeader('Decisions', `${remaining.length} waiting / urgency, then time waited`, `<button class="header-action" data-route="print">${icon('printer')}<span>Print all</span></button>`);
  stickyActions.hidden = true;
  screen.className = 'screen';
  screen.innerHTML = remaining.length
    ? `<div class="screen-stack">${remaining.map((decision) => decisionCard(decision)).join('')}</div>`
    : `<div class="placeholder-screen"><div class="placeholder-card">${icon('circle-check-big')}<h2>Nothing waiting</h2><p>Every current decision has been recorded. New items will appear only after recommendation and authority checks are complete.</p></div></div>`;
  renderNavigation('decisions');
}

function choice(value, label) {
  const selected = state.choice === value;
  return `
    <label class="choice ${selected ? 'selected' : ''}" data-choice="${value}">
      <input type="radio" name="decision" value="${value}" ${selected ? 'checked' : ''}>
      <span class="radio-mark" aria-hidden="true"></span>
      <span class="choice-label">${label}</span>
    </label>`;
}

function renderReview() {
  const decision = selectedDecision();

  statusTime.textContent = '8:45';
  backHeader(decision.client, decision.reference.split(' / ')[0], 'decisions', `<button class="header-action" data-print-record="${decision.id}">${icon('printer')}<span>Print</span></button>`);
  screen.className = 'screen';
  screen.innerHTML = `
    <div class="screen-stack">
      <div class="review-question">${icon('shield-question')}<span>${decision.question}</span></div>

      <section class="recommendation-card" aria-labelledby="recommendation-title">
        <div class="recommendation-head">
          <span class="person-icon">${icon('user-round')}</span>
          <span class="header-copy grow">
            <span class="header-title" id="recommendation-title">Dan's Recommendation</span>
            <span class="header-subtitle">Dan Tejada / Trusted Senior Associate</span>
          </span>
          ${icon('chevron-down')}
        </div>
        <div class="recommendation-body">
          <div class="chip-row">
            <span class="status ready">${decision.recommendation.toUpperCase()}</span>
            <span class="status">${decision.revision.toUpperCase()}</span>
            <span class="status">${decision.date.toUpperCase()}</span>
          </div>
          <div class="recommendation-text">${decision.recommendationText}</div>
        </div>
      </section>

      <fieldset>
        <legend>
          <span class="legend-copy">
            <span class="legend-title">YOUR DECISION - ATTY. BATALLA</span>
            <span class="legend-help">The recommendation above is source material. This decision is recorded in your name.</span>
          </span>
        </legend>
        <div class="choice-list">
          ${choice('clear', 'Clear the conflict and open the matter')}
          ${choice('return', 'Return to Dan for clarification')}
          ${choice('decline', 'Decline - record the reason')}
        </div>
      </fieldset>

      <div class="reason-block ${state.choice === 'decline' ? 'visible' : ''}" id="reason-block">
        <label for="decline-reason">Reason for declining</label>
        <textarea id="decline-reason" placeholder="Write the reason that should remain with the decision record.">${escapeHtml(state.reason)}</textarea>
        <span class="reason-help">Use ordinary language. Do not paste private notes that do not belong in the formal decision record.</span>
      </div>
    </div>`;

  stickyActions.hidden = false;
  stickyActions.innerHTML = `
    <button class="primary" id="review-submit">Please check, then record</button>
    <div class="sticky-note">Recording a decision from a marked printed packet? Choose <button class="text-action" data-placeholder="Paper decision entry">paper decision</button>.</div>`;
  renderNavigation('decisions');
}

function renderPrint() {
  statusTime.textContent = '8:47';
  homeHeader('Print Center', 'Office letterhead / confidentiality / timestamp');
  stickyActions.hidden = true;
  screen.className = 'screen';
  screen.innerHTML = `
    <div class="screen-stack">
      <section class="card card-gold print-feature">
        <div class="row between items-start">
          <div class="grow">
            <div class="print-title">Today's Decision Packet</div>
            <div class="print-description mt-5">Every intake waiting for a conflict decision, ordered by urgency then wait time - with preparer, recommendation status and next owner.</div>
          </div>
          ${icon('printer')}
        </div>
        <div class="print-count">3 decisions / 12 pages</div>
        <div class="print-actions">
          <button class="primary" data-print-all>Print</button>
          <button class="secondary" data-route="packet">${icon('eye')}<span>Preview</span></button>
        </div>
      </section>

      <section class="print-list">
        <div class="row between items-start">
          <div class="grow">
            <div class="print-list-title">Intake and Conflict Packet</div>
            <div class="print-list-intro">One intake - submission, parties, the associate recommendation and the final decision.</div>
          </div>
          ${icon('file-text')}
        </div>
        <div class="print-records">
          ${decisions.map((decision, index) => `
            <button class="print-record" data-packet-record="${decision.id}">
              <span class="grow client-stack">
                <span class="list-row-title">${decision.client}</span>
                <span class="list-row-subtitle mono">${decision.reference.split(' / ')[0]} / ${[6, 4, 2][index]} pages</span>
              </span>
              ${icon('printer')}
            </button>`).join('')}
        </div>
      </section>

      <section class="card card-pad section-stack">
        <div class="print-list-title">Matter and folder printing</div>
        <button class="list-row" data-placeholder="Complete file printing">${icon('briefcase-business')}<span class="list-row-copy"><span class="list-row-title">Print Complete File</span></span>${icon('chevron-right')}</button>
        <button class="list-row" data-placeholder="Folder cover and movement slip">${icon('folder')}<span class="list-row-copy"><span class="list-row-title">Folder cover and movement slip</span></span>${icon('chevron-right')}</button>
        <button class="list-row" data-placeholder="Paper and digital reconciliation">${icon('list-checks')}<span class="list-row-copy"><span class="list-row-title">Daily paper / digital reconciliation</span></span>${icon('chevron-right')}</button>
      </section>

      <div class="print-shield">${icon('shield-check')}<span>Every packet carries page numbers, matter identity, version date, confidentiality, preparer, reviewer and print timestamp. Nothing is omitted to make a file shorter.</span></div>
    </div>`;
  renderNavigation('print');
}

function packetDecision() {
  return decisions[(state.packetPage - 1) % decisions.length];
}

function renderPacket() {
  const decision = packetDecision();

  statusTime.textContent = '8:52';
  backHeader('Packet preview', `Page ${state.packetPage} of 12 / not yet printed`, 'print', `<button class="icon-button" data-placeholder="Download packet" aria-label="Download packet">${icon('download')}</button>`);
  stickyActions.hidden = false;
  stickyActions.innerHTML = `<div class="inline-gap-10"><button class="primary" data-print-all>${icon('printer')}<span>Print 12 pages</span></button><button class="secondary" data-placeholder="Packet options" aria-label="More packet options">${icon('ellipsis')}</button></div>`;
  screen.className = 'screen packet-screen';
  screen.innerHTML = `
    <div class="paper">
      <div class="paper-head">
        <div>
          <div class="firm-name">Batalla &amp; Associates</div>
          <div class="firm-kicker">LAW &amp; BUSINESS OFFICES</div>
          <div class="firm-address">1371 Capt. Apolinario Street, Barangay Bangkal, Makati City</div>
        </div>
        <div class="confidential">CONFIDENTIAL<br>PAGE ${state.packetPage} OF 12</div>
      </div>
      <div>
        <div class="paper-title">Today's Decision Packet</div>
        <div class="paper-meta">PREPARED FOR ATTY. VIRGILIO R. BATALLA<br>PRINTED 27 JUL 2026 08:52 / 3 DECISIONS</div>
      </div>
      <section class="paper-item">
        <div class="paper-item-head"><span>${state.packetPage} / ${decision.client.toUpperCase()}</span><span class="paper-urgent">${decision.urgency}</span></div>
        <div class="paper-copy">${decision.reference} / waiting ${decision.waited}<br>Decision required: ${decision.question.toLowerCase()}.</div>
        <div class="paper-recommendation">
          <strong>Dan's Recommendation - prepared ${decision.date}, ${decision.revision.toLowerCase()}</strong>
          <span>${decision.recommendationText}</span>
          <span class="paper-muted">Status: ${decision.recommendation}. This is a recommendation, not a decision.</span>
        </div>
        <div class="paper-decision">
          <strong>Decision of Atty. Virgilio R. Batalla</strong>
          <div class="paper-options"><span>[ ] Clear the conflict</span><span>[ ] Return</span><span>[ ] Decline</span></div>
          <span class="paper-muted">Signature ____________________ Date __________</span>
        </div>
      </section>
    </div>
    <button class="packet-help" id="next-page">${icon('layers-3')}<span>Tap to preview page ${state.packetPage === 12 ? 1 : state.packetPage + 1}</span></button>`;
  renderNavigation('');
}

function renderPlaceholder(route) {
  const content = route === 'matters'
    ? ['Matters', 'The approved prototype slice focuses on the decision and print journey. Matter navigation is present so the role shell can be tested.']
    : ['More', 'Account security, role guide, client portal and sign-out live here in the full board.'];

  statusTime.textContent = '8:48';
  homeHeader(content[0], 'Atty. Batalla / prototype slice');
  stickyActions.hidden = true;
  screen.className = 'screen';
  screen.innerHTML = `<div class="placeholder-screen"><div class="placeholder-card">${icon(route === 'matters' ? 'briefcase-business' : 'menu')}<h2>${content[0]}</h2><p>${content[1]}</p><button class="secondary placeholder-action" data-route="today">Return to Today</button></div></div>`;
  renderNavigation(route);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  })[character]);
}

function showToast(message, iconName = 'circle-check') {
  toastCopy.textContent = message;
  toast.querySelector('i').setAttribute('data-lucide', iconName);
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3200);
}

function closeSheet() {
  sheetBackdrop.classList.remove('open');
  document.getElementById('review-submit')?.focus();
}

function openReviewSheet() {
  const decision = selectedDecision();
  const labels = {
    clear: 'Clear the conflict and open the matter',
    return: 'Return to Dan for clarification',
    decline: 'Decline the intake'
  };

  if (state.choice === 'decline' && state.reason.trim().length < 2) {
    const reasonInput = document.getElementById('decline-reason');
    reasonInput.setAttribute('aria-invalid', 'true');
    reasonInput.focus();
    showToast('Add a short reason before checking this decision.', 'triangle-alert');
    return;
  }

  sheetContent.innerHTML = `
    <h2 class="sheet-title" id="sheet-title">Check before recording</h2>
    <p class="sheet-copy">This action is recorded in your name. The recommendation remains attributed to its preparer.</p>
    <div class="review-summary">
      <div class="summary-row"><span>Client</span><span>${decision.client}</span></div>
      <div class="summary-row"><span>Decision</span><span>${labels[state.choice]}</span></div>
      <div class="summary-row"><span>Prepared by</span><span>${decision.preparedBy}</span></div>
      ${state.choice === 'decline' ? `<div class="summary-row"><span>Reason</span><span>${escapeHtml(state.reason.trim())}</span></div>` : ''}
    </div>
    <div class="sheet-actions">
      <button class="primary" id="confirm-record">Record this decision</button>
      <button class="secondary" id="cancel-record">Go back and change it</button>
    </div>`;
  sheetBackdrop.classList.add('open');
  document.getElementById('confirm-record').focus();
}

function recordDecision() {
  const decision = selectedDecision();
  state.recorded.add(decision.id);
  state.choice = 'clear';
  state.reason = '';
  closeSheet();
  setRoute('decisions');
  showToast(`Decision recorded for ${decision.client}.`);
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

function render() {
  sheetBackdrop.classList.remove('open');
  switch (state.route) {
    case 'today':
      renderToday();
      break;
    case 'decisions':
      renderDecisions();
      break;
    case 'review':
      renderReview();
      break;
    case 'print':
      renderPrint();
      break;
    case 'packet':
      renderPacket();
      break;
    case 'matters':
    case 'more':
      renderPlaceholder(state.route);
      break;
    default:
      renderToday();
  }
}

document.addEventListener('click', (event) => {
  const routeButton = event.target.closest('[data-route]');
  if (routeButton) {
    setRoute(routeButton.dataset.route);
    return;
  }

  const reviewButton = event.target.closest('[data-review]');
  if (reviewButton) {
    state.selectedDecisionId = reviewButton.dataset.review;
    state.choice = 'clear';
    state.reason = '';
    setRoute('review');
    return;
  }

  const choiceButton = event.target.closest('[data-choice]');
  if (choiceButton) {
    state.choice = choiceButton.dataset.choice;
    renderReview();
    if (state.choice === 'decline') {
      requestAnimationFrame(() => document.getElementById('decline-reason')?.focus());
    }
    return;
  }

  if (event.target.closest('#review-submit')) {
    openReviewSheet();
    return;
  }
  if (event.target.closest('#cancel-record')) {
    closeSheet();
    return;
  }
  if (event.target.closest('#confirm-record')) {
    recordDecision();
    return;
  }

  const printRecord = event.target.closest('[data-print-record]');
  if (printRecord) {
    const decision = decisions.find((item) => item.id === printRecord.dataset.printRecord);
    openPrintSheet(`${decision.client} intake and conflict packet`);
    return;
  }

  const packetRecord = event.target.closest('[data-packet-record]');
  if (packetRecord) {
    state.selectedDecisionId = packetRecord.dataset.packetRecord;
    setRoute('packet');
    return;
  }

  if (event.target.closest('[data-print-all]')) {
    openPrintSheet();
    return;
  }
  if (event.target.closest('#cancel-print')) {
    closeSheet();
    return;
  }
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
  if (placeholder) {
    showToast(`${placeholder.dataset.placeholder} is outside this first prototype slice.`, 'info');
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'decline-reason') {
    state.reason = event.target.value;
  }
});

sheetBackdrop.addEventListener('click', (event) => {
  if (event.target === sheetBackdrop) {
    closeSheet();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sheetBackdrop.classList.contains('open')) {
    closeSheet();
  }
});

render();

function renderReview() {
  statusTime.textContent = '8:45';
  const d = selectedDecision();
  headerBack(d.client, d.ref.split(' · ')[0], 'decisions', `<button class="header-action" data-print-record="${d.id}">${buttonIcon('printer')}<span>Print</span></button>`);
  screen.className = 'screen';
  screen.innerHTML = `
    <div class="screen-stack">
      <div class="review-question">${icon('shield-question')}<span>${d.question}</span></div>
      <section class="recommendation-card" aria-labelledby="recommendation-title">
        <div class="recommendation-head">
          <span class="person-icon">${icon('user-round')}</span>
          <span class="header-copy grow"><span class="header-title" id="recommendation-title">Dan's Recommendation</span><span class="header-subtitle">Dan Tejada · Trusted Senior Associate</span></span>
          ${icon('chevron-down')}
        </div>
        <div class="recommendation-body">
          <div class="chip-row"><span class="status ready">${d.recommendation.toUpperCase()}</span><span class="status">${d.revision.toUpperCase()}</span><span class="status">${d.date.toUpperCase()}</span></div>
          <div class="recommendation-text">${d.recommendationText}</div>
        </div>
      </section>

      <fieldset>
        <legend>
          <span class="legend-copy"><span class="legend-title">YOUR DECISION — ATTY. BATALLA</span><span class="legend-help">The recommendation above is source material. This decision is recorded in your name.</span></span>
        </legend>
        <div class="choice-list" id="choice-list">
          ${choice('clear', 'Clear the conflict and open the matter')}
          ${choice('return', 'Return to Dan for clarification')}
          ${choice('decline', 'Decline — record the reason')}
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
  renderNav('decisions');
}

function choice(value, label) {
  const selected = state.choice === value;
  return `<label class="choice ${selected ? 'selected' : ''}" data-choice="${value}"><input type="radio" name="decision" value="${value}" ${selected ? 'checked' : ''}><span class="radio-mark" aria-hidden="true"></span><span class="choice-label">${label}</span></label>`;
}

function renderPrint() {
  statusTime.textContent = '8:47';
  headerHome('Print Center', 'Office letterhead · confidentiality · timestamp');
  stickyActions.hidden = true;
  screen.className = 'screen';
  screen.innerHTML = `
    <div class="screen-stack">
      <section class="card card-gold print-feature">
        <div class="row between items-start"><div class="grow"><div class="print-title">Today's Decision Packet</div><div class="print-description mt-5">Every intake waiting for a conflict decision, ordered by urgency then wait time — with preparer, recommendation status and next owner.</div></div>${icon('printer')}</div>
        <div class="print-count">3 decisions · 12 pages</div>
        <div class="print-actions"><button class="primary" data-print-all>Print</button><button class="secondary" data-route="packet">${buttonIcon('eye')}<span>Preview</span></button></div>
      </section>

      <section class="print-list">
        <div class="row between items-start"><div class="grow"><div class="print-list-title">Intake &amp; Conflict Packet</div><div class="print-list-intro">One intake — submission, parties, the associate recommendation and the final decision.</div></div>${icon('file-text')}</div>
        <div class="print-records">
          ${decisions.map((d, index) => `<button class="print-record" data-packet-record="${d.id}"><span class="grow client-stack"><span class="list-row-title">${d.client}</span><span class="list-row-subtitle mono">${d.ref.split(' · ')[0]} · ${[6,4,2][index]} pages</span></span>${icon('printer')}</button>`).join('')}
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
  renderNav('print');
}

function renderPacket() {
  statusTime.textContent = '8:52';
  appHeader.className = 'app-header back-header';
  appHeader.innerHTML = `
    <div class="header-left grow">
      <button class="icon-button" data-route="print" aria-label="Close packet preview">${buttonIcon('x')}</button>
      <span class="header-copy grow"><span class="header-title">Packet preview</span><span class="header-subtitle">Page ${state.packetPage} of 12 · not yet printed</span></span>
    </div>
    <button class="icon-button" data-placeholder="Download packet" aria-label="Download packet">${buttonIcon('download')}</button>`;
  stickyActions.hidden = false;
  stickyActions.innerHTML = `<div class="inline-gap-10"><button class="primary" data-print-all>${buttonIcon('printer')}<span>Print 12 pages</span></button><button class="secondary" data-placeholder="Packet options" aria-label="More packet options">${buttonIcon('ellipsis')}</button></div>`;
  screen.className = 'screen packet-screen';
  screen.innerHTML = `
    <div class="paper">
      <div class="paper-head">
        <div><div class="firm-name">Batalla &amp; Associates</div><div class="firm-kicker">LAW &amp; BUSINESS OFFICES</div><div class="firm-address">1371 Capt. Apolinario Street, Barangay Bangkal, Makati City</div></div>
        <div class="confidential">CONFIDENTIAL<br>PAGE ${state.packetPage} OF 12</div>
      </div>
      <div><div class="paper-title">Today's Decision Packet</div><div class="paper-meta">PREPARED FOR ATTY. VIRGILIO R. BATALLA<br>PRINTED 27 JUL 2026 08:52 · 3 DECISIONS</div></div>
      <section class="paper-item">
        <div class="paper-item-head"><span>${state.packetPage} · ${decisions[(state.packetPage - 1) % decisions.length].client.toUpperCase()}</span><span class="paper-urgent">${decisions[(state.packetPage - 1) % decisions.length].urgency}</span></div>
        <div class="paper-copy">${decisions[(state.packetPage - 1) % decisions.length].ref} · waiting ${decisions[(state.packetPage - 1) % decisions.length].waited}<br>Decision required: ${decisions[(state.packetPage - 1) % decisions.length].question.toLowerCase()}.</div>
        <div class="paper-recommendation"><strong>Dan's Recommendation — prepared ${decisions[(state.packetPage - 1) % decisions.length].date}, ${decisions[(state.packetPage - 1) % decisions.length].revision.toLowerCase()}</strong><span>${decisions[(state.packetPage - 1) % decisions.length].recommendationText}</span><span class="paper-muted">Status: ${decisions[(state.packetPage - 1) % decisions.length].recommendation}. This is a recommendation, not a decision.</span></div>
        <div class="paper-decision"><strong>Decision of Atty. Virgilio R. Batalla</strong><div class="paper-options"><span>☐ Clear the conflict</span><span>☐ Return</span><span>☐ Decline</span></div><span class="paper-muted">Signature ____________________ &nbsp; Date __________</span></div>
      </section>
    </div>
    <button class="packet-help" id="next-page">${icon('layers-3')}<span>Tap to preview page ${state.packetPage === 12 ? 1 : state.packetPage + 1}</span></button>`;
  renderNav('');
}

function renderPlaceholder(route) {
  const content = {
    matters: ['Matters', 'The approved prototype slice focuses on the decision and print journey. Matter navigation is present so the role shell can be tested.'],
    more: ['More', 'Account security, role guide, client portal and sign-out live here in the full board.'],
  }[route] || ['Not in this slice', 'This control is present for realistic navigation but is outside the first tappable flow.'];
  statusTime.textContent = '8:48';
  headerHome(content[0], 'Atty. Batalla · prototype slice');
  stickyActions.hidden = true;
  screen.className = 'screen';
  screen.innerHTML = `<div class="placeholder-screen"><div class="placeholder-card">${icon(route === 'matters' ? 'briefcase-business' : 'menu')}<h2>${content[0]}</h2><p>${content[1]}</p><button class="secondary placeholder-action" data-route="today">Return to Today</button></div></div>`;
  renderNav(route);
}

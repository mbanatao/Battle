
    const decisions = [
      {
        id: 'reyes', client: 'Marisol Reyes', ref: 'INT-2026-0093 ¬∑ INQ-2026-0117', urgency: 'URGENT', urgencyClass: 'urgent',
        question: 'Review the recommendation and record the conflict decision', preparedBy: 'Dan Tejada', waited: '3 days',
        recommendation: 'Ready for Atty. Batalla', recommendationText: 'No conflict found against existing client and adverse-party records.',
        revision: 'Revision 2', date: '21 July 2026'
      },
      {
        id: 'solano', client: 'Ferdinand Solano', ref: 'INT-2026-0088 ¬∑ INQ-2026-0104', urgency: 'HIGH', urgencyClass: 'high',
        question: 'Review the conflict check and record the intake decision', preparedBy: 'Dan Tejada', waited: '1 day',
        recommendation: 'Returned for clarification', recommendationText: 'One similar adverse-party record needs confirmation before the matter can be opened.',
        revision: 'Revision 1', date: '26 July 2026'
      },
      {
        id: 'dizon', client: 'Anita Dizon', ref: 'INT-2026-0081 ¬∑ INQ-2026-0098', urgency: 'STANDARD', urgencyClass: 'standard',
        question: 'Confirm whether the consultation may proceed', preparedBy: 'Office secretary', waited: '8 hours',
        recommendation: 'Ready for Atty. Batalla', recommendationText: 'No exact name, telephone, or email match was found in the current firm records.',
        revision: 'Revision 1', date: '27 July 2026'
      }
    ];

    const state = {
      route: 'today',
      selectedDecisionId: 'reyes',
      choice: 'clear',
      reason: '',
      recorded: new Set(),
      packetPage: 1,
      previousRoute: 'today'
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

    function icon(name, label = '') {
      return `<i data-lucide="${name}"${label ? ` aria-label="${label}"` : ' aria-hidden="true"'}></i>`;
    }

    function buttonIcon(name) { return icon(name); }

    function remainingDecisions() {
      return decisions.filter(d => !state.recorded.has(d.id));
    }

    function selectedDecision() {
      return decisions.find(d => d.id === state.selectedDecisionId) || decisions[0];
    }

    function setRoute(route, options = {}) {
      state.previousRoute = state.route;
      state.route = route;
      if (options.decisionId) state.selectedDecisionId = options.decisionId;
      render();
      requestAnimationFrame(() => screen.focus({ preventScroll: true }));
    }

    function headerHome(title, subtitle, right = '') {
      appHeader.className = 'app-header';
      appHeader.innerHTML = `
        <div class="header-left">
          <span class="mark" aria-hidden="true">B&amp;A</span>
          <span class="header-copy"><span class="header-title">${title}</span><span class="header-subtitle">${subtitle}</span></span>
        </div>
        ${right}
      `;
    }

    function headerBack(title, subtitle, backTo, right = '') {
      appHeader.className = 'app-header back-header';
      appHeader.innerHTML = `
        <div class="header-left grow">
          <button class="icon-button" data-route="${backTo}" aria-label="Go back">${buttonIcon('arrow-left')}</button>
          <span class="header-copy grow"><span class="record-ref">${subtitle}</span><span class="header-title">${title}</span></span>
        </div>
        ${right}
      `;
    }

    function renderNav(active) {
      if (state.route === 'packet') {
        bottomNav.hidden = true;
        return;
      }
      bottomNav.hidden = false;
      const items = [
        ['today', 'house', 'Today'],
        ['decisions', 'clipboard-check', 'Decisions'],
        ['matters', 'briefcase-business', 'Matters'],
        ['print', 'printer', 'Print'],
        ['more', 'menu', 'More']
      ];
      bottomNav.innerHTML = items.map(([route, iconName, label]) => `
        <button class="nav-item ${active === route ? 'active' : ''}" data-route="${route}" aria-current="${active === route ? 'page' : 'false'}">
          ${icon(iconName)}<span>${label}</span>
        </button>
      `).join('');
    }

    function renderToday() {
      statusTime.textContent = '8:42';
      headerHome('Today', 'Monday, 27 July 2026', `<button class="icon-button" aria-label="Notifications">${buttonIcon('bell')}</button>`);
      stickyActions.hidden = true;
      const remaining = remainingDecisions();
      const first = remaining[0] || decisions[0];
      screen.className = 'screen';
      screen.innerHTML = `
        <div class="screen-stack">
          <div class="section-stack">
            <h1 class="screen-heading">Good day, Atty. Batalla.</h1>
            <p class="screen-intro">${remaining.length ? `${remaining.length} matter${remaining.length === 1 ? '' : 's'} need your decision.` : 'Your decision queue is clear.'} One packet is ready to print.</p>
          </div>

          ${remaining.length ? `
          <section class="section-stack" aria-labelledby="first-decision-heading">
            <div class="eyebrow" id="first-decision-heading">FIRST DECISION WAITING</div>
            ${decisionCard(first, true)}
          </section>` : `
          <section class="card card-pad" aria-label="Decision queue empty">
            <div class="row"><i data-lucide="circle-check-big" class="gold"></i><div><div class="client-name">Nothing is waiting</div><div class="list-row-subtitle mt-4">New decision items will appear here when they are ready for your authority.</div></div></div>
          </section>`}

          <section class="section-stack" aria-labelledby="also-today-heading">
            <div class="eyebrow" id="also-today-heading">ALSO TODAY</div>
            <button class="list-row" data-route="decisions">
              ${icon('clipboard-check')}<span class="list-row-copy"><span class="list-row-title">${Math.max(remaining.length - 1, 0)} more decision${Math.max(remaining.length - 1, 0) === 1 ? '' : 's'} waiting</span><span class="list-row-subtitle">${remaining.slice(1).map(d => d.client).join(' ¬∑ ') || 'Queue is up to date'}</span></span>${icon('chevron-right')}
            </button>
            <button class="list-row" data-route="matters">
              ${icon('folder')}<span class="list-row-copy"><span class="list-row-title">Estate of C. Villanueva folder is with you</span><span class="list-row-subtitle">Signed out 24 July ¬∑ 2026-0138</span></span>${icon('chevron-right')}
            </button>
            <button class="list-row warn" data-placeholder="Needs Review queue">
              ${icon('triangle-alert')}<span class="list-row-copy"><span class="list-row-title">1 item was sent for checking</span><span class="list-row-subtitle">From the Quick Desk ¬∑ waiting for a reviewer</span></span>${icon('chevron-right')}
            </button>
          </section>

          <button class="packet-callout" data-route="print">
            ${icon('printer')}<span class="list-row-copy"><span class="list-row-title">Today's Decision Packet</span><span class="list-row-subtitle">3 decisions ¬∑ 12 pages</span></span><span class="action-label">Print</span>
          </button>
        </div>`;
      renderNav('today');
    }

    function decisionCard(d, featured = false) {
      return `
        <article class="card decision-card ${featured ? 'card-gold' : ''}">
          <div class="decision-head">
            <span class="client-stack"><span class="client-name">${d.client}</span><span class="reference">${d.ref}</span></span>
            <span class="status ${d.urgencyClass}">${d.urgency}</span>
          </div>
          <div class="decision-question">${d.question}</div>
          <div class="decision-meta"><span>Prepared by <strong>${d.preparedBy}</strong></span><span>Waiting <strong>${d.waited}</strong></span></div>
          <div class="recommendation-state">${d.recommendation}</div>
          <div class="card-actions">
            <button class="primary" data-review="${d.id}">Open the review</button>
            <button class="secondary" data-print-record="${d.id}" aria-label="Print packet for ${d.client}">${buttonIcon('printer')}<span>Print</span></button>
          </div>
        </article>`;
    }

    function renderDecisions() {
      statusTime.textContent = '8:44';
      const remaining = remainingDecisions();
      headerHome('Decisions', `${remaining.length} waiting ¬∑ urgency, then time waited`, `<button class="header-action" data-route="print">${[∫€húá(ûö‚û◊´≤ñß>∏ßµ©e˛ ZüˆÓ∂⁄'≤ÿúì ∂*'≤ùuÈ
// ==================== STATE MANAGEMENT & DATABASE ====================

// Mock Data Initializer
const DEFAULT_MEMBERS = [
  {
    id: "FIT-1001",
    name: "Pankaj Kumar",
    email: "pankaj@fitstack.com",
    phone: "9876543210",
    status: "active",
    plan: "Yearly Diamond",
    price: 4500,
    joinDate: "2026-01-15",
    photo: ""
  },
  {
    id: "FIT-1002",
    name: "Bhavyaa Sharma",
    email: "bhavyaa@fitstack.com",
    phone: "9123456789",
    status: "active",
    plan: "Monthly Premium",
    price: 500,
    joinDate: "2026-03-10",
    photo: ""
  },
  {
    id: "FIT-1003",
    name: "David Smith",
    email: "david.smith@gmail.com",
    phone: "9898989898",
    status: "overdue",
    plan: "Monthly Premium",
    price: 500,
    joinDate: "2026-05-01",
    photo: ""
  },
  {
    id: "FIT-1004",
    name: "Emily Watson",
    email: "emily@yahoo.com",
    phone: "9090909090",
    status: "inactive",
    plan: "Quarterly Elite",
    price: 1300,
    joinDate: "2025-12-20",
    photo: ""
  }
];

const DEFAULT_TRANSACTIONS = [
  {
    id: "TXN-5001",
    memberId: "FIT-1001",
    memberName: "Pankaj Kumar",
    date: "2026-01-15",
    plan: "Yearly Diamond",
    amount: 4500,
    method: "Credit Card",
    status: "Paid"
  },
  {
    id: "TXN-5002",
    memberId: "FIT-1002",
    memberName: "Bhavyaa Sharma",
    date: "2026-06-10",
    plan: "Monthly Premium",
    amount: 500,
    method: "UPI / Online",
    status: "Paid"
  },
  {
    id: "TXN-5003",
    memberId: "FIT-1003",
    memberName: "David Smith",
    date: "2026-05-01",
    plan: "Monthly Premium",
    amount: 500,
    method: "Cash",
    status: "Paid"
  }
];

const DEFAULT_NOTIFICATIONS = [
  {
    id: "MSG-7001",
    recipient: "Pankaj Kumar",
    recipientId: "FIT-1001",
    date: "2026-01-15 10:30",
    body: "Hi Pankaj Kumar, Welcome to FITSTACK! We're thrilled to have you join our fitness community. Let us know if you need anything.",
    channels: ["WhatsApp", "Email"]
  },
  {
    id: "MSG-7002",
    recipient: "David Smith",
    recipientId: "FIT-1003",
    date: "2026-06-25 15:45",
    body: "Hi David Smith, this is a friendly reminder from FITSTACK. Your membership fee of ₹500 is currently due. Please make a payment soon.",
    channels: ["WhatsApp"]
  }
];

// App State Cache
let state = {
  members: [],
  transactions: [],
  notifications: [],
  activities: [],
  session: null
};

// Helper functions for membership validity calculations
function getPlanMonths(planName) {
  if (planName === "Yearly Diamond") return 12;
  if (planName === "Quarterly Elite") return 3;
  return 1; // Default is "Monthly Premium" -> 1 month
}

function getMonthsFromPayment(amount, planName) {
  if (planName === "Monthly Premium") {
    return Math.max(1, Math.floor(amount / 500));
  } else if (planName === "Quarterly Elite") {
    return Math.max(3, Math.floor(amount / 1300) * 3);
  } else if (planName === "Yearly Diamond") {
    return Math.max(12, Math.floor(amount / 4500) * 12);
  }
  if (amount >= 4500) return 12;
  if (amount >= 1300) return 3;
  return 1;
}

function addMonths(dateStr, months) {
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + Number(months));
  return d.toISOString().split('T')[0];
}

function checkMembershipValidity() {
  const todayStr = new Date().toISOString().split('T')[0];
  let changed = false;

  state.members.forEach(member => {
    if (member.expiryDate && member.expiryDate < todayStr && member.status === "active") {
      member.status = "overdue";
      changed = true;
      logActivity(`Membership expired for ${member.name}. Status set to OVERDUE.`, "orange");
    }
  });

  if (changed) {
    saveStateToDB("members");
  }
}

// Initialize DB from LocalStorage
function initDatabase() {
  if (!localStorage.getItem("fitstack_members")) {
    localStorage.setItem("fitstack_members", JSON.stringify(DEFAULT_MEMBERS));
  }
  if (!localStorage.getItem("fitstack_transactions")) {
    localStorage.setItem("fitstack_transactions", JSON.stringify(DEFAULT_TRANSACTIONS));
  }
  if (!localStorage.getItem("fitstack_notifications") || localStorage.getItem("fitstack_notifications").includes('"SMS"') || localStorage.getItem("fitstack_notifications").includes('"Push"')) {
    localStorage.setItem("fitstack_notifications", JSON.stringify(DEFAULT_NOTIFICATIONS));
  }
  if (!localStorage.getItem("fitstack_activities")) {
    const initialActivities = [
      { text: "FitStack Database initialized.", time: new Date().toLocaleString(), type: "blue" },
      { text: "Admin logged into system control panel.", time: new Date().toLocaleString(), type: "green" }
    ];
    localStorage.setItem("fitstack_activities", JSON.stringify(initialActivities));
  }

  state.members = JSON.parse(localStorage.getItem("fitstack_members"));

  // Ensure every member has an expiryDate
  let stateChanged = false;
  state.members.forEach(member => {
    if (!member.expiryDate) {
      const months = getPlanMonths(member.plan);
      member.expiryDate = addMonths(member.joinDate, months);
      stateChanged = true;
    }
  });
  if (stateChanged) {
    saveStateToDB("members");
  }

  // Check validity and set overdue status if expired
  checkMembershipValidity();

  state.transactions = JSON.parse(localStorage.getItem("fitstack_transactions"));
  state.notifications = JSON.parse(localStorage.getItem("fitstack_notifications"));
  state.activities = JSON.parse(localStorage.getItem("fitstack_activities"));
  state.session = localStorage.getItem("fitstack_session") || null;
}

// Persist data helper
function saveStateToDB(key) {
  if (key === "members" || !key) localStorage.setItem("fitstack_members", JSON.stringify(state.members));
  if (key === "transactions" || !key) localStorage.setItem("fitstack_transactions", JSON.stringify(state.transactions));
  if (key === "notifications" || !key) localStorage.setItem("fitstack_notifications", JSON.stringify(state.notifications));
  if (key === "activities" || !key) localStorage.setItem("fitstack_activities", JSON.stringify(state.activities));
}

// Log activity helper
function logActivity(text, type = "blue") {
  const activity = {
    text: text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    type: type
  };
  state.activities.unshift(activity);
  if (state.activities.length > 30) state.activities.pop(); // Cap history
  saveStateToDB("activities");
  renderActivitiesList();
}

// ==================== UI RENDERING FUNCTIONS ====================

// Toast System
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  let icon = `
    <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3" />
    </svg>`;
  if (type === "error") {
    icon = `
      <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>`;
  } else if (type === "info") {
    icon = `
      <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
      </svg>`;
  }

  toast.innerHTML = `
    ${icon}
    <span class="toast-text">${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Dashboard metrics calculator
function updateDashboardMetrics() {
  const total = state.members.length;
  const active = state.members.filter(m => m.status === 'active').length;
  const expired = state.members.filter(m => m.status === 'overdue' || m.status === 'inactive').length;

  // Calculate total money collected
  const revenueTotal = state.transactions
    .filter(t => t.status === "Paid")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  // Calculate outstanding overdue dues
  const overdueTotal = state.members
    .filter(m => m.status === 'overdue')
    .reduce((sum, m) => sum + Number(m.price), 0);

  document.getElementById("stat-total-members").innerText = total;
  document.getElementById("stat-active-members").innerText = active;
  document.getElementById("stat-expired-members").innerText = expired;
  document.getElementById("stat-monthly-revenue").innerText = `₹${revenueTotal}`;
  document.getElementById("stat-pending-dues").innerText = `₹${overdueTotal}`;

  // Mini payments tab metrics
  if (document.getElementById("pay-total-collected")) {
    document.getElementById("pay-total-collected").innerText = `₹${revenueTotal}`;
    document.getElementById("pay-total-dues").innerText = `₹${overdueTotal}`;
    document.getElementById("pay-active-plans").innerText = active;

    // Today collected simulation
    const todayStr = new Date().toISOString().split('T')[0];
    const todayTotal = state.transactions
      .filter(t => t.date === todayStr && t.status === "Paid")
      .reduce((sum, t) => sum + Number(t.amount), 0);
    document.getElementById("pay-today-collected").innerText = `₹${todayTotal}`;
  }
}

// Render System Activities list
function renderActivitiesList() {
  const list = document.getElementById("dashboard-activities");
  if (!list) return;
  list.innerHTML = state.activities.map(act => `
    <div class="activity-item">
      <div class="activity-icon-bullet ${act.type || 'blue'}"></div>
      <div class="activity-content">
        <p class="activity-text">${act.text}</p>
        <span class="activity-time">${act.time}</span>
      </div>
    </div>
  `).join('');
}

// Render Members Grid
function renderMembers(filteredMembers = state.members) {
  const container = document.getElementById("members-list-container");
  if (!container) return;

  if (filteredMembers.length === 0) {
    container.innerHTML = `
      <div class="card flex-col-span-2 text-center p-md">
        <p class="text-secondary">No gym members matching the current filters.</p>
      </div>`;
    return;
  }

  container.innerHTML = filteredMembers.map(member => {
    const initials = member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const avatarContent = member.photo
      ? `<img src="${member.photo}" class="member-card-avatar" alt="${member.name}">`
      : `<div class="member-card-avatar">${initials}</div>`;

    return `
      <div class="member-card">
        <div class="member-card-header">
          ${avatarContent}
          <div class="member-card-meta">
            <h4 class="member-card-name">${member.name}</h4>
            <span class="member-card-id">${member.id}</span>
          </div>
          <span class="badge badge-${member.status}">${member.status}</span>
        </div>
        <div class="member-card-details">
          <div class="detail-row">
            <span>Membership Plan</span>
            <span>${member.plan}</span>
          </div>
          <div class="detail-row">
            <span>Join Date</span>
            <span>${member.joinDate}</span>
          </div>
          <div class="detail-row">
            <span>Valid Until</span>
            <span class="text-volt font-medium">${member.expiryDate || 'N/A'}</span>
          </div>
          <div class="detail-row">
            <span>Contact</span>
            <span>${member.phone}</span>
          </div>
        </div>
        <div class="member-card-actions">
          <button class="btn btn-secondary btn-sm" onclick="viewMemberProfile('${member.id}')">View File</button>
          <button class="btn btn-outline btn-sm" onclick="showIdCard('${member.id}')" title="Generate Digital Pass">Pass</button>
          <button class="btn btn-outline btn-sm btn-danger-action" onclick="deleteMember('${member.id}')" title="Delete Member">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px; display: block;">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// Render Transactions Ledger Table
function renderTransactions() {
  const tbody = document.getElementById("transactions-table-body");
  if (!tbody) return;

  if (state.transactions.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-secondary">No recorded payment history available.</td></tr>`;
    return;
  }

  // Sort: most recent first
  const sorted = [...state.transactions].reverse();

  tbody.innerHTML = sorted.map(txn => {
    const isPaid = txn.status === "Paid";
    const statusBadgeClass = isPaid ? "badge-active" : "badge-inactive";

    const actionButtons = isPaid
      ? `
        <div style="display: flex; align-items: center; gap: 6px;">
          <button class="btn btn-outline btn-sm" onclick="cancelTransaction('${txn.id}')" title="Cancel & Reverse Payment" style="color: var(--color-warning); border-color: rgba(245, 158, 11, 0.2); padding: 4px 8px; font-size: 0.75rem;">Reverse</button>
          <button class="btn btn-outline btn-sm btn-danger-action" onclick="deleteTransaction('${txn.id}')" title="Delete Payment Record" style="padding: 4px 8px; font-size: 0.75rem;">Delete</button>
        </div>
      `
      : `
        <div style="display: flex; align-items: center; gap: 6px;">
          <span class="text-sm text-muted" style="font-size: 0.75rem; font-weight: 500; padding: 2px 4px;">Reversed</span>
          <button class="btn btn-outline btn-sm btn-danger-action" onclick="deleteTransaction('${txn.id}')" title="Delete Payment Record" style="padding: 4px 8px; font-size: 0.75rem;">Delete</button>
        </div>
      `;

    return `
      <tr>
        <td><code>${txn.id}</code></td>
        <td>
          <span class="font-medium">${txn.memberName}</span>
          <span class="block text-sm text-secondary">${txn.memberId}</span>
        </td>
        <td>${txn.date}</td>
        <td>${txn.plan}</td>
        <td class="font-medium text-volt">₹${txn.amount}</td>
        <td>${txn.method}</td>
        <td><span class="badge ${statusBadgeClass}">${txn.status}</span></td>
        <td>${actionButtons}</td>
      </tr>
    `;
  }).join('');
}

// Cancel and Reverse a payment transaction, syncing status and validity dates
function cancelTransaction(txnId) {
  const txn = state.transactions.find(t => t.id === txnId);
  if (!txn) return;

  if (confirm(`Are you sure you want to reverse the payment of ₹${txn.amount} for ${txn.memberName}? This will undo the membership validity extension.`)) {
    txn.status = "Cancelled";
    saveStateToDB("transactions");

    // Log Activity
    logActivity(`Payment of ₹${txn.amount} reversed/cancelled for ${txn.memberName} (${txn.memberId}).`, "orange");

    // Recalculate member expiry and status!
    recalculateMemberExpiryAndStatus(txn.memberId);

    // Refresh UI
    renderTransactions();
    updateDashboardMetrics();
    renderMembers();
    const searchInput = document.getElementById("dir-search-input");
    renderDirectory(searchInput ? searchInput.value : "");
    showToast(`Payment reversed and membership updated!`);
  }
}

// Permanently delete a payment transaction record, syncing status and validity dates
function deleteTransaction(txnId) {
  const txn = state.transactions.find(t => t.id === txnId);
  if (!txn) return;

  if (confirm(`Are you sure you want to permanently delete the transaction ${txnId} for ₹${txn.amount}? This will permanently remove the payment history and recalculate membership validity.`)) {
    const memberId = txn.memberId;
    const memberName = txn.memberName;
    const amount = txn.amount;

    // Filter out the transaction
    state.transactions = state.transactions.filter(t => t.id !== txnId);
    saveStateToDB("transactions");

    // Log Activity
    logActivity(`Payment transaction ${txnId} of ₹${amount} deleted for ${memberName}.`, "orange");

    // Recalculate member expiry and status!
    recalculateMemberExpiryAndStatus(memberId);

    // Refresh UI
    renderTransactions();
    updateDashboardMetrics();
    renderMembers();
    const searchInput = document.getElementById("dir-search-input");
    renderDirectory(searchInput ? searchInput.value : "");
    showToast(`Transaction deleted and membership updated!`);
  }
}

// Recalculates and syncs member membership validity date and status based on transaction history
function recalculateMemberExpiryAndStatus(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  const baseMonths = getPlanMonths(member.plan);
  let finalExpiry = addMonths(member.joinDate, baseMonths);

  // Get all paid transactions for this member, sorted by date ascending
  const paidTxns = state.transactions
    .filter(t => t.memberId === member.id && t.status === "Paid")
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (paidTxns.length > 0) {
    let tempExpiry = member.joinDate;
    paidTxns.forEach(txn => {
      const monthsToAdd = getMonthsFromPayment(Number(txn.amount), member.plan);
      const currentExpiryDate = new Date(tempExpiry);
      const paymentDate = new Date(txn.date);

      let baseDate = txn.date;
      if (tempExpiry && currentExpiryDate > paymentDate) {
        baseDate = tempExpiry;
      }
      tempExpiry = addMonths(baseDate, monthsToAdd);
    });
    finalExpiry = tempExpiry;
  }

  member.expiryDate = finalExpiry;

  // Auto-adjust status based on the new validity date relative to today
  const todayStr = new Date().toISOString().split('T')[0];
  if (member.expiryDate < todayStr) {
    member.status = "overdue";
  } else {
    if (paidTxns.length > 0) {
      member.status = "active";
    } else {
      member.status = "inactive";
    }
  }

  saveStateToDB("members");
}

// Render Directory List (Sidebar in Directory View)
function renderDirectory(searchQuery = "") {
  const container = document.getElementById("dir-member-list");
  if (!container) return;

  const filtered = state.members.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (filtered.length === 0) {
    container.innerHTML = `<p class="text-secondary text-sm p-sm">No members found.</p>`;
    return;
  }

  container.innerHTML = filtered.map(member => {
    const initials = member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const avatarContent = member.photo
      ? `<img src="${member.photo}" class="dir-item-avatar" alt="${member.name}">`
      : `<div class="dir-item-avatar">${initials}</div>`;

    return `
      <div class="directory-list-item" id="dir-item-${member.id}" onclick="selectDirectoryMember('${member.id}')">
        ${avatarContent}
        <div class="dir-item-meta">
          <span class="dir-item-name">${member.name}</span>
          <span class="dir-item-id">${member.id}</span>
        </div>
      </div>
    `;
  }).join('');
}

// Display Selected Directory Member details
function selectDirectoryMember(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  // Highlights directory active item
  document.querySelectorAll(".directory-list-item").forEach(item => item.classList.remove("selected"));
  const activeItem = document.getElementById(`dir-item-${member.id}`);
  if (activeItem) activeItem.classList.add("selected");

  // Show detailed panel
  document.getElementById("dir-profile-empty").classList.add("hidden");
  const detailsPanel = document.getElementById("dir-profile-details");
  detailsPanel.classList.remove("hidden");

  const initials = member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const avatarContent = member.photo
    ? `<img src="${member.photo}" class="profile-large-avatar" alt="${member.name}">`
    : `<div class="profile-large-avatar">${initials}</div>`;

  // Get member payments ledger
  const memberTxns = state.transactions.filter(t => t.memberId === member.id);
  const txnRows = memberTxns.length === 0
    ? `<tr><td colspan="4" class="text-center text-sm text-muted">No transactions logged for this member.</td></tr>`
    : memberTxns.map(t => `
        <tr>
          <td><code>${t.id}</code></td>
          <td>${t.date}</td>
          <td>₹${t.amount}</td>
          <td><span class="badge badge-active">${t.status}</span></td>
        </tr>
      `).join('');

  detailsPanel.innerHTML = `
    <div class="profile-details-wrapper">
      <div class="profile-top-banner">
        ${avatarContent}
        <div class="profile-meta-title">
          <h2>${member.name}</h2>
          <span class="badge badge-${member.status}">${member.status}</span>
        </div>
      </div>

      <div class="profile-grid-info">
        <div class="profile-info-block">
          <span class="profile-info-label">Member ID</span>
          <div class="profile-info-value" style="margin-top: 4px;"><code>${member.id}</code></div>
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Full Name</span>
          <input type="text" class="inline-edit-input" value="${member.name}" onchange="updateMemberFieldDirectly('${member.id}', 'name', this.value)">
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Subscription Plan</span>
          <select class="inline-edit-input" onchange="updateMemberPlanDirectly('${member.id}', this)">
            <option value="Monthly Premium" data-price="500" ${member.plan === 'Monthly Premium' ? 'selected' : ''}>Monthly Premium (₹500)</option>
            <option value="Quarterly Elite" data-price="1300" ${member.plan === 'Quarterly Elite' ? 'selected' : ''}>Quarterly Elite (₹1300)</option>
            <option value="Yearly Diamond" data-price="4500" ${member.plan === 'Yearly Diamond' ? 'selected' : ''}>Yearly Diamond (₹4500)</option>
          </select>
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Email Address</span>
          <input type="email" class="inline-edit-input" value="${member.email}" onchange="updateMemberFieldDirectly('${member.id}', 'email', this.value)">
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Phone Number</span>
          <input type="text" class="inline-edit-input" value="${member.phone}" onchange="updateMemberFieldDirectly('${member.id}', 'phone', this.value)">
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Enrollment Date</span>
          <div style="position: relative; width: 100%;">
            <input type="date" class="inline-edit-input" style="padding-right: 32px;" value="${member.joinDate}" onchange="updateMemberFieldDirectly('${member.id}', 'joinDate', this.value)" onclick="if(this.showPicker) this.showPicker()">
            <span style="position: absolute; right: 10px; top: 56%; transform: translateY(-50%); pointer-events: none; color: var(--text-muted); display: flex; align-items: center;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </span>
          </div>
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Membership Validity</span>
          <div style="position: relative; width: 100%;">
            <input type="date" class="inline-edit-input" style="color: var(--color-accent); font-weight: 600; padding-right: 32px;" value="${member.expiryDate || ''}" onchange="updateMemberValidityDirectly('${member.id}', this.value)" onclick="if(this.showPicker) this.showPicker()">
            <span style="position: absolute; right: 10px; top: 56%; transform: translateY(-50%); pointer-events: none; color: var(--color-accent); display: flex; align-items: center;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
            </span>
          </div>
        </div>
        <div class="profile-info-block">
          <span class="profile-info-label">Profile Status</span>
          <select class="inline-edit-input" onchange="updateMemberFieldDirectly('${member.id}', 'status', this.value)">
            <option value="active" ${member.status === 'active' ? 'selected' : ''}>Active</option>
            <option value="overdue" ${member.status === 'overdue' ? 'selected' : ''}>Overdue</option>
            <option value="inactive" ${member.status === 'inactive' ? 'selected' : ''}>Inactive</option>
          </select>
        </div>
      </div>

      <div class="profile-actions flex-row gap-xs mt-sm">
        <button class="btn btn-primary btn-sm" onclick="openEditMemberModal('${member.id}')">
          Edit Member Info
        </button>
        <button class="btn btn-outline btn-sm" onclick="showIdCard('${member.id}')">
          Issue ID Pass
        </button>
        <button class="btn btn-secondary btn-sm" onclick="navigateToMessageTab('${member.id}')">
          Message Member
        </button>
        <button class="btn btn-outline btn-sm btn-danger-action" onclick="deleteMember('${member.id}')">
          Delete Member
        </button>
      </div>

      <div class="profile-history-box mt-md">
        <h4 class="profile-history-title">Payment History</h4>
        <div class="scrollable max-height-300" style="border: 1px solid var(--border-color); border-radius: var(--border-radius-sm);">
          <table class="data-table">
            <thead>
              <tr>
                <th>Txn ID</th>
                <th>Date</th>
                <th>Paid</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${txnRows}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// Update membership validity date directly from the directory view
function updateMemberValidityDirectly(memberId, newDateVal) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  const oldExpiry = member.expiryDate;
  member.expiryDate = newDateVal;

  // Auto-adjust status based on the new validity date relative to today
  const todayStr = new Date().toISOString().split('T')[0];
  if (member.expiryDate && member.expiryDate < todayStr) {
    if (member.status === "active") {
      member.status = "overdue";
      logActivity(`Membership validity manually modified for ${member.name} to ${newDateVal}. Status set to OVERDUE.`, "orange");
    }
  } else {
    if (member.status === "overdue") {
      member.status = "active";
      logActivity(`Membership validity manually modified for ${member.name} to ${newDateVal}. Status set to ACTIVE.`, "green");
    }
  }

  saveStateToDB("members");
  showToast(`Validity date updated to ${newDateVal}!`);

  // Refresh UI
  renderMembers();
  const searchInput = document.getElementById("dir-search-input");
  renderDirectory(searchInput ? searchInput.value : "");
  // Keep the current directory selection active
  selectDirectoryMember(memberId);
  updateDashboardMetrics();
}

// Update membership field directly from the directory view
function updateMemberFieldDirectly(memberId, field, value) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  const oldValue = member[field];
  member[field] = value;

  saveStateToDB("members");
  logActivity(`Field '${field}' for ${member.name} updated from '${oldValue}' to '${value}' directly in Directory.`, "blue");
  showToast(`Updated ${field} successfully!`);

  // Refresh UI
  renderMembers();
  const searchInput = document.getElementById("dir-search-input");
  renderDirectory(searchInput ? searchInput.value : "");
  selectDirectoryMember(memberId);
  updateDashboardMetrics();
}

// Update membership plan directly from the directory view
function updateMemberPlanDirectly(memberId, selectElement) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  const newPlan = selectElement.value;
  const newPrice = selectElement.options[selectElement.selectedIndex].getAttribute("data-price");

  const oldPlan = member.plan;
  member.plan = newPlan;
  member.price = Number(newPrice);

  saveStateToDB("members");
  logActivity(`Subscription plan for ${member.name} updated from '${oldPlan}' to '${newPlan}' directly in Directory.`, "blue");
  showToast(`Updated subscription plan to ${newPlan}!`);

  // Refresh UI
  renderMembers();
  const searchInput = document.getElementById("dir-search-input");
  renderDirectory(searchInput ? searchInput.value : "");
  selectDirectoryMember(memberId);
  updateDashboardMetrics();
}

// Global Nav to Messaging
function navigateToMessageTab(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;
  switchTab("messaging");
  const select = document.getElementById("msg-recipient");
  select.value = member.id;
}

// Redirects profile view button to Directory Tab
function viewMemberProfile(memberId) {
  switchTab("directory");
  selectDirectoryMember(memberId);
}

// Render Messaging Member Dropdown selection list
function renderMessagingSelectors() {
  // 1. Render message recipient selector with Bulk option
  const msgRecipient = document.getElementById("msg-recipient");
  if (msgRecipient) {
    const expiredCount = state.members.filter(m => m.status === 'overdue' || m.status === 'inactive').length;
    let html = `<option value="" disabled selected>Choose Recipient</option>`;
    html += `<option value="expired_group" style="color: var(--color-danger); font-weight: 600;">⚠️ All Expired Members (${expiredCount} members)</option>`;
    html += state.members.map(m => `<option value="${m.id}">${m.name} (${m.id}) - ${m.status.toUpperCase()}</option>`).join('');
    msgRecipient.innerHTML = html;
  }

  // 2. Render payment member select
  const payMemberSelect = document.getElementById("pay-member-select");
  if (payMemberSelect) {
    let html = `<option value="" disabled selected>Choose Gym Member</option>`;
    html += state.members.map(m => `<option value="${m.id}">${m.name} (${m.id})</option>`).join('');
    payMemberSelect.innerHTML = html;
  }
}

// Programmatically switch recipient selection to the expired group
function selectExpiredGroup() {
  const select = document.getElementById("msg-recipient");
  if (select) {
    select.value = "expired_group";
    // Trigger chip click if active to update templates
    const activeChip = document.querySelector(".template-chips .chip.active");
    if (activeChip) {
      activeChip.click();
    }
  }
}

// Render Outbox Message History Logs
function renderOutboxLogs() {
  const container = document.getElementById("notification-outbox");
  if (!container) return;

  if (state.notifications.length === 0) {
    container.innerHTML = `<p class="text-secondary text-sm text-center">No messages sent yet.</p>`;
    return;
  }

  // Sort most recent first
  const sorted = [...state.notifications].reverse();

  container.innerHTML = sorted.map(log => `
    <div class="outbox-item">
      <div class="outbox-meta">
        <span class="outbox-recipient">${log.recipient} (${log.recipientId})</span>
        <span>${log.date}</span>
      </div>
      <p class="outbox-body">${log.body}</p>
      <div class="flex-row gap-xs mt-xs">
        ${log.channels.map(chan => `<span class="badge badge-outline" style="font-size: 0.6rem; padding: 2px 6px;">${chan}</span>`).join('')}
      </div>
    </div>
  `).join('');
}

// ==================== EVENT HANDLERS & NAVIGATION ====================

// Tab switching core logic
function switchTab(tabId) {
  // Hide all sections
  document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.remove("active"));
  // Remove active from nav buttons
  document.querySelectorAll(".nav-item").forEach(nav => nav.classList.remove("active"));

  // Show target section
  const targetPanel = document.getElementById(`tab-${tabId}`);
  if (targetPanel) targetPanel.classList.add("active");

  // Set active nav button
  const targetNav = document.querySelector(`.nav-item[data-tab="${tabId}"]`);
  if (targetNav) targetNav.classList.add("active");

  // Update header text based on active tab
  const title = document.getElementById("page-title");
  const subtitle = document.getElementById("page-subtitle");

  if (tabId === "dashboard") {
    title.innerText = "Dashboard Overview";
    subtitle.innerText = "Gym analytics metrics and recent logs";
  } else if (tabId === "members") {
    title.innerText = "Members Management";
    subtitle.innerText = "Add, edit, filter, and view active accounts";
  } else if (tabId === "payments") {
    title.innerText = "Payments & Accounts";
    subtitle.innerText = "Log fees collections and outstanding bills tracker";
  } else if (tabId === "directory") {
    title.innerText = "Members Search & Directory";
    subtitle.innerText = "Detailed file registry and check-in logs audit";
    renderDirectory();
  } else if (tabId === "messaging") {
    title.innerText = "Member Notification System";
    subtitle.innerText = "Dispatch WhatsApp and email alerts";
    renderMessagingSelectors();
  } else if (tabId === "reports") {
    title.innerText = "Reports & Analytics Dumps";
    subtitle.innerText = "Download financial logs and gym spreadsheets";
  }

  if (tabId === "members") renderMembers();
  if (tabId === "payments") renderTransactions();
  if (tabId === "messaging") renderOutboxLogs();
}

// Navigate to members tab with pre-applied status filters
function navigateToFilteredMembers(statusFilter) {
  switchTab("members");

  const memberSearch = document.getElementById("member-search-bar");
  const memberFilter = document.getElementById("member-status-filter");

  if (memberFilter) {
    memberFilter.value = statusFilter;
  }
  if (memberSearch) {
    memberSearch.value = "";
  }

  // Calculate and render filtered members list
  const filtered = state.members.filter(m => {
    return statusFilter === "all" || m.status === statusFilter;
  });
  renderMembers(filtered);
}

// Global search mechanism
function setupGlobalSearch() {
  const searchInput = document.getElementById("global-search-input");
  const dropdown = document.getElementById("global-search-dropdown");

  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (!query) {
      dropdown.classList.add("hidden");
      return;
    }

    const filtered = state.members.filter(m =>
      m.name.toLowerCase().includes(query) ||
      m.id.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      dropdown.innerHTML = `<div class="p-sm text-secondary text-sm">No matches found</div>`;
    } else {
      dropdown.innerHTML = filtered.map(m => `
        <div class="search-dropdown-item" onclick="handleGlobalSearchClick('${m.id}')">
          <div class="flex-col">
            <span class="font-medium text-sm">${m.name}</span>
            <span class="text-xs text-secondary">${m.id} - ${m.plan}</span>
          </div>
        </div>
      `).join('');
    }
    dropdown.classList.remove("hidden");
  });

  // Close dropdown on click outside
  document.addEventListener("click", (e) => {
    if (!searchInput.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.add("hidden");
    }
  });
}

function handleGlobalSearchClick(memberId) {
  document.getElementById("global-search-input").value = "";
  document.getElementById("global-search-dropdown").classList.add("hidden");
  viewMemberProfile(memberId);
}

// ==================== MEMBER CRUD MODAL LOGIC ====================

let selectedPhotoDataURL = "";

// Image Upload handler
function setupAvatarUpload() {
  const fileInput = document.getElementById("member-photo");
  const previewImg = document.getElementById("avatar-image-preview");
  const placeholder = document.getElementById("avatar-upload-placeholder");

  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast("Profile image must be under 2MB.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      selectedPhotoDataURL = event.target.result;
      previewImg.src = selectedPhotoDataURL;
      previewImg.classList.remove("hidden");
      placeholder.classList.add("hidden");
    };
    reader.readAsDataURL(file);
  });
}

// ==================== CAMERA CAPTURE LOGIC ====================

let cameraStream = null;
let capturedPhotoDataURL = "";
let currentFacingMode = "user"; // "user" = front, "environment" = back

async function openCameraModal() {
  const modal = document.getElementById("camera-modal");
  const video = document.getElementById("camera-video");
  const preview = document.getElementById("camera-preview");
  const errorEl = document.getElementById("camera-error");
  const statusEl = document.getElementById("camera-status");
  const viewfinder = document.getElementById("viewfinder-overlay");
  const controls = document.getElementById("camera-controls");
  const reviewControls = document.getElementById("camera-review-controls");
  const countdown = document.getElementById("camera-countdown");

  // Reset state
  preview.classList.add("hidden");
  errorEl.classList.add("hidden");
  statusEl.classList.remove("hidden");
  viewfinder.style.display = "flex";
  controls.classList.remove("hidden");
  reviewControls.classList.add("hidden");
  countdown.classList.add("hidden");
  capturedPhotoDataURL = "";

  modal.classList.remove("hidden");

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: currentFacingMode,
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: false
    });

    cameraStream = stream;
    video.srcObject = stream;
    video.classList.remove("hidden");
    statusEl.querySelector("span").textContent = "Camera ready";
    statusEl.querySelector(".camera-status-dot").style.backgroundColor = "var(--color-success)";
  } catch (err) {
    console.error("Camera error:", err);
    video.classList.add("hidden");
    statusEl.classList.add("hidden");
    viewfinder.style.display = "none";
    errorEl.classList.remove("hidden");
    controls.classList.add("hidden");
  }
}

function closeCameraModal() {
  const modal = document.getElementById("camera-modal");
  const video = document.getElementById("camera-video");

  // Stop all camera tracks
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
  video.srcObject = null;
  modal.classList.add("hidden");
}

async function switchCamera() {
  currentFacingMode = currentFacingMode === "user" ? "environment" : "user";

  // Stop current stream
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  const video = document.getElementById("camera-video");
  const statusEl = document.getElementById("camera-status");

  statusEl.querySelector("span").textContent = "Switching camera...";

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: currentFacingMode,
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: false
    });

    cameraStream = stream;
    video.srcObject = stream;
    statusEl.querySelector("span").textContent = currentFacingMode === "user" ? "Front camera" : "Rear camera";
  } catch (err) {
    console.error("Switch camera error:", err);
    statusEl.querySelector("span").textContent = "Camera switch failed";
    statusEl.querySelector(".camera-status-dot").style.backgroundColor = "var(--color-danger)";
  }
}

function capturePhoto() {
  const video = document.getElementById("camera-video");
  const canvas = document.getElementById("camera-canvas");
  const preview = document.getElementById("camera-preview");
  const flash = document.getElementById("camera-flash");
  const viewfinder = document.getElementById("viewfinder-overlay");
  const controls = document.getElementById("camera-controls");
  const reviewControls = document.getElementById("camera-review-controls");
  const statusEl = document.getElementById("camera-status");

  // Set canvas to video dimensions
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext("2d");

  // Mirror the capture to match the mirrored video display
  if (currentFacingMode === "user") {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  // Reset transform
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Trigger flash effect
  flash.classList.add("active");
  setTimeout(() => flash.classList.remove("active"), 400);

  // Convert canvas to data URL
  capturedPhotoDataURL = canvas.toDataURL("image/jpeg", 0.85);

  // Show preview
  preview.src = capturedPhotoDataURL;
  preview.classList.remove("hidden");

  // Hide viewfinder, switch controls
  viewfinder.style.display = "none";
  controls.classList.add("hidden");
  reviewControls.classList.remove("hidden");

  statusEl.querySelector("span").textContent = "Photo captured — review below";
  statusEl.querySelector(".camera-status-dot").style.backgroundColor = "var(--color-accent)";
}

function captureWithTimer() {
  const countdownEl = document.getElementById("camera-countdown");
  const numberEl = document.getElementById("countdown-number");
  const controls = document.getElementById("camera-controls");

  // Disable controls during countdown
  controls.querySelectorAll("button").forEach(btn => btn.disabled = true);

  countdownEl.classList.remove("hidden");
  let count = 3;
  numberEl.textContent = count;

  const interval = setInterval(() => {
    count--;
    if (count > 0) {
      numberEl.textContent = count;
    } else {
      clearInterval(interval);
      countdownEl.classList.add("hidden");
      controls.querySelectorAll("button").forEach(btn => btn.disabled = false);
      capturePhoto();
    }
  }, 1000);
}

function retakePhoto() {
  const preview = document.getElementById("camera-preview");
  const viewfinder = document.getElementById("viewfinder-overlay");
  const controls = document.getElementById("camera-controls");
  const reviewControls = document.getElementById("camera-review-controls");
  const statusEl = document.getElementById("camera-status");

  capturedPhotoDataURL = "";
  preview.src = "";
  preview.classList.add("hidden");

  viewfinder.style.display = "flex";
  controls.classList.remove("hidden");
  reviewControls.classList.add("hidden");

  statusEl.querySelector("span").textContent = "Camera ready";
  statusEl.querySelector(".camera-status-dot").style.backgroundColor = "var(--color-success)";
}

function usePhoto() {
  if (!capturedPhotoDataURL) return;

  // Apply captured photo to the member form's avatar preview
  selectedPhotoDataURL = capturedPhotoDataURL;

  const previewImg = document.getElementById("avatar-image-preview");
  const placeholder = document.getElementById("avatar-upload-placeholder");

  previewImg.src = selectedPhotoDataURL;
  previewImg.classList.remove("hidden");
  placeholder.classList.add("hidden");

  closeCameraModal();
  showToast("Photo captured and applied successfully!");
}

function clearAvatarUpload() {
  selectedPhotoDataURL = "";
  document.getElementById("avatar-image-preview").src = "";
  document.getElementById("avatar-image-preview").classList.add("hidden");
  document.getElementById("avatar-upload-placeholder").classList.remove("hidden");
  document.getElementById("member-photo").value = "";
}

// Delete member record permanently
function deleteMember(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  if (confirm(`Are you sure you want to delete ${member.name} (${member.id})? This will permanently remove their records.`)) {
    state.members = state.members.filter(m => m.id !== memberId);
    saveStateToDB("members");

    logActivity(`Member deleted: ${member.name} (${member.id}).`, "orange");
    showToast(`Member ${member.name} deleted successfully!`);

    // If currently viewing this member in the directory, reset the profile details
    const dirEmpty = document.getElementById("dir-profile-empty");
    const dirDetails = document.getElementById("dir-profile-details");
    if (dirEmpty && dirDetails && !dirDetails.classList.contains("hidden")) {
      const activeItem = document.getElementById(`dir-item-${memberId}`);
      if (activeItem && activeItem.classList.contains("selected")) {
        dirEmpty.classList.remove("hidden");
        dirDetails.classList.add("hidden");
        dirDetails.innerHTML = "";
      }
    }

    // Refresh UI
    renderMembers();
    renderDirectory();
    renderMessagingSelectors();
    updateDashboardMetrics();
  }
}

// Open modal for registration
function openAddMemberModal() {
  clearAvatarUpload();
  document.getElementById("member-form").reset();
  document.getElementById("edit-member-id").value = "";
  document.getElementById("member-modal-title").innerText = "Add Gym Member";
  document.getElementById("member-join-date").value = new Date().toISOString().split('T')[0];
  document.getElementById("member-modal").classList.remove("hidden");
}

// Open modal for modification
function openEditMemberModal(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  clearAvatarUpload();
  document.getElementById("edit-member-id").value = member.id;
  document.getElementById("member-modal-title").innerText = "Edit Member Info";

  document.getElementById("member-name").value = member.name;
  document.getElementById("member-email").value = member.email;
  document.getElementById("member-phone").value = member.phone;
  document.getElementById("member-status").value = member.status;
  document.getElementById("member-plan").value = member.plan;
  document.getElementById("member-join-date").value = member.joinDate;

  if (member.photo) {
    selectedPhotoDataURL = member.photo;
    const previewImg = document.getElementById("avatar-image-preview");
    previewImg.src = member.photo;
    previewImg.classList.remove("hidden");
    document.getElementById("avatar-upload-placeholder").classList.add("hidden");
  }

  document.getElementById("member-modal").classList.remove("hidden");
}

function closeMemberModal() {
  document.getElementById("member-modal").classList.add("hidden");
}

// Submit registration/edit form
function handleMemberFormSubmit(e) {
  e.preventDefault();

  const editId = document.getElementById("edit-member-id").value;
  const name = document.getElementById("member-name").value.trim();
  const email = document.getElementById("member-email").value.trim();
  const phone = document.getElementById("member-phone").value.trim();
  const status = document.getElementById("member-status").value;
  const planSelect = document.getElementById("member-plan");
  const plan = planSelect.value;
  const price = planSelect.options[planSelect.selectedIndex].getAttribute("data-price");
  const joinDate = document.getElementById("member-join-date").value;

  if (editId) {
    // Edit existing member
    const memberIndex = state.members.findIndex(m => m.id === editId);
    if (memberIndex !== -1) {
      const oldPlan = state.members[memberIndex].plan;
      const oldJoinDate = state.members[memberIndex].joinDate;

      state.members[memberIndex] = {
        ...state.members[memberIndex],
        name, email, phone, status, plan, price, joinDate,
        photo: selectedPhotoDataURL || state.members[memberIndex].photo
      };

      // Recalculate expiry if plan or joinDate has changed
      if (oldPlan !== plan || oldJoinDate !== joinDate || !state.members[memberIndex].expiryDate) {
        const months = getPlanMonths(plan);
        state.members[memberIndex].expiryDate = addMonths(joinDate, months);
      }

      logActivity(`Member profile updated for ${name} (${editId}).`, "blue");
      showToast("Member profile updated successfully!");
    }
  } else {
    // Generate new ID
    const nextIdNum = state.members.reduce((max, m) => {
      const num = parseInt(m.id.split("-")[1]);
      return num > max ? num : max;
    }, 1000) + 1;

    const newId = `FIT-${nextIdNum}`;

    const months = getPlanMonths(plan);
    const expiryDate = addMonths(joinDate, months);

    const newMember = {
      id: newId,
      name, email, phone, status, plan, price, joinDate,
      expiryDate,
      photo: selectedPhotoDataURL
    };

    state.members.push(newMember);
    logActivity(`New member registered: ${name} (${newId}).`, "green");
    showToast(`Member ${name} registered successfully!`);

    // Automatically record an initial transaction if registered as active
    if (status === "active") {
      const txnId = `TXN-${state.transactions.reduce((max, t) => {
        const num = parseInt(t.id.split("-")[1]);
        return num > max ? num : max;
      }, 5000) + 1}`;

      state.transactions.push({
        id: txnId,
        memberId: newId,
        memberName: name,
        date: joinDate,
        plan: plan,
        amount: price,
        method: "Cash",
        status: "Paid"
      });
      logActivity(`Logged initial fee collections of ₹${price} for ${newId}.`, "volt");
      saveStateToDB("transactions");

      // Automatically send welcome/renewal confirmation via WhatsApp
      const nextMsgNum = state.notifications.reduce((max, n) => {
        const num = parseInt(n.id.split("-")[1]);
        return num > max ? num : max;
      }, 7000) + 1;

      const formattedExpiry = new Date(expiryDate).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
      const welcomeMessage = `Hi ${name}, thank you for joining FITSTACK! Your membership is active and valid until ${formattedExpiry}.`;

      state.notifications.push({
        id: `MSG-${nextMsgNum}`,
        recipient: name,
        recipientId: newId,
        date: new Date().toISOString().replace('T', ' ').substring(0, 16),
        body: welcomeMessage,
        channels: ["WhatsApp"]
      });

      saveStateToDB("notifications");
      renderOutboxLogs();
    }
  }

  saveStateToDB("members");
  closeMemberModal();
  updateDashboardMetrics();

  // Refresh views
  renderMembers();
  renderDirectory();
  renderMessagingSelectors();
}

// ==================== PAYMENT LOGIC ====================

function openRecordPaymentModal() {
  document.getElementById("payment-form").reset();
  document.getElementById("pay-date").value = new Date().toISOString().split('T')[0];
  renderMessagingSelectors(); // ensure dropdown updated
  document.getElementById("payment-modal").classList.remove("hidden");
}

function closePaymentModal() {
  document.getElementById("payment-modal").classList.add("hidden");
}

// Setup automated input pricing based on member plan selection
function handlePaymentMemberChange(e) {
  const memberId = e.target.value;
  const member = state.members.find(m => m.id === memberId);
  if (member) {
    document.getElementById("pay-amount").value = member.price;
  }
}

// Log new payments
function handlePaymentFormSubmit(e) {
  e.preventDefault();

  const memberId = document.getElementById("pay-member-select").value;
  const amount = Number(document.getElementById("pay-amount").value);
  const method = document.getElementById("pay-method").value;
  const date = document.getElementById("pay-date").value;

  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  const nextTxnNum = state.transactions.reduce((max, t) => {
    const num = parseInt(t.id.split("-")[1]);
    return num > max ? num : max;
  }, 5000) + 1;

  const txnId = `TXN-${nextTxnNum}`;

  state.transactions.push({
    id: txnId,
    memberId: member.id,
    memberName: member.name,
    date: date,
    plan: member.plan,
    amount: amount,
    method: method,
    status: "Paid"
  });

  // Calculate months to add based on payment amount and plan
  const monthsToAdd = getMonthsFromPayment(amount, member.plan);

  // Extend validity date
  let baseDate = date; // fallback to payment date
  if (member.expiryDate) {
    const currentExpiry = new Date(member.expiryDate);
    const paymentDate = new Date(date);
    // If the membership is still valid, extend from current expiry
    if (currentExpiry > paymentDate) {
      baseDate = member.expiryDate;
    }
  }

  const oldExpiry = member.expiryDate;
  member.expiryDate = addMonths(baseDate, monthsToAdd);
  member.status = "active";

  saveStateToDB("members");
  renderMembers();

  saveStateToDB("transactions");
  logActivity(`Fee payment of ₹${amount} collected from ${member.name} (${txnId}). Extended validity from ${oldExpiry || 'N/A'} to ${member.expiryDate}.`, "volt");
  showToast(`Logged transaction of ₹${amount} successfully!`);

  // Automatically send renewal confirmation via WhatsApp
  const nextMsgNum = state.notifications.reduce((max, n) => {
    const num = parseInt(n.id.split("-")[1]);
    return num > max ? num : max;
  }, 7000) + 1;

  const formattedExpiry = new Date(member.expiryDate).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  const paymentMessage = `Hi ${member.name}, thank you for your payment of ₹${amount}. Your FITSTACK membership is active and renewed until ${formattedExpiry}.`;

  state.notifications.push({
    id: `MSG-${nextMsgNum}`,
    recipient: member.name,
    recipientId: member.id,
    date: new Date().toISOString().replace('T', ' ').substring(0, 16),
    body: paymentMessage,
    channels: ["WhatsApp"]
  });

  saveStateToDB("notifications");
  renderOutboxLogs();

  closePaymentModal();
  updateDashboardMetrics();
  renderTransactions();
}

// ==================== MESSAGING ALERTS LOGIC ====================

// Template autofill event
function handleTemplateChipClick(e) {
  if (e.target.tagName !== "BUTTON") return;

  document.querySelectorAll(".template-chips .chip").forEach(c => c.classList.remove("active"));
  e.target.classList.add("active");

  const template = e.target.getAttribute("data-template");
  const recipientId = document.getElementById("msg-recipient").value;
  const member = state.members.find(m => m.id === recipientId);

  const msgBody = document.getElementById("msg-body");

  if (template === "custom") {
    msgBody.value = "";
  } else if (template === "welcome") {
    const name = member ? member.name : "[Member Name]";
    msgBody.value = `Hi ${name}, Welcome to FITSTACK! We're thrilled to have you join our fitness community. Let us know if you need anything.`;
  } else if (template === "due") {
    const name = member ? member.name : "[Member Name]";
    const price = member ? member.price : "500";
    msgBody.value = `Hi ${name}, this is a friendly reminder from FITSTACK. Your membership fee of ₹${price} is currently due. Please make a payment soon.`;
  } else if (template === "renewal") {
    const name = member ? member.name : "[Member Name]";
    let expiryStr = "[Expiry Date]";
    if (member && member.expiryDate) {
      expiryStr = new Date(member.expiryDate).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
    } else if (member) {
      const nextDate = new Date();
      nextDate.setMonth(nextDate.getMonth() + 1);
      expiryStr = nextDate.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
    }
    msgBody.value = `Hi ${name}, your FITSTACK subscription is due for renewal on ${expiryStr}. Opt in today to keep your premium benefits.`;
  }
}

// Helper to customize messages with member placeholder values
function customizeMessage(body, member) {
  let msg = body;
  msg = msg.replace(/\[Member Name\]/gi, member.name);
  msg = msg.replace(/\[Plan Price\]/gi, `₹${member.price}`);
  if (member.expiryDate) {
    const formattedExpiry = new Date(member.expiryDate).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
    msg = msg.replace(/\[Expiry Date\]/gi, formattedExpiry);
  } else {
    msg = msg.replace(/\[Expiry Date\]/gi, "N/A");
  }
  return msg;
}

// Dispatches simulated alerts with animated sending loops (handles both single and bulk)
function handleMessagingFormSubmit(e) {
  e.preventDefault();

  const recipientId = document.getElementById("msg-recipient").value;
  const body = document.getElementById("msg-body").value.trim();

  const channels = [];
  if (document.getElementById("channel-whatsapp").checked) channels.push("WhatsApp");
  if (document.getElementById("channel-email").checked) channels.push("Email");

  if (!recipientId) {
    showToast("Please select a recipient.", "error");
    return;
  }

  if (channels.length === 0) {
    showToast("Please choose at least one notification channel.", "error");
    return;
  }

  const sendBtn = document.getElementById("send-msg-btn");
  const progressWrapper = document.getElementById("msg-progress-wrapper");
  const progressFill = document.getElementById("msg-progress-fill");

  const isBulk = recipientId === "expired_group";
  let targetMembers = [];

  if (isBulk) {
    targetMembers = state.members.filter(m => m.status === 'overdue' || m.status === 'inactive');
    if (targetMembers.length === 0) {
      showToast("No expired members found to notify.", "error");
      return;
    }
  } else {
    const member = state.members.find(m => m.id === recipientId);
    if (!member) {
      showToast("Selected member could not be found.", "error");
      return;
    }
    targetMembers = [member];
  }

  // Disable button and start progress animation
  sendBtn.disabled = true;
  progressWrapper.classList.remove("hidden");
  progressFill.style.width = "0%";

  let progress = 0;
  const duration = isBulk ? 200 : 100;
  const increment = isBulk ? 2 : 5;

  const interval = setInterval(() => {
    progress += increment;
    progressFill.style.width = `${Math.min(progress, 100)}%`;

    if (progress >= 100) {
      clearInterval(interval);

      let baseMsgNum = state.notifications.reduce((max, n) => {
        const num = parseInt(n.id.split("-")[1]);
        return num > max ? num : max;
      }, 7000) + 1;

      targetMembers.forEach((member, index) => {
        const personalizedBody = customizeMessage(body, member);
        const newMsg = {
          id: `MSG-${baseMsgNum + index}`,
          recipient: member.name,
          recipientId: member.id,
          date: new Date().toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
          body: personalizedBody,
          channels: channels
        };
        state.notifications.push(newMsg);
      });

      saveStateToDB("notifications");

      if (isBulk) {
        logActivity(`Bulk broadcasted alert messages to ${targetMembers.length} expired members via ${channels.join('/')}.`, "orange");
        showToast(`Bulk message sent to ${targetMembers.length} expired members!`);
      } else {
        const member = targetMembers[0];
        logActivity(`Broadcasted alert message to ${member.name} via ${channels.join('/')}.`, "orange");
        showToast(`Notification sent to ${member.name}!`);
      }

      // Reset Form UI
      sendBtn.disabled = false;
      progressWrapper.classList.add("hidden");
      document.getElementById("messaging-form").reset();
      document.querySelectorAll(".template-chips .chip").forEach(c => c.classList.remove("active"));
      document.querySelector('[data-template="custom"]').classList.add("active");

      renderOutboxLogs();
    }
  }, 50);
}

// ==================== DIGITAL PASS CARD LOGIC ====================

function showIdCard(memberId) {
  const member = state.members.find(m => m.id === memberId);
  if (!member) return;

  const initials = member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const avatarEl = document.getElementById("id-avatar");
  if (member.photo) {
    avatarEl.innerHTML = `<img src="${member.photo}" alt="${member.name}">`;
  } else {
    avatarEl.innerHTML = initials;
  }

  document.getElementById("id-name").innerText = member.name;
  document.getElementById("id-plan").innerText = member.plan;
  document.getElementById("id-code").innerText = member.id;

  // Show membership expiry date
  const expiryStr = member.expiryDate
    ? new Date(member.expiryDate).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
    : 'N/A';
  document.getElementById("id-expiry").innerText = expiryStr;

  const statusBadge = document.getElementById("id-status-badge");
  statusBadge.innerText = member.status.toUpperCase();
  statusBadge.className = `id-badge-status badge-${member.status}`;

  document.getElementById("id-card-modal").classList.remove("hidden");
}

function closeIdCardModal() {
  document.getElementById("id-card-modal").classList.add("hidden");
}

// ==================== DATA EXPORT SPREADSHEETS ====================

function convertArrayToCSV(arr) {
  if (arr.length === 0) return "";
  const headers = Object.keys(arr[0]).join(",");
  const rows = arr.map(obj =>
    Object.values(obj).map(val => {
      // Escape strings containing commas
      const strVal = String(val).replace(/"/g, '""');
      return strVal.includes(',') ? `"${strVal}"` : strVal;
    }).join(",")
  );
  return [headers, ...rows].join("\n");
}

function triggerCSVDownload(filename, csvData) {
  const blob = new Blob([csvData], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function exportMembersToCSV() {
  const csv = convertArrayToCSV(state.members.map(m => ({
    MemberID: m.id,
    Name: m.name,
    Email: m.email,
    Phone: m.phone,
    Status: m.status,
    Plan: m.plan,
    PlanPrice: m.price,
    EnrollmentDate: m.joinDate
  })));
  triggerCSVDownload("fitstack_members_export.csv", csv);
  logActivity("Exported members registry to CSV spreadsheet.", "blue");
  showToast("CSV members roster generated!");
}

function exportTransactionsToCSV() {
  const csv = convertArrayToCSV(state.transactions);
  triggerCSVDownload("fitstack_financials_export.csv", csv);
  logActivity("Exported ledger transactions history to CSV spreadsheet.", "volt");
  showToast("CSV financials registry generated!");
}

// ==================== SECURITY / ADMIN AUTH LOGIN FLOW ====================

function handleLoginSubmit(e) {
  e.preventDefault();
  const usernameField = document.getElementById("username").value.trim();
  const passwordField = document.getElementById("password").value;
  const errorEl = document.getElementById("login-error-msg");

  if (usernameField === "admin" && passwordField === "password") {
    state.session = "active_admin_session";
    localStorage.setItem("fitstack_session", state.session);

    // Smooth transition
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("app-root").classList.remove("hidden");
    errorEl.style.display = "none";

    logActivity("Admin successfully logged into the terminal console.", "green");
    showToast("Welcome back, Admin!");
    updateDashboardMetrics();
    renderActivitiesList();
  } else {
    errorEl.style.display = "block";
    logActivity("Unsuccessful unauthorized admin login attempt.", "orange");
  }
}

function handleLogout() {
  state.session = null;
  localStorage.removeItem("fitstack_session");
  document.getElementById("app-root").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("login-form").reset();
  showToast("Logged out of the console securely.", "info");
}

// ==================== APP INITIALIZATION ====================

document.addEventListener("DOMContentLoaded", () => {
  // Init database caching
  initDatabase();

  // Route screen based on session cache
  if (state.session) {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("app-root").classList.remove("hidden");
  } else {
    document.getElementById("login-screen").classList.remove("hidden");
    document.getElementById("app-root").classList.add("hidden");
  }

  // Set date badge
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById("header-date").innerText = new Date().toLocaleDateString('en-US', options);

  // Setup Sidebar Click listeners
  document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
      const tab = button.getAttribute("data-tab");
      switchTab(tab);
    });
  });

  // Attach search bars
  setupGlobalSearch();
  const dirSearch = document.getElementById("dir-search-input");
  if (dirSearch) {
    dirSearch.addEventListener("input", (e) => renderDirectory(e.target.value));
  }

  const memberSearch = document.getElementById("member-search-bar");
  const memberFilter = document.getElementById("member-status-filter");
  const triggerFilters = () => {
    const q = memberSearch.value.toLowerCase().trim();
    const status = memberFilter.value;

    const filtered = state.members.filter(m => {
      const matchesSearch = m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q);
      const matchesStatus = status === "all" || m.status === status;
      return matchesSearch && matchesStatus;
    });
    renderMembers(filtered);
  };

  if (memberSearch && memberFilter) {
    memberSearch.addEventListener("input", triggerFilters);
    memberFilter.addEventListener("change", triggerFilters);
  }

  // Modals Open/Close triggers
  document.getElementById("dash-add-member-btn").addEventListener("click", openAddMemberModal);
  document.getElementById("dash-record-payment-btn").addEventListener("click", openRecordPaymentModal);
  document.getElementById("dash-send-reminder-btn").addEventListener("click", () => switchTab("messaging"));

  document.getElementById("open-add-member-modal").addEventListener("click", openAddMemberModal);
  document.getElementById("close-member-modal").addEventListener("click", closeMemberModal);
  document.getElementById("cancel-member-modal").addEventListener("click", closeMemberModal);

  document.getElementById("open-record-payment-modal").addEventListener("click", openRecordPaymentModal);
  document.getElementById("close-payment-modal").addEventListener("click", closePaymentModal);
  document.getElementById("cancel-payment-modal").addEventListener("click", closePaymentModal);

  document.getElementById("close-id-card-modal").addEventListener("click", closeIdCardModal);

  // Forms submit logic
  document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);
  document.getElementById("logout-btn").addEventListener("click", handleLogout);

  document.getElementById("member-form").addEventListener("submit", handleMemberFormSubmit);
  document.getElementById("payment-form").addEventListener("submit", handlePaymentFormSubmit);
  document.getElementById("pay-member-select").addEventListener("change", handlePaymentMemberChange);

  document.getElementById("messaging-form").addEventListener("submit", handleMessagingFormSubmit);
  document.getElementById("msg-recipient").addEventListener("change", (e) => {
    // If template selected, recalculate placeholder names
    const activeChip = document.querySelector(".template-chips .chip.active");
    if (activeChip) {
      activeChip.click();
    }
  });

  // Template selector
  document.querySelector(".template-chips").addEventListener("click", handleTemplateChipClick);

  // File uploads
  setupAvatarUpload();

  // Export spreadsheets
  document.getElementById("export-members-csv").addEventListener("click", exportMembersToCSV);
  document.getElementById("export-payments-csv").addEventListener("click", exportTransactionsToCSV);

  // Print actions
  document.getElementById("print-id-card-btn").addEventListener("click", () => window.print());
  document.getElementById("print-summary-btn").addEventListener("click", () => window.print());

  // Load initial statistics
  updateDashboardMetrics();
  renderActivitiesList();
});

// Expose functions to window for HTML inline event handlers (Vite Compatibility)
window.selectExpiredGroup = selectExpiredGroup;
window.openCameraModal = openCameraModal;
window.closeCameraModal = closeCameraModal;
window.switchCamera = switchCamera;
window.capturePhoto = capturePhoto;
window.captureWithTimer = captureWithTimer;
window.retakePhoto = retakePhoto;
window.usePhoto = usePhoto;
window.viewMemberProfile = viewMemberProfile;
window.showIdCard = showIdCard;
window.deleteMember = deleteMember;
window.cancelTransaction = cancelTransaction;
window.deleteTransaction = deleteTransaction;
window.selectDirectoryMember = selectDirectoryMember;
window.updateMemberFieldDirectly = updateMemberFieldDirectly;
window.updateMemberPlanDirectly = updateMemberPlanDirectly;
window.updateMemberValidityDirectly = updateMemberValidityDirectly;
window.navigateToMessageTab = navigateToMessageTab;
window.openEditMemberModal = openEditMemberModal;
window.handleGlobalSearchClick = handleGlobalSearchClick;
window.navigateToFilteredMembers = navigateToFilteredMembers;
window.switchTab = switchTab;


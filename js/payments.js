/* ===============================================================
   payments.js - the Premium payments screen
   =============================================================== */

function paymentsScreen() {
  const rows = db.payments.slice().reverse().map((x) => {
    const policy = findById(db.policies, x.policyId);
    return `
    <tr>
      <td>${x.id}</td><td>${esc(policy ? policyLabel(policy) : "Deleted policy")}</td>
      <td class="num">${peso(x.amount)}</td><td>${esc(x.date)}</td>
      <td><button class="btn bad small" onclick="deletePayment(${x.id})">Delete</button></td>
    </tr>`;
  }).join("");
  return `
    <h2>Premium payments</h2>
    <div class="card">
      <div class="form">
        <div><label for="pay-policy">Policy</label>
          <select id="pay-policy" onchange="suggestPremium()">${activePolicyOptions("")}</select></div>
        <div><label for="pay-amount">Amount (₱)</label><input id="pay-amount" type="number" min="0" step="0.01"></div>
        <div><label for="pay-date">Date</label><input id="pay-date" type="date" value="${todayStr()}"></div>
      </div>
      <div class="actions"><button class="btn" onclick="addPayment()">Record payment</button></div>
    </div>
    <table>
      <tr><th>ID</th><th>Policy</th><th>Amount</th><th>Date</th><th>Actions</th></tr>
      ${rows || `<tr><td colspan="5" class="empty">No payments recorded yet.</td></tr>`}
    </table>`;
}

function suggestPremium() {   // fills in the policy's monthly premium
  const policy = findById(db.policies, Number(val("pay-policy")));
  if (policy) $("pay-amount").value = policy.premium;
}

async function addPayment() {
  const policyId = Number(val("pay-policy"));
  const amount = parseFloat(val("pay-amount"));
  const date = val("pay-date");
  if (!policyId) { alert("Please choose a policy."); return; }
  if (!(amount > 0)) { alert("Amount must be a number above 0."); return; }
  if (!validDate(date)) { alert("Please enter a valid date."); return; }
  if (await api("POST", "/api/payments", { policyId, amount, date })) { await refreshData(); render(); }
}

async function deletePayment(id) {
  if (!confirm("Delete this payment?")) return;
  if (await api("DELETE", "/api/payments/" + id)) { await refreshData(); render(); }
}
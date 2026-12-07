/* ===============================================================
   reports.js - the Reports screen (totals and policy types)
   =============================================================== */

function reportsScreen() {
  const activePolicies = db.policies.filter((p) => p.status === "Active");
  const approved = db.claims.filter((c) => c.status === "Approved");
  const stats = [
    ["Total clients", db.clients.length],
    ["Active policies", activePolicies.length],
    ["Coverage (active policies)", peso(activePolicies.reduce((t, p) => t + p.coverage, 0))],
    ["Premiums collected", peso(sum(db.payments))],
    ["Claims filed", db.claims.length],
    ["Pending claims", db.claims.filter((c) => c.status === "Pending").length],
    ["Approved claims paid out", peso(sum(approved))],
  ];
  const typeRows = POLICY_TYPES.map((t) => {
    const list = db.policies.filter((p) => p.type === t);
    return `<tr><td>${t}</td><td class="num">${list.length}</td><td class="num">${peso(list.reduce((s, p) => s + p.coverage, 0))}</td></tr>`;
  }).join("");
  return `
    <h2>Reports</h2>
    <div class="stats">${stats.map(([label, value]) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`).join("")}</div>
    <table>
      <tr><th>Policy type</th><th>Policies</th><th>Total coverage</th></tr>
      ${typeRows}
    </table>`;
}
/* ===============================================================
   app.js - the menu, switching tabs, and starting the app
   Loaded last, because it uses the functions from the other files.
   =============================================================== */

const TABS = [["clients", "Clients"], ["policies", "Policies"], ["payments", "Payments"], ["claims", "Claims"], ["reports", "Reports"]];

function render() {
  $("menu").innerHTML = TABS.map(([key, name]) =>
    `<button class="${key === currentTab ? "on" : ""}" onclick="showTab('${key}')">${name}</button>`).join("");
  const screens = { clients: clientsScreen, policies: policiesScreen, payments: paymentsScreen, claims: claimsScreen, reports: reportsScreen };
  $("screen").innerHTML = screens[currentTab]();
}

function showTab(key) {
  currentTab = key;
  editingClient = null;
  editingPolicy = null;
  render();
}


/* ---------- start the app ---------- */
refreshData().then(render).catch(() => {
  $("screen").innerHTML = `<h2>Cannot reach the server</h2>
    <p>Start it first with <b>node server.js</b>, then open <b>http://localhost:3000</b>.</p>`;
});
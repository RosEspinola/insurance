/*
  CoverPH - Insurance System (JavaScript version)
  server.js: a small Node.js server that saves everything in SQLite (insurance.db)

  Run:  node server.js     (needs Node.js 22.13 or newer, no npm install)
  Open: http://localhost:3000

  It uses the SAME table design as the Python version, so both
  programs can open the same insurance.db file.
*/

const http = require("http");
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const PORT = process.env.PORT || 3000;   // change with: set PORT=3001
const DB_FILE = path.join(process.cwd(), "insurance.db");
// the page files the browser is allowed to download (the js folder is handled below)
const PAGE_FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
};
const POLICY_TYPES = ["Life", "Health", "Vehicle", "Property"];
const CANCEL_AFTER_DAYS = 60;   // no payment for this many days -> policy is Cancelled automatically

/* ---------------------------------------------------------------
   DATABASE SETUP (same tables as the Python version)
   --------------------------------------------------------------- */
const db = new DatabaseSync(DB_FILE);

db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL, birthdate TEXT, phone TEXT, address TEXT);
  CREATE TABLE IF NOT EXISTS policies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL, type TEXT NOT NULL,
    coverage REAL NOT NULL, premium REAL NOT NULL,
    start_date TEXT, end_date TEXT, status TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    policy_id INTEGER NOT NULL, amount REAL NOT NULL, pay_date TEXT);
  CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    policy_id INTEGER NOT NULL, amount REAL NOT NULL,
    reason TEXT, claim_date TEXT, status TEXT NOT NULL);
`);

/* ---------------------------------------------------------------
   SMALL HELPERS
   --------------------------------------------------------------- */
const peso = (n) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const text = (v) => String(v ?? "").trim();
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s).getTime());

function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function approvedTotal(policyId) {
  return db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM claims WHERE policy_id = ? AND status = 'Approved'")
    .get(policyId).total;
}

function activePolicy(policyId) {
  const policy = db.prepare("SELECT * FROM policies WHERE id = ?").get(policyId);
  if (!policy) throw fail("Policy not found.", 404);
  if (policy.status !== "Active") throw fail("Only Active policies can be used here.");
  return policy;
}

/*
  Automatic policy status (no one types it):
    - a new policy starts as Active
    - Active -> Expired   when its end date has passed
    - Active -> Cancelled when there was no payment for CANCEL_AFTER_DAYS days
      (the days are counted from the last payment, or from the start date if none)
*/
function updateStatuses() {
  const today = new Date().toLocaleDateString("en-CA");   // YYYY-MM-DD, local date
  const limitDate = new Date();
  limitDate.setDate(limitDate.getDate() - CANCEL_AFTER_DAYS);
  const limit = limitDate.toLocaleDateString("en-CA");
  db.prepare("UPDATE policies SET status = 'Expired' WHERE status = 'Active' AND end_date < ?").run(today);
  db.prepare(`UPDATE policies SET status = 'Cancelled' WHERE status = 'Active'
              AND COALESCE((SELECT MAX(pay_date) FROM payments WHERE policy_id = policies.id), start_date) < ?`)
    .run(limit);
}

/* ---------------------------------------------------------------
   API FUNCTIONS (one for each action)
   --------------------------------------------------------------- */
function getData() {
  updateStatuses();
  return {
    clients: db.prepare(`SELECT id, name, COALESCE(birthdate, '') AS birthdate,
                                COALESCE(phone, '') AS phone, COALESCE(address, '') AS address
                         FROM clients ORDER BY id`).all(),
    policies: db.prepare(`SELECT id, client_id AS clientId, type, coverage, premium,
                                 start_date AS "start", end_date AS "end", status
                          FROM policies ORDER BY id`).all(),
    payments: db.prepare("SELECT id, policy_id AS policyId, amount, pay_date AS date FROM payments ORDER BY id").all(),
    claims: db.prepare(`SELECT id, policy_id AS policyId, amount, COALESCE(reason, '') AS reason,
                               claim_date AS date, status
                        FROM claims ORDER BY id`).all(),
  };
}

/* ----- clients ----- */
function readClient(b) {
  const name = text(b.name);
  const birthdate = text(b.birthdate);
  if (!name) throw fail("Please enter the client's full name.");
  if (birthdate && !validDate(birthdate)) throw fail("Birthdate must look like 1998-05-21.");
  return [name, birthdate, text(b.phone), text(b.address)];
}

function addClient(id, b) {
  db.prepare("INSERT INTO clients (name, birthdate, phone, address) VALUES (?,?,?,?)").run(...readClient(b));
  return { ok: true };
}

function updateClient(id, b) {
  const result = db.prepare("UPDATE clients SET name=?, birthdate=?, phone=?, address=? WHERE id=?")
    .run(...readClient(b), id);
  if (result.changes === 0) throw fail("Client not found.", 404);
  return { ok: true };
}

function deleteClient(id) {
  const used = db.prepare("SELECT COUNT(*) AS n FROM policies WHERE client_id = ?").get(id).n;
  if (used > 0) throw fail("This client still has policies. Delete those first.");
  db.prepare("DELETE FROM clients WHERE id = ?").run(id);
  return { ok: true };
}

/* ----- policies ----- */
function readPolicy(b) {
  const clientId = Number(b.clientId);
  const coverage = Number(b.coverage);
  const premium = Number(b.premium);
  const start = text(b.start);
  const end = text(b.end);
  if (!db.prepare("SELECT id FROM clients WHERE id = ?").get(clientId)) throw fail("Please choose a client.");
  if (!POLICY_TYPES.includes(b.type)) throw fail("Please choose a policy type.");
  if (!(coverage > 0) || !(premium > 0)) throw fail("Coverage and premium must be numbers above 0.");
  if (!validDate(start) || !validDate(end)) throw fail("Please enter valid start and end dates.");
  if (end <= start) throw fail("End date must be after the start date.");
  return [clientId, b.type, coverage, premium, start, end];
}

function addPolicy(id, b) {
  db.prepare(`INSERT INTO policies (client_id, type, coverage, premium, start_date, end_date, status)
              VALUES (?,?,?,?,?,?,'Active')`).run(...readPolicy(b));
  return { ok: true };
}

function updatePolicy(id, b) {
  const result = db.prepare(`UPDATE policies SET client_id=?, type=?, coverage=?, premium=?,
                             start_date=?, end_date=? WHERE id=?`).run(...readPolicy(b), id);
  if (result.changes === 0) throw fail("Policy not found.", 404);
  return { ok: true };
}

function deletePolicy(id) {
  const payments = db.prepare("SELECT COUNT(*) AS n FROM payments WHERE policy_id = ?").get(id).n;
  const claims = db.prepare("SELECT COUNT(*) AS n FROM claims WHERE policy_id = ?").get(id).n;
  if (payments > 0 || claims > 0) {
    throw fail("This policy has payments or claims. Set its status to Cancelled instead.");
  }
  db.prepare("DELETE FROM policies WHERE id = ?").run(id);
  return { ok: true };
}

/* ----- payments ----- */
function addPayment(id, b) {
  const policyId = Number(b.policyId);
  const amount = Number(b.amount);
  const date = text(b.date);
  updateStatuses();
  activePolicy(policyId);
  if (!(amount > 0)) throw fail("Amount must be a number above 0.");
  if (!validDate(date)) throw fail("Please enter a valid date.");
  db.prepare("INSERT INTO payments (policy_id, amount, pay_date) VALUES (?,?,?)").run(policyId, amount, date);
  return { ok: true };
}

function deletePayment(id) {
  db.prepare("DELETE FROM payments WHERE id = ?").run(id);
  return { ok: true };
}

/* ----- claims ----- */
function addClaim(id, b) {
  const policyId = Number(b.policyId);
  const amount = Number(b.amount);
  const date = text(b.date);
  const reason = text(b.reason);
  updateStatuses();
  const policy = activePolicy(policyId);
  if (!(amount > 0)) throw fail("Claim amount must be a number above 0.");
  if (!validDate(date) || !reason) throw fail("Enter a valid date and a reason for the claim.");
  const left = policy.coverage - approvedTotal(policyId);
  if (amount > left) throw fail("Only " + peso(left) + " of coverage is left on this policy.");
  db.prepare("INSERT INTO claims (policy_id, amount, reason, claim_date, status) VALUES (?,?,?,?,'Pending')")
    .run(policyId, amount, reason, date);
  return { ok: true };
}

function decideClaim(id, b) {
  const claim = db.prepare("SELECT * FROM claims WHERE id = ?").get(id);
  if (!claim) throw fail("Claim not found.", 404);
  if (!["Approved", "Rejected"].includes(b.status)) throw fail("Wrong claim status.");
  if (claim.status !== "Pending") throw fail("Only Pending claims can be approved or rejected.");
  if (b.status === "Approved") {
    const policy = db.prepare("SELECT coverage FROM policies WHERE id = ?").get(claim.policy_id);
    if (claim.amount > policy.coverage - approvedTotal(claim.policy_id)) {
      throw fail("Approving this would go over the policy coverage.");
    }
  }
  db.prepare("UPDATE claims SET status = ? WHERE id = ?").run(b.status, id);
  return { ok: true };
}

/* ---------------------------------------------------------------
   ROUTES: which URL runs which function
   --------------------------------------------------------------- */
const routes = [
  ["GET",    /^\/api\/data$/,            getData],
  ["POST",   /^\/api\/clients$/,         addClient],
  ["PUT",    /^\/api\/clients\/(\d+)$/,  updateClient],
  ["DELETE", /^\/api\/clients\/(\d+)$/,  deleteClient],
  ["POST",   /^\/api\/policies$/,        addPolicy],
  ["PUT",    /^\/api\/policies\/(\d+)$/, updatePolicy],
  ["DELETE", /^\/api\/policies\/(\d+)$/, deletePolicy],
  ["POST",   /^\/api\/payments$/,        addPayment],
  ["DELETE", /^\/api\/payments\/(\d+)$/, deletePayment],
  ["POST",   /^\/api\/claims$/,          addClaim],
  ["PUT",    /^\/api\/claims\/(\d+)$/,   decideClaim],
];

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split("?")[0];

  // the web page (index.html, style.css, script.js)
  if (req.method === "GET" && PAGE_FILES[url]) {
    const [fileName, type] = PAGE_FILES[url];
    res.writeHead(200, { "Content-Type": type });
    res.end(fs.readFileSync(path.join(__dirname, fileName)));
    return;
  }

  // the JavaScript files inside the js folder
  if (req.method === "GET" && /^\/js\/[a-z]+\.js$/.test(url)) {
    const file = path.join(__dirname, "js", path.basename(url));
    if (fs.existsSync(file)) {
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
      res.end(fs.readFileSync(file));
      return;
    }
  }

  // the API
  for (const [method, pattern, handler] of routes) {
    const match = url.match(pattern);
    if (req.method === method && match) {
      try {
        const body = await readBody(req);
        sendJson(res, 200, handler(match[1] ? Number(match[1]) : null, body));
      } catch (error) {
        sendJson(res, error.status || 500, { error: error.message });
      }
      return;
    }
  }
  sendJson(res, 404, { error: "Not found." });
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.log("Port " + PORT + " is already in use. The server may already be running.");
    console.log("Try opening http://localhost:" + PORT + ", or use another port:");
    console.log("   set PORT=3001   then   npm start");
  } else {
    console.log(error.message);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log("CoverPH Insurance System is running.");
  console.log("Open http://localhost:" + PORT + " in your browser.");
  console.log("Database file: " + DB_FILE);
});
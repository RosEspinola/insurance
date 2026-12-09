# CoverPH Insurance System

An insurance management system built twice, in **Python** (desktop app) and **JavaScript** (web app). Both versions have the same features and save to a **SQLite** database. This is our MCO3 group project.

## Features

- **Clients:** add, edit, and delete clients
- **Policies:** Life, Health, Vehicle, and Property policies with coverage, monthly premium, and dates
- **Payments:** record premium payments for Active policies
- **Claims:** file a claim, then approve or reject it
- **Reports:** totals for clients, policies, premiums, claims, and each policy type

## Automatic policy status

No one types the status. The system sets it:

| Status | When |
| --- | --- |
| Active | Every new policy starts as Active |
| Expired | The end date has passed |
| Cancelled | No payment for 60 days (counted from the last payment, or from the start date if there is none) |

Expired and Cancelled policies stay that way, and they cannot receive payments or claims.

## Rules in the system

- A client who still has policies cannot be deleted.
- A policy that has payments or claims cannot be deleted.
- Only Active policies can receive payments and claims.
- A claim cannot be more than the coverage left on the policy (coverage minus approved claims).
- Only Pending claims can be approved or rejected.

## Languages and tools

- Python (Tkinter) for the desktop version
- JavaScript (Node.js) for the web version
- HTML and CSS for the web page
- SQL (SQLite) for the database

## Project structure

```
Insurance/
├── index.html            web page structure
├── style.css             design (light and dark mode)
├── server.js             Node.js server, reads and writes the database
├── package.json
├── js/                   web version, one file for each screen
│   ├── data.js           data and connection to the server
│   ├── helpers.js        small tools
│   ├── clients.js
│   ├── policies.js
│   ├── payments.js
│   ├── claims.js
│   ├── reports.js
│   └── app.js            menu and start
└── python/               desktop version, one file for each tab
    ├── insurance_system.py   main window (run this file)
    ├── database.py           SQLite database and automatic status
    ├── helpers.py            small tools
    ├── clients_tab.py
    ├── policies_tab.py
    ├── payments_tab.py
    ├── claims_tab.py
    └── reports_tab.py
```

The database file `insurance.db` is created automatically the first time you run either version.

## How to run

Open the terminal in the project folder (the one with `package.json`). Run both versions from this folder, so they use the same `insurance.db`.

### Web version (JavaScript)

You need **Node.js 22.13 or newer**. Check with `node -v`. No `npm install` is needed.

```
npm start
```

Then open http://localhost:3000 in your browser.

If port 3000 is busy, use another port:

```
set PORT=3001
npm start
```

### Desktop version (Python)

You need **Python 3** with Tkinter (it comes with the normal Python installer).

```
python python\insurance_system.py
```

On Mac or Linux, use `python3 python/insurance_system.py`.

## Database

SQLite file `insurance.db` with four tables:

| Table | Main fields |
| --- | --- |
| clients | id, name, birthdate, phone, address |
| policies | id, client_id, type, coverage, premium, start_date, end_date, status |
| payments | id, policy_id, amount, pay_date |
| claims | id, policy_id, amount, reason, claim_date, status |

Policies link to clients with `client_id`. Payments and claims link to policies with `policy_id`. Both versions use the same tables, so they can open the same database file.

## Demo steps

1. Add a client.
2. Create a policy for that client. It becomes Active.
3. Record a payment.
4. File a claim, then approve it.
5. Open Reports to see the totals.

For a demo, use recent start dates. A policy that starts more than 60 days ago with no payment becomes Cancelled right away.

## Team

| Member | Part |
| --- | --- |
| ______________ | Clients |
| ______________ | Policies |
| ______________ | Payments and automatic status |
| ______________ | Claims |
| ______________ | Reports |
| ______________ | Database, both versions, and the demo |

## Future work

- Login with Admin and Agent roles
- FOREIGN KEY rules in the database
- Support for more than one user at the same time

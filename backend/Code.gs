/**
 * Google Apps Script backend for study-signup.
 * Paste this into Extensions > Apps Script of a Google Sheet, set the
 * ADMIN_KEY script property, and deploy as a web app (see README).
 */

// The sessions participants can book. Keep ids stable once people sign up.
const SESSIONS = [
  { id: "s1", label: "Wednesday 13 January 2027, 12:00 to 13:00", capacity: 10 },
  { id: "s2", label: "Wednesday 20 January 2027, 12:00 to 13:00", capacity: 10 },
  { id: "s3", label: "Wednesday 27 January 2027, 12:00 to 13:00", capacity: 10 },
];

// Used in the confirmation email. Keep these in step with config.js.
const STUDY_TITLE = "Student Careers Support Focus Group";
const STUDY_LOCATION = "On campus, London (room confirmed by email)";

// Set to false to stop sending confirmation emails.
const SEND_CONFIRMATION = true;

const SHEET_NAME = "Participants";
const HEADERS = ["id", "timestamp", "name", "email", "course", "level", "nationality",
  "priorUse", "sessionId", "consent", "attended", "incentive"];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function rows_() {
  const values = sheet_().getDataRange().getValues();
  return values.slice(1).map((v) => {
    const o = {};
    HEADERS.forEach((h, i) => (o[h] = v[i]));
    o.attended = o.attended === true;
    o.incentive = o.incentive === true;
    return o;
  });
}

function sessionsWithCounts_(rows) {
  return SESSIONS.map((s) => Object.assign({}, s, {
    booked: rows.filter((r) => r.sessionId === s.id).length,
  }));
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  let s = String(v == null ? "" : v).trim().slice(0, max || 200);
  // Stop values being read as spreadsheet formulas.
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function isAdmin_(key) {
  const real = PropertiesService.getScriptProperties().getProperty("ADMIN_KEY");
  return Boolean(real) && key === real;
}

// Email the participant to confirm their place. Runs after the booking is
// saved, and never stops a booking: if the email fails, the place is kept.
function sendConfirmation_(name, email, session) {
  if (!SEND_CONFIRMATION) return false;
  try {
    const first = String(name).split(" ")[0] || "there";
    const body = [
      "Hi " + first + ",",
      "",
      "Thank you for signing up. Your place is booked.",
      "",
      "Study: " + STUDY_TITLE,
      "Session: " + session.label,
      "Where: " + STUDY_LOCATION,
      "",
      "We'll send you the room details before the session.",
      "",
      "Taking part is voluntary. If you can't come or want to withdraw, just reply to this email.",
      "",
      "Thank you,",
      "The study team",
    ].join("\n");
    MailApp.sendEmail({
      to: email,
      subject: "Your place is booked: " + STUDY_TITLE,
      body: body,
      name: "Study team",
    });
    return true;
  } catch (err) {
    console.error("Confirmation email failed: " + err);
    return false;
  }
}

// Run this once from the Apps Script editor (pick "testEmail" next to the
// Run button, then click Run). It asks Google for permission to send email,
// and sends a test message to the account that owns the script.
function testEmail() {
  const me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail({
    to: me,
    subject: "Test: " + STUDY_TITLE + " confirmation email",
    body: "If you can read this, confirmation emails are working. Emails left today: " + MailApp.getRemainingDailyQuota(),
    name: "Study team",
  });
  console.log("Test email sent to " + me);
}

function doGet() {
  return json_({ ok: true, sessions: sessionsWithCounts_(rows_()) });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: "Bad request." }); }

  if (body.action === "sessions") {
    return json_({ ok: true, sessions: sessionsWithCounts_(rows_()) });
  }

  if (body.action === "signup") {
    const p = body.participant || {};
    const session = SESSIONS.find((s) => s.id === p.sessionId);
    const email = clean_(p.email, 120).toLowerCase();
    if (!session) return json_({ ok: false, error: "Please pick a session." });
    if (!p.consent) return json_({ ok: false, error: "Consent is required." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: "Please enter a valid email." });

    // Lock so two people can't take the last place at the same moment.
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) {
      return json_({ ok: false, error: "The sign-up page is busy. Please try again in a few seconds." });
    }
    let name;
    try {
      const rows = rows_();
      if (rows.some((r) => String(r.email).toLowerCase() === email)) {
        return json_({ ok: false, error: "This email is already signed up." });
      }
      if (rows.filter((r) => r.sessionId === session.id).length >= session.capacity) {
        return json_({ ok: false, error: "Sorry, that session has just filled up. Please pick another." });
      }
      name = clean_(p.name);
      sheet_().appendRow([
        Utilities.getUuid(), new Date().toISOString(), name, email, clean_(p.course),
        clean_(p.level, 20), clean_(p.nationality, 60), clean_(p.priorUse, 5), session.id,
        true, false, false,
      ]);
      // Write the row to the sheet before letting the next person check capacity.
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    // Send the email after the lock is released, so it doesn't slow other bookings.
    const emailed = sendConfirmation_(name, email, session);
    return json_({ ok: true, sessionLabel: session.label, emailed: emailed });
  }

  if (body.action === "list") {
    if (!isAdmin_(body.key)) return json_({ ok: false, error: "That researcher key didn't work." });
    const rows = rows_();
    return json_({ ok: true, rows: rows, sessions: sessionsWithCounts_(rows) });
  }

  if (body.action === "update") {
    if (!isAdmin_(body.key)) return json_({ ok: false, error: "That researcher key didn't work." });
    if (body.field !== "attended" && body.field !== "incentive") return json_({ ok: false, error: "Bad field." });
    const sh = sheet_();
    const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map((r) => r[0]);
    const idx = ids.indexOf(body.id);
    if (idx === -1) return json_({ ok: false, error: "Participant not found." });
    sh.getRange(idx + 2, HEADERS.indexOf(body.field) + 1).setValue(Boolean(body.value));
    return json_({ ok: true });
  }

  return json_({ ok: false, error: "Unknown action." });
}

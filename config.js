// Study settings. Edit these to run a different study.
window.STUDY_CONFIG = {
  // Paste your Google Apps Script web app URL here (see README).
  // Leave it empty to run in demo mode: sign-ups are saved only in this browser.
  API_URL: "https://script.google.com/macros/s/AKfycbzMCRXhLbKRhQO-kVZEK85YP9miNciWEtm09W3MeTSN6hP7fO9vpSMiRkHCOJhs1-0/exec",

  title: "Student Careers Support Focus Group",
  intro:
    "Help us improve careers support for students. Join a 60-minute focus group and share what would actually help you. Free pizza and merchandise for everyone who takes part.",
  location: "On campus, London (room confirmed by email)",

  // Used in demo mode. In live mode the sessions come from Code.gs.
  sessions: [
    { id: "s1", label: "Wednesday 13 January 2027, 12:00 to 13:00", capacity: 10 },
    { id: "s2", label: "Wednesday 20 January 2027, 12:00 to 13:00", capacity: 10 },
    { id: "s3", label: "Wednesday 27 January 2027, 12:00 to 13:00", capacity: 10 },
  ],
};

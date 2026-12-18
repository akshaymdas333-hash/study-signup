# study-signup

Participant sign-up and session scheduler for research studies.

Participants read a short consent statement, give their details and book one of a fixed number of session places. Once a session is full it can't be booked. The researcher gets a separate page showing places left per session, who signed up, simple totals (for example % postgraduate, % new to the service), tick boxes for "attended" and "incentive given", and a CSV download.

The demo study is modelled on a student careers focus group I organised during my internship (two sessions, 11 participants, sign-ups via MS Forms and tracked by hand). This tool does the sign-up, scheduling and tracking steps in one place. It is a demonstration study, not an official university page.

- **Sign-up page:** `index.html`
- **Researcher view:** `admin.html`

## How it works

- A static website (HTML, CSS, plain JavaScript) hosted free on GitHub Pages. No build step.
- Sign-ups are stored in a Google Sheet through a small Google Apps Script web app (`backend/Code.gs`). Participants don't need an account.
- The Apps Script checks capacity under a lock, so two people can't take the last place at once, and rejects duplicate emails.
- After a successful booking, the participant gets a confirmation email with their session, sent from the Google account that owns the script. If the email fails, the booking is still kept. Turn it off with `SEND_CONFIRMATION` in `backend/Code.gs`.
- The researcher view needs a researcher key, stored as a script property, so participant details aren't public.
- With no backend configured, the site runs in **demo mode** and saves sign-ups in the visitor's own browser.

## Connecting the Google Sheet

1. Create a new Google Sheet.
2. In the sheet, open **Extensions > Apps Script**. Delete the starter code and paste in `backend/Code.gs`. Save.
3. Open **Project Settings** (cog icon) > **Script Properties** > **Add script property**. Name: `ADMIN_KEY`. Value: a long password-like phrase only you know.
4. Click **Deploy > New deployment**. Type: **Web app**. Execute as: **Me**. Who has access: **Anyone**. Click **Deploy** and approve the permissions.
5. Copy the web app URL (ends in `/exec`) and paste it into `API_URL` in `config.js`.
6. Commit. GitHub Pages updates in about a minute.

To change the study (title, location, sessions, places), edit `config.js` and the settings at the top of `backend/Code.gs`, then redeploy the script (**Deploy > Manage deployments > Edit > New version**).

## How I built it

I built this with Claude Code, Anthropic's coding agent. I described the study in plain language, based on my own focus group, and made the design choices (what to ask participants, three sessions of ten places, consent first, what the researcher needs to see). Claude Code wrote and tested the code, and I reviewed it, set up the Google Sheet backend and deployed it.

# PrepPilot audit

Checked on 27 December 2026, worst problems first. Everything was tested on a local build with a fake
database and a fake AI, so nothing here has been confirmed against the live Supabase project.

All 18 problems are fixed, one commit each, and the same checks were run again afterwards.

**Clean:** `npm audit` found no known vulnerabilities, and no keys were found in git history.

## High

| # | Problem | How I know | Status |
| --- | --- | --- | --- |
| 1 | **No usage limit.** One signed-in person can use up the whole free AI and search quota. | Sent 30 briefs at once from one account. All 30 were accepted. | Fixed |
| 2 | **Login cookies could be cached or lost.** When Supabase renews a login it asks for "never cache this" headers, and `proxy.ts` ignores them. Cookies are also dropped when it redirects. | Supabase's docs for `setAll`; `/login` is sent with a one-year shared cache header. | Fixed |
| 3 | **A slow AI can leave people with nothing.** Three models with three 30-second tries each is up to 270 seconds, but the server is stopped at 120. The template never gets a chance. | Worked out from `generate.ts` and `maxDuration`. | Fixed |
| 4 | **Invented news can be shown as real.** If the AI cites a source that doesn't exist, the headline still appears, just without a link. | With research switched off, the brief still listed news. | Fixed |
| 5 | **Unreadable error on the main form.** A resume over the host's size limit, or a timeout, shows `Unexpected token 'R', "Request En"... is not valid JSON`. | Forced a 413 and a 504. | Fixed |

## Medium

| # | Problem | How I know | Status |
| --- | --- | --- | --- |
| 6 | **Database trouble looks like a missing brief.** People see "We couldn't find that page" and may think their work is gone. History asks "Is the database set up?", which is a question for a developer. | Forced a database error on both pages. | Fixed |
| 7 | **Raw sign-in errors.** People see "email rate limit exceeded" or "Failed to fetch". If the request crashes, the button can stay on "Sending link...". | Forced both errors. | Fixed |
| 8 | **Long words break the phone layout.** | At 320px, History was 206px too wide and a brief was 674px too wide. | Fixed |
| 9 | **Internal AI errors are sent to the browser.** The page never uses them, but anyone can read them. | Read the API response after a failed run. | Fixed |
| 10 | **No protective headers.** Another site could show PrepPilot in a hidden frame and trick people into clicking. | Checked the response headers. | Fixed |
| 11 | **People aren't told where their resume goes.** Its text is sent to Google or Groq, and Google says it uses free-tier data to improve its products. | Google's model page; nothing on the form says so. | Fixed |
| 12 | **Resume reading is too strict and too loose.** A real PDF is refused if the device labels it wrongly, and there is no page limit. | Read `resume.ts`. | Fixed |
| 13 | **"Upload a resume" is shown to people who did.** This happens when the AI leaves out the match or the template is used. | Read `DossierView.tsx`. | Fixed |
| 14 | **Technical form errors.** "Too big: expected string to have <=20000 characters". A badly formed request gives a blank 500. | Sent both to the API. | Fixed |

## Low

| # | Problem | How I know | Status |
| --- | --- | --- | --- |
| 15 | **One failed search throws away the other.** | Read `research.ts`. | Fixed |
| 16 | **Dates can be a day behind.** The server uses UTC, so a brief made at 1 am in India shows yesterday's date. | Read the date code. | Fixed |
| 17 | **Links are hard to tap on a phone.** Menu links and "Practice" are 20px tall. The accessibility minimum is 24px. | Measured in the browser. | Fixed |
| 18 | **Small leftovers.** The template asks about interns for every job, repeated questions confuse React, and Gemini has retired the `temperature` setting. | Read the code and Google's docs. | Fixed |

## Not fixed: needs a decision or an account

- **Sign-in emails.** Supabase's built-in email sends about 2 an hour, so a third person can't sign in. Real users
  need your own email provider set up in Supabase. **This blocks a launch.**
- **Deleting data.** People can't delete a brief or their account. That is a new feature and needs a database change.
- **Practice prompts.** A technical user could save a made-up brief straight to their own account, then practise on
  it to send the AI their own text. Limit 1 caps how often. Stopping it fully means only the server may save briefs.
- **New accounts.** The usage limit is per account, so someone with many email addresses gets many limits.
- **The limit is strict about bursts.** If someone sends many requests at the same instant, most are refused even when
  they have some left. Making briefs one at a time works as expected.
- **Supabase outages.** If Supabase is down, signed-in people are sent to the login page instead of seeing an error.
- **Row-level security.** The rules in `001_init.sql` look right, but test them with two real accounts before launch.

# PrepPilot

Say where your interview is. Get a one-page brief on the company, the role and what they'll ask you, then practise with an interviewer who argues back.

**Live demo:** https://preppilot-rosy.vercel.app · **1-minute video:** _coming soon_

## What it does

Sign in and answer one question, "Where's your interview?", by talking, typing or pasting the job post. Your words turn into a boarding pass that you check and correct, and you can add your resume. In about a minute you get a brief with six sections:

1. Company in brief
2. News from the last six months, each with its date and a link to its source
3. The role, in plain words
4. 8 to 10 likely interview questions: the role, your resume, behaviour and one short case
5. Resume match: a score out of 10, with your best proof or the gap for each main requirement
6. Questions to ask the interviewer

**The brief feels like a boarding pass.** It comes out of a printer with the company's logo, or a three-letter airport code. Each question you tick gets a "READY" stamp, and when all of them are done the pass is stamped "CLEARED". The resume match is shown as full, half and empty bars, and the news as a dated timeline.

**No job post? Just say it.** Speak for up to a minute in English, Hindi or Hinglish, or type. The boarding pass is filled in using only what you said, and nothing starts until you've checked it. If you said little, it can look for the real job post, and uses it only if you pick it. A brief made from a short description says so.

**Then practise with an interviewer who argues back.** The interview room fills the screen. Say your answer to a likely question, or type it. The interviewer picks the weak claim in your own words, marks it, and pushes back, twice. Then you get a scorecard that quotes you, with the lowest score first, because that's the one to fix. The browser reads the questions aloud, but only after you open the room yourself, and there is a mute button. You can also just have an answer checked. The landing page and the sample brief show a made-up example.

Each brief can have an interview date. History is a departures board: the next interview first, with a countdown, how many questions you've ticked, and a status. The next three are also on the New brief page. "Add to calendar" downloads a calendar file with reminders one day and one hour before, and "Check for updates" looks for news that came out after the brief was made.

Briefs are saved to your history and download as a PDF. Signed-out visitors get a landing page at `/` and a finished sample brief at `/sample`. `/privacy` says what is saved, who else gets it and how to have it deleted.

## How it works

```
Boarding pass -> Research (Tavily) -> Generate (Gemini, JSON) -> Validate (Zod)
                                            ^                       |
                                            |  invalid / error      | valid
                                       Fall back  <-----------------+---> Save (Postgres + RLS) -> Dossier view
              (retry x2, then 3.1 Flash-Lite, 3.8 Flash, Groq, then a template)
```

| Step | File | What it does |
| --- | --- | --- |
| Research | `src/lib/research.ts` | Five Tavily searches at once (what it does, owner, competitors, financial results, news), merged into numbered sources |
| Company facts | `src/lib/company.ts` | A fixed list of facts, each with a source number. Code drops any whose numbers or names aren't in that source |
| News | `src/lib/news.ts` | Picks up to five recent, dated stories: the company's own site and known outlets first, no list pages, share prices or repeats |
| Prompt | `src/lib/prompt.ts` | Gives the model only the research, the job description and the resume, plus the JSON Schema |
| Models | `src/lib/models.ts` | Three Gemini models on one key (structured JSON output) and Groq (OpenAI-compatible API) behind one interface |
| Fallback chain | `src/lib/generate.ts` | Up to 3 attempts per model, errors fed back into the retry prompt; a busy model (503) gets one more try after 2 seconds; other outages skip to the next model |
| Validation | `src/lib/schema.ts` | Zod schema for the whole dossier; also exported as JSON Schema for the model |
| Question checks | `src/lib/questions.ts` | Checks the mix of questions and catches ones the candidate would ask |
| Resume match | `src/lib/match.ts` | Checks the AI's proof is really in the resume, then works out the score and gaps |
| Template | `src/lib/template.ts` | A basic brief with no AI, so the user always gets something |
| PDF | `src/lib/brief-pdf.tsx` | Turns a brief into a one-page PDF file, with fonts for English, Hindi and ₹ |
| Say where it is | `src/lib/describe.ts`, `src/app/api/describe/route.ts` | Turns what somebody says about a job into the form. Code drops anything that isn't backed by their own words |
| Job post | `src/lib/job-posts.ts`, `src/app/api/job-post/route.ts` | One search, no AI. Keeps only open jobs whose title names the company and the role |
| Resume | `src/lib/resume.ts` | PDF text extraction with `unpdf`; scanned PDFs get a clear message |
| API | `src/app/api/dossier/route.ts` | Checks the user, runs the pipeline, saves the dossier and a run log |
| Practice | `src/app/api/practice/route.ts` | Reads the question from the saved brief and gives feedback through the same fallback chain |
| Voice | `src/lib/use-voice.ts`, `src/lib/recorder.ts`, `src/app/api/transcribe/route.ts` | Records up to 2 minutes (1 for a job) and asks Gemini to write it down. The recording is never saved. The moving bars show the real sound from the microphone |
| Reading aloud | `src/lib/voice-out.ts` | The browser's own voice reads the interviewer's questions. It never starts by itself |
| Pushback | `src/lib/pushback.ts`, `src/app/api/pushback/route.ts` | Two follow-ups, then a scorecard. Code checks that every quote is something the person really said |
| Checklist | `src/lib/ready.ts` | Saves which questions are ticked "Ready" to the account, and keeps them in the browser until that has worked |
| Interview room | `src/components/Practice.tsx`, `src/components/Challenge.tsx` | Runs a practice from the question to the scorecard, and lifts the weak claim out of the answer |
| Departures board | `src/lib/departures.ts`, `src/components/Departures.tsx` | Sorts the briefs: coming up, no date yet, past |
| Company logo | `src/lib/logo.ts` | Finds the company's own website and asks Logo.dev for its logo, or makes a three-letter code |
| Interview date | `src/lib/interview.ts`, `src/app/api/plan/route.ts` | Date, countdown and status. All dates are Indian time |
| Calendar file | `src/lib/calendar.ts` | Writes the `.ics` file with its two reminders |
| News updates | `src/app/api/updates/route.ts` | One news search, no AI. Keeps only stories the brief doesn't have |
| Waiting screen | `src/lib/facts.ts`, `src/lib/board.ts` | Short facts with their sources and years, shuffled and laid out as a departure board. The same letters flip on the boarding pass while it is filled in, always random until the answer is there |

## Design decisions

- **Two Gemini Flash-Lites, then Gemini 3.8 Flash, then Groq, then a template.** Free tiers rate-limit and models get overloaded, and a demo that crashes on a 429 looks broken. The user always gets a brief.
- **Schema validation with retries.** Models sometimes return malformed or incomplete JSON. Every answer is parsed against a Zod schema, and the validation errors go back into the next prompt.
- **Checks that code can do aren't left to the prompt.** The AI labels each question, and code checks the mix and drops any that the candidate would ask. If fewer than 8 good ones are left, it goes back with the reason.
- **No company fact without a source.** The first version let the AI write company facts freely, and it once gave an employee count from nowhere. Now each fact must name one source, and code checks that its numbers and names are really there. If they aren't, the AI gets one chance to fix them, and then the fact is left out. Financial results also need a date. An owner that only undated pages mention is looked at again, because old pages keep a company's old name.
- **The score is worked out, not guessed.** The AI picks 6 to 8 of the job's main duties and requirements, marks each as met, partly met or missing, and copies proof from the resume. Code checks the proof is really there, lowers "met" to "partly" when a skill is only listed, then counts 1, 0.5 or 0 points, and 0.25 for a skill that is only listed. The year, degree and location are shown separately and not scored. Gaps come only from requirements that aren't met, so they can't contradict the strengths. When everything is met, the brief still names the weakest one to prepare for.
- **Outages vs bad answers.** A malformed answer is retried on the same model. A timeout or HTTP error moves straight to the next one, except a 503 ("busy"), which gets one more try after 2 seconds because it often clears up. A 429 or a bad key won't.
- **The fast model goes first.** Gemini 3.8 Flash was first, but it ran out of time on real briefs while Flash-Lite answered in about 4 seconds. So Flash-Lite leads with a 15-second limit. When it is busy, the older 3.1 Flash-Lite steps in, because 3.8 Flash is slower and the free tier only allows it 20 requests a day.
- **Google sign-in first, email links second.** Supabase's built-in email only sends to the project's own team, twice an hour. Google needs no email from us. Both ways come back to `/auth/callback`.
- **Row-level security instead of filtering in code.** The database itself refuses to return another user's rows, even if the app code has a bug.
- **A run log.** Every brief records which model answered, how many attempts it took and how long it ran.
- **The PDF is one A4 page.** It is a real file with text you can copy, made in the browser with `@react-pdf/renderer`, which loads only on the first click. If a brief doesn't fit, sources the news doesn't cite go first, then all sources, then the text drops from 9.5pt to 9pt. An unusually long brief gets a second page. Briefs in scripts the PDF fonts don't have open the print window instead.
- **The scorecard can't coach anyone to lie.** Early versions said things like "say you measured it with Google Analytics" to someone who hadn't. Now the fix may only use what the person already said, or shrink a claim to what they can back up. That is a rule in the prompt, so unlike the quotes, code can't guarantee it.
- **A misheard company is a question, not a guess.** Speech recognition turns "Blinkit" into "bling kit", and a brief about the wrong company is useless. So the form shows what was heard and asks "Did you mean Blinkit?". It never changes the name by itself.
- **A short description can't grow into a job post.** Given only "Backend Developer", the AI made up duties and scored the resume 10/10 against the title. Now code writes the role from the person's own words and drops requirements they never mentioned. With no requirements, there is no score.
- **No logo rather than a wrong one.** Logos are looked up by website, never by name, because "Titan" makes watches but titan.com belongs to somebody else. A website only counts when its name is exactly the company's, and it is in the job post or on a page the brief quotes. If two websites fit, neither is used. On 184 saved briefs for 20 real companies this found the right website 44 times and a wrong one never. The rest get a code like SWG. Also trusting websites that describe the same kind of business would find more, but in the same test it matched the wrong company in 3% to 22% of tries.
- **Recordings aren't kept.** A recording goes from the browser to our server to Gemini and is never written down by us. On Gemini's free tier, Google may use what it receives to improve its products, and people there may review it. The app says so next to the button. Paid Gemini keys don't have that rule. The browser may only use the microphone on our own site, and the recording stops if the question is closed.
- **A usage limit.** Each person gets 10 briefs, 30 practice checks, 40 recordings, 30 pushback requests (10 full practices), 10 news updates, 20 job descriptions told to us and 10 job post searches an hour, so one account can't use up the free quota. Each request is written down before the AI is called, so sending many at once doesn't get around it.

## How good is it?

[EVALUATION.md](EVALUATION.md) has the results of running PrepPilot on 20 job descriptions and 5 made-up resumes, before and after five rounds of fixes, including what didn't work. `npm run eval -- <name>` runs it again.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your keys.
3. In Supabase, open **SQL Editor**, paste `supabase/migrations/001_init.sql` and run it. Then do the same with `002_interview.sql`.
4. In Supabase, **Authentication -> URL Configuration**: set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to Redirect URLs.
5. For "Continue with Google": in [Google Auth Platform](https://console.cloud.google.com/auth/clients), create a **Web application** client. Its redirect URI is the callback URL shown in Supabase under **Authentication -> Sign In / Providers -> Google**. Paste the client ID and secret into that same Supabase page, not into `.env.local`.
6. `npm run dev` and open http://localhost:3000.

## Tests

`npm test` checks the fallback chain, the models' settings, the choice of news, signing in, the company facts, interview dates, the departures board, the calendar file, the schemas, the pushback quotes, jobs described in Hindi and Hinglish, misheard company names, the choice of job posts, the logo rules, the question rules, the resume scoring, the PDF, the template and resume reading. It uses pretend AI models, so it needs no keys.

## Tech

Next.js 16 (App Router, TypeScript), Tailwind CSS, Supabase (Postgres, Auth, RLS), Gemini, Groq, Tavily, Logo.dev, Zod, react-pdf.

## What I'd do next

- Show real progress from the server instead of a seconds counter

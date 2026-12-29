# PrepPilot

**Interview prep that argues back.** Tell it where your interview is. It researches the company, finds the weakest claim in your answer, and goes after it before the interviewer does.

[**Try it**](https://preppilot-rosy.vercel.app) · [See a sample brief](https://preppilot-rosy.vercel.app/sample) · [How it works](docs/HOW_IT_WORKS.md) · [How good is it?](EVALUATION.md)

![The interviewer picks out "It made the page fifty percent faster" and asks: Fifty percent faster than what?](docs/pushback.jpg)

## What you get

- **A brief in about a minute.** The company, recent news with sources, the role in plain words, 8 to 10 likely questions, and how your resume matches.
- **An interviewer who pushes back.** Answer by voice or typing. It picks one weak claim in your own words, challenges it twice, then gives you a scorecard.
- **No job post needed.** Describe the job aloud in English, Hindi or Hinglish. It fills in the details and lets you check them first.
- **Everything around the interview.** A PDF, a calendar reminder, a countdown and a check for new news.

![A sample brief for a made-up company](docs/brief.jpg)

## The AI isn't trusted

An early version gave a company an employee count from nowhere. It also scored a resume 10/10 because it had picked four easy requirements. So now code checks what the AI says:

| The AI says | Code checks |
|---|---|
| A fact about the company | Its numbers and names must appear in the source |
| "Your resume proves this" | That proof must really be in the resume |
| "You said this" | You must really have said it |
| A resume score | It doesn't get to. Code works the score out |

If one AI model is busy or gives a broken answer, the next one takes over. If they all fail, you still get a basic brief.

## Does it work?

I ran it on 20 job descriptions, and fixed things over five rounds using only 14 of them. The other 6 were kept aside as a fair test.

| | Before | After |
|---|---|---|
| News linked to a real article (14 jobs) | 18% | 100% |
| Better resume scored higher (14 jobs) | 11 of 15 | 15 of 15 |
| News backed by its source (6 kept aside) | 21 of 21 | **20 of 24** |

That last row got worse, and it isn't fixed yet. [The full results](EVALUATION.md) include everything that's still wrong.

## Built with

Next.js, TypeScript, Tailwind CSS, Supabase, Gemini, Groq and Tavily. It has 356 tests, which need no API keys: `npm test`.

I built it with Claude Code. I decided what it should do, tested it, and sent back what didn't hold up.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your keys.
3. In Supabase, open **SQL Editor**, paste `supabase/migrations/001_init.sql` and run it. Then do the same with `002_interview.sql`.
4. In Supabase, **Authentication -> URL Configuration**: set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to Redirect URLs.
5. For "Continue with Google": in [Google Auth Platform](https://console.cloud.google.com/auth/clients), create a **Web application** client. Its redirect URI is the callback URL shown in Supabase under **Authentication -> Sign In / Providers -> Google**. Paste the client ID and secret into that same Supabase page, not into `.env.local`.
6. `npm run dev` and open http://localhost:3000.

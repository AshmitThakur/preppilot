# How good are PrepPilot's briefs?

PrepPilot was run on 20 job descriptions with real AI calls and real searches, then improved in five rounds. Everything here was measured on 27 December 2026. The bad results are included.

## In short

- **The biggest problem was the news.** Only 38% of news items were known to be recent, and 18% linked to a real article. For Titan, the jewellery company, the brief described a US investment firm with the same name. After round 1 every item was a dated story from the last six months, and the wrong Titan was gone.
- **The resume score is fairer.** Better resumes beat weaker ones in 15 of 15 comparisons, up from 11. The same resume now scores within 0.7 points across three runs on average, down from 1.0.
- **Six jobs were kept aside until the end.** The news got better there too, but in 4 of 24 items the check couldn't find the claim in the source. One was a real mistake, and one company's "news" was just pages from its own site. These are not fixed.

## How it works

**Jobs.** 20 job descriptions at real companies, across software, data, support, nursing, sales, audit, retail, teaching, social media and steel. I wrote them in the style of real ones, so they are not real openings. Before the first run, 6 were picked at random and put aside. Only the other 14 were used to choose fixes.

**Resumes.** Five made-up people: strong, average, weak, wrong field (a pastry chef) and nearly empty.

**Runs.** The average resume goes with every job. Three of the 14 jobs, and one of the 6, get all five resumes, and there the average resume is run three times. That makes 32 briefs for the 14 jobs and 12 for the 6.

**What judges the results.** Nearly all the numbers come from code, in [eval/measure.ts](eval/measure.ts):

| Measure | How the code decides |
| --- | --- |
| Backed by its source | Most of the claim's words, and all its numbers, are in the text we got from that source |
| Known outlet, list page, recent | The page's address, title and date |
| Specific to the job | The question uses a word from that job description that at most 3 of the 20 have |
| Better resume scored higher | Five comparisons per job: strong above average and weak; average above weak, wrong field and nearly empty. A tie or a missing score counts as wrong |
| Score spread | Highest score minus lowest, over three runs of the same resume and job |

**An AI also judged the news and company facts,** because code can only compare words. It is `gemini-3.6-flash`, which PrepPilot doesn't use to write briefs. Results from it are marked "AI-judged". An AI judge can be wrong, so [eval/HAND_CHECK.md](eval/HAND_CHECK.md) has 20 of its answers for a person to check. That hasn't been done yet.

## Before and after

| Measure | 14 jobs, before | 14 jobs, after | 6 kept aside, before | 6 kept aside, after |
| --- | --- | --- | --- | --- |
| News from the company or a known outlet | 52% (29/56) | 100% (58/58) | 29% (6/21) | 100% (24/24) |
| News linked to an article, not a list page | 18% (10/56) | 100% (58/58) | 24% (5/21) | 100% (24/24) |
| News known to be from the last 6 months | 38% (21/56) | 100% (58/58) | 14% (3/21) | 100% (24/24) |
| News backed by its source | 98% (55/56) | 98% (57/58) | **100% (21/21)** | **83% (20/24)** |
| Company facts backed by a source | 98% (39/40) | 95% (38/40) | 100% (18/18) | 100% (16/16) |
| News and facts about the wrong company (AI-judged) | 4 | 0 | 0 | 0 |
| Role and case questions specific to the job | 98% (61/62) | 98% (59/60) | 93% (25/27) | 96% (24/25) |
| Questions repeated across jobs | 7% (8/118) | 5% (6/116) | 0% (0/51) | 0% (0/49) |
| Better resume scored higher | 73% (11/15) | 100% (15/15) | 100% (5/5) | 100% (5/5) |
| Score spread over 3 runs | 1.0 | 0.7 | 3.0 | 2.0 |
| Response time, middle | 5.4 s | 5.3 s | 5.7 s | 5.3 s |
| Response time, slowest | 41.9 s | 13.6 s | 11.6 s | 9.6 s |
| Needed another try | 13% (4/32) | 9% (3/32) | 33% (4/12) | 8% (1/12) |
| Fell back to another model | 3% (1/32) | 0% (0/32) | 0% (0/12) | 0% (0/12) |
| Ended on the template, with no AI | 3% (1/32) | 0% (0/32) | 0% (0/12) | 0% (0/12) |

Response time is the AI part only. The searches add about a second.

## The rounds

### Round 1: choose better news. Kept

**Problem.** The app searched for "Zerodha latest news". Pages with that exact title are lists of headlines, not stories, so that is what came back, along with sites that copy news from others. Many had no date. News from 2022 was shown as recent.

**Change.** Ask for dated stories from the last six months and prefer known outlets. Then code drops list pages, share-price stories and repeats, and puts the company's own site first. The prompt tells the AI to ignore a company that only shares the name. Each item now shows its date.

| | Before | After |
| --- | --- | --- |
| Company or known outlet | 52% | 100% |
| Real article | 18% | 100% |
| Last 6 months | 38% | 100% |
| Wrong company (AI-judged) | 4 | 0 |
| Score spread | 1.0 | 2.0, worse |
| Ended on the template | 1 of 32 | 2 of 32, worse |

This round didn't touch the score or the choice of models, so the last two rows are most likely chance and a busier Gemini. Rounds 2 to 5 worked on both.

### Round 2: a listed skill is worth less. Kept

**Problem.** A skill that was only named, like "Skills: C++, Java, SQL", earned the same half point as related work. At Groww, the weak resume scored 4 and the average one 3.

**Change.** A skill that is only listed now earns a quarter point.

This is a rule in code, so there was no new run. The answers already saved were scored again with the new rule:

| | Baseline answers | Round 1 answers |
| --- | --- | --- |
| Better resume scored higher | 73% to 80% | 87%, no change |
| Score spread | 1.0 to 0.3 | 2.0 to 1.7 |

### Round 3: choose requirements before reading the resume. Undone

**Problem.** The AI picked different requirements each time, sometimes soft ones like "interest in the stock market".

**Change.** Tell it to choose from the job description alone and leave out nice-to-haves and personal traits.

| | Before | After |
| --- | --- | --- |
| Better resume scored higher | 87% | 87% |
| Score spread | 1.7 | 2.3, worse |
| Company facts backed | 100% | 93%, worse |

It didn't help. The choice of requirements was only part of the problem. The AI also judged the same proof differently each time.

### Round 4: a second fast model. Kept

**Problem.** In 4 of the 96 briefs so far, the first model was busy, the slower backup also failed, and the user got a basic template with no AI in it. While testing, we also found that the free tier only allows the backup, `gemini-3.8-flash`, **20 requests a day** for the whole app.

**Change.** When `gemini-3.5-flash-lite` is busy, ask `gemini-3.1-flash-lite` next. It is just as fast and has its own allowance.

| | Before | After |
| --- | --- | --- |
| Ended on the template | 1 of 32 | 0 of 32 |
| Slowest response | 39.1 s | 9.3 s |

The new model saved one brief in this run, so this is a good sign and not proof. It also wrote 5 out of 5 valid briefs when tested alone. Google may retire it from 7 May 2027.

### Round 5: judge the skill, not the industry. Kept

**Problem.** The strong resume tied with the average one at Zerodha. The AI quoted the skills list for JavaScript instead of the React screen the person had built. It also marked people down because their SQL work wasn't about payments.

**Change.** Tell it that the same work for other customers still counts, and to quote something the person did over a list of skills.

| | Before | After |
| --- | --- | --- |
| Better resume scored higher | 93% (14/15) | 100% (15/15) |
| Score spread | 1.3 | 0.7 |

No round went on the questions. They were specific to the job at least 98% of the time from the start, by the measure used here.

## What is still wrong

The first five come from the 6 jobs kept aside. They were left alone on purpose: fixing the app against those jobs would make them useless as a fair test.

1. **A wrong detail.** Ather's profit was for the July to September quarter, Q2. The brief said Q3. The source was right.
2. **Ordinary pages shown as news.** All four of Postman's items were pages from its own site, such as "Postman Blog". Being on the company's own site is not enough to be news.
3. **The same story twice.** Asian Paints' quarterly results appeared three times, once from a Hindi page. Slice's funding appeared twice, with two different valuations.
4. **A figure from nowhere.** Nykaa's Rs 80 crore profit isn't in the text of the source it points to. The fourth item the code flagged was correct: its source is in Hindi, which the code can't compare with English.
5. **Scores still move.** One resume got 3, 4 and 5 for the same job at Slice. Treat the score as a rough guide.
6. **Weak and wrong-field resumes often tie,** at 1 out of 10. The comparisons above don't include that pair.

## What to keep in mind

- These are small numbers. With 15 comparisons, one brief moves the result by 7 points.
- "Known outlet" went to 100% partly by design: the app now prefers the same list of outlets that the check uses.
- "Backed by its source" means backed by the short text the search returns, not the whole article.
- The date is the search service's best estimate. It can be the day a page was last updated.
- Only four companies were tested with all five resumes, and all four are software jobs at finance companies.
- Before and after were run on the same day, a few hours apart, so a busy hour at Gemini can affect times and retries.

## Run it again

```
npm run eval -- myrun --count              how many calls it needs, without making any
npm run eval -- myrun                      the 14 jobs
npm run eval -- myrun --held               the 6 kept aside
npm run eval:report -- myrun               the numbers
npm run eval:judge -- myrun --hand-check   the AI judge, and 20 rows to check by hand
```

The 14 jobs need 32 to 45 AI calls and up to 28 searches, and take about 8 minutes. The calls are spaced out to stay under the free limits. Every brief is saved when it is done, so if the free limit runs out, the same command carries on from there. This whole evaluation used about 260 AI calls and 96 searches.

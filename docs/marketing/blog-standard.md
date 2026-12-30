# The master blog standard

Written for everyone who makes a Medspa Milestone guide: ChatGPT (research, words, films), Claude (the blog system, checks, publishing) and Luis (approves every guide).

Luis made this the permanent standard for every future guide on 2026-12-30. It holds two things in one place: the rules we already keep, and the new production standard for films and the reading experience. Guide 013 is built to it first, as the gold standard. The other guides follow one at a time, after Luis has seen 013 on a phone.

How a guide file is written and scheduled is in [publishing-workflow.md](publishing-workflow.md). This page is what a guide has to be.

## The promise

Every article should leave the reader feeling more capable of starting her business.

If a part of a guide does not help with that, it comes out.

## 1. The rules we already keep

**Who she is.** A woman who wants a practice of her own. She often has a full-time job and a family. Her biggest fear is starting. She reads on her phone.

**The voice.**
- Luis's voice: practical, warm, careful with money.
- Plain words, fifth-grade level. Short sentences. One idea per line.
- No em dashes in anything a reader sees. The checks stop a guide that has one.
- Name the exact button to tap. Say what happened when something is done.

**The truth.**
- No invented testimonials, user numbers, savings claims, results or guarantees.
- No invented prices, vendor facts or personal experience. A price we have not checked stays blank.
- An example number is labelled as an example, next to the number.
- Every source is a page someone read. The record holds the exact claim and the date it was checked.
- Service Safety is a guide. Never "must" or "required". Send her to her state's law, her board, her insurer and the manufacturer.
- Practice footage is a practice space. It never implies a patient visit, a customer result or an open business.

**The family.**
- Ruby's experiences, family decisions and outcomes go in only after Ruby has read them.
- "The Part Nobody Talks About" posts sell nothing. They end with a question, not a button.
- A Transformation or Sacrifice story is never written from imagination. Luis supplies the real details.
- A person who can be recognized in a photo or film is held until they said yes.

**The five kinds of guide.** Every guide names one: Transformation, The Part Nobody Talks About, Real life, How-to, Money. The list is in `content/guides/pillars.json`.

**What every guide has.**
1. A short answer she can read on the first screen, without starting a video or signing up.
2. One app card in the middle of the guide (story posts leave it out).
3. At least two links to other guides and two named outside sources, inside sentences.
4. A section with the exact heading `## Common questions` (stories may skip it).
5. One question from Luis at the end ("Luis asks"), 90 letters at most.
6. The Future Founders Club invitation under the question box.
7. The free 15-minute call, described as a talk about goals and fit.
8. One task she can do tonight, written for this guide. Not the same closing line on every guide.
9. A share picture, made by `npm run guides:cards`.

**Free things.** An exercise inside an article works with no account. A free download (a PDF, a kit) asks for an email first.

**Her privacy.** Numbers she types stay on her device. Names, messages, email addresses and money she typed never go into tracking.

**Publishing.**
- A guide is live only when its status is `approved`, Luis's approval is recorded and its time has passed. Only Claude sets `approved`, after Luis says yes.
- Everything goes to the test site first. The website changes only on Luis's word, each time.
- Once Luis approves a guide it goes up right away, unless Luis gives a time.
- No thin or repeated guide to fill a day. A skipped day is fine. We are building a library worth coming back to.
- Never put a test site link in a social bio or an ad.

## 2. The film in every guide

Every film teaches one thing with pictures in 20 to 30 seconds.

**What it uses.**
- Real B-roll from our own footage, together with animated explanations.
- Moving type and animated money math. The numbers change on screen as they are spent.
- Objects that appear one at a time, as each is talked about.
- Sound effects that land with the movement.
- Smooth, calm transitions.
- A strong picture in the first two seconds.
- A closing question that makes her want to keep reading.
- It makes sense with the sound off and with no narrator.

**What it avoids.** A slideshow of text cards. Footage that is only decoration. Too many words on screen.

**The five beats.**

| Time | What it does |
| --- | --- |
| 0 to 3 seconds | Hook |
| 3 to 7 seconds | Show the problem |
| 7 to 15 seconds | Show the lesson with pictures |
| 15 to 18 seconds | Show what it leads to |
| 18 to 20 seconds | Ask the question that leads to the next decision |

**The benchmark: guide 013, "Why I Wouldn't Open a Facial Suite With $5,000".**
1. Show $5,000 in savings.
2. The $1,300 deposit leaves.
3. The first month's rent, $1,300, leaves.
4. $2,400 is left.
5. Equipment, supplies and the other costs still waiting appear one at a time.
6. It ends with "What happens if nobody books the first month?"

Realistic sound all the way through, then silence under the final question.

**Film rules that stay.**
- Every number in a film comes from its article: its prices, or a sum worked from them on screen. No new prices in a film.
- 720 by 900 (4:5). One player per guide, in the article body, at most 420 pixels wide, with controls. It never starts by itself.
- Under the player: "Read the video", the same story as text, in order. Sound is decoration. When a narrator is added, timed captions are added too.
- An AI illustration is named as one in the film's note. It never stands in for a real product or a customer result.
- A film is a review cut until Luis approves it. The record is in `content/media/videos.json`.

## 3. The reading experience

| The standard | How a guide does it |
| --- | --- |
| Relevant editorial photography | Real photos from our own footage through the media pipeline. No stock faces, no replacement art without asking. |
| Interactive examples and small exercises | One of the demos, or a small exercise she fills in on her own device. Ask Claude for a new one. |
| Personal ideas for what to read next | She taps where she is right now and gets one guide for that. No account, nothing saved about her. |
| Stronger emotional storytelling | Luis's real moments, in Luis's own words, checked by Luis. Ruby's parts checked by Ruby. |
| A natural tie to the app | One app card where the article reaches the thing the app does. Never a feature that is not live. |
| The Future Founders Club invitation | Under the question box on every guide. |
| Tracking | Film finished, article read to the end, and taps on to the next guide. Counts only, never her words or numbers. |

## 4. Our identity

Premium, warm, approachable and educational.

Plum, cream, champagne gold and rose. Cormorant Garamond for titles, Plus Jakarta Sans for text. The same look as the rest of medspamilestone.com.

## 5. Before a guide goes to Luis

- [ ] The short answer is on the first phone screen.
- [ ] The film follows the five beats and makes sense with the sound off.
- [ ] Every number in the film and in the exercise is in the article, with its source or the word "example".
- [ ] One exercise works with no account and sends nothing.
- [ ] One app card, two guide links, two named sources.
- [ ] "Luis asks", the Club invitation and the 15-minute call are there.
- [ ] The closing task belongs to this guide.
- [ ] It was opened on a phone at 375 pixels wide: no sideways scroll, links work, the film plays.
- [ ] `npm run guides:check` passes with no errors.
- [ ] Luis got a phone preview. Nothing is published without Luis's yes.

## 6. Order of work

1. Guide 013 first. Luis sees the working phone preview and the finished film.
2. Only then the other guides, one at a time, so we can tell which change helped.
3. Every new guide starts at this standard.

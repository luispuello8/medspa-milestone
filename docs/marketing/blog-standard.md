# The master blog standard

Written for everyone who makes a Medspa Milestone guide: ChatGPT (research, words, films), Claude (the blog system, checks, publishing) and Luis (approves every guide).

Luis made this the permanent standard for every future guide on 2026-12-30. It holds two things in one place: the rules we already keep, and the new production standard for films and the reading experience. Guide 013 was built to it first, as the gold standard. On 2026-12-30 Luis reviewed 013 and asked for guides 001 to 012 to be brought up to it too (Build 361).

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
- **A picture has to fit the words next to it.** Look at everything in the photo, not only the part you like. A machine in the corner does not belong in a guide about opening without machines. If no photo of ours fits, use none (Luis, 2026-12-31).

**The five kinds of guide.** Every guide names one: Transformation, The Part Nobody Talks About, Real life, How-to, Money. The list is in `content/guides/pillars.json`.

**What every guide has.**
1. A short answer she can read on the first screen, without starting a video or signing up.
2. One app card in the middle of the guide (story posts leave it out).
3. At least two links to other guides and two named outside sources, inside sentences.
4. A section with the exact heading `## Common questions` (stories may skip it).
5. One question from Luis at the end ("Luis asks"), 90 letters at most.
6. The Future Founders Club invitation under the question box.
7. The free 15-minute call. It is about her goals, what is in her way, and whether we are a good fit. It is never described as a session on her numbers.
8. One task she can do tonight, written for this guide. Not the same closing line on every guide.
9. A share picture, made by `npm run guides:cards`.
10. A clear takeaway at the end of every exercise, in one line: what she knows now that she did not know before. Guide 013: "You now know how much money you'll have left after getting the keys." From guide 019 on, she can also keep what she made: one Save button that works with no account and sends nothing to us.

**Free things.** An exercise inside an article works with no account. A free download (a PDF, a kit) asks for an email first.

**Her privacy.** Numbers she types stay on her device. Names, messages, email addresses and money she typed never go into tracking.

**Publishing.**
- A guide is live only when its status is `approved`, Luis's approval is recorded and its time has passed. Only Claude sets `approved`, after Luis says yes.
- Everything goes to the test site first. The website changes only on Luis's word, each time.
- Once Luis approves a guide it goes up right away, unless Luis gives a time.
- **The pace: up to two guides a day.** This is the target from now on, not only until January 2. Quality comes first: a guide goes up when it passes the list in part 5 and Luis has said yes. An empty slot is fine. A thin or repeated guide to fill one is not. We are building a library worth coming back to.
- Never put a test site link in a social bio or an ad.

## 2. The film, when we have one

**A film is optional.** Luis, 2026-12-30: a guide does not need a film. Use one when we have it. A guide never waits for a film, and everything below applies only to guides that have one.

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
| 18 to 22 seconds | Ask the question that leads to the next decision, and leave time to read it |

**The benchmark: guide 013, "Why I Wouldn't Open a Facial Suite With $5,000".**
1. Show $5,000 in savings.
2. The $1,300 deposit leaves.
3. The first month's rent, $1,300, leaves.
4. $2,400 is left.
5. Equipment, supplies and the other costs still waiting appear one at a time.
6. It ends with "What happens if nobody books the first month?"

Realistic sound all the way through, then silence under the final question.

**Big enough to read on a phone.** The film is 720 wide and a phone shows it at about half that. So nothing she needs to read is smaller than 28, prices are 40 or more, and small labels are never under 22. Look at it at 375 pixels wide before anyone else does.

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
| Interactive examples and small exercises | One of the demos, or `:::demo my-line`: a sentence she finishes, or one tap that gives her one step. Her words stay on her device. Every number exercise shows cents when there are cents, so the number and the answer under it always agree. |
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
- [ ] If there is a film, it follows the five beats and makes sense with the sound off.
- [ ] Every number in the film (if there is one) and in the exercise is in the article, with its source or the word "example".
- [ ] One exercise works with no account and sends nothing.
- [ ] One app card, two guide links, two named sources.
- [ ] "Luis asks", the Club invitation and the 15-minute call are there.
- [ ] The closing task belongs to this guide.
- [ ] It was opened on a phone at 375 pixels wide: no sideways scroll, links work, and the film plays if there is one.
- [ ] `npm run guides:check` passes with no errors.
- [ ] Luis got a phone preview. Nothing is published without Luis's yes.

## 6. Order of work

1. Guide 013 came first (Builds 359 and 360).
2. Guides 001 to 012 followed in Build 361, on Luis's word.
3. Every new guide starts at this standard, with or without a film. When there is one, the film kit draws a film from a short script: the words, the numbers and the clips.

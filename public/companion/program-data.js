/* Before You're Ready: the 90-day program, as data (Build 303, test site only).

   This file holds the words and the order. It has no screens and saves nothing.
   The screens are in program.js. The sums are in program-math.js.

   THE CURRICULUM IS THE FRAME (Lu, December 28, 2026). Six phases, 47 modules. Every module has what we teach
   and one confidence challenge. Both are the founder's words: change them only when he changes the curriculum.

   To add a module she can play:
     1. Add an entry to LESSONS with its module number `n`.
     2. Add its steps to FLOW (the names are the step functions in program.js).
     3. Add the line under the challenge to HOW, its last screen to DONE and its name to MADE.
     4. An answer she taps goes in PICKS (her plan keeps its position: add at the end, never reorder or remove).
     5. If it writes a post, add its two names to POST and its lines to make() in program.js.
     6. A challenge that is something she sets up (a profile), not a file she keeps, gets its lines in DOING.
   A module with no entry in LESSONS still shows on My Path, with its challenge, and does not open.

   Copy rules: plain words, short lines, no em dashes. Nothing here says "must" or "required". */
(function (root, make) {
  'use strict';
  var data = make();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.MMProgramData = data;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* Six phases. `m` is the list of modules: [what we teach, confidence challenge]. `cp` is the coaching checkpoint. */
  var PHASES = [
    { n: 'Discover yourself', d: 'Days 1 to 14', w: 'Direction', tools: 'Google Drive, Calendar, Notes, ChatGPT',
      cp: 'You and Luis look at who you are, what you want and where you need support.',
      m: [['Welcome, onboarding and personal assessment', 'Record a private introduction'], ['Your dream, motivations and lifestyle', 'Explain why you want your own business'], ['Strengths, weaknesses and limiting beliefs', 'Identify something you’re afraid to do'], ['Time management and organization', 'Document your first work session'], ['Understanding licenses and professional limitations', 'Record something you learned'], ['Exploring different business models', 'Explain your ideal working environment']] },
    { n: 'Build your identity', d: 'Days 15 to 30', w: 'Clarity', tools: 'Pinterest, Canva, domain registrars, Google Workspace, password managers',
      cp: 'You review your brand, your customer, your message and your online presence together.',
      m: [['Market and competitor research', 'Capture research B-roll'], ['Identifying your ideal customer', 'Describe who you want to help'], ['Brand positioning and messaging', 'Write your founder story'], ['Brand personality and inspiration', 'Create a vision board'], ['Naming your business', 'Document the naming process'], ['Domains, handles and digital ownership', 'Record your first voiceover'], ['Business email and account security', 'Explain your latest milestone'], ['Canva, colors, fonts and visual identity', 'Create your first branded design']] },
    { n: 'Become visible', d: 'Days 31 to 45', w: 'Confidence', tools: 'Instagram, TikTok, CapCut, Canva, Buffer',
      cp: 'You look at your real content, find what comes naturally, and set a posting routine you can keep.',
      m: [['Setting up social media profiles', 'Complete your public profile'], ['Understanding content pillars', 'Develop 20 content ideas'], ['Photography, lighting and framing', 'Capture intentional B-roll'], ['Canva carousels and educational content', 'Publish your first educational post when ready'], ['Basic video editing', 'Edit a 10-second Reel'], ['Hooks, captions and storytelling', 'Record an educational voiceover'], ['Speaking naturally on camera', 'Record your first talking head'], ['Scheduling and consistency', 'Prepare one week of content']] },
    { n: 'Understand your business', d: 'Days 46 to 60', w: 'Knowledge', tools: 'Google Sheets, vendor resources, financial calculators',
      cp: 'You review your services, what you plan to buy, your numbers and what you could really earn.',
      m: [['Product knowledge and professional brands', 'Explain something you learned about a product'], ['Vendors and opening order requirements', 'Contact your first representative'], ['Equipment research and purchasing decisions', 'Explain why you’re postponing a purchase'], ['Building a service menu', 'Describe your proposed signature service'], ['Cost per service and profitability', 'Explain a cost you hadn’t considered'], ['Pricing and competitive positioning', 'Practice communicating your price'], ['Startup costs and monthly overhead', 'Build your first business budget'], ['Break-even and income replacement', 'Explain your financial goals']] },
    { n: 'Make it real', d: 'Days 61 to 75', w: 'Business infrastructure', tools: 'Government business portals, IRS resources, bookkeeping software, Canva floor plans',
      cp: 'You decide what you’re ready to do, what a professional should check, and what should wait.',
      m: [['Business structures and registration', 'Explain what you’ve researched'], ['EIN and tax registration', 'Create an educational voiceover'], ['Banking and bookkeeping', 'Establish a financial organization routine'], ['Insurance and risk management', 'Request and compare quotes'], ['Home studios, suites and commercial spaces', 'Document a room evaluation'], ['Lease considerations and facility requirements', 'Practice speaking with a landlord'], ['Floor plans, furniture and inventory', 'Design your future treatment room'], ['Professional compliance and operational readiness', 'Identify your outstanding requirements']] },
    { n: 'Prepare to launch', d: 'Days 76 to 90', w: 'Execution', tools: 'Square, GlossGenius, website builders, Google Business Profile, client management software',
      cp: 'You review your whole business foundation and set your next 90-day plan.',
      m: [['Choosing booking software', 'Create a practice booking page'], ['POS systems and accepting payments', 'Practice a checkout experience'], ['Websites and local search visibility', 'Create a simple landing page'], ['Policies, forms and client communication', 'Practice answering an inquiry'], ['Client acquisition and relationship building', 'Introduce yourself to a local business'], ['Client experience and retention', 'Rehearse your customer journey'], ['Prelaunch marketing and waitlists', 'Record your business introduction'], ['Opening readiness and next steps', 'Present your business plan'], ['Graduation and personal reflection', 'Compare your first video with today’s']] }
  ];

  /* Lesson 01, her starting point: one question for each of the ten areas in the curriculum's assessment.
     [key, area, question, options]. `plan` on a question names what her plan may already hold, so she is never asked twice
     (program.js reads it): 'role', 'budget' or 'date'. */
  var QUESTIONS = [
    { k: 'pro', area: 'Professional experience', q: 'What are you right now?', o: ['Student', 'Esthetician', 'Registered nurse', 'Nurse practitioner', 'Injector'], plan: 'role' },
    { k: 'biz', area: 'Business experience', q: 'Have you ever run a business?', o: ['Yes', 'A small side thing', 'Never'] },
    { k: 'money', area: 'Financial readiness', q: 'What could you put into this right now?', o: ['Almost nothing yet', 'A little each month', 'I have some saved', 'I’d rather not say'], plan: 'budget' },
    { k: 'tech', area: 'Digital literacy', q: 'How are you with apps and websites?', o: ['I figure things out', 'I get by', 'Someone has to show me'] },
    { k: 'mkt', area: 'Marketing experience', q: 'Have you ever posted for a business?', o: ['Yes, a lot', 'A few times', 'Never'] },
    { k: 'cam', area: 'Camera confidence', q: 'How does recording yourself feel?', o: ['Fine', 'Nervous, but I’ll try', 'I’d rather not'] },
    { k: 'time', area: 'Personal circumstances', q: 'How much time do you have most weeks?', o: ['About 5 minutes a day', 'About 30 minutes a week', 'A few hours a week'] },
    { k: 'when', area: 'Opening timeline', q: 'When would you like to open?', o: ['In 3 months', 'In 6 months', 'In about a year', 'I don’t know yet'], plan: 'date' },
    { k: 'learn', area: 'Learning preferences', q: 'How do you learn best?', o: ['Show me an example', 'Let me read it', 'Walk me through it'] },
    { k: 'fear', area: 'Emotional barriers', q: 'What worries you most?', o: ['Being judged', 'Failing', 'It not being perfect', 'Money'] }
  ];

  /* What her answers change. Each line is only what the app really does today. */
  var PLAN = {
    time: { 'About 5 minutes a day': ['Small steps', 'Do one step, then stop. Your answers are kept.'], 'About 30 minutes a week': ['A steady pace', 'One lesson a sitting is plenty.'], 'A few hours a week': ['Room to go deeper', 'Nothing is locked. Do more when you feel like it.'] },
    cam: { 'Fine': ['Challenges on video', 'You’re okay on camera, so we start there.'], 'Nervous, but I’ll try': ['Private challenges first', 'Nobody sees them but you.'], 'I’d rather not': ['Your voice first', 'No face until you want to.'] },
    learn: { 'Show me an example': ['Examples first', 'When there’s an example, you see it before your turn.'], 'Let me read it': ['Short reading', 'Each step is a few plain lines.'], 'Walk me through it': ['One step at a time', 'Every lesson walks you through it.'] },
    fear: { 'Being judged': ['Nothing is public', 'Unless you choose to post it.'], 'Failing': ['You can’t fail this', 'You only move forward.'], 'It not being perfect': ['Done beats perfect', 'We’ll remind you.'], 'Money': ['Know what can wait', 'So you don’t spend too soon.'] }
  };

  /* The modules she can play today. n: module number. t: the friendly title. m: minutes. img: one of our own pictures.
     get: the finished thing she leaves with. hook and sub: the first screen. video: a short video from Luis, when there is one. */
  var LESSONS = {
    intro: { n: 1, t: 'Say hello to your Day 90 self', m: 3, img: '/images/vision-candle.webp', get: 'Your starting point, and your first challenge done', video: '' },
    why: { n: 2, t: 'Find the words for your why', m: 8, img: '/images/candle-01/scene-skin.webp', get: 'Your why in your own words, saved for your first post', hook: 'Before the name and the logo, know your reason.', sub: 'Tap a few answers. We’ll put it into words with you.', video: '' },
    self: { n: 3, t: 'Name what you bring, and what scares you', m: 6, img: '/images/candle-01/scene-peels.webp', get: 'Your strengths card, and a first small step for the thing that scares you', hook: 'You already have more than you think.', sub: 'A few taps. We’ll show you where your path works on the hard parts.', video: '' },
    time: { n: 4, t: 'Make time your way', m: 3, img: '/images/vision-candle.webp', get: 'A weekly time on your calendar', hook: 'A small time you keep beats a big time you miss.', sub: 'Pick a day, a start time and how long. We’ll make the calendar event.', video: '' },
    lic: { n: 5, t: 'Ask what your license allows', m: 6, img: '/images/hero-message-scene.webp', get: 'An email to your state board, ready to send', hook: 'Don’t guess what you can offer. Ask, and keep the answer.', sub: 'Tap an answer. We’ll write the email.', video: '' },
    model: { n: 6, t: 'Picture where you’ll work', m: 5, img: '/images/items/bed.webp', get: 'Your options side by side, and a post about the room you picture', hook: 'You don’t have to sign anything to picture it.', sub: 'See the ways to have your own room, side by side.', video: '' },
    market: { n: 7, t: 'See what’s already near you', m: 10, img: '/images/hero-message-scene.webp', get: 'Your market card: the prices you saw, and the gap you could fill', hook: 'You’re not copying anyone. You’re looking for the gap.', sub: 'Look at three places near you. We’ll turn what you find into one card.', video: '' },
    client: { n: 8, t: 'Picture the person you’re for', m: 6, img: '/images/items/linens.webp', get: 'Your client card, and the words for who you help', hook: 'You can’t talk to everyone. Start with one person.', sub: 'Four taps. We’ll put them on a card for you.', video: '' },
    story: { n: 9, t: 'Say what you do in one line', m: 6, img: '/images/ember/welcome-staircase.webp', get: 'Your one line, and your founder story', hook: 'One clear line beats ten clever ones.', sub: 'Two taps. We’ll write your line and your story from what you’ve told us.', video: '' },
    board: { n: 10, t: 'Find your look and feel', m: 6, img: '/images/candle-01/illustrations/facial.webp', get: 'Your vision board: your colors, your words and your pictures', hook: 'Before the logo, find the feeling.', sub: 'Three taps. We’ll build your board.', video: '' },
    name: { n: 11, t: 'Try a name on', m: 6, img: '/images/candle-01/illustrations/skincare.webp', get: 'Your name on your menu, and a post that asks people to help you pick', hook: 'A good name is easy to say and easy to spell.', sub: 'Type a name or two. We’ll show you how each one looks.', video: '' },
    web: { n: 12, t: 'Line up your name online', m: 6, img: '/images/hero-message-scene.webp', get: 'A web address and a handle to look up, and your first voiceover', hook: 'Get your name online before you print it anywhere.', sub: 'We’ll turn your name into a web address and a handle. You look them up.', video: '' },
    inbox: { n: 13, t: 'Give your business its own inbox', m: 6, img: '/images/items/storage.webp', get: 'Your business email picked, an address and a signature to copy, and the steps that lock it up', hook: 'Your business needs its own inbox.', sub: 'Pick where it lives. Then lock the door behind you.', video: '' },
    kit: { n: 14, t: 'Build your brand kit', m: 7, img: '/images/candle-01/illustrations/education.webp', get: 'Your colors with their codes, your lettering, and your first design as a picture', hook: 'A few colors and two fonts. That’s a brand.', sub: 'We’ll put yours in one place. Then we make your first design.', video: '' },
    social: { n: 15, t: 'Set up your profile', m: 6, img: '/images/ember/welcome-staircase.webp', get: 'Your profile, ready to paste: your name, your handle, your bio and your picture', hook: 'Your profile is your front door.', sub: 'You already made every part of it. We’ll put it together.', video: '' },
    pillars: { n: 16, t: 'Find your content pillars', m: 7, img: '/images/hero-message-scene.webp', get: 'Your four content pillars, and 20 ideas written from your own answers', hook: 'You already know what to post.', sub: 'You said it in your first lessons. We sorted it into four pillars and 20 ideas.', video: '' },
    light: { n: 17, t: 'Use the light you have', m: 6, img: '/images/candle-01/illustrations/serum.webp', get: 'An eye for light and framing, and your first three clips planned', hook: 'Good light is free.', sub: 'A window and your phone are enough. First, train your eye.', video: '' },
    teach: { n: 18, t: 'Teach one small thing', m: 8, img: '/images/candle-01/illustrations/education.webp', get: 'Your first carousel, written in your own words and shown in your colors', hook: 'You know things people wish they knew.', sub: 'Pick one small thing. We’ll shape it into slides.', video: '' },
    reel: { n: 19, t: 'Cut your first Reel', m: 7, img: '/images/candle-01/illustrations/kit.webp', get: 'Your first Reel planned: three clips, ten seconds and your words on top', hook: 'Ten seconds is enough.', sub: 'Three short clips, with your words on top. We’ll plan the cut.', video: '' },
    hooks: { n: 20, t: 'Open with a hook', m: 8, img: '/images/candle-01/illustrations/moisturiser.webp', get: 'A hook, a short script and a caption for your first voiceover', hook: 'The first line does the work.', sub: 'Pick how you open. Then we keep the rest short.', video: '' },
    talk: { n: 21, t: 'Say it to one person', m: 7, img: '/images/candle-01/illustrations/mask.webp', get: 'A 20-second script in your own words, and a warm-up', hook: 'Talk to one person.', sub: 'Not to a camera. To one person. Twenty seconds is plenty.', video: '' },
    week: { n: 22, t: 'Plan a week you can keep', m: 6, img: '/images/vision-candle.webp', get: 'Your first week of posts, on days you picked', hook: 'A small week you keep beats a big week you miss.', sub: 'Pick how many posts. Pick the day you start. We lay out your week.', video: '' },
    use: { n: 23, t: 'Build your facial, one bottle at a time', m: 8, img: '/images/candle-01/illustrations/cleanser.webp', get: 'How many facials are in each bottle, and what each one costs you', hook: 'A cheaper bottle can cost you more per facial.', sub: 'Keep one or keep several. We count the facials for you.', video: '' },
    reps: { n: 24, t: 'Send one short message', m: 6, img: '/images/candle-01/illustrations/supply.webp', get: 'What your brands ask before a first order, and one message ready to send', hook: 'It starts with one short message.', sub: 'See what your brands ask before a first order. Pick your questions. We write the message.', video: '' },
    gear: { n: 25, t: 'Wait on purpose', m: 6, img: '/images/candle-01/illustrations/device.webp', get: 'What can wait, and your own reason for waiting on it', hook: 'Not buying yet is a decision too.', sub: 'See what you open with and what can wait. Pick one thing. Say why you’re waiting.', video: '' },
    reg: { n: 31, t: 'Pick who helps you register', m: 6, img: '/images/ember/welcome-staircase.webp', get: 'Who helps you set up your business, and your questions for them', hook: 'You don’t pick your business type alone.', sub: 'See who can help. Pick your questions. Find where your state files it.', video: '' },
    ein: { n: 32, t: 'Know what an EIN is before you need one', m: 6, img: '/images/hero-message-scene.webp', get: 'Your EIN sheet, and a voiceover script', hook: 'It’s a tax number for your business. And it’s free.', sub: 'One tap. We’ll tell you what to have ready.', video: '' },
    bank: { n: 33, t: 'Give your business money its own home', m: 6, img: '/images/candle-01/illustrations/education.webp', get: 'Your questions for the bank, and a small weekly money routine', hook: 'Keep your business money apart from your own.', sub: 'See what to bring to the bank. Pick your questions. Set a small weekly routine.', video: '' },
    ins: { n: 34, t: 'Ask for your first insurance quotes', m: 6, img: '/images/items/storage.webp', get: 'Your quote request, ready to send to two insurers', hook: 'The insurer’s clock is not yours. So ask early.', sub: 'See what your plan keeps on file. Pick your questions. Copy your request.', video: '' },
    tour: { n: 35, t: 'Look at your first real room', m: 6, img: '/images/items/stool.webp', get: 'Your list for a room visit, and one room on record', hook: 'You can’t pick a room from a photo.', sub: 'See what your plan looks for. Know what to bring back. Then visit one.', video: '' },
    land: { n: 36, t: 'Say your questions to a landlord', m: 6, img: '/images/items/task-light.webp', get: 'Your questions for a landlord, ready to say', hook: 'Ask before you sign. Not after.', sub: 'See what your plan asks. See where the rent goes. Then say your questions once.', video: '' },
    draw: { n: 37, t: 'Draw your room on one page', m: 6, img: '/images/items/trolley.webp', get: 'Your room on one page, and what goes in it', hook: 'Design the room before you buy for it.', sub: 'See how it should feel. See what goes in it. Then draw it.', video: '' },
    onfile: { n: 38, t: 'See what’s still open', m: 6, img: '/images/vision-candle.webp', get: 'Your open list, and where each one stands', hook: 'You don’t need it all done. You need to know what’s open.', sub: 'See what your plan keeps on file. Learn the three places a record can stand. Then say where yours stand.', video: '' },
    book: { n: 39, t: 'Pick the tool clients book you with', m: 7, img: '/images/hero-message-scene.webp', get: 'Your booking tool, and what to ask before you pay', hook: 'One link. That’s how a client books you.', sub: 'See what a booking tool does for you. Pick the one you’ll use. Know what to ask before you pay.', video: '' },
    pay: { n: 40, t: 'Get ready to take a card', m: 6, img: '/images/candle-01/illustrations/education.webp', get: 'What comes before your first card payment, and what to check', hook: 'Getting paid should feel easy. For both of you.', sub: 'See what comes first. Read what your tool lists about fees. Then practice one checkout.', video: '' },
    site: { n: 41, t: 'Put your one page together', m: 7, img: '/images/hero-message-scene.webp', get: 'What your page needs, and your own words for it', hook: 'You don’t need a website yet. You need one page.', sub: 'See what your plan asks of your page. Gather the words you already wrote. Then put a simple page together.', video: '' },
    reply: { n: 42, t: 'Answer your first inquiry', m: 7, img: '/images/ember/welcome-staircase.webp', get: 'The policy your plan asks for, what it says about forms, and a reply in your words', hook: 'One day soon, someone will ask how to book.', sub: 'See the policy your plan asks you to set. See what it says about forms. Then practice one reply.', video: '' },
    local: { n: 43, t: 'Say hello to one local business', m: 6, img: '/images/vision-candle.webp', get: 'Where to start, a hello in your words, and what to do after', hook: 'Someone near you already sees your client every week.', sub: 'Pick one business near your client. Get a short hello ready, in your words. Then go say it.', video: '' },
    visit: { n: 44, t: 'Walk one visit, start to finish', m: 7, img: '/images/candle-01/illustrations/facial.webp', get: 'Every stop of one visit, what brings people back, and the rehearsal step in your plan', hook: 'A client’s visit starts long before your door.', sub: 'See one visit from the first tap to the goodbye. See what you said brings people back. Then walk it once with a friend.', video: '' },
    soon: { n: 45, t: 'Tell people before you open', m: 7, img: '/images/ember/welcome-staircase.webp', get: 'Places to say it, your opening soon in your words, and a waitlist you keep yourself', hook: 'People can only wait for you if they know you’re coming.', sub: 'See where you can already say it. Get a short opening soon, in your words. Keep a small list of who wants to hear first.', video: '' },
    binder: { n: 46, t: 'See your whole plan in one place', m: 8, img: '/images/items/storage.webp', get: 'Your nine chapters as they stand today, your plan in a few lines, and your next step', hook: 'You’ve built more than you think.', sub: 'See where each part of your plan stands. Read it in a few lines. Then say it out loud.', video: '' },
    grad: { n: 47, t: 'Meet your Day 90 self', m: 6, img: '/images/vision-candle.webp', get: 'What the 90 days were for, your next step, and your Day 1 words next to today’s', hook: 'Look how far you’ve come.', sub: 'See what the 90 days were for. See what comes next. Then say hello one more time.', video: '' }
  };
  var ORDER = ['intro', 'why', 'self', 'time', 'lic', 'model', 'market', 'client', 'story', 'board', 'name', 'web', 'inbox', 'kit', 'social', 'pillars', 'light', 'teach', 'reel', 'hooks', 'talk', 'week', 'use', 'reps', 'gear', 'reg', 'ein', 'bank', 'ins', 'tour', 'land', 'draw', 'onfile', 'book', 'pay', 'site', 'reply', 'local', 'visit', 'soon', 'binder', 'grad'];

  /* The steps of each module, in order. Every module ends with its confidence challenge. */
  var FLOW = {
    intro: ['plan', 'd1note', 'd1luis', 'd1how', 'd1try', 'd1rec'],
    why: ['hook', 'w1', 'w2', 'w3', 'post', 'chal', 'when'],
    self: ['hook', 'g1', 'g2', 'g3', 'mine', 'post', 'f1', 'chal', 'when'],
    time: ['hook', 'held', 'chal'],
    lic: ['hook', 'l1', 'l2', 'mail', 'chal'],
    model: ['hook', 'side', 'r1', 'post', 'chal', 'when'],
    market: ['hook', 'look', 'best', 'gap', 'card', 'post', 'chal', 'when'],
    client: ['hook', 'c1', 'c2', 'c3', 'c4', 'meet', 'post', 'chal', 'when'],
    story: ['hook', 'p1', 'p2', 'line', 'post', 'chal', 'when'],
    board: ['hook', 'b1', 'b2', 'b3', 'vis', 'post', 'chal', 'when'],
    name: ['hook', 'k1', 'names', 'tryon', 'post', 'chal', 'when'],
    web: ['hook', 'ideas', 'own', 'post', 'chal', 'when'],
    inbox: ['hook', 'home', 'addr', 's1', 'lock', 'post', 'chal', 'when'],
    kit: ['hook', 'kit', 'ty', 'design', 'post', 'chal', 'when'],
    social: ['hook', 'app', 'bio', 'prof', 'chal'],
    pillars: ['hook', 'four', 'twenty', 'three', 'chal'],
    light: ['hook', 'eye', 'clips', 'chal'],
    teach: ['hook', 'topic', 'points', 'deck', 'chal'],
    reel: ['hook', 'trim', 'say', 'cut', 'chal'],
    hooks: ['hook', 'opener', 'short', 'caption', 'chal'],
    talk: ['hook', 'toone', 'say20', 'warm', 'chal'],
    week: ['hook', 'pace', 'myweek', 'stick', 'chal'],
    use: ['hook', 'find', 'cmp', 'added', 'post', 'chal', 'when'],
    reps: ['hook', 'vendor', 'repqs', 'repnote', 'chal'],
    gear: ['hook', 'canwait', 'gearwhy', 'gearsay', 'chal'],
    reg: ['hook', 'reghelp', 'regqs', 'regsay', 'chal'],
    ein: ['hook', 'e1', 'sheet', 'post', 'chal', 'when'],
    bank: ['hook', 'bankopen', 'bankqs', 'bankask', 'nums', 'routine', 'chal'],
    ins: ['hook', 'inswhat', 'inswho', 'insqs', 'insask', 'chal'],
    tour: ['hook', 'tourwant', 'tourlook', 'tourback', 'tourroad', 'chal'],
    land: ['hook', 'landask', 'landrent', 'landsign', 'landsay', 'chal'],
    draw: ['hook', 'drawfeel', 'drawlist', 'drawbuy', 'drawroad', 'chal'],
    onfile: ['hook', 'filewhat', 'filestand', 'fileroad', 'chal'],
    book: ['hook', 'bookjobs', 'bookpick', 'bookask', 'bookroad', 'chal'],
    pay: ['hook', 'payfirst', 'paycost', 'payroad', 'chal'],
    site: ['hook', 'sitewhy', 'sitesay', 'siteroad', 'chal'],
    reply: ['hook', 'replyrule', 'replyform', 'replysay', 'replyroad', 'chal'],
    local: ['hook', 'localwho', 'localsay', 'localway', 'chal'],
    visit: ['hook', 'visitmap', 'visitback', 'visitroad', 'chal'],
    soon: ['hook', 'soonwho', 'soonsay', 'soonroad', 'chal'],
    binder: ['hook', 'binderwhere', 'binderplan', 'bindernext', 'bindersay', 'chal'],
    grad: ['hook', 'gradsay', 'gradnext', 'gradthen', 'chal']
  };

  /* One plain line under each challenge. */
  var HOW = {
    intro: 'Say hello to the you on Day 90. You’ll watch this again at the end.',
    why: 'Read your words out loud, once.',
    self: 'Say it out loud, once. Naming it is the brave part.',
    time: 'Take one photo of where you’ll work. A desk, a couch, the kitchen table.',
    lic: 'Say one thing you learned today.',
    model: 'Say it like you’re showing a friend around.',
    market: 'B-roll is short clips with no talking. Three clips, about five seconds each.',
    client: 'Say it like you’re telling a friend about them.',
    story: 'It’s written. Now make it yours: read your story out loud, once.',
    board: 'Your board is made. Now find one real thing near you that matches it, and take its photo.',
    name: 'Tell it like a story: the names you tried, and the one you keep coming back to.',
    web: 'Your first voiceover. Your voice, no face. Read it like you’re telling a friend.',
    inbox: 'One milestone, in your own words. What you did, and why it matters to you.',
    kit: 'Make one yourself, with your codes and your lettering. Or keep the one we made. Both count.',
    social: 'It doesn’t need to be perfect. You can change every part of it later.',
    pillars: 'They’re a start, not a script. Change any of them until they sound like you.',
    light: 'Five seconds each. No talking. Stand by a window and hold still.',
    teach: 'Make it first. Post it when you’re ready, not before.',
    reel: 'Edit it on your phone. Post it when you’re ready, not before.',
    hooks: 'Voice only. No face needed. You can lay it over your clips later.',
    talk: 'Three takes. Keep the one that sounds like you.',
    week: 'One sitting. Get each post ready, then post them one at a time.',
    use: 'Say what surprised you, in your own words.',
    reps: 'One brand. One message. Their contact form or their email.',
    gear: 'Say what you’re waiting on, and why. Out loud, once.',
    reg: 'Say what you’ve learned, and what you’ll ask. Out loud, once.',
    ein: 'Read it like you’re telling a friend. Your voice, no face.',
    bank: 'Set it up once. Then do it one time, this week.',
    ins: 'Send it to two. Compare when they answer.',
    tour: 'One room is enough. Tap what it has while you stand in it.',
    land: 'Say it like you’re standing in the doorway. Out loud, once.',
    draw: 'One page is enough. Boxes and labels, not art.',
    onfile: 'One record at a time. “I haven’t asked yet” is a fine answer.',
    book: 'A trial is for looking around. You don’t owe anyone a yes.',
    pay: 'You’re the client today. Notice what feels slow.',
    site: 'A plain page that works is enough for today.',
    reply: 'Say your reply out loud, the way you’d say it on the phone.',
    local: 'One business. One short hello.',
    visit: 'One friend. One visit, start to finish.',
    soon: 'Say it like you’re telling a friend.',
    binder: 'About a minute. Your plan, out loud.',
    grad: 'About two minutes. One more hello.'
  };
  /* What the finished-module screen says. */
  /* The first challenge (Build 366, the founder's direction of December 31): it feels like sitting down with Luis,
     not like an assignment. A note from him, him going first, her choice of voice or camera, one sentence at a
     time, her own recorder, then the candle. One decision on each screen.
     clip   Luis's own blooper. While src is empty the "Let me go first" screen is not shown at all, and nothing says
            there is a video. Never a stand-in face. line: his own words about this clip, true of this clip.
     tries  what she could say: two short lines each. {name} is her first name. */
  var DAY1 = {
    note: ['A little message to your future self.', [
      'I know how uncomfortable this might feel. I hated hearing my own voice when I started, too.',
      'Nobody has to see this. You don’t have to post it. You don’t even have to get it right.',
      'I just want you to remember who you were when you started.',
      'On Day 90, you’ll understand why.']],
    clip: { src: '', poster: '', line: '' },
    ways: [['voice', 'Just my voice', 'No face. No video.'], ['video', 'On camera', 'Talk to it like a friend.']],
    tries: [
      ['Hi, I’m {name}, and I want to open my own skincare studio.', 'Today I’m starting.'],
      ['Hi, I’m {name}, and I’m opening my first skincare studio.', 'I’m nervous. I’m doing it anyway.'],
      ['Hi, I’m {name}. One day I want something of my own.', 'This is Day 1.']],
    rec: { voice: 'Open your phone’s voice recorder. Say your two lines. Then come back here.', video: 'Open your phone’s camera and turn it to face you. Say your two lines. Then come back here.' },
    oops: 'Did you mess up? Keep it anyway. That’s the part you’ll love on Day 90.',
    keep: { voice: 'Keep that recording on your phone. On Day 90, listen back and hear how far you’ve come.', video: 'Keep that recording on your phone. On Day 90, watch it back and see how far you’ve come.' },
    later: 'This will be here when you’re ready. Open My Path and tap Lesson 01.'
  };

  var DONE = { intro: 'Day 1 is done.', why: 'You know your why.', self: 'You named it.', model: 'You can picture it.', market: 'You’ve seen what’s out there.', client: 'You know who you’re for.', story: 'You have your story.', board: 'You can see it now.', name: 'It has a name to try.', web: 'You know what’s yours to own.', inbox: 'You know how to lock it up.', kit: 'It looks like yours now.', social: 'Your profile is ready.', pillars: 'You know what to post.', light: 'You know where to stand.', teach: 'You taught one small thing.', reel: 'You know how to cut a Reel.', hooks: 'You know how to open.', talk: 'You said it to one person.', week: 'Your first week is planned.', reps: 'You asked.', gear: 'You chose to wait.', reg: 'You know who to ask.', use: 'You know your number.', lic: 'Your question is ready.', time: 'That time is yours.', ein: 'You know what an EIN is.', bank: 'Your money has a routine.', ins: 'You know what to ask an insurer.', tour: 'You know what to look for in a room.', land: 'You know what to ask a landlord.', draw: 'You know what goes in your room.', onfile: 'You know what’s still open.', book: 'You know how clients will book you.', pay: 'You know what paying you feels like.', site: 'You know what your page says.', reply: 'You know what you’ll say.', local: 'You know how to say hello.', visit: 'You know every stop of the visit.', soon: 'You know how to say you’re coming.', binder: 'You can say your plan out loud.', grad: 'You’ve seen how far you’ve come.' };
  /* What each finished module is called on a coaching checkpoint and in My Content. */
  var MADE = { intro: 'My private introduction', why: 'My why, in words', self: 'My strengths, and my first small step', model: 'The kind of space I picture', market: 'My market card', client: 'My client card', story: 'My one line and my founder story', board: 'My vision board', name: 'My name ideas', web: 'My web address and handle ideas', inbox: 'My business email and my lock-up steps', kit: 'My brand kit and my first design', social: 'My profile: my name, my handle and my bio', pillars: 'My four pillars and my 20 content ideas', light: 'My first three clips, in good light', teach: 'My first carousel, in my own words', reel: 'My first Reel, planned to the second', hooks: 'My hook, my short script and my caption', talk: 'My 20 seconds, to one person', week: 'My first week of posts, on my days', reps: 'My first message to a brand', gear: 'My reason for waiting on a purchase', reg: 'What I’ve researched about registering my business', time: 'My weekly time', lic: 'My question for the board', use: 'My facial and what it costs', ein: 'My EIN voiceover', bank: 'My questions for the bank, and my money routine', ins: 'My quote request for insurers', tour: 'My first room visit, on record', land: 'My questions for a landlord, said out loud', draw: 'My room, on one page', onfile: 'My open list', book: 'My practice booking page', pay: 'My practice checkout', site: 'My simple landing page', reply: 'My first reply to a client', local: 'My hello to a local business', visit: 'My customer journey rehearsal', soon: 'My business introduction', binder: 'My business plan, out loud', grad: 'My Day 90 hello' };

  /* Lesson 02: her why. h: first line, warm then bold. b: the second line when she adds no detail. ph: an example detail. */
  var WHO = ['Teens with breakouts', 'Busy moms', 'Brides', 'People who’ve never had a facial', 'Women over 40'];
  var WHY = {
    'I struggled with my own skin': { h: ['I know what it’s like to hide your skin.', 'I used to hide my skin. Now I’m building a place where you don’t have to.'], b: 'I struggled with mine. So I learned everything I could.', ph: 'I was 16 and wore makeup to bed.' },
    'Someone was kind to me in a treatment room': { h: ['One kind person changed what I wanted to do.', 'One appointment changed my whole plan.'], b: 'I walked in nervous. I walked out feeling like myself.', ph: 'She held my hand before we started.' },
    'I love making people feel cared for': { h: ['You take care of everybody. Who takes care of you?', 'You’re allowed to be taken care of.'], b: 'Taking care of people is what I’m good at. I want to do it all day.', ph: 'I do my sister’s skin at the kitchen table.' },
    'I want something of my own': { h: ['I’m building something of my own.', 'I stopped waiting to feel ready.'], b: 'I don’t have it all figured out. I’m starting anyway.', ph: 'I wrote the name on a napkin at work.' }
  };

  /* Lesson 04: a weekly time. The clock time is only a start: she can change it before the calendar event is made. */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var HOURS = [['Early, before everyone is up', '06:00'], ['At lunch', '12:00'], ['After dinner', '19:30'], ['After everyone is in bed', '21:00']];

  /* Lesson 05: the question for her board. */
  var LICENSES = ['Esthetician', 'Registered nurse', 'Nurse practitioner', 'Cosmetologist'];
  var ASK_ABOUT = ['Microneedling', 'Chemical peels', 'Dermaplaning', 'LED light therapy'];
  var BIZ = ['Yes', 'Not yet', 'I don’t know what that means'];

  /* Lesson 03: what she brings, what is hard, and the doubt.
     GOOD   [what she taps, the line on her card and in her post]. She picks up to three.
     HARD   [what she taps, where her path works on it, one plain line]. A place on her path is [module number, 'm' or 'c']:
            'm' shows what the module teaches, 'c' shows its confidence challenge. Both are read from PHASES, never retyped.
     BELIEF [the doubt, a truer line].
     AFRAID [what she is afraid to do, the smallest first step, the module where her path comes back to it]. */
  var GOOD = [
    ['I’m good with people', 'People feel at ease around me.'],
    ['I notice small things', 'I notice the small things.'],
    ['I love to learn', 'I never stop learning.'],
    ['I stay calm', 'I stay calm when it gets busy.'],
    ['I’m organized', 'I keep things clean and in order.'],
    ['I don’t give up', 'I keep going when it gets hard.']
  ];
  var HARD = [
    ['Being on camera', [[12, 'c'], [21, 'm']], 'Your voice comes first. Your face comes later, when you’re ready.'],
    ['Talking about money', [[27, 'm'], [28, 'c']], 'You practice saying your price before a client ever hears it.'],
    ['Apps and tech', [[12, 'm'], [13, 'm']], 'One account at a time, with each step shown.'],
    ['Talking about myself', [[9, 'c'], [20, 'm']], 'You tell your story. That isn’t bragging.'],
    ['Sticking with it', [[4, 'm'], [22, 'm']], 'You pick a small time you can keep.'],
    ['Asking for help', [[24, 'c'], [43, 'c']], 'You start with one short message.']
  ];
  var BELIEF = [
    ['I’m not ready', 'You don’t have to be ready. You only have to do today’s step.'],
    ['Who would pay me?', 'You haven’t met your clients yet. Lesson 08 is where you start to picture them.'],
    ['Other people do it better', 'Nobody else has your hands or your story.'],
    ['It’s too late for me', 'You start from where you are. Day 1 was the hard part.'],
    ['I’m not a business person', 'Nobody starts as one. Phases 4 and 5 teach it one small piece at a time.'],
    ['What if I fail?', 'A small step can’t fail. It can only teach you something.']
  ];
  var AFRAID = [
    ['Show my face on camera', 'Record ten seconds that nobody will see.', 21],
    ['Tell people I’m starting', 'Tell one person I trust.', 15],
    ['Say my price out loud', 'Say one price to the mirror.', 28],
    ['Call a vendor or a rep', 'Write down the one question I’d ask.', 24],
    ['Spend money on this', 'Write down the first thing I’d buy, and what could wait.', 25],
    ['Leave my job', 'Write down what I’d need each month to feel safe.', 30]
  ];

  /* Lesson 06: where she will work. The kinds of space, their names and their "best if" lines are her plan's own
     (the decision `id`), so this module and My Foundation always say the same thing, and her pick is saved once.
     home   one more kind, kept in her plan as "Something else" with this label. Nothing here says a home studio is
            allowed: it points her to her board and her city.
     say    how each kind sounds in her own sentence.
     later  the step on her road that comes back to each kind (its title is read from the guide).
     ROOM   [what matters most in her room, the same thing as her sentence]. */
  var SPACE = {
    id: 'dec:space-type',
    home: { label: 'A room at home', bestIf: 'Ask your state board and your city before you plan on it' },
    say: { suite: 'a salon suite', sublease: 'a room inside a salon or a clinic', lease: 'a place with my own front door', home: 'a room at home' },
    later: { suite: 'step:space-included', sublease: 'step:space-landlord', lease: 'step:space-review', home: 'step:space-zoning' }
  };
  var ROOM = [
    ['Quiet and private', 'I want it quiet and private.'],
    ['A window and good light', 'I want a window and good light.'],
    ['Close to home', 'I want it close to home.'],
    ['Other people around me', 'I want other people around me.'],
    ['Easy for clients to find', 'I want it easy to find.']
  ];
  /* Lesson 07: what is already near her. Every number on her market card is one she typed after looking: nothing
     here is a market price, and nothing names another business.
     MARKET  maps: the search she opens in Maps (the words are added by the screen). price: the module where her
             path sets her own price.
     LOOK    what to look at in each place.
     BEST    [what the best one did well, one plain line, where her path teaches it].
     GAP     [what she did not see anywhere, how she could fill it, where her path builds it]. She picks up to three.
     BROLL   a challenge that is filmed, not spoken: the three clips, by module.
     A place on her path is [module number, 'm' or 'c'], as in HARD. */
  var MARKET = { maps: 'https://www.google.com/maps/search/', price: 28 };
  var LOOK = ['What they charge', 'How you book', 'What their photos show', 'What the reviews say'];
  var BEST = [
    ['Their photos made me want to go', 'Good photos did the selling.', [17, 'm']],
    ['Booking took one minute', 'Easy booking gets the yes.', [39, 'm']],
    ['The reviews felt real', 'Real words from real clients build trust.', [44, 'm']],
    ['I knew the price right away', 'Clear prices make it easy to say yes.', [26, 'm']],
    ['I could see who works there', 'People book a person, not a logo.', [9, 'c']]
  ];
  var GAP = [
    ['Prices shown up front', 'You can show yours.', [26, 'm']],
    ['Easy online booking', 'You can make booking take one minute.', [39, 'm']],
    ['Real photos of the room', 'You can show your real room.', [17, 'm']],
    ['A face and a story', 'You can let people meet you first.', [9, 'c']],
    ['Someone who explains things', 'You can teach in plain words.', [18, 'm']],
    ['Evening or weekend times', 'You can open when people are free.', [44, 'm']],
    ['A place for first-timers', 'You can be the easy first visit.', [8, 'm']]
  ];
  var BROLL = { market: ['Your hands, scrolling on your phone.', 'Your notebook, and your pen moving.', 'Your coffee, next to your screen.'] };

  /* Lesson 08: the one person she is for. The group is the one she tapped in Lesson 02 (WHO), so she is asked once.
     WHOM   [the group, one person from it, true when that person is a "she"]. A group with no row here still
            works: the card uses the group's own words.
     WANT   [what they want most, the same thing as a sentence]. The words in {braces} turn into she, wants, her
            and hers when the person is a "she" (voice() in program.js).
     STOP   [what stops them from booking, the same thing in a few words, what she could say to them].
            What she could say never promises a result.
     WHERE  [where they spend their time, where to show up, where her path goes there]. */
  var WHOM = [
    ['Teens with breakouts', 'a teenager who’s tired of hiding their skin', false],
    ['Busy moms', 'a mom who takes care of everyone but herself', true],
    ['Brides', 'a bride who wants to feel like herself on the day', true],
    ['People who’ve never had a facial', 'someone who has never had a facial and doesn’t know where to start', false],
    ['Women over 40', 'a woman over 40 who wants skin care that fits her now', true]
  ];
  var WANT = [
    ['Calmer, clearer skin', '{They} {want} to stop thinking about {their} skin all day.'],
    ['To look rested', '{They} {want} to look as rested as {they} {wish} {they} felt.'],
    ['An hour that’s only theirs', '{They} {want} one hour that’s only {theirs}.'],
    ['To feel ready for a big day', '{They} {want} to feel ready for a big day.'],
    ['To understand their own skin', '{They} {want} someone to explain {their} own skin.']
  ];
  var STOP = [
    ['They don’t know what to ask for', 'Not knowing what to ask for', 'You don’t have to know what to ask for. That’s my job.'],
    ['They think it costs too much', 'The cost', 'You’ll see every price before you book.'],
    ['They feel embarrassed', 'Feeling embarrassed', 'Nobody is judging your skin here.'],
    ['They have no time', 'No time', 'Give me one hour. I’ll take care of the rest.'],
    ['They had a bad visit somewhere', 'A bad visit somewhere else', 'We go slow. Nothing happens without your yes.']
  ];
  var WHERE = [
    ['Instagram', 'Show up on Instagram first.', [15, 'm']],
    ['TikTok', 'Show up on TikTok first.', [15, 'm']],
    ['Facebook groups', 'Local groups are where people ask for a name.', [43, 'm']],
    ['The gym or a studio', 'A gym or a studio near you could be a first partner.', [43, 'c']],
    ['School and kids’ events', 'Other parents are how word gets around.', [43, 'm']],
    ['At work', 'Word travels fast in an office.', [43, 'm']]
  ];
  /* Lesson 09: her one line, then her founder story. Two taps, plus what she already said in Lessons 02, 03 and 08.
     She is not open yet, so her line says what she is building, never what she already does.
     DIFF   [what will feel different with her, the same thing as her sentence, how to show it, where her path builds it].
     LEAVE  [how people should feel when they leave, the same words inside her line]. A feeling, never a result. */
  var DIFF = [
    ['I take my time', 'I take my time with every person.', 'Leave room between visits, and say so.', [26, 'm']],
    ['I explain every step', 'I explain every step before I do it.', 'Teach one small thing in every post.', [18, 'm']],
    ['My prices are easy to see', 'You see every price before you book.', 'Put your prices where people can find them.', [28, 'm']],
    ['My room is calm and private', 'My room is calm, quiet and private.', 'Show the room before anyone walks in.', [37, 'c']],
    ['I remember people', 'I remember you, and what we did last time.', 'Keep a short note after every visit.', [44, 'm']]
  ];
  var LEAVE = [['Calm', 'calm'], ['Cared for', 'cared for'], ['Confident', 'confident'], ['Seen and heard', 'seen and heard'], ['Like themselves again', 'like themselves again']];

  /* Lesson 10: her look, her words and her pictures on one board.
     LOOKS  id: her plan's own decision ("How should your practice feel?"). Its looks, their names and their colors
            are the guide's, so this module, the Branding screen and her Treatment Menu always agree, and her pick
            is saved once. pins: the search she can open for more ideas (the words are added by the screen: only
            the words she tapped from WORDS, never a word of her own).
     WORDS  the words she can pick for her brand. Up to three.
     PICS   [what she taps, our own picture]. No brand is in any of them. Up to three. */
  var LOOKS = { id: 'dec:brand-feel', pins: 'https://www.pinterest.com/search/pins/?q=' };
  var WORDS = ['Calm', 'Warm', 'Clean', 'Soft', 'Bright', 'Bold', 'Natural', 'Elegant', 'Friendly', 'Modern'];
  var PICS = [
    ['Candlelight', '/images/vision-candle.webp'],
    ['Soft towels', '/images/items/linens.webp'],
    ['A quiet room', '/images/items/bed.webp'],
    ['Tools, laid out', '/images/candle-01/scene-peels.webp'],
    ['One golden drop', '/images/candle-01/illustrations/serum.webp'],
    ['A bowl and a brush', '/images/candle-01/illustrations/mask.webp'],
    ['Sage and green', '/images/items/storage.webp'],
    ['Warm stone steps', '/images/ember/welcome-staircase.webp'],
    ['Shelves in order', '/images/industry/supplies/storage-shelves.webp']
  ];

  /* Lesson 11: her name. She types her own names: what she types stays on her device (her program's `words`). The
     one she taps as her working name goes in her plan's own practice name, the one My Menu already shows.
     Nothing here checks a name, and nothing says a name is free.
     KIND   [what she taps, one plain tip, how a name of that kind can start]. A start is made only from words
            that are already hers: {me} is her first name, {word} a word she picked in Lesson 10, {do} what she
            does. A start that needs a word she does not have is left out. The screen says nobody checked them.
     TESTS  three quick tests for a name.
     NAME   step: the step on her road with the checks for a name (its words are read from the guide, never
            retyped). blank: where her plan keeps her practice name. later: where her path comes back to it. */
  var KIND = [
    ['My own name', 'Your name is easy to remember, and it grows with you.', ['{do} by {me}', '{me} {do} Studio', 'Studio {me}']],
    ['A feeling', 'Start from one of the words you picked for your brand.', ['{word} {do} Studio', 'The {word} Room', '{word} {do}']],
    ['A place', 'A street, a neighborhood or a town tells people where to find you.', []],
    ['Something from my story', 'A word only you would pick. Read your why again.', []]
  ];
  var TESTS = ['Say it out loud three times.', 'Spell it for a friend. Did they get it right?', 'Picture it on a sign. Would a stranger know what you do?'];
  var NAME = { step: 'step:biz-name', blank: 'practice_name', later: [[12, 'm'], [31, 'm']] };

  /* Lesson 12: her name online. The app looks nothing up, and nothing here says an address or a handle is free:
     it makes ideas from her own name and sends her to look.
     WEB    pick and buy: the two steps on her road (their words and their lookup link are read from the guide,
            never retyped). The pick step opens in the app's own web address sheet, so her address is saved
            once, by that sheet. end: how an address idea ends. later: where her path sets up each account.
     HELP   what to hold on to when someone sets an account up for her.
     VOICE  the modules whose post is a voiceover: the challenge starts on her voice.
     WAIT   a module's own reason to wait before posting: [the question, the answer]. */
  var WEB = { pick: 'step:domain-pick', buy: 'step:domain-buy', end: '.com', ask: 'prompt-2', later: [[13, 'm'], [15, 'm'], [39, 'm'], [41, 'm']] };
  var HELP = ['They sign in as you. They don’t open the account in their own name.', 'You keep the login. Change the password when the work is done.', 'A password never goes in a text or a note. Lesson 13 gives it a safe place.'];
  var VOICE = ['ein', 'web'];
  var WAIT = { name: ['Posting names?', 'Do Lesson 12 first, so the web address and the handle are in your name.'] };

  /* Lesson 13: her business email, and the steps that lock it up. Where her email lives is her plan's own decision
     (`id`): its options, their points, their advertised prices and the day each was checked are read from her plan,
     never typed here. `blank` is the plan's own question about the email she uses today, `need` is the row Money
     counts, `own` is the road's step for any other email. `lead` is what comes before the @ in an address idea (her
     first name is added by the screen). The app never asks for a password and keeps none.
     SAFE: [tap, what it means for her]. LOCK: three habits, the same for every account.
     MILE: the milestone her post explains, the newest one that is true in her plan: [what she did, why it matters]. */
  var MAIL = { id: 'dec:email', blank: 'email_today', need: 'email', own: 'step:email-own', lead: ['hello', 'book'], later: [[15, 'm'], [39, 'm'], [42, 'm']] };
  var SAFE = [
    ['A password manager', 'One strong password opens it. It makes and remembers the rest.'],
    ['The password keeper on my phone', 'It’s already on your phone. Let it make long passwords for you.'],
    ['A notebook that stays at home', 'Better than one password everywhere. It stays home, never in your bag.'],
    ['I’m not sure yet', 'Start with the keeper on your phone. You can move later.']
  ];
  var LOCK = ['A long password you use nowhere else.', 'Two-step sign-in, turned on.', 'Backup codes on paper, somewhere safe at home.'];
  var MILE = {
    mail: ['I chose where my business email will live.', 'It’s a small thing. Now every message about my business has one home.'],
    web: ['I picked my web address.', 'It’s a small thing. Now people will have one place to find me.'],
    name: ['My business has a working name.', 'It’s a small thing. It made the whole idea feel real.'],
    look: ['I picked the look of my business.', 'It’s a small thing. Every choice after it got easier.'],
    start: ['I started.', 'It’s a small thing. It’s also the hardest one.']
  };

  /* Lesson 14: her brand kit and her first design. Her colors are the ones in her plan (the look from Lesson 10 or the
     Branding screen, or her own colors): none is typed here. `roles` name the four colors of a look, in the order
     the app already uses them (the first behind everything, the last for words).
     TYPE: [tap, how her name is set, what to tell a design tool]. The second item is read by the screens and the
     styles (serif, caps or italic): reword the first and the third, never the second.
     FONTS: the two fonts this app already loads. Both are free Google Fonts.
     MAKES: the modules whose challenge is a thing she makes, not a recording. */
  var KIT = { roles: ['Background', 'Soft touch', 'Accent', 'Words'], later: [[15, 'c'], [18, 'm'], [41, 'c']] };
  var TYPE = [
    ['Soft and classic', 'serif', 'Your name in a soft serif. Everything else in a clean sans.'],
    ['Clean and modern', 'caps', 'One clean sans for everything. Your name in capitals, spaced wide.'],
    ['Quiet and elegant', 'italic', 'Your name in a soft serif italic. Everything else in a clean sans.']
  ];
  var FONTS = { serif: 'Cormorant Garamond', sans: 'Plus Jakarta Sans' };
  var MAKES = ['kit', 'social', 'pillars', 'teach', 'reel', 'week', 'reps', 'bank', 'ins', 'tour', 'draw', 'onfile', 'book', 'pay', 'site', 'local', 'visit'];

  /* Lesson 15: her profile, put together from what she already made. The app opens no account, posts nothing and
     looks nothing up: she pastes each part into the app she picked. No app's own limits are stated here.
     APPS   [the app she starts with, one plain tip for her bio there, true when it is a real app]. A new app goes
            at the end, like every list she taps from.
     BIO    max: the longest bio this app keeps. open and none: her last line, with and without a name in her
            plan. She is not open yet, so it says what she is building, never what she already offers.
            says: what a good bio says. later: where her path uses her profile.
     DOING  a challenge that is something she does, not a file she keeps:
            [its name in My Content, step one, step two, the line under them, the line once it is done, its drawing]. */
  var APPS = [
    ['Instagram', 'Your bio sits right under your name. Short lines read best.', true],
    ['TikTok', 'Short videos come first there. Keep your bio to a line or two.', true],
    ['Facebook', 'Make a Page for your business, apart from your own profile.', true],
    ['I’m not sure yet', 'Start where the people you want to help already spend time. One is plenty.', false]
  ];
  var BIO = { max: 240, open: 'Building {name}, one step at a time.', none: 'Building something of my own, one step at a time.',
    says: ['Who you help', 'How they’ll feel', 'That you’re building it now'], later: [[16, 'm'], [18, 'c'], [41, 'c']] };
  var DOING = {
    social: ['Profile', 'Open the app you picked, and go to your profile.', 'Paste your name, your handle and your bio. Add your picture.',
      'Your profile is yours. This app doesn’t see it, and it posts nothing for you.', 'Take a screenshot of it. You’ll want it on Day 90.', 'profile'],
    pillars: ['Ideas', 'Copy your 20 ideas into your notes.', 'Change five so they sound like you. Add one that’s only yours.',
      'Your notes are yours. This app doesn’t see them.', 'Keep your list. Lesson 22 turns it into a week of content.', 'list'],
    teach: ['Carousel', 'Open Canva, or any design tool. Pick a tall post.', 'Make one page for each slide, with your words and your colors. Save it.',
      'Post it when you’re ready, not before. This app posts nothing for you.', 'Keep your slides. Lesson 22 puts them in your first week.', 'slides'],
    reel: ['Reel', 'Open your app’s editor, or any video editor. Add your three clips, in order.', 'Trim each one to its seconds. Put your words on top. Save it.',
      'Post it when you’re ready, not before. This app posts nothing for you.', 'Keep your Reel. Lesson 22 puts it in your first week.', 'reel'],
    week: ['Week', 'In one sitting, get each post ready: its picture or clip, and its caption.', 'Keep them in one album on your phone, in order.',
      'Post them when you’re ready, not before. This app posts nothing for you.', 'Keep your week. Next week: the same days, the next ideas.', 'week'],
    reps: ['Message', 'Send your message to one brand. Their contact form or their email both count.', 'Save their reply when it comes.',
      'This app sends nothing. It goes from your own email, or their own form.', 'Their answer is the one that counts. Keep it for your budget in Lesson 29.', 'mail'],
    bank: ['Routine', 'Make one place for your business receipts. A folder, an envelope or an album on your phone.', 'Do your routine once: write down what you’ve spent on your business so far.',
      'Your numbers are yours. This app doesn’t see your bank or your receipts.', 'Keep your list. You’ll want it for your first budget in Lesson 29.', 'list'],
    ins: ['Quotes', 'Send your request to two insurers. Use the same words for each.', 'When they answer, put the answers side by side: what it covers, what it costs a year, how long it takes.',
      'Quotes can take days. You can tap I’ll do it later and come back. This app sends nothing.', 'Keep both answers. The one you choose goes in your plan’s record.', 'mail'],
    tour: ['Room visit', 'Stand in one room you could work in. A suite, a shared room or a room at home.', 'Tap what the room has in your plan. Take three photos: the room, the sink and the entrance.',
      'A visit can take days to set up. You can tap I’ll do it later and come back.', 'One room is on record. A second one lets you compare.', 'list'],
    draw: ['Room sketch', 'Draw your room on one page. Mark the door, the sink and the outlets.', 'Add what goes in it from your list. Then tick what you already own in your plan.',
      'Paper and a pen are enough. Your page stays with you.', 'Your room is on paper. Bring the page when you measure.', 'list'],
    onfile: ['Records check', 'Open each record in your plan. Say where it stands today.', 'Pick one you haven’t asked about. Ask this week, or give it a day in your plan.',
      'Your list stays with you.', 'You know what’s open. That’s the hard part.', 'list'],
    book: ['Practice booking page', 'Start a trial or book a demo with the tool you’ll use. Have it already? Open it.', 'Once you’re in, add one practice service. Then book yourself on your phone.',
      'It’s practice. Share the link when you’re ready.', 'You’ve seen your booking page the way a client will.', 'list'],
    pay: ['Practice checkout', 'Book yourself as a client, start to finish. No tool yet? Walk it through on paper.', 'At the end, say the total out loud, the way you will to a client.',
      'It’s practice. Go at your own pace.', 'You’ve stood on both sides of your checkout.', 'list'],
    site: ['Simple landing page', 'Open your booking tool’s page. No tool yet? Use a blank page or a note.', 'Add your name, your one line and how to reach you. Then read it on your phone.',
      'It can stay private until you’re ready.', 'Your page has its first words.', 'list'],
    local: ['Hello', 'Say hello to one business near your client. A message or a visit both count.', 'Write down their name, and what they said.',
      'This app sends nothing. Your hello goes from your own phone, or you say it in person.', 'Keep their name. They’re among the first you’ll tell when you open.', 'mail'],
    visit: ['Rehearsal', 'Ask a friend to be your client. Walk one visit: booking, a question, your room, paying.', 'Write down what to fix. One thing is enough.',
      'It’s a walk-through. Nobody is treated. No room yet? Do it at home.', 'You’ve seen your visit the way a client will.', 'list']
  };

  /* Lesson 16: her content pillars, and 20 ideas. Every idea is a sentence built from an answer she already gave
     (ideasOf() in program.js fills it in). When she skipped that answer, the idea is its plain line here, so
     nothing is made up for her. Nothing is typed, and nothing new is saved but the three she taps to make first.
     PILLARS  [the pillar, what it is, one plain line]. Four of them.
     FORMATS  [the kind of post, how to make it in one line, where her path teaches it]. A founder who would
              rather not be on camera is shown the voiceover in place of the last one.
     IDEAS    twenty, five for each pillar: [its short name, its pillar (0 to 3), its format (a row of FORMATS,
              by position), its plain line]. Her tap is saved as the POSITION of its short name: add new ones at
              the end, never reorder or remove one. "What I know" gives no advice about skin: it is hers to fill.
     IDEA     later: where her path uses her ideas. */
  var PILLARS = [
    ['My story', 'Why you’re doing this', 'People follow a person before they book a business.'],
    ['Who I help', 'The one person you’re for', 'When you talk to one person, the right people feel seen.'],
    ['What I know', 'One small thing you can teach', 'Teaching shows you know your craft. Keep it to what your license covers.'],
    ['Behind the build', 'The work of getting ready', 'Showing the work builds trust before day one.']
  ];
  var FORMATS = [
    ['Photo', 'One clear photo, and two lines under it.', [17, 'm']],
    ['Carousel', 'One idea on each slide. Five slides are plenty.', [18, 'm']],
    ['Reel', 'Three short clips, with your words on top.', [19, 'm']],
    ['Voiceover', 'Your voice over a few clips. No face needed.', [20, 'c']],
    ['On camera', 'You, talking to one person for 20 seconds.', [21, 'c']]
  ];
  var IDEAS = [
    ['Why I started', 0, 4, 'Why I want my own place.', 'Your hands around a warm cup, by a window.'],
    ['What I bring', 0, 1, 'Three things I bring to my treatment room.', 'Your hands, folding a clean towel.'],
    ['What scares me', 0, 3, 'Something I’m afraid to do, and my first small step.', 'Your phone, face down on the table. Then your hand picks it up.'],
    ['The thought I’m dropping', 0, 1, 'A thought that held me back, and what I tell myself now.', 'Your pen, crossing out one line in your notebook.'],
    ['Where I am today', 0, 0, 'Where I am today, honestly.', 'Your desk, with your notes open.'],
    ['Who I’m for', 1, 4, 'This is who I’m building it for.', 'An empty chair, by a window.'],
    ['What they want', 1, 2, 'What the people I help want most.', 'One cup of tea, and nothing else on the table.'],
    ['What stops them', 1, 2, 'What stops people from booking, and what I’d tell them.', 'A mirror, with soft light on it.'],
    ['How they’ll feel', 1, 0, 'How I want people to feel when they leave.', 'A folded towel, in soft light.'],
    ['A question for them', 1, 3, 'What would you want me to know before your first visit?', 'Your thumbs, typing a question on your phone.'],
    ['Before a first visit', 2, 1, 'What I wish people knew before their first visit.', 'A door, opening slowly.'],
    ['The first ten minutes', 2, 2, 'What happens in the first ten minutes with me.', 'Your hands, washing up.'],
    ['A question people don’t ask', 2, 3, 'A question people are afraid to ask, answered.', 'Your notebook, with one question on the page.'],
    ['How I work', 2, 4, 'One thing I do my own way, and why.', 'Your hands, smoothing a clean sheet.'],
    ['How I choose products', 2, 0, 'How I choose what goes in my treatment room.', 'One product you own, turned slowly in your hand.'],
    ['My name', 3, 0, 'Help me pick a name.', 'Your name, written by hand on paper.'],
    ['My look', 3, 1, 'I’m finding the look of my business.', 'Three things at home in your colors, side by side.'],
    ['What I saw near me', 3, 2, 'Research day: what’s already near me.', 'Your hands, scrolling on your phone.'],
    ['Where I’ll work', 3, 3, 'I’m picturing where my business will live.', 'A window with good light, and nothing in front of it.'],
    ['This week’s small win', 3, 4, 'One small thing I finished this week.', 'Your hand, checking one box in your notebook.']
  ];
  var IDEA = { later: [[18, 'c'], [20, 'm'], [22, 'c']] };

  /* Lesson 17: light and framing, and her first three clips. She types nothing and nothing new is saved.
     EYE   four pairs of small drawings of the same bottle: [what it is about, the rule, why, which drawing is the
           better one (0 the first, 1 the second)]. The drawings are made by the screens (eyeArt in program.js),
           in this order: reword freely, never reorder.
     FILM  rules: her own checks before she films. later: where her path uses her clips.
     Her three clips go with the ideas she tapped in Lesson 16. Each row of IDEAS ends with its clip: something
     she can film at home, with no talking and nobody else in it. */
  var EYE = [
    ['Light', 'Face the window.', 'Light from behind turns a thing dark. Put the window in front of it.', 1],
    ['Distance', 'Get closer than feels right.', 'One thing, filling the frame. Small things get lost on a phone.', 0],
    ['Background', 'Clear what’s behind it.', 'Move the mail and the cords. It takes ten seconds.', 1],
    ['Words', 'Leave room for your words.', 'Keep the top of the frame clear. Your words go there later.', 0]
  ];
  var FILM = {
    rules: ['Wipe your lens.', 'Hold your phone upright.', 'Stand by a window. Turn off the ceiling light.', 'Get close. One thing in the frame.', 'Look behind it. Move the mail. Nobody else in the shot.', 'Hold still and count to five.'],
    later: [[19, 'c'], [20, 'c'], [22, 'c']]
  };

  /* Lesson 18: her first carousel that teaches one small thing. The app gives the frame. What she teaches is hers:
     the app writes no fact about skin, a product or a treatment.
     Her topic is one of the five "What I know" ideas of Lesson 16 (IDEAS rows 11 to 15), saved as the pick `teach`.
     TEACH   asks: three short questions for each topic, in the same order as those five ideas. They ask; they never
             answer for her. max: the longest a point can be. save and close: the words of her last slide ({name}
             is her working name; the second line is for a plan with no name). make: how to build it in a design
             tool. care: her own checks; the first is for a founder with a license, the second for one without,
             the rest are for everyone. later: where her path uses it.
     Her points are words she typed: they stay on her device and are never in her online copy. */
  var TEACH = {
    asks: [
      ['What do you tell every first-timer?', 'What can they do the day before?', 'What can they stop worrying about?'],
      ['What happens first?', 'What do you ask them?', 'What do they get to decide?'],
      ['What’s the question?', 'What’s your short answer?', 'What would you add for a friend?'],
      ['What’s one thing you do your own way?', 'Why do you do it?', 'What does it change for the person?'],
      ['What do you look for first?', 'What do you skip?', 'What matters more than the price?']
    ],
    max: 90, save: 'Save this for later.', close: ['I’m building {name}. Follow along.', 'I’m building something of my own. Follow along.'],
    make: ['Open Canva, or any design tool. Pick a tall post.', 'Make one page for each slide. Paste your words.', 'Use your colors and your lettering. Big words, lots of room.'],
    care: ['Keep it to what your license covers. Your board has the rules.', 'Not licensed yet? Share what you’re learning. Don’t give advice.', 'Keep it general. A post can’t see anyone’s skin.', 'Don’t promise a result.', 'Post it when you’re ready, not before.'],
    why: ['Also ready', 'Your why from Lesson 02 is a carousel too. It can be your first post. It’s in My Business.'],
    later: [[20, 'm'], [22, 'c']]
  };

  /* Lesson 19: her first Reel, cut from the three clips of Lesson 17. The app edits nothing: she plans the cut
     here and makes it in her own editor.
     REEL  secs: the lengths a clip can be trimmed to. Her plan keeps the POSITION (PICKS.cut1 to cut3): add at
           the end only. from: how long each clip is off her camera (Lesson 17 asks for five seconds).
           goal: how long the Reel is. trim: what to cut. say: the lines she can put on top, by short name (her
           plan keeps the POSITION). The first is about her business (build: with her name, and without); the
           others are the lines of the three ideas her clips go with. words: where her words go.
           make: her steps in her own editor. later: where her path uses her Reel. */
  var REEL = {
    secs: ['2', '3', '4', '5'], from: 5, goal: 10,
    trim: ['The start, where you press record.', 'The end, where you reach for the button.', 'Any part that shakes.'],
    say: ['My business', 'My first idea', 'My second idea', 'My third idea'],
    build: ['I’m building {name}.', 'I’m building something of my own.'],
    words: ['Near the top, where you left room.', 'Big enough to read on a phone.', 'Short enough to read in one look.'],
    make: ['Open your app’s editor, or any video editor.', 'Add your three clips, in this order.', 'Trim each one to its seconds.', 'Add your words. Keep them near the top.', 'Watch it with the sound off. Does it still make sense?', 'Save it to your phone.'],
    later: [[20, 'c'], [22, 'c']]
  };

  /* Lesson 20: a hook, a short script and a caption for her first educational voiceover. The app gives the
     frame: how she opens, her own points from Lesson 18, how she closes. It writes no fact about skin, a
     product or a treatment.
     HOOKS  kinds: the three ways to open, [short name, why]. Her plan keeps the POSITION (PICKS.opener): add
            at the end only. The first way is her topic's own line. asks and one: the question, and the
            "this is for you" line, for each of the five "What I know" topics, in the order of IDEAS rows
            11 to 15. close: the last line she can pick, [short name, the line]; her plan keeps the POSITION
            (PICKS.closer). cut: how to keep it short. cap: what a caption does. too: her caption under her
            carousel of Lesson 18. story: the same shape for her one line of Lesson 09.
            later: where her path uses it. */
  var HOOKS = {
    kinds: [['Just say it', 'Clear beats clever.'], ['Ask a question', 'It starts a conversation.'], ['Talk to one person', 'One person feels spoken to.']],
    asks: ['Nervous before a first visit?', 'Wondering what the first ten minutes are like?', 'Is there a question you’ve been afraid to ask?', 'Want to know one thing I do my own way?', 'Ever wonder how I choose my products?'],
    one: ['If your first visit is coming up, this is for you.', 'If you’ve never booked before, this is for you.', 'If you’ve been too shy to ask, this is for you.', 'If you care how things are done, this is for you.', 'If you read every label, this is for you.'],
    close: [['Save it', 'Save this for later.'], ['Follow', 'Follow along.'], ['Share it', 'Send this to a friend.']],
    cut: ['One breath for each line.', 'Cut any word you wouldn’t say to a friend.', 'Stop when you’ve said it.'],
    cap: ['First line: your hook, again.', 'Middle: what you said, in a few lines.', 'Last line: one small thing to do.'],
    too: 'Same topic, same words. Paste it under your slides from Lesson 18.',
    story: 'The same shape tells your story: a hook, your one line, a close.',
    later: [[21, 'c'], [22, 'c']]
  };

  /* Lesson 21: her first 20 seconds, to one person. Every line is built from an answer she already gave: her
     name, her person (Lesson 08), her one line (Lesson 09) and what she brings (Lesson 03). Nothing is typed.
     TALK  to: who she talks to, [short name, the line she says, who that is] and, for her future client,
           the line and the note when she has not met her person yet. Her plan keeps the POSITION
           (PICKS.talkto): add at the end only. bring: which of her three strengths she says, by position
           (PICKS.bring). hi and bye: her first and last line. nogift: when she has named no strength yet.
           nat: how to say it like she talks. set and setv: how to set up, on camera and voice only.
           warm: [what to do, for how many seconds], the warm-up the phone frame plays. takes: her three
           takes. fear: for a founder whose Lesson 03 fear was the camera. not: for a founder who said she
           would rather not be on camera. later: where her path uses it. */
  var TALK = {
    to: [['My future client', 'This is for {one}.', 'The person you met in Lesson 08.', 'This is for the person I want to help.', 'Lesson 08 is where you meet them.'],
      ['A friend', 'A friend asked what I’m building. So here it is.', 'Someone who already likes you.'],
      ['Me, a year ago', 'A year ago, I wouldn’t have filmed this.', 'The you who wasn’t sure yet.']],
    bring: ['1', '2', '3'],
    hi: ['Hi, I’m {name}.', 'Hi.'],
    bye: 'That’s me. More soon.',
    nogift: 'Lesson 03 adds what you bring.',
    nat: ['Say it your way. These lines are a start, not a script to read.', 'Talk a little slower than feels normal.', 'If you trip on a word, keep going.'],
    set: ['Phone at eye level. Lean it on a shelf.', 'Face the window, like in Lesson 17.', 'Stand an arm’s length away.', 'Look at the lens, not at yourself.'],
    setv: ['A quiet room, with the door closed.', 'Hold the phone a hand away from your mouth.', 'Stand up. It opens your voice.'],
    warm: [['Drop your shoulders.', 3], ['Breathe out, slowly.', 4], ['Say hi out loud, like a friend just walked in.', 4], ['Smile. You’re ready.', 3]],
    takes: ['Take one is only to hear your voice.', 'Take two is for the nerves.', 'Take three is the one you keep.'],
    fear: ['You named this one', 'In Lesson 03, this was the thing that scared you. Your first small step was ten seconds that nobody would see. This is twenty. Nobody sees these either.'],
    not: ['You said you’d rather not', 'That still stands. Voice only counts here. Your face can wait until you want it.'],
    later: [[22, 'c'], [45, 'c']]
  };

  /* Lesson 22: her first week of posts. She taps how many a week she can keep and the day she starts. The app
     lays what she already made, then her own ideas, on those days. Nothing is typed, posted or scheduled.
     WEEK  pace: [short name, why, which days after her first one]. Her plan keeps the POSITION (PICKS.pace):
           add at the end only. Her first day is a row of DAYS (PICKS.wstart). short: the days, short.
           made: what she made in an earlier module, by module: [the kind of post, where it is from].
           idea: where an idea is from. state: ready, or still to make. priv: her talking head of Lesson 21
           was promised private, so it is never put in her week. prep: her sitting to get the week ready,
           with and without the weekly time of Lesson 04. file: the reminder file, made the way Lesson 04
           makes one. small: how to keep it. later: where her path uses it. */
  var WEEK = {
    pace: [['Two a week', 'Easy to keep. A good place to start.', [0, 3]], ['Three a week', 'A steady rhythm.', [0, 2, 4]], ['Four a week', 'For a week with more room.', [0, 1, 3, 5]]],
    short: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    made: { teach: ['Carousel', 'Your slides, from Lesson 18'], reel: ['Reel', 'Your Reel, from Lesson 19'], why: ['Carousel', 'Your why, from Lesson 02'], hooks: ['Voiceover', 'Your voiceover, from Lesson 20'] },
    idea: 'One of your 20 ideas',
    state: ['Ready', 'To make'],
    priv: ['Not in your week', 'Your talking head from Lesson 21. It stays private until you want to post it.'],
    prep: ['Your business time is on {day}. Get your week ready then.', 'Pick one sitting to get your week ready. Lesson 04 helps you find it.'],
    file: ['A reminder on each post day', 'We make the file. You open it once. A reminder is only a nudge. This app posts nothing for you.'],
    small: ['Get them ready in one sitting. Post them one at a time.', 'Missed a day? Post it the next day. Nothing is lost.', 'Next week: the same days, the next ideas.'],
    later: [[45, 'm']]
  };

  /* Lesson 24: what her brands ask before a first order, and one short message to a representative. The
     brands are those of the products she kept in Lesson 23. What a brand asks is the research library's own
     sentence, with the page it was read on and the day: none of it is written here. Nothing is typed, and the
     app sends nothing.
     REPS  which: the place of a brand in her own list. Her plan keeps the POSITION (PICKS.rep): add at the
           end only. asks: the questions she can put in her message, as they are written in it. Her plan keeps
           the POSITION (PICKS.rq1 to rq3): add at the end only. unread: said for a brand the library has not
           read. none: for a founder with no brand yet. any: the line of her message when there is no brand.
           subject: of her email. theirs: said under what we read. words: the words she will hear, each
           [word, what it means]. fear: for the founder who named this fear in Lesson 03. send, after: where
           to send it and what to do with the answer. later: where her path uses it. */
  var REPS = {
    which: ['1', '2', '3', '4', '5', '6', '7', '8'],
    asks: ['Is there a minimum for a first order?', 'Do you have an opening package for a new solo practice?', 'What do you need from me to open an account?', 'Could you send me your professional price list?',
      'Do you offer training on your products?', 'Can I try the products before I order?', 'Is there a minimum when I reorder?', 'How long does shipping take?'],
    unread: 'We haven’t read this brand’s page. Your message asks them.',
    none: ['No brands picked yet', 'Your message still works. It asks any brand the same things.'],
    any: 'I’d like to learn about carrying your line.',
    subject: 'A question about opening an account',
    theirs: 'Pages change. Their answer is the one that counts.',
    words: ['Words you’ll hear', [['Opening order', 'Your first order with a brand.'], ['Minimum', 'The least you can order at one time.'], ['Pro account', 'The brand’s account for professionals. Prices often show only after you sign in.'], ['Rep', 'Short for representative. The person at the brand who answers you.']]],
    fear: ['You named this one', 'In Lesson 03, this was the thing that scared you. Your first small step was to write down the one question you’d ask. You just did. And nobody is asking you to call. A message counts.'],
    send: ['Look on their website for Professionals, Wholesale or Contact.', 'A contact form counts. So does an email.', 'One brand is enough for today.'],
    after: ['Save their reply.', 'A minimum or an opening package? Write the number down.', 'Asking is not ordering. Take your time.'],
    later: [[29, 'c']]
  };

  /* Lesson 25: what can wait, and her own reason for waiting. If her plan has an opening list, the lesson
     shows it: what can wait is the group her plan already sets for later, each with the plan's reason. If
     she has not picked her services yet, it shows the research library's list for a facial room, as Module
     23 does with her products. Either way the sentence about an item is the library's, word for word: none
     is written here, and no price is shown. Nothing is typed, and the lesson changes nothing in her plan.
     GEAR  ids: every need her plan can list, by its id in the knowledge. Her plan keeps the POSITION of the
           one she waits on (PICKS.gear): add at the end only. whys: her reasons, as she says them. Her plan
           keeps the POSITION (PICKS.gw1 to gw3): add at the end only. again: when she will look again, each
           [chip, her line]. Her plan keeps the POSITION (PICKS.again): add at the end only. none: for a
           founder whose plan sets nothing for later. any: her first line when there is no item. rest: the
           heading over the rest of her list. off: said when her plan does not count the item. close: her
           last line. ask: questions to ask before she buys one. fear: for the founder who named this fear
           in Lesson 03, ending [with her own list, with the facial room]. later: where her path uses it.
           demo: the facial room, for a founder with no opening list: the service in the knowledge, the
           line over the list ({n} things, {k} can wait), the heading over the rest, the heading over what
           the library says, and the line about her own list. tiers: the names of the tiers, as the engine
           says them (a test holds them equal). */
  var GEAR = {
    ids: ['chair', 'light', 'stool', 'trolley', 'storage', 'linens', 'skincare', 'micro-device', 'booking', 'records', 'email', 'books', 'hydro', 'facial-eq', 'led', 'microderm-device',
      'laser-hair', 'ipl-device', 'resurfacing-laser', 'muscle-device', 'neurotoxin-stock', 'filler-stock', 'peel-stock', 'sharps-disposal'],
    whys: ['I don’t need this to open.', 'I want steady bookings first.', 'I don’t know the full cost yet.', 'I want to try before I buy.',
      'My money goes to what opens my doors.', 'I want to compare a few first.', 'I can start with what I have.', 'I’m checking what my license covers first.'],
    again: [['Booked most weeks', 'I’ll look again when I’m booked most weeks.'], ['Clients keep asking', 'I’ll look again when clients keep asking for it.'],
      ['Three months open', 'I’ll look again after three months open.'], ['Money saved for it', 'I’ll look again when I’ve saved for it.']],
    none: ['Nothing is waiting yet', 'Your plan sets nothing for later. You can still say why you’d wait on a purchase.'],
    any: 'One purchase. Not yet.',
    rest: 'The rest of your list',
    demo: { service: 'skin', lead: 'A facial room lists {n} things. {k} can wait.', rest: 'A facial room opens with', says: 'What the research says', own: 'Your own list fills in when you pick your services.' },
    tiers: { essential: 'Essential', recommended: 'Recommended', optional: 'Optional', later: 'Can wait' },
    off: 'It’s not counted in your opening budget.',
    close: 'Waiting is part of my plan.',
    ask: ['Before you buy one', ['What is the full price, with shipping and training?', 'What does each treatment use up, and what does that cost?', 'Who fixes it, and how fast?', 'Does your license cover it in your state? Your state board decides.']],
    fear: ['You named this one', 'In Lesson 03, spending money was the thing that scared you. Your first small step was to write down the first thing you’d buy, and what could wait.', 'Here are both, from your own plan.', 'Here are both, for a facial room.'],
    later: [[29, 'c']]
  };

  /* Lesson 31: who helps her set up the business, her questions, and where her state files it. Nothing here is a
     fact about business structures. Who can help, what each is best for, which one her plan leans to and why, and
     every sentence about registering are her plan's own (the decision "Who will help you set up the business?" and
     the steps "Book a first call" and "Register the business"), read on the screen.
     id       the plan's own decision. Her tap is saved there, with the engine's own G.choose(), so she is asked once.
     call     the step her choice of an adviser puts on her road. file: the registration step.
     asks     [her question, true when it only fits someone she hires]. She picks up to three (positions). The
              first four are what the plan's own message to an adviser asks; the others are what its steps ask.
     learned  her line for what she learned: the plan's own reason for the decision, in her voice.
     doing    her first line: [before her business name, without a name]. who: who helps her, in her voice.
     A place on her path is [module number, 'm' or 'c'], as in HARD. */
  var REG = {
    id: 'dec:biz-help', call: 'step:adviser-call', file: 'step:biz-register',
    asks: [
      ['Which business structure fits my license?', false],
      ['Do my services need a medical director or supervising provider?', false],
      ['Which registrations apply to me?', false],
      ['What would your help cost?', true],
      ['Can I have your fee in writing?', true],
      ['What do you need from me before we talk?', true],
      ['Who can answer scope questions for my license?', false],
      ['How long does my state take to review a filing?', false]
    ],
    learned: 'The right structure depends on my license and my state.',
    doing: ['I’m learning how to register ', 'I’m learning how to register my business.'],
    who: { adviser: '{who} will help me set it up.', open: 'I’m still choosing who helps me.' },
    close: 'I don’t need every answer today. I need the right questions.',
    self: 'You’re handling it yourself.',
    said: '✓ It’s in your plan.',
    road: ' “{step}” is on your road.',
    later: [[32, 'm'], [33, 'm']]
  };

  /* Lesson 33: her business bank account, and a small weekly money routine. Nothing here is a fact about banks,
     taxes or bookkeeping. Why a business account, what to bring and what comes first are her plan's own steps
     ("Register the business", "Get your tax ID (EIN)", "Open a business bank account"), read on the screen. What
     the bank tells her goes in the plan's own step sheet, which already has a place for it: the lesson keeps no
     copy. What bookkeeping is for is the research library's own sentence. No bank and no tool is named, no fee
     is stated, and what to keep for taxes is a question for an accountant, never answered here.
     step    the plan's bank step. first: the plan's steps that come before it, in order (a test holds the order
             equal to the plan's). pay: the step the account is for later. need: the library's bookkeeping need.
     acctId  the plan's own answer "an accountant" to "Who will help you set up the business?" (Lesson 31).
     asks    her questions for the bank. She picks up to three, kept as POSITIONS (PICKS.bq1 to bq3): add at the
             end only. The first five are what the plan's own message to a bank asks, the sixth what its step asks.
     keep    where her numbers live: [the place, one plain line, the same place in her own sentence]. Her plan
             keeps the POSITION (PICKS.nums): add at the end only. The last one is for a founder who has not picked.
     does    the three things her routine holds, in her voice. when: [with her day from Lesson 04, without one].
     find    said when she has no day yet. small: what keeps it small. says: the heading over the library's
             sentence. theirs: said under her road, [always, when the plan's step can be opened]. That step
             asks for the fee the bank confirmed once she says the account is open (a test holds it).
     acct    [for a founder whose plan says an accountant helps her, for everyone else].
     belief  for the founder who tapped this belief in Lesson 03: [the belief, the heading, the line].
     later   where her path uses it. A place on her path is [module number, 'm' or 'c'], as in HARD. */
  var BANK = {
    step: 'step:bank', first: ['step:biz-register', 'step:ein'], pay: 'step:booking-pay', need: 'books', acctId: 'cpa',
    asks: ['What is the monthly fee, and how do I avoid it?', 'Is there a minimum balance?', 'What do you need from me to open it?', 'Do you offer card payments?',
      'Does it work with my booking software?', 'How do card payments reach this account?', 'Can I open it online, or do I come in?', 'How soon can I use the account?'],
    keep: [['A spreadsheet', 'One row for each thing: the date, what it was, how much.', 'In a spreadsheet.'], ['A notebook', 'One page a week: the date, what it was, how much.', 'In a notebook.'],
      ['Bookkeeping software', 'If you already use one, keep using it.', 'In my bookkeeping software.'], ['I’m not sure yet', 'Start with a notebook. You can move it later.', 'In a notebook, for now.']],
    does: ['I put the week’s receipts in one place.', 'I write down what came in.', 'I write down what went out.'],
    when: ['Every {day}, at the start of my business time.', 'One sitting a week.'],
    find: 'Lesson 04 helps you find your time.',
    small: ['Not open yet? Then nothing came in. Write that down too.', 'Missed a week? Do both next time. Nothing is lost.'],
    says: 'What the research says',
    theirs: ['The bank’s answer is the one that counts.', ' When your account is open, tap “{step}” to note the fee.'],
    acct: ['Your plan says an accountant helps you. Ask them what else to keep.', 'What else to keep is a question for an accountant.'],
    belief: ['I’m not a business person', 'You named this one', 'In Lesson 03 you said: “I’m not a business person.” A business person knows what the bank asks and keeps a weekly money routine. That’s you, today.'],
    later: [[29, 'c'], [40, 'm']]
  };

  /* Lesson 34: her first insurance quotes. Nothing here is a fact about insurance. What to put in place is her
     plan's own list for her license (its records marked as insurance, each with its own note). The wait is the
     plan's own sentence. Who she can ask is the plan's own list for her profession, each with its own words, its
     own page and the day it was checked: the lesson ranks none and adds none. The day she asked, what an insurer
     wants from her and what a policy costs a year are kept by the plan's own record sheet, opened from her
     road: the lesson keeps no copy. No price is shown, no cover is promised, and what a policy covers is the
     insurer's to say.
     lead    said over who she can ask: the app's own line over the same list. two: [with two or more on her
             list, with one]. nolist: with none. theirs: said under the list.
     asks    her questions. She picks up to three, kept as POSITIONS (PICKS.iq1 to iq3): add at the end only.
             The first is the plan's own note, the second what its record asks her for, the third what its wait
             says to ask, the fifth the plan's own note about a landlord (a test holds each).
     hello   her first line: [with her license, without]. want: [what she asks for, what stands in when her plan
             lists no insurance]. bye: her last words.
     keep    the heading over her records. none: when her plan has none open. first: the heading over what her
             plan puts before them. goes: [the heading over the plan's Money line, the line under it].
     board   for the founder who wrote to her board in Lesson 05: [the heading, the line]. {svc} is the service
             she asked about. Lesson 05 told her an insurer may ask for that reply.
     road    said with her records: [for one, for more than one, once she has asked, once a policy is hers].
             {wait} and {done} are the plan's own words for those two states (a test holds what the sheet does).
     later   where her path uses it. A place on her path is [module number, 'm' or 'c'], as in HARD. */
  var INS = {
    lead: 'Places that say they cover your profession.', two: ['Ask two of these for a quote.', 'Ask for a quote.'],
    nolist: 'An insurer that covers your profession is the one to ask.',
    theirs: 'Their own answer is the one that counts. This list is a place to start, not a ranking.',
    asks: ['Does it cover every service I plan to offer?', 'What does it cost a year?', 'How long does it take to be approved?', 'What do you need from me to apply?',
      'Can you send proof of insurance for a landlord?', 'What is not covered?', 'Does the price change if I add a service later?', 'Does it cover me in the place where I work?'],
    hello: ['Hello, I am {a} {role} planning an aesthetic practice.', 'Hello, I am planning an aesthetic practice.'],
    want: ['Could you send me a quote for {what}?', 'insurance for my practice'], bye: 'Thank you',
    keep: 'Your plan keeps these on file', none: 'Your plan has no insurance record open right now. Your request still works.',
    first: 'Your plan puts this first', goes: ['Where the cost goes', 'Your plan has a line for it in Money. A quote gives you the real number.'],
    board: ['From Lesson 05', 'You wrote to your board about {svc}. If they answered, keep the reply with your request. An insurer may ask about it.'],
    road: ['Your plan keeps this record for you.', 'Your plan keeps these records for you.', 'Once you’ve asked, open the record and choose “{wait}”. Your plan keeps the day to check back.',
      'When a policy is yours, choose “{done}” and add what it costs a year. It goes to Money.'],
    later: [[36, 'c'], [38, 'c']]
  };

  /* Lesson 35: her first real room. Nothing here is a fact about a room, a lease or a law. The kinds of space
     are her plan's own (the decision Lesson 06 saved her pick into), each with the plan's own line; a room at
     home is Lesson 06's own row, which points her to her board and her city. What to look for is her plan's
     own room list for her: its rows, its count and its sentence. What to bring back is what her plan's visit
     step asks for. The room itself is recorded in the plan's own visit sheet, opened from her road: what it
     has, and who shares it. The lesson reads her rooms back from her plan and keeps no copy. It asks nothing
     twice (her kind of space and what matters most are her Lesson 06 answers), saves no tap of its own and
     writes nothing to her plan.
     needs   her plan's step that lists what to look for. visit: her plan's step that records each room.
     kind    said first: [with the kind her plan holds ({kind} is its label), when her plan says she already
             has a space, with neither].
     kinds   the heading over the kinds in her plan.
     want    for the founder who said what matters most in Lesson 06: [the heading, the words before the line].
     see     for each row of ROOM, in the same order: one way to see it for herself on a visit. A way to look,
             never a rule (a test holds one for each row).
     list    the heading over her list when her plan has no count of its own. yes: said under her list.
     from    the heading over what to bring back. keep: [the heading, then where each thing goes]. The monthly
             total is her plan's own step for the landlord, which Lesson 36 opens.
     road    [said first, how the plan's sheet works ({off} and {on} are the plan's own two labels), when her
             plan has no visit step]. now: the heading over the rooms her plan holds. none: with no room yet.
     later   where her path uses it. A place on her path is [module number, 'm' or 'c'], as in HARD. */
  var TOUR = {
    needs: 'step:space-needs', visit: 'step:space-tour',
    kind: ['Your plan says: {kind}. Visit that kind first.', 'Your plan says you already have a space. Look at it the same way.', 'You haven’t picked a kind yet. That’s fine. Visit any room you could work in.'],
    kinds: 'The kinds of space in your plan',
    want: ['From Lesson 06', 'On your visit'],
    see: ['Close the door. Stand still for one minute. Listen.', 'Go at the hour you’d work. See where the light falls.', 'Time the trip from your own door.',
      'Go when the building is busy. See who is around.', 'Walk in the way a new client would, from the street to the door.'],
    list: 'On your room tour', yes: 'A “no” is not the end of a room. It’s a question to ask.',
    from: 'From each room',
    keep: ['Where it goes', 'Photos stay on your phone. This app doesn’t keep them.', 'What the room has goes in your plan, with a note on who shares it.', 'The monthly total is for Lesson 36, when you talk to the landlord.'],
    road: ['Stand in the room. Tap what it has. Your plan keeps it.', 'Tap “{off}” next to each thing the room has. It turns to “{on}”. You can add a note too.', 'Your plan has no room visit open right now. Take your list with you.'],
    now: 'In your plan now', none: 'No room on record yet.',
    later: [[36, 'c'], [37, 'c']]
  };

  /* Lesson 36: her questions for a landlord, said out loud. Nothing here is a fact about a lease, a rent or a law.
     What to bring to the conversation is her plan's own list on its landlord step, under the plan's own sentence.
     What to ask about the rent is what her plan's rent step asks for, and where the answer goes is that step's
     own Money lines, by name: no amount is shown. What comes before she signs is her plan's own steps and
     records, each with its own note, each opening the plan's own sheet. Her lines are the plan's asks put in
     her own voice, with her first name. She picks nothing, types nothing, and the lesson writes nothing to her
     plan.
     ask     her plan's step with her questions for the landlord. incl: its step about what the rent includes.
             zone: its step about the address. review: its step about the lease. proof, room: the two records
             of her plan that a landlord or her board may ask about.
     say     for each ask of the plan's landlord step, in the same order: the question as she would say it
             (a test holds one for each, and that each keeps the plan's own word).
     hello   her first line: [with her first name, without]. close: her last line, which is what her plan's
             rent step asks for in writing.
     bring   the headings over the two lists when the plan's sheet has none: the sheet's own two headings.
     goes    [the heading over the plan's Money lines, the line under them].
     road    said over her steps. Each of them can be marked asked, with a day to check back (a test holds it).
     may     the heading over the two records. calm: said under her lines.
     later   where her path uses it. A place on her path is [module number, 'm' or 'c'], as in HARD. */
  var LAND = {
    ask: 'step:space-landlord', incl: 'step:space-included', zone: 'step:space-zoning', review: 'step:space-review', proof: 'comp:business-liability', room: 'comp:establishment',
    say: ['Is my kind of work permitted at this address?', 'What does the rent include?', 'How long is the lease, and how can I leave?', 'What changes am I allowed to make to the room?'],
    hello: ['Hi, I’m {name}. I’m looking at your space for an aesthetic practice.', 'Hi. I’m looking at your space for an aesthetic practice.'],
    close: 'Could you send me the monthly total and the deposit in writing?',
    bring: ['Bring to the conversation', 'Ask the landlord'],
    goes: ['Where the answer goes', 'Your plan has a line for each in Money. The landlord gives you the real numbers.'],
    road: 'Each one opens in your plan. Mark it asked, and your plan keeps the day to check back.',
    may: 'A landlord or your board may ask',
    calm: 'Asking is not agreeing. You can ask, and still walk away.',
    later: [[37, 'c'], [38, 'c']]
  };

  /* Lesson 37: her room on one page. How it should feel is what she already said (Lessons 06, 09 and 10). What goes
     in it is her plan's own list of room essentials. How she will furnish it is the plan's own decision, and her tap
     is saved there. Measuring and marking what she owns are the plan's own steps, opened from her road.
     lead   the first line: [she said something, she said nothing yet]. from: the small headings over what she said.
     pick   the three button labels: [an option, the plan's own other answer, the one her plan holds].
     then   {step} is the name of the plan's own ordering step. later: where her path uses it. */
  var DRAW = {
    id: 'dec:room-buy', measure: 'step:room-measure', own: 'step:room-own', order: 'step:room-order',
    lead: ['You already said it. Here it is in one place.', 'You haven’t said yet how it should feel. That’s fine. Start with what goes in it.'],
    from: ['From Lesson 06', 'From Lesson 09', 'Your three words', 'Your colors'],
    use: 'Let these choose the small things: the covers, the light, what’s on the wall.',
    list: 'Room essentials', size: 'What to measure',
    still: 'Tap the one you lean toward. You can change it any time.',
    pick: ['This one', 'That’s me', '✓ In your plan'],
    said: 'It’s in your plan. You can change it any time.',
    road: 'Each one opens in your plan. Tick what you own, and it comes off your list.',
    now: 'In your plan now',
    then: 'After these, your plan opens “{step}”.',
    later: [[38, 'c'], [44, 'c']]
  };

  /* Lesson 38: what is still open. Her plan's own practice records: what each one is (the plan's own note), where
     each one stands (the plan's own three stands, under the plan's own labels), and the plan's own sheet to say so,
     opened from her road. The lesson keeps no copy and writes nothing: the plan's sheet does the saving.
     lead   who confirms a record. ready: who says when she can open. count: the plan's count, {n} of {total}.
     from   a record she already worked on: its id, then [that module's lesson, the small line under the record].
     means  what each of the plan's stands means, by the plan's stand id. three, aside: the lines around them.
     set    {n} records she set aside in her plan: [one, more]. later: where her path uses it. */
  var FILE = {
    lead: 'Your plan keeps the list. Only your board, your insurer or your adviser can confirm each one.',
    ready: 'Your plan helps you get ready. Your state and your board say when you can open.',
    count: '{n} of {total} on file',
    none: 'Your plan has no record open right now. Nothing to sort today.',
    from: { 'comp:license': ['lic', 'You met this one in Lesson 05.'], 'comp:malpractice': ['ins', 'You met this one in Lesson 34.'],
      'comp:business-liability': ['ins', 'You met this one in Lesson 34.'], 'comp:establishment': ['land', 'You met this one in Lesson 36.'] },
    three: 'Every record in your plan is in one of three places. You say which.',
    means: { none: 'You haven’t asked yet. Every record starts here.', wait: 'You asked. Now it’s their clock, not yours. Your plan keeps the day to check back.',
      done: 'You hold the paper. If it renews, your plan keeps the date.' },
    aside: 'If one is not for you, its record has a way to say so. It comes off your list.',
    road: 'Each one opens in your plan. Say where it stands, and your list updates.',
    all: 'Every record is on file.',
    set: ['{n} record is set aside as not part of your setup.', '{n} records are set aside as not part of your setup.'],
    later: [[39, 'c'], [46, 'c']]
  };

  /* Lesson 39: her booking tool. Which tool is her plan's own decision ("Which booking tool will you use?"): its
     options, their points, their advertised prices and the day each was checked are read from her plan, and her tap
     is saved there, as Lesson 13 does for her email. What a booking tool does for her is her plan's own stack. What
     to ask before she pays is the plan's own first step. The plan's privacy record sits beside it (Lesson 38 said
     so). Her road is the plan's own steps.
     skip   the steps of her choice that Lessons 40 and 42 open: payments and forms. rec: the plan's privacy record.
     covered {name} is the product her plan counts; today and open are the app's own words for a job. counts: {month}, {once} and {name} are read from her plan, never
     written here: [a monthly price, a monthly price and a price to start].
     pick   the two button labels: [an option, the one her plan holds]. later: where her path uses it.
     saw    the label over what she noticed near her in Lesson 07, when that row points here (BEST, GAP).
     mail   Lesson 13 told her that her booking page signs in with her business email. */
  var BOOK = {
    id: 'dec:booking', need: 'booking', start: 'step:booking-start', page: 'step:web-page', sign: 'step:brand-signature', rec: 'comp:privacy',
    skip: ['step:booking-pay', 'step:booking-forms'],
    jobs: 'Your plan looks for these', covered: 'Covered by {name}', today: 'The tool you use today', open: 'Not covered yet',
    does: 'Not every tool does all of them. Once you pick, your plan shows what yours covers.',
    saw: 'You saw it near you', mail: 'Sign up with your business email. It keeps your business in one inbox.',
    pick: ['I’ll use this one', '✓ In your plan'],
    have: 'Your plan says you already have a booking tool. Tap the one it is, or keep going.',
    still: 'Tap the one you’ll use. You can change it any time.',
    said: '✓ It’s in your plan. Its steps are on your road.',
    counts: [' Money counts {month} a month for {name}, at the advertised price.', ' Money counts {month} a month and {once} to start for {name}, at the advertised prices.'],
    ask: 'Ask before you pay', keeps: 'Your plan keeps this record',
    road: 'Each one opens in your plan.', none: 'Pick your tool, and its steps land here too.',
    rest: 'Payments and forms come later on your path.',
    now: 'In your plan now',
    later: [[40, 'c'], [42, 'c']]
  };

  /* Lesson 40: getting ready to take a card. Her plan already has the step ("Connect payments"): its reason, its
     how-to, its asks, the steps that come first and its note about waiting are the guide's own. What her tool lists
     about fees is the research library's record for the product her plan counts, said in the app's own words
     ("Also budget for"), with the day it was checked. The lesson types no rate and no fee and names no tool. Where
     the step stands is saved by the plan's own sheet.
     step   the plan's payments step. test: the plan's test appointment. need: the row Money counts for her tool.
     lead   [her plan has the step, it is not on her road yet].
     from   the lesson that gave her the bank questions; bank is said once she finished it.
     tool   said while her tool is not picked. lists: {name} is the product her plan counts.
     also   the app's own lead-in for a product's other costs (companion.js). checked: [fresh, old], {date} is the
            day the library checked it. nolist: {name} has no fees text in the library.
     none   her road while the plan has no payments step: [still deciding, she already has a tool]. */
  var PAY = {
    step: 'step:booking-pay', test: 'step:booking-test', need: 'booking', from: 'bank',
    lead: ['Your plan has one step for it. Here’s what comes first.', 'Here’s what comes before your first card payment.'],
    first: 'Your plan asks for these first',
    tool: 'Your booking tool comes first too. You pick it in Lesson 39.',
    bank: 'Lesson 33 gave you the questions for your bank.',
    know: 'A fee comes out of each card payment. Know yours before you set your prices.',
    lists: 'What your plan lists for {name}', also: 'Also budget for: ',
    checked: ['Checked {date}. Confirm before you pay.', 'Checked {date}. It needs checking again. Confirm before you pay.'],
    nolist: 'Your plan lists no card rate for {name} yet. Ask for it in writing.',
    own: 'You use your own tool. Ask for its card rate in writing.',
    pick: 'Pick your tool in Lesson 39. What it lists about fees shows here.',
    check: 'Check these when you connect',
    road: 'Each one opens in your plan.',
    none: ['Pick your tool in Lesson 39, and these steps land here.', 'Your plan says you already have a booking tool. Tap which one in Lesson 39, and its steps land here.'],
    later: [[42, 'm'], [44, 'c']]
  };

  /* Lesson 41: her one page. Her plan already has the step for it: its name, its reason, its how-to and its asks are
     the guide's own, and so is the step that puts her look on the page. Whether a tool covers the job is the plan's
     own stack, said in the words Lesson 39 uses. What her page says is what she already made: her name (Lesson 11),
     her one line (Lesson 09), her bio (Lesson 16), her web address (Lesson 12, read from her plan) and her colors
     (Lessons 10 and 14). Nothing is published, looked up or sent, and the lesson saves nothing.
     step   the plan's page step. look: the plan's step that puts her look on it. job: the stack job it answers.
     find   three habits of ours for being found nearby. They name no app, no price and no promise.
     words  [she has her name and her one line, she does not yet].
     link, noweb   what the preview says where she has nothing yet. They are labels, never made-up details.
     none   said in a part she has not made yet. name: [she has a first name, she has none]. */
  var SITE = {
    step: 'step:web-page', look: 'step:brand-apply', job: 'booking page',
    checks: 'Your plan checks these', near: 'So people nearby find you',
    find: ['Use the same name on your page, your profile and your booking tool.', 'Say your town in words on the page.', 'Write how to reach you the same way each time.'],
    words: ['You already wrote most of it. Tap a part to copy it.', 'Here’s what you have so far. Earlier lessons fill in the rest.'],
    link: 'Your booking link goes here', noweb: 'Your web address',
    parts: { name: 'Your name', line: 'Your one line', bio: 'About you', web: 'Your web address', colors: 'Your colors' },
    none: { name: ['Your plan has no business name yet, so this is your own name. That works too.', 'Your plan has no name yet. Lesson 11 gives it one.'],
      line: 'Lesson 09 gives you your one line.', web: 'Your plan has no web address yet. Lesson 12 picks one.', colors: 'Your plan has no colors yet. Lesson 10 gives it a look.' },
    from: 'From your plan.',
    road: 'Each one opens in your plan.',
    later: [[43, 'c'], [45, 'm']]
  };

  /* Lesson 42: her first inquiry. Her plan already has the question about late cancellations (it joins her plan once
     she has picked services), the step for intake and consent forms, the step about the health-privacy agreement
     for her email, and the step for her email signature. Their names, reasons, how-tos, options and asks are the
     guide's own. The lesson reads them: it picks nothing for her and writes nothing to her plan. Her reply is made
     from what her plan knows, her plan's name and her own name. Nothing is sent, and no amount is said.
     rule   the plan's decision. forms, privacy, sign: the plan's steps.
     state  said under the options while nothing is picked: [it waits in her plan, her plan asks later]. mine: the mark on the one she picked.
     inbox  where a client writes: [her plan has her email at {label}, not picked yet, she uses her own].
     ask    the inquiry she practices on. hi: her first line, [before her plan's name, her plan has no name].
     rows   the rest of her reply, [label, line]. first: the label of her first line.
     road   [her plan has one of these steps, it has none yet]. */
  var REPLY = {
    rule: 'dec:cancellation', forms: 'step:booking-forms', privacy: 'step:email-baa', sign: 'step:brand-signature',
    title: 'One policy, before clients book.', opts: 'Your plan gives you these to choose from',
    mine: '✓ In your plan', state: ['Your plan is waiting for your pick. It’s on your road.', 'Your plan asks you this once you pick your services.'],
    inbox: ['Your business email lives at {label}.', 'Lesson 13 picks where your business email lives.', 'It lands in the business email you set up.'],
    writes: 'A client writes', ask: 'Hi! I saw your page. How do I book with you?',
    first: 'Say thank you', hi: ['Hi, thank you for writing to ', 'Hi, thank you for writing to me.'],
    rows: [['Answer the question', 'I’d love to see you.'], ['Give the next step', 'The easiest way to book is my booking link. I’ll send it now.'], ['Close warmly', 'Write to me any time before your visit.']],
    send: 'To send it in writing', add: 'Add your booking link when you have it.',
    road: ['Each one opens in your plan.', 'Your plan adds these steps as you go.'],
    later: [[44, 'c'], [45, 'm']]
  };

  /* Lesson 43: one hello to a local business. Her plan has no step for meeting a local business, so this lesson is
     the program's own. It is built from answers she already gave: who she is for and where they spend time
     (Lesson 08), her one line (Lesson 09), who she is (Lesson 05) and the web address in her plan (Lesson 12).
     Nothing is typed, nothing is picked, nothing is saved and nothing is sent: she copies her hello, or says it out
     loud. Her hello asks for two minutes. It never asks for clients, and it offers nothing in return.
     tell   the plan's step for the day she opens. Its name and reason are the guide's own: the lesson only reads them.
     who    under the title: [her client, as {one}, she skipped Lesson 08].
     where  one line for each place of Lesson 08's WHERE, in its order. Shown only for the place she tapped.
     places [a kind of place, why it is a good first hello]. tip: [label, then the lines under it].
     labels the labels of her first two lines. help: her second line when she has no one line yet, [for {one}, she named nobody].
     rows   the rest of her hello, [label, line]. The last one closes it.
     web    [label, her plan has a web address, it has none].
     fear   shown when what she puts off (Lesson 03) is the HARD row whose path comes here. */
  var LOCAL = {
    tell: 'step:open-announce',
    who: ['You’re building this for {one}.', 'Think of the person you most want to help.'],
    where: ['Local businesses are on Instagram too. A message there counts.', 'Local businesses are on TikTok too. A message there counts.', 'Local groups are full of local owners. One of them is a good first hello.',
      'You said a gym or a studio. That’s a good first hello.', 'Another parent who runs a business is a good first hello.', 'A place near your work that you already go to is a good first hello.'],
    kinds: 'Places to start',
    places: [['A gym or a studio', 'People come every week, and they talk.'], ['A hair or nail salon', 'They see the same people month after month.'], ['A boutique or a bridal shop', 'People stop in before a big day.'],
      ['A café near you', 'It’s where neighbors meet.'], ['Someone you already know', 'A friend with a business counts. It’s the easiest first hello.']],
    tip: ['Pick one', 'One that doesn’t offer what you’ll offer.', 'One is enough for this week.'],
    labels: ['Who you are', 'Who you help'], help: ['I want to help {one}.', 'I want to help people feel good in their skin.'],
    rows: [['Why them', 'I think we look after some of the same people.'], ['One small ask', 'Could I come by and say hello? Two minutes is plenty.'], ['Close warmly', 'Thank you for your time.']],
    send: 'To send it in writing', hi: 'Hello,', add: 'Add their name at the top. This app sends nothing.',
    web: ['Your web address', 'From your plan. Add it if your page is up.', 'Have a page? Add its link to your hello.'],
    fear: ['You named this one', 'In Lesson 03, you said asking for help is something you put off. This is one short message. It asks for two minutes, and nothing more.'],
    walk: ['If you’d rather walk in', ['Go at a quiet time of day.', 'Say your first two lines. Then listen.']],
    after: ['When they answer', ['Write down their name and what they said.', 'Say thank you the same day.', 'No answer? That’s okay. Try one more place.']],
    open: ['In your plan, for the day you open', 'The people you meet now are among the first you’ll tell.'],
    later: [[45, 'm']]
  };

  /* Lesson 44: one visit, start to finish. Her plan already has the rehearsal step, the step for a test booking and
     the step for her first day. Their names, reasons, how-tos and asks are the guide's own: the lesson reads them.
     The stops of the visit are challenges she met in earlier lessons, each shown with its real name and whether
     she did it. What brings people back is what she already said in Lessons 07 and 09, in the words those lessons
     keep. Nothing is typed, nothing is picked, and the lesson writes nothing to her plan.
     test   the plan's rehearsal step. book, soft: the plan's steps beside it.
     stops  [what the client does, the lesson whose challenge practiced it]. did: [she did that challenge, not yet].
     lead   under the second title: [she gave one of those answers, she gave none].
     back   labels over what she said: [what she liked somewhere else, what she did not see near her, what is
            different with her, the habit that goes with it].
     keep   [label, two small habits of ours for the end of a visit].
     road   [her plan has one of these steps, it has none]. */
  var VISIT = {
    test: 'step:open-test', book: 'step:booking-test', soft: 'step:open-soft',
    checks: 'Your plan checks these', stopsAt: 'The stops of one visit',
    stops: [['They find you and book', 'book'], ['They ask a question', 'reply'], ['They walk into your room', 'draw'], ['They pay', 'pay']],
    did: ['You practiced it', 'Still open'],
    lead: ['You already said it. Here it is in one place.', 'Lessons 07 and 09 are where you say what brings people back.'],
    back: ['You liked this somewhere else', 'You didn’t see this near you', 'What’s different with you', 'Your habit'],
    keep: ['At the end of every visit', ['Say thank you before they leave.', 'Ask if they’d like to book the next one.']],
    road: ['Each one opens in your plan.', 'Your plan adds these steps as you go.'],
    later: [[45, 'm'], [46, 'm']]
  };

  /* Lesson 45: tell people before you open. Her plan has the step for the day she opens and the step for a quiet
     first day. Their names, reasons and asks are the guide's own: the lesson reads them. The plan has no waitlist
     step, so the list is the program's own: a note she keeps herself. Her "opening soon" is made from answers she
     already gave: who she is (Lesson 24's sentence) and her one line (Lesson 09), the same two rows as her hello
     in Lesson 43. Nothing is typed, nothing is picked, the app keeps no list, and the lesson writes nothing to
     her plan.
     tell   the plan's step for the day she opens (reading). soft: the plan's step for a quiet first day (a road row).
     first  [a place she can say it, the lesson whose challenge made it]. did: [she did that challenge, not yet].
     list   [label, three small habits of ours for a waitlist]. mine: the app keeps no list.
     rows   the last three lines of her introduction: [label, line].
     post   [heading over the written one, the copy button, the note under it].
     yes    [heading, a reply to someone who wants to be on her list, the note under it].
     week   [label, her posting week from Lesson 22 in one line].
     open   [label over the plan's step, the note under it]. road: [her plan has the first-day step, it has not]. */
  var SOON = {
    tell: 'step:open-announce', soft: 'step:open-soft',
    lead: 'You don’t need a crowd. You need a few people who want to know.',
    firstAt: 'Your places',
    first: [['Your profile', 'social'], ['Your posts', 'week'], ['Your page', 'site'], ['The business you said hello to', 'local']],
    did: ['Done', 'Still open'],
    list: ['A waitlist can be this small', ['A note on your phone is enough.', 'Ask before you add someone.', 'Write a name and how to reach them. Nothing about their health.']],
    mine: 'This app keeps no list. It’s yours.',
    rows: [['Where you are', 'The doors aren’t open yet.'], ['One small ask', 'Want to be first to know? Send me a message.'], ['Goodbye', 'More soon.']],
    post: ['To post it in writing', 'Copy my post', 'Post it where your people already are. This app posts nothing.'],
    yes: ['When someone says yes', 'Thank you! You’re on my list. You’ll hear from me first.', 'Then add their name to your list.'],
    week: ['Your week, from Lesson 22', 'You planned {pace}, starting {day}. Let one post be this one.'],
    open: ['In your plan, for the day you open', 'This one waits for the day you open.'],
    road: ['It opens in your plan.', 'Your plan adds this step as you go.'],
    later: [[46, 'm'], [47, 'c']]
  };

  /* Lesson 46: see your whole plan in one place. The plan she presents is the one the app already keeps: My
     Opening Binder (public/binder.js), nine chapters put together from her plan, each with the lines the engine
     wrote and its own few words for where it stands. The lesson reads it the way My Suite draws it and keeps no
     second count, no total and no percentage. What comes next is her plan's own next step and the plan's own
     opening-week steps, each opening the plan's own sheet. Her spoken plan is who she is and who she helps (the
     first two rows of her hello, Lesson 43), what her Binder says she opens with, and two short lines of ours.
     Nothing is typed, nothing is picked, and nothing has to be finished to finish the program.
     ready, test, soft   the plan's steps before a first client (road rows). tell: the step for the day she opens (reading).
     show   the Binder chapters read out line by line. plan: [the line over them, the label over what is still open].
     where  [label, where the whole Binder lives, by the buttons she taps].
     next   [heading over the plan's next step, the note after its reason].
     week   [heading, the line under it, the line for the step that waits for opening day].
     rows   [label, line]: what she opens with (only when her plan says), where it stands, her last line. */
  var BINDER = {
    ready: 'step:open-comply', test: 'step:open-test', soft: 'step:open-soft', tell: 'step:open-announce',
    lead: 'This is your Opening Binder. Each chapter says where it stands, in its own words.',
    not: 'Nothing here is a grade. You finish this program whether or not you’ve opened.',
    none: 'Your Opening Binder is in My Suite. Open it there to see your chapters.',
    show: ['business', 'money'],
    plan: ['Read from your Opening Binder. To change a line, change it in your plan.', 'Still to add'],
    where: ['The whole binder', 'Tap My Business, then My Suite. Export PDF is there.'],
    next: ['Your plan’s next step', 'One step is enough for today.'],
    week: ['Before your first client', 'Each one opens in your plan when you’re ready.', 'One more waits for the day you open: {step}.'],
    road: 'Ready is not a finish line. It’s knowing what’s done and what’s next.',
    rows: [['What you open with', 'I’ll open with {svc}.'], ['Where it stands', 'My plan is in one place. I know what’s done and what’s still open.'], ['Your last line', 'I’m not open yet. I know my next step.']],
    say: 'Short on purpose. You’ll say it in your challenge.',
    later: [[47, 'm'], [47, 'c']]
  };

  /* Lesson 47: graduation. What the 90 days were for is the founder's own six sentences, each beside the module
     that teaches it. A row is ticked only when her path shows that module finished: nothing is counted, and
     nothing has to be open, bought or signed to finish. What comes next is her plan's own next step, in the card
     Lesson 46 shows. Her Day 1 lines are Lesson 01's, read back. Today's are her plan out loud (Lesson 46) down to
     what she opens with, then two short lines of ours. Nothing is typed, picked or saved.
     say    [the sentence, the module that teaches it].
     from   the line under a sentence: [she finished that module, it is still open on her path, it is not built
            yet]. {n} is the module's number, {t} its name.
     keep   [label, line]: where things stay after the program. keepAt is the heading over them.
     first  the line under her Day 1 words: [she did that challenge, she has not]. {date} is the day she did it.
     rows   [label, line]: the two lines of ours that close today's hello.
     how    the challenge in its own words: [step one, step two ({tool} is her camera or her voice recorder), the
            line about privacy, the line once it is done].
     solo   the same four, for a founder who has no first recording to play. */
  var GRAD = {
    lead: 'Six things to be able to say. A tick means you finished that lesson.',
    say: [['I know what I’m building.', 9], ['I know who I’m building it for.', 8], ['I understand my numbers.', 29], ['I know what I need to do next.', 46], ['I know what can wait.', 25], ['I’m finally comfortable telling people about it.', 45]],
    from: ['Lesson {n} · {t}', 'Lesson {n} is still open on your path.', 'Lesson {n} isn’t open yet.'],
    free: 'None of them needs a lease, equipment or an opening date.',
    next: 'The program ends here. Your plan keeps going.',
    keepAt: 'Where everything stays',
    keep: [['My Path', 'Every lesson stays open. Go back to any of them.'], ['My Business', 'What you made, and the doors to your plan.']],
    then: 'Read them out loud, one after the other.',
    first: ['You did this one on {date}. Find it on your phone.', 'No first one yet? Today’s can be your first.'],
    rows: [['Then', 'On Day 1 I said one day.'], ['Now', 'Today I have a plan, and I know my next step.']],
    how: ['Practice today’s lines here, once.', 'Record it with your phone’s own {tool}. Then play your first one, and this one.', 'Private. Both stay on your phone. This app doesn’t record or keep them.', 'Keep both. They’re yours.'],
    solo: ['Practice today’s lines here, once.', 'Record it with your phone’s own {tool}. Keep it. It’s your first.', 'Private. It stays on your phone. This app doesn’t record or keep it.', 'Keep it. It’s yours.']
  };

  /* A post a module writes: [the headline over it, its name in My Content]. */
  var POST = { why: ['We wrote your why.', 'My why'], self: ['We made your strengths card.', 'What I bring'], model: ['We wrote your post.', 'Where I’ll work'], market: ['We wrote your research post.', 'Research day'], client: ['We wrote your post.', 'Who I help'], story: ['We wrote your founder story.', 'My founder story'], board: ['We wrote your post.', 'My look'], name: ['We wrote your naming post.', 'Help me pick a name'], web: ['We wrote your first voiceover.', 'My first voiceover'], inbox: ['We wrote your milestone post.', 'My latest milestone'], kit: ['We wrote your post.', 'My first design'], use: ['We made your post.', 'Product post'], ein: ['We wrote your voiceover.', 'EIN voiceover'] };
  var first = function (list) { return list.map(function (x) { return x[0]; }); };

  /* THE 12 MODULES (Build 347; the founder's approved Companion design, December 29, 2026). The 47 lessons keep
     their numbers. Each belongs to one module, by the curriculum map (page 16 of the 90-day curriculum).
       n        the module's number. 13 is the review of Days 85 to 90: it has no candle.
       name     the module's name.
       task, cue  the words for its milestone on My Path. keep: its folder in My Business.
       lessons  the lesson numbers inside it.
       made     true once its own milestone screen is built (program.js). Until then a module is finished when
                every lesson in it that plays is done.
     To build the next milestone: set made here and add its screen in program.js. Nothing else changes. */
  var MODULES = [
    { n: 1, name: 'Discover yourself', task: 'Plan your week', cue: 'Choose your work days and time off.', keep: 'Schedule', lessons: [1, 2, 3, 4] },
    { n: 2, name: 'Define your business', task: 'Choose how to start', cue: 'Choose one room idea or save two to compare.', keep: 'Room ideas', lessons: [5, 6, 7], made: true },
    { n: 3, name: 'Build your brand', task: 'Build your brand', cue: 'Write one sentence about who you want to help.', keep: 'Brand', lessons: [8, 9, 10, 11, 14] },
    { n: 4, name: 'Establish your presence', task: 'Write your bio', cue: 'Tell people what you’re working on.', keep: 'Bio', lessons: [12, 13, 15] },
    { n: 5, name: 'Find your voice', task: 'Plan your first post', cue: 'Make a draft with what you have.', keep: 'First post', lessons: [16, 17, 18, 19, 20, 21, 22] },
    { n: 6, name: 'Design your services', task: 'Plan one service', cue: 'Set the time and cost for one visit.', keep: 'Services', lessons: [23, 24, 25, 26] },
    { n: 7, name: 'Know your numbers', task: 'Check your rent', cue: 'See how many visits it takes to cover rent.', keep: 'Money', lessons: [27, 28, 29, 30] },
    { n: 8, name: 'Make it official', task: 'Track your paperwork', cue: 'Pick one question and a day to check back.', keep: 'Setup', lessons: [31, 32, 33, 34] },
    { n: 9, name: 'Find your space', task: 'Compare two rooms', cue: 'Compare two costs with the hours you have.', keep: 'Room costs', lessons: [35, 36] },
    { n: 10, name: 'Build your suite', task: 'Plan your layout', cue: 'List what to check before buying anything.', keep: 'Room checklist', lessons: [37, 38] },
    { n: 11, name: 'Get ready for clients', task: 'Try a booking', cue: 'Walk through a test visit on your phone.', keep: 'Test booking', lessons: [39, 40, 41, 42, 44] },
    { n: 12, name: 'Prepare to launch', task: 'Plan your posts', cue: 'Pick how often you want to post.', keep: 'Launch plan', lessons: [43, 45, 46] },
    { n: 13, name: 'Your milestone', task: 'Review your opening plan', cue: 'Look at what still needs an answer.', keep: 'Opening review', lessons: [47] }
  ];
  /* Module 2's milestone, "Where could you start?". It is an idea to explore, never a decision: saving it leaves
     her plan's own room decision (SPACE.id) exactly as it was. Her tap is the pick start (startd while she has
     set it aside). Her own question, when she writes one, is the word ownerq and stays on her device.
     opts: [what she taps, the line under it, the question for an owner, what her saved card calls it]. */
  var START = {
    opts: [['Share a room', 'Ask about renting by the day.', 'Could I rent just the days I need?', 'Share a room'],
      ['Rent my own room', 'Compare the full monthly cost.', 'What would I pay each month, including fees?', 'Rent my own room'],
      ['I’m still deciding', 'Save both to compare.', 'What would each room cost for the same days?', 'Shared room or private suite']],
    max: 140
  };
  /* The answers she taps inside a module, by the name the screens save them under. Her plan keeps the POSITION of
     the option she tapped (and the same for QUESTIONS above), so: add new options at the end of a list, and never
     reorder or remove one. Changing an option's words is fine. A new tapped answer needs its list here. */
  /* Build 348: how long her weekly time is (Lesson 04). A tap: 5 to 180 minutes, in fives. Append only. */
  var LENS = []; for (var lenAt = 5; lenAt <= 180; lenAt += 5) LENS.push(lenAt + ' min');
  var PICKS = { d1say: first(DAY1.tries), pull: Object.keys(WHY), who: WHO, day: DAYS, hr: HOURS.map(function (x) { return x[0]; }), lic: LICENSES, svc: ASK_ABOUT, biz: BIZ,
    good1: first(GOOD), good2: first(GOOD), good3: first(GOOD), hard: first(HARD), belief: first(BELIEF), afraid: first(AFRAID), room: first(ROOM),
    best: first(BEST), gap1: first(GAP), gap2: first(GAP), gap3: first(GAP), want: first(WANT), stop: first(STOP), where: first(WHERE),
    diff: first(DIFF), leave: first(LEAVE), word1: WORDS, word2: WORDS, word3: WORDS, pic1: first(PICS), pic2: first(PICS), pic3: first(PICS), nstyle: first(KIND), safe: first(SAFE), letters: first(TYPE), app: first(APPS),
    top1: first(IDEAS), top2: first(IDEAS), top3: first(IDEAS),
    teach: first(IDEAS.slice(10, 15)),
    cut1: REEL.secs, cut2: REEL.secs, cut3: REEL.secs, say: REEL.say,
    opener: first(HOOKS.kinds), closer: first(HOOKS.close),
    talkto: first(TALK.to), bring: TALK.bring,
    pace: first(WEEK.pace), wstart: DAYS,
    rep: REPS.which, rq1: REPS.asks, rq2: REPS.asks, rq3: REPS.asks,
    gear: GEAR.ids, gw1: GEAR.whys, gw2: GEAR.whys, gw3: GEAR.whys, again: first(GEAR.again),
    aq1: first(REG.asks), aq2: first(REG.asks), aq3: first(REG.asks),
    bq1: BANK.asks, bq2: BANK.asks, bq3: BANK.asks, nums: first(BANK.keep),
    iq1: INS.asks, iq2: INS.asks, iq3: INS.asks,
    start: first(START.opts), startd: first(START.opts),
    len: LENS };

  /* Lesson 23: the facial, in the order she uses it. `ml` is an example amount for one facial, never a rule:
     she sets her own with the slider. `id` is the library's category. */
  var FACIAL = [
    { id: 'cleanser', t: 'Cleanser', s: 'cleanser', p: 'cleansers', ml: 5 },
    { id: 'exfoliant', t: 'Exfoliant', s: 'exfoliant', p: 'exfoliants', ml: 3 },
    { id: 'mask', t: 'Mask', s: 'mask', p: 'masks', ml: 8 },
    { id: 'serum', t: 'Serum', s: 'serum', p: 'serums', ml: 1 },
    { id: 'moisturiser', t: 'Moisturizer', s: 'moisturizer', p: 'moisturizers', ml: 2 },
    { id: 'spf', t: 'Sunscreen', s: 'sunscreen', p: 'sunscreens', ml: 2 }
  ];

  /* Lesson 32: the EIN sheet. The facts are the ones on the app's own EIN step (knowledge/guide, step:ein, read at IRS.gov). */
  var EIN = {
    link: 'https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number',
    ready: ['Your business’s legal name', 'Your business address', 'Your own Social Security number or tax ID', 'The date your business started'],
    lines: ['Today I learned what an EIN is.', 'It’s a tax number for a business. Like a Social Security number, but for the business.', 'And it’s free on IRS.gov.']
  };

  /* Where a piece of content comes back on her path. */
  var WHEN = {
    why: [['Lesson 09 · Days 15 to 30', 'It becomes your founder story.'], ['Lesson 18 · Days 31 to 45', 'Your first post, when you’re ready.'], ['Lesson 45 · Days 76 to 90', 'You use it to introduce your business.']],
    self: [['Lesson 09 · Days 15 to 30', 'It goes into your founder story.'], ['Lesson 21 · Days 31 to 45', 'You say it on camera, when you’re ready.']],
    model: [['Lesson 35 · Days 61 to 75', 'You look at real rooms, one by one.'], ['Lesson 36 · Days 61 to 75', 'You practice your questions for a landlord.'], ['Lesson 37 · Days 61 to 75', 'You design your treatment room.']],
    market: [['Lesson 17 · Days 31 to 45', 'You learn light and framing, and film three more.'], ['Lesson 19 · Days 31 to 45', 'You edit clips like these into a 10-second Reel.'], ['Lesson 28 · Days 46 to 60', 'You set your price, with these prices beside you.']],
    client: [['Lesson 09 · Days 15 to 30', 'They go into your message and your founder story.'], ['Lesson 16 · Days 31 to 45', 'Your content ideas are written for them.'], ['Lesson 43 · Days 76 to 90', 'You go and meet them.']],
    story: [['Lesson 15 · Days 31 to 45', 'Your one line goes in your bio.'], ['Lesson 20 · Days 31 to 45', 'You learn hooks, and tell it shorter.'], ['Lesson 45 · Days 76 to 90', 'You say it when you introduce your business.']],
    board: [['Lesson 14 · Days 15 to 30', 'Your colors and fonts come from this board.'], ['Lesson 17 · Days 31 to 45', 'You take photos that match it.'], ['Lesson 37 · Days 61 to 75', 'You design your room from it.']],
    name: [['Lesson 12 · Days 15 to 30', 'You look up the web address and the handle.'], ['Lesson 15 · Days 31 to 45', 'Your name goes on your profile.'], ['Lesson 45 · Days 76 to 90', 'You say it when you introduce your business.']],
    web: [['Lesson 13 · Days 15 to 30', 'Your business email lives at your web address.'], ['Lesson 15 · Days 31 to 45', 'Your handle goes on your profile.'], ['Lesson 41 · Days 76 to 90', 'Your website opens at your web address.']],
    inbox: [['Lesson 15 · Days 31 to 45', 'Your business email goes on your profile.'], ['Lesson 39 · Days 76 to 90', 'Your booking page signs in with it.'], ['Lesson 42 · Days 76 to 90', 'Clients write to you there.']],
    kit: [['Lesson 15 · Days 31 to 45', 'Your profile wears your colors.'], ['Lesson 18 · Days 31 to 45', 'Your carousels use this kit.'], ['Lesson 41 · Days 76 to 90', 'Your landing page wears it too.']],
    use: [['This week', 'Post it, if you want to.'], ['Later', 'Use the same idea for your mask or your serum.']],
    ein: [['This week', 'Post the voiceover, if you want to.'], ['Later', 'Do one for your business name.']]
  };
  /* How her confidence grows: the challenges that step up, by module number. */
  var LADDER = [[1, 'A private introduction', 'Just for you'], [12, 'Your first voiceover', 'Your voice, no face'], [18, 'Your first post', 'When you’re ready'], [21, 'Your first talking head', 'You, on camera'], [45, 'Your business introduction', 'For the people you want to help'], [47, 'Your Day 1 video, again', 'See how far you came']];

  function moduleAt(n) { if (!(n >= 1)) return null; for (var i = 0; i < PHASES.length; i++) { if (n <= PHASES[i].m.length) return PHASES[i].m[n - 1]; n -= PHASES[i].m.length; } return null; }
  function phaseOf(n) { if (!(n >= 1)) return -1; for (var i = 0; i < PHASES.length; i++) { if (n <= PHASES[i].m.length) return i; n -= PHASES[i].m.length; } return -1; }
  var TOTAL = PHASES.reduce(function (sum, p) { return sum + p.m.length; }, 0);
  var PLAY = {}; Object.keys(LESSONS).forEach(function (id) { PLAY[LESSONS[id].n] = id; });

  return { PHASES: PHASES, QUESTIONS: QUESTIONS, PLAN: PLAN, LESSONS: LESSONS, ORDER: ORDER, FLOW: FLOW, HOW: HOW, DONE: DONE, MADE: MADE,
    WHO: WHO, WHY: WHY, DAYS: DAYS, HOURS: HOURS, LICENSES: LICENSES, ASK_ABOUT: ASK_ABOUT, FACIAL: FACIAL, EIN: EIN, WHEN: WHEN, LADDER: LADDER,
    GOOD: GOOD, HARD: HARD, BELIEF: BELIEF, AFRAID: AFRAID, SPACE: SPACE, ROOM: ROOM, POST: POST,
    MARKET: MARKET, LOOK: LOOK, BEST: BEST, GAP: GAP, BROLL: BROLL, WHOM: WHOM, WANT: WANT, STOP: STOP, WHERE: WHERE,
    DIFF: DIFF, LEAVE: LEAVE, LOOKS: LOOKS, WORDS: WORDS, PICS: PICS,
    KIND: KIND, TESTS: TESTS, NAME: NAME, WEB: WEB, HELP: HELP, VOICE: VOICE, WAIT: WAIT,
    MAIL: MAIL, SAFE: SAFE, LOCK: LOCK, MILE: MILE, KIT: KIT, TYPE: TYPE, FONTS: FONTS, MAKES: MAKES,
    APPS: APPS, BIO: BIO, DOING: DOING, PILLARS: PILLARS, FORMATS: FORMATS, IDEAS: IDEAS, IDEA: IDEA, EYE: EYE, FILM: FILM, TEACH: TEACH, REEL: REEL, HOOKS: HOOKS, TALK: TALK, WEEK: WEEK, REPS: REPS, GEAR: GEAR, REG: REG, BANK: BANK, INS: INS, TOUR: TOUR, LAND: LAND, DRAW: DRAW, FILE: FILE, BOOK: BOOK, PAY: PAY, SITE: SITE, REPLY: REPLY, LOCAL: LOCAL, VISIT: VISIT, SOON: SOON, BINDER: BINDER, GRAD: GRAD,
    TOTAL: TOTAL, PLAY: PLAY, PICKS: PICKS, MODULES: MODULES, START: START, LENS: LENS, DAY1: DAY1, moduleAt: moduleAt, phaseOf: phaseOf };
});

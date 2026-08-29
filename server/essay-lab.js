const GUIDES = [
  {
    id: 'hook',
    title: 'Open on a decision, not a feeling',
    body: 'Start with a choice you made under pressure. “I have always been passionate” could belong to anyone. “I shut the clinic generator and walked the last two kilometres with the vaccine box” belongs to you. One scene, then why it still shapes the degree you want.'
  },
  {
    id: 'proof',
    title: 'Prove leadership with a before and after',
    body: 'Committees are tired of titles. Give a baseline (no lab access, 12 students, a broken pump), the action you took, and a number that moved. If you cannot measure it, describe who can now do the work without you.'
  },
  {
    id: 'fit',
    title: 'Name the course, not the country poster',
    body: 'Chevening, Oxford, DAAD, and Knight-Hennessy all ask “why here?” Answer with a supervisor, a module, a clinic, or a method. “The UK is a world leader” is a brochure. “Dr. Okon’s grid-storage group and the MSc Energy Systems studio” is an application.'
  },
  {
    id: 'return',
    title: 'Show the job after the degree',
    body: 'Funders invest in a person who will do something specific in year three. Name the organisation, the policy, the lab, or the classroom. Vague “give back to my community” reads as unfinished thought.'
  },
  {
    id: 'voice',
    title: 'Cut sentences you could paste into another form',
    body: 'Read the draft aloud. If a line would still work for a different student and a different university, delete it. Keep proper nouns, dates, and the one failure you actually learned from.'
  },
  {
    id: 'length',
    title: 'Typical lengths (always check the official form)',
    body: 'UK personal statements often sit around 500–1,000 words. Chevening essays are short and tight. US graduate statements are often 500–750 words. Write long, then cut to the limit. Empty adjectives go first.'
  }
];

const SAMPLES = [
  {
    id: 'oxford',
    university: 'University of Oxford',
    programme: 'MSc Energy Systems — teaching sample',
    kind: 'personal',
    why: 'Scene first, then a named lab and a return plan.',
    body: `In March 2023 our district hospital lost power for eleven hours. I was the junior engineer on call. We had one working generator and a ward of oxygen concentrators. I stripped a failed transfer switch, borrowed a changeover from the water plant, and kept the ICU live until the grid returned. That night did not make me “passionate about energy.” It made me careful about systems that fail quietly.

I later mapped outage hours against vaccine spoilage in three clinics. The pattern was dull and expensive: diesel arrived late, nobody owned the maintenance log, and solar kits sat unused because no one had trained the night nurse. I wrote a one-page protocol, trained six staff, and cut wasted diesel by about a third over a season. The work was local. The gap was not. I did not have the modelling tools to argue for a mixed grid that a ministry would actually fund.

Oxford’s MSc Energy Systems is the place I can learn to turn clinic-scale fixes into numbers a planner can defend. I want the energy systems modelling studio and the work around storage and reliability — not a generic “world-class UK education.” I have read the group’s papers on distribution constraints; that is the language I am missing.

After the degree I will return to the national electrification unit I already interned with. The job I want is not a title. It is a pilot: three rural clinics on a monitored mini-grid, with a public maintenance log and a cost line the district can repeat. If I cannot explain that pilot in one page, I will not have used Oxford well.`
  },
  {
    id: 'cambridge',
    university: 'University of Cambridge',
    programme: 'PhD Materials Science — teaching sample',
    kind: 'research',
    why: 'A research question, evidence you can already do the work, and a named approach.',
    body: `My undergraduate thesis started as a complaint. Our teaching lab could not keep a consistent temperature on a cheap hot plate, so every polymer sample told a slightly different story. I built a closed-loop controller from surplus parts, logged the curve, and suddenly the “failed” batch made sense: we had been blaming the chemistry for a two-degree drift.

That habit — treat the instrument as part of the result — is why I want a Cambridge PhD rather than another taught year. I am interested in how interface defects in thin-film oxides change ionic transport under humidity. I can already run impedance spectroscopy and write the Python that cleans the spectra. What I cannot yet do is design the experiment that isolates grain-boundary resistance from electrode artefacts. That is the skill I expect from a doctoral group that lives with those measurements.

I am not applying with a fantasy paper. I am applying with a question: can a simple, documented protocol reduce the scatter that makes two labs disagree about the same oxide? If the answer is yes, device groups stop wasting months on noise. If the answer is no, we should say so clearly.

Cambridge is the right host because the characterisation culture is strict and the supervision model expects you to defend a method, not a slogan. I will bring the stubbornness of a teaching-lab fixer. I want the discipline of people who will reject a pretty plot.`
  },
  {
    id: 'chevening',
    university: 'Chevening / UK universities',
    programme: 'Leadership essay — teaching sample',
    kind: 'leadership',
    why: 'Baseline, action, result, then what you still cannot do alone.',
    body: `Leadership, for me, was a Tuesday. Twenty-four student teachers had nowhere to practise because the only computer room flooded. I was the cohort representative, not the estates manager. I could have sent a polite email and waited. Instead I listed what we still had: three dry classrooms, twelve working laptops, and a timetable nobody wanted to reopen.

I split the cohort into morning and late groups, borrowed a projector from the language centre, and wrote a one-week rota the department could live with. Attendance held. Two students who had planned to quit stayed. The “win” was not heroism. It was that the rota survived after I left the role, because I had written it so the next representative could run it.

The limit of that story is scale. I can organise a building. I have not yet sat in a room where a ministry, a union, and a donor disagree and still left with a decision. That is why I want a UK master’s that forces me to write policy I cannot hide behind activity.

Chevening asks what I will do with the network. I will use it the same way I used the borrowed projector: find the constraint, name the owner, leave a process. My return plan is the teacher-training college I already work with. In three years I want a shared digital practice lab that does not depend on one flooded room — and a maintenance budget written into the annual plan, not a Facebook fundraiser.`
  },
  {
    id: 'harvard',
    university: 'Harvard College',
    programme: 'Undergraduate personal essay — teaching sample',
    kind: 'personal',
    why: 'A small, specific world. No résumé dump.',
    body: `My grandmother weighs spices without a scale. A pinch that looks like nothing to me is Tuesday’s stew to her. When I started a weekend stall to sell her mix in labelled jars, I thought the work was marketing. It was translation. Customers wanted “mild” and “authentic” in the same sentence. She wanted the recipe left alone.

I made a card with three heat levels and the actual pepper names. Sales were fine. The useful part was the argument we had about changing a ratio “just for the shop.” I learned that some knowledge is not improved by a spreadsheet. Some of it is improved by a label that tells the truth.

I am not applying to Harvard to become a spice entrepreneur. I am applying because I like problems where two correct answers sit in the same kitchen. That is how I read history and how I want to study it: who gets to name a thing, and who has to live with the name.

If I get a seminar seat, I will bring the habit of asking what the label hides. If I do not, I will still keep the stall honest. The essay is not a promise that I am finished. It is a record of the first time I changed a system without breaking the person who built it.`
  },
  {
    id: 'stanford',
    university: 'Stanford / Knight-Hennessy',
    programme: 'Graduate leadership statement — teaching sample',
    kind: 'leadership',
    why: 'Cross-school thinking without name-dropping for sport.',
    body: `I ran a campus repair club that started as a joke about broken chargers. In a year it became a Wednesday night where engineering and design students sat with people who had never opened a device. We fixed about two hundred small things. The number I care about is twelve: the students who came back to teach.

Knight-Hennessy is attractive to me because the problem I want next does not live in one school. E-waste policy is law, logistics, and material science. I can solder. I cannot yet write a take-back rule a city will enforce. I want a cohort that will tell me when my hardware brain is ducking the political part.

I am independently applying to a Stanford graduate programme in environment and resources. This statement is not a second personal statement. It is the reason I want peers who will argue with me at dinner and still show up to measure a landfill the next morning.

After the degree I will work with the municipal waste office I already volunteered for. The project is unglamorous: a repair-first clause in the city’s procurement for school devices. If that clause exists, the club was practice. If it does not, I will have collected another story instead of a change.`
  },
  {
    id: 'toronto',
    university: 'University of Toronto',
    programme: 'MA Public Policy — teaching sample',
    kind: 'personal',
    why: 'Policy voice: a constituency, a trade-off, a next method.',
    body: `When the bus fare rose, my neighbours did not write op-eds. They left earlier and walked the last kilometre. I surveyed 80 riders over two weeks for a class project and found the obvious: the increase was small on paper and large if you already transferred twice. The city called it “sustainable pricing.” The stop called it Thursday.

I am applying to Toronto because I want the methods to argue that case without turning it into a slogan. I can collect stories. I cannot yet build the fare model that shows who is pushed off the network. That is coursework I do not have.

My question is practical. If a city must raise revenue, which accompanying change keeps shift workers on the system? A discounted transfer? A timed pass? I do not know. I know the current announcement style treats riders as a single average.

I will return to the transport desk I interned with. I want to be the person who puts the 5 a.m. transfer on the slide, not only the ridership total. Toronto’s policy programme is the place I can learn to do that without pretending the budget constraint disappeared.`
  },
  {
    id: 'tum',
    university: 'Technical University of Munich',
    programme: 'MSc — DAAD-style statement — teaching sample',
    kind: 'research',
    why: 'Germany cares about preparation and a host fit, not adjectives.',
    body: `I completed a bachelor’s in mechanical engineering with a thesis on vibration in a small water pump. The useful result was not the grade. It was a checklist the workshop still uses: mount, alignment, then impeller, in that order. I want a German master’s because I need stronger measurement and a supervisor who will reject a sloppy uncertainty section.

TU Munich is a fit for the modules in mechatronics and the lab culture that treats documentation as part of the machine. I have the German I need for daily lab talk and I will keep studying; I will not pretend I arrive fluent in every seminar.

DAAD support would cover the living cost that otherwise forces a second job in the first semester. I am asking for time to become precise, not for a tourist year. After the degree I will join the irrigation-equipment firm I already trained with, with a brief to cut pump failures in the first year of install. If I cannot write that brief with numbers, the degree will have failed on my side.`
  },
  {
    id: 'nus',
    university: 'National University of Singapore',
    programme: 'PhD / SINGA-style statement — teaching sample',
    kind: 'research',
    why: 'A lab-ready question and an English-speaking research plan.',
    body: `I want to study how tropical humidity changes the lifetime of low-cost air-quality sensors. In my hometown we deployed twenty units on school roofs. Half drifted within four months. We published a blog post. We did not publish a calibration that another city could repeat.

A Singapore PhD is the right next step because the climate is the experiment and the labs already treat sensing as an engineering problem, not a gadget drop. I can code the ingestion pipeline. I need a group that will make me defend the reference instrument and the cleaning rules.

I am not proposing to “use AI.” I am proposing a documented field protocol and a public error budget. If NUS (or a SINGA host lab) takes the project, the output I care about is a method a health department can run without me in the room.

I will return to the city environment office I work with. The deliverable is a school-sensor contract that includes calibration, not only purchase price.`
  }
];

const CLICHES = [
  ['passionate about', 'Name the work, not the feeling.'],
  ['since i was a child', 'Start later, when you had a real choice.'],
  ['unique opportunity', 'Say which module, lab, or supervisor.'],
  ['give back to my community', 'Name the organisation and the job in year three.'],
  ['world-renowned', 'Committees already know the brand. Show fit.'],
  ['dream university', 'Fit is a method and a person, not a dream.'],
  ['ever since i can remember', 'Memory is not a plan.'],
  ['make a difference', 'Difference in what number, for whom?']
];

function reviewDraft(text) {
  const draft = String(text || '').trim();
  if (draft.length < 40) {
    return {
      summary: 'Paste at least a paragraph. I can only coach words that exist.',
      notes: ['Write a scene with a decision, then why this degree, then the job after.']
    };
  }
  const lower = draft.toLowerCase();
  const words = draft.split(/\s+/).filter(Boolean).length;
  const paras = draft.split(/\n\s*\n/).filter((p) => p.trim().length > 40).length;
  const notes = [];
  notes.push(words < 350
    ? `You are at ${words} words. Most competitive statements need more proof, then a hard cut.`
    : `You are at ${words} words. Cut any line that would still work for another applicant.`);
  if (paras < 3) notes.push('Use at least three blocks: story, preparation, and why this university.');
  CLICHES.forEach(([needle, tip]) => {
    if (lower.includes(needle)) notes.push(`I found “${needle}”. ${tip}`);
  });
  if (!/\d/.test(draft)) notes.push('Add one number: people, hours, money, or a date. Proof without a figure reads like a claim.');
  if (!/(professor|dr\.|module|lab|supervisor|clinic|ministry|course|studio)/i.test(draft)) {
    notes.push('Name a person, module, lab, or institution. “World-class faculty” is empty.');
  }
  if (!/(return|after|will work|year three|back to)/i.test(draft)) {
    notes.push('Close with the work after the degree. Funders buy a trajectory.');
  }
  if (notes.length < 3) notes.push('The skeleton is sound. Read it aloud and delete the first sentence if it could sit on any poster.');
  return { summary: 'Free coach notes — not a human editor, and not a guarantee of admission.', notes: notes.slice(0, 7) };
}

function answerCoach(message, draft) {
  const q = String(message || '').toLowerCase();
  const extra = draft ? reviewDraft(draft) : null;
  const hits = [];
  if (/hook|open|intro|start|first sentence/.test(q)) {
    hits.push('Open on a decision you made, with a time and a place. Then spend one sentence on why that decision still needs this degree.');
  }
  if (/chevening|leadership/.test(q)) {
    hits.push('Chevening wants a Tuesday you handled, a result that outlived you, and a UK year that fills a skill you can name. Avoid job-title leadership.');
  }
  if (/oxford|cambridge|personal statement|uk/.test(q)) {
    hits.push('UK statements reward specificity: a paper, a paper’s method, a supervisor’s question. Brochures about “the city of dreaming spires” waste the word count.');
  }
  if (/harvard|stanford|us |american/.test(q)) {
    hits.push('US essays tolerate more voice, but they still punish résumé lists. One world, one tension, one way you think. Let the activities section hold the rest.');
  }
  if (/length|word|how long|500/.test(q)) {
    hits.push('Write past the limit, then cut. Check the official form. If there is no limit, 600–800 honest words beat 1,500 padded ones.');
  }
  if (/clich|generic|passionate/.test(q)) {
    hits.push('Search your draft for passionate, unique, dream, and community. Replace each with a proper noun or a number.');
  }
  if (/reference|recommend|letter/.test(q)) {
    hits.push('Ask three weeks early. Send the deadline, the award name, two stories they saw, and the form link. Do not ask them to “say nice things.”');
  }
  if (/review|feedback|read my|check my|draft/.test(q) && extra) {
    hits.push(extra.summary);
    extra.notes.forEach((n) => hits.push(n));
  }
  if (!hits.length) {
    hits.push('Tell me the award and paste a paragraph. I can talk structure, clichés, UK vs US tone, or review a draft.');
    hits.push('A reliable skeleton: (1) a decision, (2) what you already did, (3) the exact course, (4) the job after.');
    if (extra) extra.notes.forEach((n) => hits.push(n));
  }
  return hits.slice(0, 8);
}

const GUIDE_STEPS = [
  { id: 'award', ask: 'Which scholarship or university is this draft for?', tip: 'Name the award, not “a UK master’s”.' },
  { id: 'scene', ask: 'What decision will you open with?', tip: 'A Tuesday you acted, with a place and a time.' },
  { id: 'proof', ask: 'What number or before/after can you prove?', tip: 'People, hours, money, or a process that outlived you.' },
  { id: 'fit', ask: 'Why this course — which person, lab, or module?', tip: 'A proper noun a reviewer can look up.' },
  { id: 'after', ask: 'What job or project in year three?', tip: 'An organisation and a deliverable, not “give back”.' }
];

function guideReply(answers) {
  const missing = GUIDE_STEPS.filter((step) => !String(answers[step.id] || '').trim());
  if (missing[0]) {
    return { next: missing[0], replies: [missing[0].ask, missing[0].tip] };
  }
  return {
    next: null,
    replies: [
      `Opening: start on “${answers.scene}” — one paragraph, then why it still needs ${answers.award}.`,
      `Proof: put “${answers.proof}” in the second block so it is not only a claim.`,
      `Fit: name “${answers.fit}” instead of praising the country.`,
      `Close: “${answers.after}” is the return plan. Cut any line that does not serve those four moves.`,
      'Paste a draft and say “review this” if you want notes on the words you already have.'
    ]
  };
}

const EssayLab = { GUIDES, SAMPLES, reviewDraft, answerCoach, GUIDE_STEPS, guideReply };
if (typeof module === 'object' && module.exports) module.exports = EssayLab;
if (typeof window !== 'undefined') window.EssayLab = EssayLab;

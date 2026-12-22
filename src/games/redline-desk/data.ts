export interface DossierRecord {
  id: string;
  source: string;
  excerpt: string;
}

export interface DraftSentence {
  id: string;
  text: string;
  isFlawed: boolean;
  /** Shown if player flags a clean sentence */
  cleanPushback?: string;
}

export interface RevisionChoice {
  id: string;
  text: string;
  isCorrect: boolean;
  challengerName?: string;
  challengeQuote?: string;
}

export interface RevisionPart {
  id: 'claim' | 'evidence' | 'reasoning';
  label: string;
  choices: RevisionChoice[];
}

export interface RedlineCase {
  id: number;
  title: string;
  venue: string;
  flawName: string;
  standardCode: string;
  codexRule: string;
  dossier: DossierRecord[];
  draftTitle: string;
  sentences: DraftSentence[];
  parts: RevisionPart[];
  panelApprovalSpeaker: string;
  panelApprovalQuote: string;
}

export const REDLINE_CASES: RedlineCase[] = [
  {
    id: 1,
    title: 'False Dilemma',
    venue: 'City Transit Editorial Hearing',
    flawName: 'False Dilemma',
    standardCode: 'NYS ELA 9-10R8',
    codexRule: 'A false dilemma narrows a policy debate to two extreme outcomes while omitting viable alternatives documented in the evidence.',
    dossier: [
      {
        id: 'd1',
        source: 'Traffic Engineering Memo (Oct)',
        excerpt: 'Three active proposals remain before the council: full-day bus lane, peak-hour-only bus lane, or transit signal priority.',
      },
      {
        id: 'd2',
        source: 'Route 9 Audit',
        excerpt: 'Dedicated lanes reduced morning peak bus travel time by 18% during the six-week trial.',
      },
    ],
    draftTitle: 'Opinion Desk · Draft #14',
    sentences: [
      {
        id: 's1',
        text: 'Commuters on Route 9 have waited years for dependable morning bus service through downtown.',
        isFlawed: false,
        cleanPushback: 'That opening sentence states shared background context without distorting any evidence.',
      },
      {
        id: 's2',
        text: 'Either the council approves a 24-hour bus lane tomorrow, or downtown transit collapses completely by next winter.',
        isFlawed: true,
      },
      {
        id: 's3',
        text: 'During the six-week trial, dedicated lanes cut peak morning travel times by 18%.',
        isFlawed: false,
        cleanPushback: 'Keep that figure — it matches the Route 9 Audit directly.',
      },
    ],
    parts: [
      {
        id: 'claim',
        label: 'Claim',
        choices: [
          {
            id: 'c-bad',
            text: 'A 24-hour bus lane is the only possible way to prevent total collapse,',
            isCorrect: false,
            challengerName: 'Council Engineer',
            challengeQuote: 'You are still ignoring two other engineering proposals sitting on our desk.',
          },
          {
            id: 'c-ok',
            text: 'Among the three transit proposals before the council, a dedicated bus lane makes the strongest case,',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'evidence',
        label: 'Evidence',
        choices: [
          {
            id: 'e-ok',
            text: 'since the Route 9 audit recorded an 18% peak travel-time drop during the trial,',
            isCorrect: true,
          },
          {
            id: 'e-bad',
            text: 'because every commuter agrees buses never arrive on time,',
            isCorrect: false,
            challengerName: 'Managing Editor',
            challengeQuote: 'Cite the actual trial measurement from the dossier instead of sweeping hearsay.',
          },
        ],
      },
      {
        id: 'reasoning',
        label: 'Reasoning',
        choices: [
          {
            id: 'r-ok',
            text: 'even while peak-hour lanes and signal priority remain open compromises.',
            isCorrect: true,
          },
          {
            id: 'r-bad',
            text: 'proving anyone who suggests signal priority wants transit to fail.',
            isCorrect: false,
            challengerName: 'Council Member Reyes',
            challengeQuote: 'Weighing a compromise does not mean wanting transit to fail — stick to the options.',
          },
        ],
      },
    ],
    panelApprovalSpeaker: 'Council Member Reyes',
    panelApprovalQuote: 'That framing acknowledges all three engineering memos and grounds the recommendation in the 18% trial data.',
  },

  {
    id: 2,
    title: 'Unsupported Claim',
    venue: 'Main Street Merchants Review',
    flawName: 'Unsupported Quantitative Claim',
    standardCode: 'NYS ELA 9-10R8 · 9-10W1',
    codexRule: 'Quantitative claims ("every", "half") must match verified survey scope; overstating opposition invites immediate factual rebuttal.',
    dossier: [
      {
        id: 'd1',
        source: 'Small Business Association Survey (n = 86)',
        excerpt: '42% of Main Street storefront owners support bus lanes if off-peak loading zones are preserved; 48% oppose; 10% undecided.',
      },
      {
        id: 'd2',
        source: 'Commercial Foot-Traffic Study',
        excerpt: 'No customer-loss projection was calculated for Main Street.',
      },
    ],
    draftTitle: 'Metro Business Column · Draft #3',
    sentences: [
      {
        id: 's1',
        text: 'Delivery access along Main Street has been a central question in the bus-lane debate.',
        isFlawed: false,
        cleanPushback: 'This sentence accurately frames delivery access as an active topic.',
      },
      {
        id: 's2',
        text: 'Every single merchant on Main Street opposes the lane and stands to lose half their weekly customers.',
        isFlawed: true,
      },
      {
        id: 's3',
        text: 'Preserving off-peak loading zones remains a key condition for many storefront owners.',
        isFlawed: false,
        cleanPushback: 'The survey supports that condition — look for the overstated claim instead.',
      },
    ],
    parts: [
      {
        id: 'claim',
        label: 'Claim',
        choices: [
          {
            id: 'c-ok',
            text: 'Main Street merchants are sharply divided over the bus lane rather than unanimously opposed,',
            isCorrect: true,
          },
          {
            id: 'c-bad',
            text: 'Nearly all merchants reject the lane outright,',
            isCorrect: false,
            challengerName: 'Merchant Association Rep',
            challengeQuote: '48% opposing vs. 42% supporting is not "nearly all" — check our own survey numbers.',
          },
        ],
      },
      {
        id: 'evidence',
        label: 'Evidence',
        choices: [
          {
            id: 'e-bad',
            text: 'with forecasts predicting a 50% collapse in weekly storefront revenue,',
            isCorrect: false,
            challengerName: 'Fact-Checker',
            challengeQuote: 'The foot-traffic study explicitly says no customer-loss projection was calculated.',
          },
          {
            id: 'e-ok',
            text: 'with the 86-store survey showing 42% in favor alongside off-peak loading zones and 48% opposed,',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'reasoning',
        label: 'Reasoning',
        choices: [
          {
            id: 'r-ok',
            text: 'indicating that loading-zone design could determine broader business support.',
            isCorrect: true,
          },
          {
            id: 'r-bad',
            text: 'so the city should disregard business surveys altogether.',
            isCorrect: false,
            challengerName: 'Managing Editor',
            challengeQuote: 'A close split is a reason to address loading zones, not dismiss the survey.',
          },
        ],
      },
    ],
    panelApprovalSpeaker: 'Merchant Association Rep',
    panelApprovalQuote: 'Citing the actual 42%–48% split keeps the focus on loading zones instead of triggering a retraction.',
  },

  {
    id: 3,
    title: 'Ad Hominem & Register',
    venue: 'School Board Budget Hearing',
    flawName: 'Ad Hominem & Hostile Register',
    standardCode: 'NYS ELA 9-10R6 · 11-12W1',
    codexRule: 'Attacking a speaker’s character (ad hominem) or shifting into a hostile register undermines persuasive credibility with a formal audience.',
    dossier: [
      {
        id: 'd1',
        source: 'Library Attendance Log',
        excerpt: 'After-school attendance during exam weeks rose from 28 to 64 students per afternoon.',
      },
      {
        id: 'd2',
        source: 'District Budget Sheet',
        excerpt: 'Adding 90 minutes of evening supervision requires $6,400/year in librarian stipend funding.',
      },
    ],
    draftTitle: 'Student Council Remarks · Final Check',
    sentences: [
      {
        id: 's1',
        text: 'During exam weeks, after-school library attendance more than doubled from 28 to 64 students.',
        isFlawed: false,
        cleanPushback: 'This matches the attendance log accurately and opens on strong evidence.',
      },
      {
        id: 's2',
        text: 'Treasurer Miller questioned the $6,400 stipend only because he dislikes teenagers and never reads books himself.',
        isFlawed: true,
      },
      {
        id: 's3',
        text: 'Extending evening hours by 90 minutes would give students a quiet place to study before exams.',
        isFlawed: false,
        cleanPushback: 'That states the practical benefit calmly and matches the 90-minute budget scope.',
      },
    ],
    parts: [
      {
        id: 'claim',
        label: 'Claim',
        choices: [
          {
            id: 'c-bad',
            text: 'Treasurer Miller is clearly out of touch with students,',
            isCorrect: false,
            challengerName: 'Board Chair',
            challengeQuote: 'Address the $6,400 budget question, not the Treasurer’s personal character.',
          },
          {
            id: 'c-ok',
            text: 'While Treasurer Miller rightly asked how to justify the $6,400 annual stipend,',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'evidence',
        label: 'Evidence',
        choices: [
          {
            id: 'e-ok',
            text: 'library logs show attendance climbing from 28 to 64 students during exam weeks,',
            isCorrect: true,
          },
          {
            id: 'e-bad',
            text: 'students are going to roast this board online if you stall,',
            isCorrect: false,
            challengerName: 'Trustee Patel',
            challengeQuote: 'Hostile threats alienate undecided trustees — keep a formal civic register.',
          },
        ],
      },
      {
        id: 'reasoning',
        label: 'Reasoning',
        choices: [
          {
            id: 'r-ok',
            text: 'making a spring 90-minute pilot a measurable, cost-effective investment.',
            isCorrect: true,
          },
          {
            id: 'r-bad',
            text: 'so the budget committee should stop reviewing stipends.',
            isCorrect: false,
            challengerName: 'Treasurer Miller',
            challengeQuote: 'Reviewing stipends is my legal duty — show why this pilot earns its cost.',
          },
        ],
      },
    ],
    panelApprovalSpeaker: 'Treasurer Miller',
    panelApprovalQuote: 'That addresses the budget directly without personal attacks. I will support a spring pilot review.',
  },

  {
    id: 4,
    title: 'Hasty Generalization',
    venue: 'County Water Quality Desk',
    flawName: 'Hasty Generalization',
    standardCode: 'NYS ELA 11-12R8',
    codexRule: 'Extrapolating a single localized sample (1 of 18 stations) to an entire system is a hasty generalization; conclusions must match sample scope.',
    dossier: [
      {
        id: 'd1',
        source: 'Water Lab Report #402',
        excerpt: '1 of 18 sampling stations (Oak Creek Intake) recorded elevated storm sediment on Tuesday. The other 17 stations and the main reservoir met all state safety limits.',
      },
      {
        id: 'd2',
        source: 'Maintenance Log',
        excerpt: 'Oak Creek Intake uses a 22-year-old intake screen scheduled for replacement.',
      },
    ],
    draftTitle: 'Investigative Desk · Reservoir Draft',
    sentences: [
      {
        id: 's1',
        text: 'Heavy rains on Tuesday pushed runoff into several county tributaries.',
        isFlawed: false,
        cleanPushback: 'Accurate weather context — not the logical leap.',
      },
      {
        id: 's2',
        text: 'Because one sample at Oak Creek showed elevated sediment, the entire county drinking supply is now unsafe.',
        isFlawed: true,
      },
      {
        id: 's3',
        text: 'The Oak Creek intake screen is 22 years old and already queued for replacement.',
        isFlawed: false,
        cleanPushback: 'That matches the Maintenance Log directly.',
      },
    ],
    parts: [
      {
        id: 'claim',
        label: 'Claim',
        choices: [
          {
            id: 'c-ok',
            text: 'Tuesday’s water testing points to a localized intake-screen problem rather than a county-wide contamination,',
            isCorrect: true,
          },
          {
            id: 'c-bad',
            text: 'County tap water has failed across the entire district,',
            isCorrect: false,
            challengerName: 'Lab Director',
            challengeQuote: 'Seventeen of eighteen stations passed every state limit — you are generalizing from one creek intake.',
          },
        ],
      },
      {
        id: 'evidence',
        label: 'Evidence',
        choices: [
          {
            id: 'e-ok',
            text: 'as Lab Report #402 isolated elevated storm sediment to Oak Creek (1 of 18 stations) while the main basin met limits,',
            isCorrect: true,
          },
          {
            id: 'e-bad',
            text: 'since residents noticed murky puddles in the street after the storm,',
            isCorrect: false,
            challengerName: 'Managing Editor',
            challengeQuote: 'Street puddles are not lab tests — cite Report #402 and its 1-of-18 scope.',
          },
        ],
      },
      {
        id: 'reasoning',
        label: 'Reasoning',
        choices: [
          {
            id: 'r-bad',
            text: 'meaning no repairs are needed anywhere in the water system.',
            isCorrect: false,
            challengerName: 'County Inspector',
            challengeQuote: 'The aging Oak Creek screen still failed during runoff and needs replacement.',
          },
          {
            id: 'r-ok',
            text: 'justifying immediate replacement of the 22-year-old Oak Creek screen without alarming unaffected towns.',
            isCorrect: true,
          },
        ],
      },
    ],
    panelApprovalSpeaker: 'Lab Director',
    panelApprovalQuote: 'Precise scoping keeps pressure on the aging Oak Creek screen without causing a false county-wide panic.',
  },

  {
    id: 5,
    title: 'Straw Man Distortion',
    venue: 'Public Infrastructure Hearing',
    flawName: 'Straw Man',
    standardCode: 'NYS ELA 11-12R8 · 11-12W1',
    codexRule: 'A straw man replaces an opponent’s or source’s real position with an exaggerated caricature that is easier to attack.',
    dossier: [
      {
        id: 'd1',
        source: 'Chief Engineer Memo (Verbatim)',
        excerpt: '"The main reservoir meets all safety standards. However, we must replace the aging Oak Creek filter screen before summer storms arrive."',
      },
      {
        id: 'd2',
        source: 'Capital Projects Docket',
        excerpt: 'Filter-screen replacement bid ($48,000) is awaiting committee sign-off.',
      },
    ],
    draftTitle: 'Editorial Follow-Up · Draft #2',
    sentences: [
      {
        id: 's1',
        text: 'Committee members are scheduled to vote next week on a $48,000 filter-screen bid.',
        isFlawed: false,
        cleanPushback: 'Matches the Capital Projects Docket cleanly.',
      },
      {
        id: 's2',
        text: 'The Chief Engineer essentially argued that residents should ignore water infrastructure and hope the pipes fix themselves.',
        isFlawed: true,
      },
      {
        id: 's3',
        text: 'Summer storms typically bring the heaviest sediment loads to county intakes.',
        isFlawed: false,
        cleanPushback: 'Reasonable seasonal context — inspect how the Chief Engineer was represented.',
      },
    ],
    parts: [
      {
        id: 'claim',
        label: 'Claim',
        choices: [
          {
            id: 'c-bad',
            text: 'The Chief Engineer brushed off infrastructure warnings completely,',
            isCorrect: false,
            challengerName: 'Chief Engineer',
            challengeQuote: 'Read my memo verbatim — I explicitly urged replacing the screen before summer.',
          },
          {
            id: 'c-ok',
            text: 'The Chief Engineer drew a clear distinction between current basin safety and preventive maintenance,',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'evidence',
        label: 'Evidence',
        choices: [
          {
            id: 'e-ok',
            text: 'confirming the main reservoir meets standards while calling to replace the Oak Creek screen before summer,',
            isCorrect: true,
          },
          {
            id: 'e-bad',
            text: 'telling residents to trust old pipes indefinitely,',
            isCorrect: false,
            challengerName: 'Editorial Counsel',
            challengeQuote: 'That invents a quote she never wrote — stick to her exact memo.',
          },
        ],
      },
      {
        id: 'reasoning',
        label: 'Reasoning',
        choices: [
          {
            id: 'r-ok',
            text: 'which gives the committee direct technical grounds to approve the $48,000 bid now.',
            isCorrect: true,
          },
          {
            id: 'r-bad',
            text: 'proving engineering memos are always contradictory.',
            isCorrect: false,
            challengerName: 'Managing Editor',
            challengeQuote: 'Her memo is consistent — safe main basin today, proactive filter replacement before summer.',
          },
        ],
      },
    ],
    panelApprovalSpeaker: 'Chief Engineer',
    panelApprovalQuote: 'Accurate attribution puts my actual recommendation on the record and helps move the $48,000 filter bid forward.',
  },
];

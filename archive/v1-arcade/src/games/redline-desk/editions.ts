export type FlawKind =
  | 'Clean'
  | 'False Dilemma'
  | 'Unsupported Claim'
  | 'Ad Hominem'
  | 'Tone Shift'
  | 'Hasty Generalization'
  | 'Straw Man';

export interface RevisionOption {
  id: string;
  label: string;
  flawTag: FlawKind;
  revisedText: string;
  isBest: boolean;
  consequence: string;
}

export interface DraftPassage {
  id: string;
  originalText: string;
  actualFlaw: FlawKind;
  revisions: RevisionOption[];
}

export interface RedlineEdition {
  id: number;
  title: string;
  byline: string;
  standardTag: string;
  timeLimitSec: number;
  objective: string;
  dossierNotes: Array<{ source: string; fact: string }>;
  passages: DraftPassage[];
  breakdown: {
    standardCode: string;
    standardTitle: string;
    ruleSummary: string;
    takeaway: string;
  };
}

export const REDLINE_EDITIONS: RedlineEdition[] = [
  {
    id: 1,
    title: 'City Bus Rapid-Lane Editorial',
    byline: 'Opinion Desk · Draft #14',
    standardTag: '9-10R8 · 9-10W1',
    timeLimitSec: 90,
    objective: 'Cross-check this op-ed against the Transit Audit Dossier. Catch the false dilemma and unsupported statistic before press deadline.',
    dossierNotes: [
      { source: 'City Transit Audit (Oct)', fact: 'Dedicated bus lanes cut Route 9 travel time by 18% during peak hours.' },
      { source: 'Small Business Survey', fact: '42% of storefront owners support off-peak loading zones alongside bus lanes.' },
      { source: 'Traffic Engineering Memo', fact: 'Three proposals exist: full bus lane, peak-hour-only bus lane, or signal priority.' },
    ],
    passages: [
      {
        id: 'p1',
        originalText: 'Commuters on Route 9 have waited years for reliable morning service across the downtown corridor.',
        actualFlaw: 'Clean',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written (Clean)',
            flawTag: 'Clean',
            revisedText: 'Commuters on Route 9 have waited years for reliable morning service across the downtown corridor.',
            isBest: true,
            consequence: 'Strong, grounded opening sentence.',
          },
          {
            id: 'overedit',
            label: 'Cut as unsupported',
            flawTag: 'Unsupported Claim',
            revisedText: '[Removed opening context]',
            isBest: false,
            consequence: 'Cutting solid context weakened the lead unnecessarily.',
          },
        ],
      },
      {
        id: 'p2',
        originalText: 'Either the City Council approves a 24-hour bus lane tomorrow, or downtown transit collapses completely by next winter.',
        actualFlaw: 'False Dilemma',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written',
            flawTag: 'Clean',
            revisedText: 'Either the City Council approves a 24-hour bus lane tomorrow, or downtown transit collapses completely by next winter.',
            isBest: false,
            consequence: 'Council engineers mocked the editorial for ignoring peak-hour lanes and signal priority.',
          },
          {
            id: 'fix',
            label: 'Fix False Dilemma → cite policy options',
            flawTag: 'False Dilemma',
            revisedText: 'While signal priority and peak-hour lanes remain on the table, the audit shows dedicated lanes deliver the sharpest morning reliability gains.',
            isBest: true,
            consequence: 'Readers praised the balanced weighing of real policy alternatives.',
          },
          {
            id: 'wrong',
            label: 'Flag as Ad Hominem',
            flawTag: 'Ad Hominem',
            revisedText: 'The City Council must consider transit soon.',
            isBest: false,
            consequence: 'No person was attacked—the flaw was presenting only two extreme outcomes.',
          },
        ],
      },
      {
        id: 'p3',
        originalText: 'Every single merchant on Main Street opposes the lane and stands to lose half their weekly customers.',
        actualFlaw: 'Unsupported Claim',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written',
            flawTag: 'Clean',
            revisedText: 'Every single merchant on Main Street opposes the lane and stands to lose half their weekly customers.',
            isBest: false,
            consequence: 'Retraction demanded: the business association cited its own 42% support figure.',
          },
          {
            id: 'fix',
            label: 'Fix Unsupported Claim → use survey data',
            flawTag: 'Unsupported Claim',
            revisedText: 'Storefront owners remain divided, though 42% indicated support if the city preserves off-peak loading zones.',
            isBest: true,
            consequence: 'Accurate sourcing earned a front-page endorsement from local merchants.',
          },
        ],
      },
    ],
    breakdown: {
      standardCode: '9-10R8 / 9-10W1',
      standardTitle: 'Evaluating False Dilemmas & Evidence-Backed Claims',
      ruleSummary: 'Replace either/or ultimatums with real options; align quantitative claims to verified sources.',
      takeaway:
        'A false dilemma artificially narrows complex choices to two extremes. Grounding counterarguments in actual survey numbers builds far stronger credibility than exaggeration.',
    },
  },
  {
    id: 2,
    title: 'School Library Hours Speech',
    byline: 'Student Council · Remarks Draft',
    standardTag: '9-10R6 · 11-12W1',
    timeLimitSec: 90,
    objective: 'Inspect this board speech before delivery. Remove the personal attack and the jarring tone shift while keeping the evidence intact.',
    dossierNotes: [
      { source: 'Library Attendance Log', fact: 'Average after-school attendance rose from 28 to 64 students during exam weeks.' },
      { source: 'District Budget Sheet', fact: 'Extending library hours by 90 minutes requires $6,400/year in stipend funding.' },
    ],
    passages: [
      {
        id: 's1',
        originalText: 'During exam weeks, after-school library attendance more than doubled from 28 to 64 students.',
        actualFlaw: 'Clean',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written (Clean)',
            flawTag: 'Clean',
            revisedText: 'During exam weeks, after-school library attendance more than doubled from 28 to 64 students.',
            isBest: true,
            consequence: 'The verified attendance figures immediately caught the board’s attention.',
          },
          {
            id: 'cut',
            label: 'Flag as Hasty Generalization',
            flawTag: 'Hasty Generalization',
            revisedText: 'Some students occasionally visit the library.',
            isBest: false,
            consequence: 'Softening verified log data weakened your strongest argument.',
          },
        ],
      },
      {
        id: 's2',
        originalText: 'Treasurer Miller questioned the $6,400 stipend only because he clearly dislikes teenagers and never reads books himself.',
        actualFlaw: 'Ad Hominem',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written',
            flawTag: 'Clean',
            revisedText: 'Treasurer Miller questioned the $6,400 stipend only because he clearly dislikes teenagers and never reads books himself.',
            isBest: false,
            consequence: 'The chair cut your microphone after the personal attack on Treasurer Miller.',
          },
          {
            id: 'fix',
            label: 'Fix Ad Hominem → address budget concern',
            flawTag: 'Ad Hominem',
            revisedText: 'While the $6,400 annual stipend requires careful budgeting, it serves more than 60 students daily during peak academic weeks.',
            isBest: true,
            consequence: 'Treasurer Miller nodded and asked to review the stipend breakdown favorably.',
          },
        ],
      },
      {
        id: 's3',
        originalText: 'So stop dragging your feet, wake up already, and fork over the cash before we roast this board online.',
        actualFlaw: 'Tone Shift',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written',
            flawTag: 'Clean',
            revisedText: 'So stop dragging your feet, wake up already, and fork over the cash before we roast this board online.',
            isBest: false,
            consequence: 'The hostile closing alienated two undecided trustees who had planned to vote yes.',
          },
          {
            id: 'fix',
            label: 'Fix Tone Shift → maintain formal civic register',
            flawTag: 'Tone Shift',
            revisedText: 'We respectfully ask the board to pilot the extended 90-minute schedule this spring and review attendance data in June.',
            isBest: true,
            consequence: 'The board voted 5–1 to fund the spring extended-hours pilot.',
          },
        ],
      },
    ],
    breakdown: {
      standardCode: '9-10R6 / 11-12W1',
      standardTitle: 'Rhetorical Tone & Avoiding Ad Hominem Attacks',
      ruleSummary: 'Address the opposing claim—not the opponent’s character—and match register to the audience.',
      takeaway:
        'Attacking a speaker’s motives (ad hominem) or snapping into an antagonistic tone shifts focus away from strong evidence and costs persuasive leverage.',
    },
  },
  {
    id: 3,
    title: 'County Reservoir Investigation',
    byline: 'Metro Desk · Special Report',
    standardTag: '11-12R8',
    timeLimitSec: 90,
    objective: 'Verify this investigative draft against the Lab & Engineer Dossier. Fix the hasty generalization and straw man before going to print.',
    dossierNotes: [
      { source: 'Water Lab Report #402', fact: '1 of 18 sampling stations (Oak Creek Intake) showed elevated sediment after heavy rain.' },
      { source: 'Chief Engineer Memo', fact: 'Engineer wrote: "Replace the aging Oak Creek filter screen before summer; main basin meets all standards."' },
    ],
    passages: [
      {
        id: 'w1',
        originalText: 'Because one water sample at Oak Creek showed elevated sediment after Tuesday’s storm, the entire county drinking supply is now unsafe.',
        actualFlaw: 'Hasty Generalization',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written',
            flawTag: 'Clean',
            revisedText: 'Because one water sample at Oak Creek showed elevated sediment after Tuesday’s storm, the entire county drinking supply is now unsafe.',
            isBest: false,
            consequence: 'Unnecessary county-wide panic triggered an immediate formal correction.',
          },
          {
            id: 'fix',
            label: 'Fix Hasty Generalization → scope to verified sample',
            flawTag: 'Hasty Generalization',
            revisedText: 'Lab report #402 detected elevated storm sediment at one of 18 stations—Oak Creek Intake—while the main basin remained within safety limits.',
            isBest: true,
            consequence: 'Precise scoping kept focus squarely on the failing Oak Creek screen.',
          },
        ],
      },
      {
        id: 'w2',
        originalText: 'The Chief Engineer essentially argued that residents should ignore water infrastructure altogether and hope the pipes fix themselves.',
        actualFlaw: 'Straw Man',
        revisions: [
          {
            id: 'keep',
            label: 'Keep as written',
            flawTag: 'Clean',
            revisedText: 'The Chief Engineer essentially argued that residents should ignore water infrastructure altogether and hope the pipes fix themselves.',
            isBest: false,
            consequence: 'The engineer published her actual memo online, exposing the mischaracterization.',
          },
          {
            id: 'fix',
            label: 'Fix Straw Man → quote actual recommendation',
            flawTag: 'Straw Man',
            revisedText: 'In her memo, the Chief Engineer confirmed the main basin meets standards while urging replacement of the aging Oak Creek filter screen before summer.',
            isBest: true,
            consequence: 'Accurate reporting accelerated approval of the Oak Creek filter upgrade.',
          },
        ],
      },
    ],
    breakdown: {
      standardCode: '11-12R8',
      standardTitle: 'Hasty Generalizations & Straw Man Distortions',
      ruleSummary: 'Do not extrapolate a 1-of-18 sample to an entire system, or distort a source’s actual claim.',
      takeaway:
        'Strong investigative writing holds institutions accountable by quoting their exact position and matching the claim’s scope strictly to the sample size.',
    },
  },
];

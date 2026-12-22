export interface PolicyChoice {
  id: string;
  label: string;
  summary: string;
  deltaTreasury: number;
  deltaSupply: number;
  deltaTrust: number;
  mapOutcome: 'thrive' | 'reroute' | 'stall';
  consequenceText: string;
}

export interface MapNode {
  name: string;
  x: number;
  y: number;
  isHub?: boolean;
}

export interface CrossroadsChapter {
  id: number;
  year: string;
  title: string;
  region: string;
  enduringIssue: string;
  standardCode: string;
  dispatchSource: string;
  dispatchText: string;
  mapStyle: 'silk' | 'monsoon' | 'industrial';
  nodes: MapNode[];
  choices: PolicyChoice[];
  actualHistory: string;
  codexRule: string;
}

export const CROSSROADS_CHAPTERS: CrossroadsChapter[] = [
  {
    id: 1,
    year: '1285 CE',
    title: 'Samarkand Tariffs',
    region: 'Silk Road · Transoxiana',
    enduringIssue: 'Interconnectedness & Trade Networks',
    standardCode: 'NYS Social Studies 9.4',
    dispatchSource: 'Caravanserai Guild Petition, Spring 1285',
    dispatchText:
      'Snow has cleared from the Pamir passes. Four hundred camels carrying Hangzhou silk wait outside the eastern gate. Tax collectors urge a 30% toll to fill the treasury; merchants warn they will bypass Samarkand through northern steppe tracks if duties rise without road guards.',
    mapStyle: 'silk',
    nodes: [
      { name: 'Chang’an', x: 840, y: 230 },
      { name: 'Kashgar', x: 640, y: 255 },
      { name: 'Samarkand', x: 420, y: 215, isHub: true },
      { name: 'Northern Steppe', x: 430, y: 85 },
      { name: 'Baghdad', x: 145, y: 270 },
    ],
    choices: [
      {
        id: 'heavy-tax',
        label: 'Impose a 30% transit toll',
        summary: 'Short-term silver surge, risk of route diversion.',
        deltaTreasury: 18,
        deltaSupply: -12,
        deltaTrust: -22,
        mapOutcome: 'reroute',
        consequenceText:
          'Caravans paid once, then swung north across the steppe bypass next season. Samarkand’s bazaars thinned while silver inflows dried up.',
      },
      {
        id: 'moderate-guard',
        label: 'Set a 10% toll and fund relay guards',
        summary: 'Steady revenue, safer passes, rising caravan volume.',
        deltaTreasury: 14,
        deltaSupply: 12,
        deltaTrust: 16,
        mapOutcome: 'thrive',
        consequenceText:
          'Predictable duties and fortified caravanserais drew Sogdian, Persian, and Chinese traders directly into Samarkand’s markets.',
      },
      {
        id: 'zero-tax',
        label: 'Drop all tolls and disband road patrols',
        summary: 'Attracts traffic briefly, leaves passes exposed to raiders.',
        deltaTreasury: -18,
        deltaSupply: -10,
        deltaTrust: -6,
        mapOutcome: 'stall',
        consequenceText:
          'Without patrol stipends, bandits struck two silk trains outside Kashgar; merchants delayed departures until security returned.',
      },
    ],
    actualHistory:
      'Under the Pax Mongolica (13th–14th c.), rulers lowered arbitrary local tolls, issued paiza safe-conduct passports, and maintained guarded yam relay stations—turning Central Asian cities like Samarkand into thriving transcontinental hubs.',
    codexRule:
      'Long-distance overland trade depends on institutional predictability: moderate tolls paired with road security expand volume far more reliably than extractive taxes.',
  },

  {
    id: 2,
    year: '1498 CE',
    title: 'Calicut Monsoon Window',
    region: 'Indian Ocean · Malabar Coast',
    enduringIssue: 'Impact of Geography on Trade',
    standardCode: 'NYS Social Studies 9.4 · 9.10',
    dispatchSource: 'Harbor Master’s Log, Calicut',
    dispatchText:
      'Black pepper fills the warehouses, and Arab, Gujarati, and newly arrived Portuguese ships crowd the anchorage. The fierce southwest monsoon begins blowing east in ten days; captains bound west for Aden and Hormuz ask whether to sail immediately or wait for the winter northeast reversal.',
    mapStyle: 'monsoon',
    nodes: [
      { name: 'Hormuz', x: 165, y: 120 },
      { name: 'Aden', x: 180, y: 315 },
      { name: 'Calicut', x: 525, y: 245, isHub: true },
      { name: 'Malacca', x: 830, y: 310 },
    ],
    choices: [
      {
        id: 'force-sail',
        label: 'Order westbound dhows out into the SW wind',
        summary: 'Attempts early delivery against reversing headwinds.',
        deltaTreasury: -14,
        deltaSupply: -20,
        deltaTrust: -14,
        mapOutcome: 'stall',
        consequenceText:
          'Square-rigged and lateen hulls fought violent onshore squalls; three spice ships limped back to port with soaked cargo.',
      },
      {
        id: 'respect-monsoon',
        label: 'Hold westbound fleets; open seasonal warehouses',
        summary: 'Aligns departures with reliable winter NE trade winds.',
        deltaTreasury: 16,
        deltaSupply: 14,
        deltaTrust: 14,
        mapOutcome: 'thrive',
        consequenceText:
          'Merchant crews wintered in Calicut, buying provisions and exchanging textiles until the November northeast wind carried them swiftly to Hormuz.',
      },
      {
        id: 'monopoly',
        label: 'Grant exclusive pepper rights to one foreign fleet',
        summary: 'Large upfront payment, alienates long-standing regional buyers.',
        deltaTreasury: 20,
        deltaSupply: -6,
        deltaTrust: -24,
        mapOutcome: 'reroute',
        consequenceText:
          'Arab and Gujarati merchants shifted their spice purchases south to Cochin, fracturing Calicut’s historic multi-cultural harbor.',
      },
    ],
    actualHistory:
      'For centuries, Indian Ocean ports flourished precisely because the predictable seasonal reversal of monsoon winds created natural waiting seasons—fostering cosmopolitan merchant diasporas in Calicut, Aden, and Hormuz.',
    codexRule:
      'Before steam propulsion, seasonal monsoon winds dictated Indian Ocean schedules, turning coastal ports into multi-month cultural and commercial meeting grounds.',
  },

  {
    id: 3,
    year: '1505 CE',
    title: 'Strait of Malacca',
    region: 'Southeast Asia · Maritime Chokepoint',
    enduringIssue: 'Power, Diplomacy & Chokepoints',
    standardCode: 'NYS Social Studies 9.4 · 9.10',
    dispatchSource: 'Shahbandar (Port Captain) Council',
    dispatchText:
      'Ships carrying Moluccan cloves, Chinese porcelain, and Indian cotton must funnel through our narrow strait. Two rival merchant syndicates dispute docking priority and threaten armed clashes inside the harbor.',
    mapStyle: 'monsoon',
    nodes: [
      { name: 'Calicut', x: 150, y: 210 },
      { name: 'Malacca', x: 500, y: 255, isHub: true },
      { name: 'Moluccas', x: 830, y: 315 },
      { name: 'Guangzhou', x: 785, y: 115 },
    ],
    choices: [
      {
        id: 'four-shahbandars',
        label: 'Appoint separate port captains for each trading region',
        summary: 'Shared legal code, neutral arbitration inside the harbor.',
        deltaTreasury: 15,
        deltaSupply: 10,
        deltaTrust: 18,
        mapOutcome: 'thrive',
        consequenceText:
          'Each merchant community brought disputes to its own shahbandar under clear maritime law; shipping volume surged without bloodshed.',
      },
      {
        id: 'blockade',
        label: 'Close the strait until both syndicates pay fines',
        summary: 'Demonstrates force, halts all regional food and spice imports.',
        deltaTreasury: -12,
        deltaSupply: -22,
        deltaTrust: -16,
        mapOutcome: 'stall',
        consequenceText:
          'Halting rice junks from Java caused immediate food shortages in town while foreign ships sought alternative passages around Sumatra.',
      },
      {
        id: 'side-one',
        label: 'Back the wealthier syndicate with harbor cannons',
        summary: 'Quick bribe money, sparks retaliatory coastal raids.',
        deltaTreasury: 12,
        deltaSupply: -10,
        deltaTrust: -20,
        mapOutcome: 'reroute',
        consequenceText:
          'Excluded traders organized corsair raids along the strait approaches, raising insurance costs on every cargo.',
      },
    ],
    actualHistory:
      'The Sultanate of Malacca appointed four distinct shahbandars (harbor masters) representing Gujarati, South Indian, Southeast Asian, and East Asian merchants, governed by the written Undang-Undang Laut (Maritime Code).',
    codexRule:
      'Strategic maritime chokepoints sustain wealth through neutral commercial law and representation rather than arbitrary force.',
  },

  {
    id: 4,
    year: '1838 CE',
    title: 'Manchester Coal Bottleneck',
    region: 'Northern England · Industrial Revolution',
    enduringIssue: 'Technological Innovation & Scarcity',
    standardCode: 'NYS Social Studies 10.3',
    dispatchSource: 'Manchester Chamber of Commerce',
    dispatchText:
      'A dry summer dropped water levels in the Bridgewater Canal, stranding coal barges needed for 40 steam-powered cotton mills. The new Liverpool–Manchester railway offers fast freight sidings if the town co-funds storage yards.',
    mapStyle: 'industrial',
    nodes: [
      { name: 'Liverpool Port', x: 150, y: 240 },
      { name: 'Worsley Mines', x: 385, y: 120 },
      { name: 'Manchester', x: 560, y: 245, isHub: true },
      { name: 'Leeds', x: 825, y: 170 },
    ],
    choices: [
      {
        id: 'rail-siding',
        label: 'Co-fund steam rail coal sidings and canal locks',
        summary: 'High upfront cost, ends weather-dependent fuel halts.',
        deltaTreasury: -8,
        deltaSupply: 24,
        deltaTrust: 14,
        mapOutcome: 'thrive',
        consequenceText:
          'Steam locomotives hauled uninterrupted coal from Worsley straight to mill yards regardless of summer drought, lowering unit cloth costs.',
      },
      {
        id: 'wage-cut',
        label: 'Cut mill wages 20% to pay spot coal prices',
        summary: 'Preserves short-term treasury, provokes citywide walkouts.',
        deltaTreasury: 10,
        deltaSupply: -10,
        deltaTrust: -26,
        mapOutcome: 'stall',
        consequenceText:
          'Spinners and weavers walked off the looms across three districts; mills stood silent even after coal arrived.',
      },
      {
        id: 'raw-peat',
        label: 'Burn wet peat inside dense urban boilers',
        summary: 'Cheap emergency fuel, chokes tenements with heavy smoke.',
        deltaTreasury: 4,
        deltaSupply: -4,
        deltaTrust: -18,
        mapOutcome: 'reroute',
        consequenceText:
          'Low-heat peat clogged boiler flues and blanketed residential alleys in thick soot, driving respiratory illness up sharply.',
      },
    ],
    actualHistory:
      'The 1830 Liverpool and Manchester Railway proved steam rail could bypass canal droughts and seasonal freezes, triggering Britain’s railway boom and linking mines, ports, and factories into one continuous industrial network.',
    codexRule:
      'Industrialization depended on pairing steam-powered manufacturing with weather-independent transport (railways) to prevent fuel and raw-material bottlenecks.',
  },

  {
    id: 5,
    year: '1848 CE',
    title: 'Factory Hours & Clean Water',
    region: 'Industrial Britain · Urban Reform',
    enduringIssue: 'Impact of Industrialization on Society',
    standardCode: 'NYS Social Studies 10.3 · Enduring Issues',
    dispatchSource: 'Municipal Health & Labor Inquiry, 1848',
    dispatchText:
      'Rapid migration tripled town density in twenty years. Contaminated wells sparked a cholera outbreak in mill rows, while workers—including children working 14-hour shifts—petition for a 10-hour cap and municipal water pipes.',
    mapStyle: 'industrial',
    nodes: [
      { name: 'Reservoir Hills', x: 210, y: 110 },
      { name: 'Mill District', x: 500, y: 225, isHub: true },
      { name: 'Worker Tenements', x: 520, y: 345 },
      { name: 'Export Rail', x: 825, y: 225 },
    ],
    choices: [
      {
        id: 'reform-water',
        label: 'Pass a 10-hour shift cap and lay municipal water mains',
        summary: 'Costs municipal funds now, stabilizes workforce and public health.',
        deltaTreasury: -10,
        deltaSupply: 14,
        deltaTrust: 26,
        mapOutcome: 'thrive',
        consequenceText:
          'Clean piped water halted the cholera cluster within months; rested crews matched prior output with far fewer loom accidents.',
      },
      {
        id: 'troops',
        label: 'Reject petitions and deploy militia to keep 14-hour shifts',
        summary: 'Keeps taxes untouched, triggers strikes and spreading disease.',
        deltaTreasury: 6,
        deltaSupply: -18,
        deltaTrust: -30,
        mapOutcome: 'stall',
        consequenceText:
          'Illness and bitter strikes swept the mill rows, halting export trains and forcing Parliament to intervene from London.',
      },
      {
        id: 'delay',
        label: 'Form a committee and postpone water works until next year',
        summary: 'Avoids immediate debate, lets contamination spread.',
        deltaTreasury: 0,
        deltaSupply: -14,
        deltaTrust: -18,
        mapOutcome: 'reroute',
        consequenceText:
          'Skilled weavers fled the infected wards for neighboring towns, leaving the town short-handed through winter.',
      },
    ],
    actualHistory:
      'Britain enacted the Ten Hours Act (1847) limiting factory shifts for women and youths and the Public Health Act (1848) authorizing municipal water and sewage boards—establishing that sustained industrial growth required civic and labor reform.',
    codexRule:
      'Unregulated urban industrialization creates severe public-health and labor crises; durable economic stability required both infrastructure sanitation and legal limits on working hours.',
  },
];

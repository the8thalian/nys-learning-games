export interface TradeRouteDef {
  id: string;
  name: string;
  goods: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  baseSilver: number;
  baseSupply: number;
  baseStability: number;
}

export interface SeasonCondition {
  seasonLabel: string;
  headline: string;
  /** Route-specific multiplier or hazard */
  routeMods: Record<
    string,
    {
      status: 'favorable' | 'normal' | 'hazardous';
      note: string;
      silverMult: number;
      supplyDelta: number;
      stabilityDelta: number;
    }
  >;
}

export interface EraScenario {
  id: number;
  title: string;
  yearPlace: string;
  standardTag: string;
  objective: string;
  hubPos: { x: number; y: number; label: string };
  totalUnits: number;
  unitLabel: string;
  targetSilver: number;
  startSilver: number;
  startSupply: number;
  startStability: number;
  supplyUpkeepPerTurn: number;
  routes: TradeRouteDef[];
  seasons: SeasonCondition[];
  breakdown: {
    standardCode: string;
    standardTitle: string;
    ruleSummary: string;
    takeaway: string;
  };
}

export const CROSSROADS_ERAS: EraScenario[] = [
  {
    id: 1,
    title: 'Silk Road Oasis Hub',
    yearPlace: 'Samarkand · 1285 CE',
    standardTag: '9.4 · Impact of Geography',
    objective: 'Survive 6 seasons and reach 160 Silver while keeping Grain > 0 and Stability > 0. Watch Pamir winter snowpack.',
    hubPos: { x: 310, y: 170, label: 'Samarkand' },
    totalUnits: 3,
    unitLabel: 'Caravans',
    targetSilver: 160,
    startSilver: 45,
    startSupply: 40,
    startStability: 70,
    supplyUpkeepPerTurn: 12,
    routes: [
      { id: 'kashgar', name: 'Pamir Pass → Kashgar', goods: 'Raw Silk & Paper', from: { x: 310, y: 170 }, to: { x: 560, y: 120 }, baseSilver: 26, baseSupply: -4, baseStability: 0 },
      { id: 'bukhara', name: 'Yam Relay → Bukhara', goods: 'Silver & Glassware', from: { x: 310, y: 170 }, to: { x: 95, y: 165 }, baseSilver: 18, baseSupply: -2, baseStability: 3 },
      { id: 'fergana', name: 'Fergana Valley', goods: 'Grain & Horses', from: { x: 310, y: 170 }, to: { x: 485, y: 270 }, baseSilver: 6, baseSupply: 18, baseStability: 4 },
    ],
    seasons: [
      {
        seasonLabel: 'Spring 1285',
        headline: 'Snowmelt opens the Pamir Pass; Ilkhanate demand for eastern silk surges.',
        routeMods: {
          kashgar: { status: 'favorable', note: 'Pass clear (+35% silk)', silverMult: 1.35, supplyDelta: 0, stabilityDelta: 2 },
          bukhara: { status: 'normal', note: 'Yam relay steady', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
          fergana: { status: 'normal', note: 'Spring planting', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
        },
      },
      {
        seasonLabel: 'Summer 1285',
        headline: 'Pax Mongolica postal stations lower escort costs along the western road.',
        routeMods: {
          kashgar: { status: 'favorable', note: 'High summer trade', silverMult: 1.2, supplyDelta: 0, stabilityDelta: 0 },
          bukhara: { status: 'favorable', note: 'Yam stations secure (+25%)', silverMult: 1.25, supplyDelta: 0, stabilityDelta: 4 },
          fergana: { status: 'normal', note: 'Steady harvest', silverMult: 1.0, supplyDelta: 2, stabilityDelta: 0 },
        },
      },
      {
        seasonLabel: 'Autumn 1285',
        headline: 'Early blizzards sweep the Pamirs; grain stores needed before frost.',
        routeMods: {
          kashgar: { status: 'hazardous', note: 'Blizzard risk (−70% yield)', silverMult: 0.3, supplyDelta: -8, stabilityDelta: -6 },
          bukhara: { status: 'normal', note: 'Steppe road open', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
          fergana: { status: 'favorable', note: 'Peak grain harvest (+6)', silverMult: 1.0, supplyDelta: 6, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Winter 1286',
        headline: 'Pamir passes snowed shut; border khanates raise transit tariffs.',
        routeMods: {
          kashgar: { status: 'hazardous', note: 'Pass blocked (−80%)', silverMult: 0.2, supplyDelta: -10, stabilityDelta: -8 },
          bukhara: { status: 'normal', note: 'Tariff hike (−15%)', silverMult: 0.85, supplyDelta: 0, stabilityDelta: -2 },
          fergana: { status: 'normal', note: 'Winter granaries open', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 3 },
        },
      },
      {
        seasonLabel: 'Spring 1286',
        headline: 'Pass thaws early; paper-makers in Samarkand attract Persian buyers.',
        routeMods: {
          kashgar: { status: 'favorable', note: 'Clear pass (+30%)', silverMult: 1.3, supplyDelta: 0, stabilityDelta: 2 },
          bukhara: { status: 'favorable', note: 'Paper export boom (+25%)', silverMult: 1.25, supplyDelta: 0, stabilityDelta: 2 },
          fergana: { status: 'normal', note: 'Normal pastures', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
        },
      },
      {
        seasonLabel: 'Summer 1286',
        headline: 'Final imperial caravan tally before autumn dues.',
        routeMods: {
          kashgar: { status: 'favorable', note: 'Peak silk convoys (+35%)', silverMult: 1.35, supplyDelta: 0, stabilityDelta: 0 },
          bukhara: { status: 'normal', note: 'Steady trade', silverMult: 1.05, supplyDelta: 0, stabilityDelta: 2 },
          fergana: { status: 'normal', note: 'Grain reserves steady', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
    ],
    breakdown: {
      standardCode: 'NYS 9.4 (Global History I)',
      standardTitle: 'Transregional Trade Networks & Geographic Constraints',
      ruleSummary: 'High-altitude passes dictate seasonal timing; oasis hubs survive by pairing luxury silk with local grain.',
      takeaway:
        'Silk Road hubs like Samarkand prospered under Pax Mongolica relay networks, yet geography—snowbound Pamir passes and arid supply chains—governed every caravan season.',
    },
  },
  {
    id: 2,
    title: 'Indian Ocean Monsoon Port',
    yearPlace: 'Calicut · 1498 CE',
    standardTag: '9.10 · Monsoon Geography & Disruption',
    objective: 'Time your 3 dhows to the SW (Summer) and NE (Winter) monsoon reversals to reach 175 Silver without losing port stability.',
    hubPos: { x: 310, y: 185, label: 'Calicut' },
    totalUnits: 3,
    unitLabel: 'Dhows',
    targetSilver: 175,
    startSilver: 50,
    startSupply: 42,
    startStability: 72,
    supplyUpkeepPerTurn: 11,
    routes: [
      { id: 'aden', name: 'West → Aden & Red Sea', goods: 'Black Pepper & Cloves', from: { x: 310, y: 185 }, to: { x: 85, y: 135 }, baseSilver: 27, baseSupply: -3, baseStability: 1 },
      { id: 'malacca', name: 'East → Malacca Strait', goods: 'Cotton Textiles & Tin', from: { x: 310, y: 185 }, to: { x: 565, y: 205 }, baseSilver: 26, baseSupply: -3, baseStability: 1 },
      { id: 'malabar', name: 'Malabar Coastal Rice', goods: 'Rice & Timber Repair', from: { x: 310, y: 185 }, to: { x: 345, y: 80 }, baseSilver: 6, baseSupply: 18, baseStability: 4 },
    ],
    seasons: [
      {
        seasonLabel: 'Summer 1498 (SW Monsoon)',
        headline: 'Southwest winds blow strongly EASTWARD. Sailing west against the monsoon is perilous.',
        routeMods: {
          aden: { status: 'hazardous', note: 'Headwind (−75% yield)', silverMult: 0.25, supplyDelta: -8, stabilityDelta: -6 },
          malacca: { status: 'favorable', note: 'Tailwind EAST (+35%)', silverMult: 1.35, supplyDelta: 0, stabilityDelta: 2 },
          malabar: { status: 'normal', note: 'Coastal barges steady', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Winter 1498 (NE Monsoon)',
        headline: 'Northeast monsoon reverses winds WESTWARD toward Aden and the Persian Gulf.',
        routeMods: {
          aden: { status: 'favorable', note: 'Tailwind WEST (+40%)', silverMult: 1.4, supplyDelta: 0, stabilityDelta: 2 },
          malacca: { status: 'hazardous', note: 'Headwind (−70%)', silverMult: 0.3, supplyDelta: -7, stabilityDelta: -5 },
          malabar: { status: 'normal', note: 'Timber & rice steady', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Summer 1499 (SW Monsoon)',
        headline: 'Armed European caravels contest western sea lanes; eastern Malacca route thrives.',
        routeMods: {
          aden: { status: 'hazardous', note: 'SW gale + naval toll', silverMult: 0.2, supplyDelta: -9, stabilityDelta: -8 },
          malacca: { status: 'favorable', note: 'SW tailwind (+35%)', silverMult: 1.35, supplyDelta: 0, stabilityDelta: 2 },
          malabar: { status: 'favorable', note: 'Bumper rice crop (+5)', silverMult: 1.0, supplyDelta: 5, stabilityDelta: 3 },
        },
      },
      {
        seasonLabel: 'Winter 1499 (NE Monsoon)',
        headline: 'NE winds favor Aden spice convoys; Red Sea merchants pay premium silver.',
        routeMods: {
          aden: { status: 'favorable', note: 'NE tailwind (+40%)', silverMult: 1.4, supplyDelta: 0, stabilityDelta: 1 },
          malacca: { status: 'hazardous', note: 'Headwind (−70%)', silverMult: 0.3, supplyDelta: -7, stabilityDelta: -5 },
          malabar: { status: 'normal', note: 'Steady provisioning', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Summer 1500 (SW Monsoon)',
        headline: 'SW winds return; textiles bound for Malacca fetch high silver.',
        routeMods: {
          aden: { status: 'hazardous', note: 'Headwind (−75%)', silverMult: 0.25, supplyDelta: -8, stabilityDelta: -6 },
          malacca: { status: 'favorable', note: 'SW tailwind (+35%)', silverMult: 1.35, supplyDelta: 0, stabilityDelta: 2 },
          malabar: { status: 'normal', note: 'Normal harvest', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Winter 1500 (NE Monsoon)',
        headline: 'Final winter wind window before monsoon shifts again.',
        routeMods: {
          aden: { status: 'favorable', note: 'NE tailwind (+40%)', silverMult: 1.4, supplyDelta: 0, stabilityDelta: 2 },
          malacca: { status: 'hazardous', note: 'Headwind (−70%)', silverMult: 0.3, supplyDelta: -7, stabilityDelta: -5 },
          malabar: { status: 'normal', note: 'Steady port stores', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
    ],
    breakdown: {
      standardCode: 'NYS 9.10 (Global History I)',
      standardTitle: 'Indian Ocean Monsoon Winds & Maritime Interactions',
      ruleSummary: 'SW summer winds propel fleets east to Malacca; NE winter winds propel fleets west to Aden.',
      takeaway:
        'Before steamships, predictable seasonal monsoon reversals structured the entire Indian Ocean economy—dictating when merchant diasporas sailed and why coastal ports like Calicut grew rich.',
    },
  },
  {
    id: 3,
    title: 'Industrial Rail & Canal Nexus',
    yearPlace: 'Manchester · 1838 CE',
    standardTag: '10.3 · Industrialization & Resources',
    objective: 'Balance coal fuel, raw cotton imports, and finished cloth exports over 6 quarters to reach 180 Capital while preventing coal depletion or unrest.',
    hubPos: { x: 310, y: 175, label: 'Manchester' },
    totalUnits: 3,
    unitLabel: 'Freight Lines',
    targetSilver: 180,
    startSilver: 45,
    startSupply: 36,
    startStability: 68,
    supplyUpkeepPerTurn: 13,
    routes: [
      { id: 'liverpool', name: 'Liverpool Steam Railway', goods: 'Raw Cotton & Export Cloth', from: { x: 310, y: 175 }, to: { x: 95, y: 170 }, baseSilver: 26, baseSupply: -5, baseStability: -2 },
      { id: 'worsley', name: 'Bridgewater Coal Canal', goods: 'Coalfield Fuel Supply', from: { x: 310, y: 175 }, to: { x: 260, y: 75 }, baseSilver: 4, baseSupply: 26, baseStability: 2 },
      { id: 'leeds', name: 'Yorkshire Civic Exchange', goods: 'Domestic Goods & Reform Relief', from: { x: 310, y: 175 }, to: { x: 545, y: 155 }, baseSilver: 16, baseSupply: -2, baseStability: 6 },
    ],
    seasons: [
      {
        seasonLabel: 'Q1 1838',
        headline: 'New steam locomotives cut Manchester–Liverpool freight time by half.',
        routeMods: {
          liverpool: { status: 'favorable', note: 'Steam rail speed (+30%)', silverMult: 1.3, supplyDelta: 0, stabilityDelta: 0 },
          worsley: { status: 'normal', note: 'Barges running steady', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
          leeds: { status: 'normal', note: 'Steady regional trade', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
        },
      },
      {
        seasonLabel: 'Q2 1838',
        headline: 'Factory Act debates raise pressure over long shift hours in textile mills.',
        routeMods: {
          liverpool: { status: 'normal', note: 'High output strains workers', silverMult: 1.15, supplyDelta: 0, stabilityDelta: -5 },
          worsley: { status: 'normal', note: 'Coal output steady', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
          leeds: { status: 'favorable', note: 'Civic relief calms unrest (+4)', silverMult: 1.1, supplyDelta: 0, stabilityDelta: 4 },
        },
      },
      {
        seasonLabel: 'Q3 1838',
        headline: 'Dry summer lowers canal water levels; coal barges carry less per trip.',
        routeMods: {
          liverpool: { status: 'favorable', note: 'Export boom (+25%)', silverMult: 1.25, supplyDelta: 0, stabilityDelta: -2 },
          worsley: { status: 'hazardous', note: 'Low canal depth (−4 coal)', silverMult: 1.0, supplyDelta: -4, stabilityDelta: 0 },
          leeds: { status: 'normal', note: 'Steady market', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Q4 1838',
        headline: 'Winter heating spikes coal demand across Manchester tenements.',
        routeMods: {
          liverpool: { status: 'normal', note: 'Winter port fog', silverMult: 0.95, supplyDelta: -2, stabilityDelta: -2 },
          worsley: { status: 'favorable', note: 'Canal full (+5 coal)', silverMult: 1.0, supplyDelta: 5, stabilityDelta: 2 },
          leeds: { status: 'normal', note: 'Domestic demand rises', silverMult: 1.15, supplyDelta: 0, stabilityDelta: 3 },
        },
      },
      {
        seasonLabel: 'Q1 1839',
        headline: 'Rail freight contracts expand; steam engines consume fuel rapidly.',
        routeMods: {
          liverpool: { status: 'favorable', note: 'Rail boom (+35%)', silverMult: 1.35, supplyDelta: -2, stabilityDelta: -2 },
          worsley: { status: 'normal', note: 'Collieries running full', silverMult: 1.0, supplyDelta: 2, stabilityDelta: 0 },
          leeds: { status: 'normal', note: 'Steady civic trade', silverMult: 1.05, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
      {
        seasonLabel: 'Q2 1839',
        headline: 'Final industrial ledger audit.',
        routeMods: {
          liverpool: { status: 'favorable', note: 'Peak textile orders (+30%)', silverMult: 1.3, supplyDelta: 0, stabilityDelta: 0 },
          worsley: { status: 'normal', note: 'Steady coal flow', silverMult: 1.0, supplyDelta: 0, stabilityDelta: 0 },
          leeds: { status: 'normal', note: 'Stable municipal order', silverMult: 1.1, supplyDelta: 0, stabilityDelta: 2 },
        },
      },
    ],
    breakdown: {
      standardCode: 'NYS 10.3 (Global History II)',
      standardTitle: 'Industrial Geography, Energy Scarcity & Urban Reform',
      ruleSummary: 'Proximity to coalfields, canals, and steam rail drove industrial output—but created severe fuel & social strains.',
      takeaway:
        'Industrial hubs like Manchester surged because coal canals and steam railways solved distance constraints, yet rapid mechanization continually pressured workers and urban stability.',
    },
  },
];

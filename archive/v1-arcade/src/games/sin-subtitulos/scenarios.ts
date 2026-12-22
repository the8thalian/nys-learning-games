export interface DialogueChoice {
  id: string;
  spanish: string;
  /** Natural in-character Spanish reply if this choice causes a misunderstanding or advances */
  npcReaction: string;
  nextNodeId: string | null; // null = stay on current node (natural misunderstanding loop!)
  completesScenario?: boolean;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  npcLine: string;
  choices: DialogueChoice[];
}

export interface SpanishScenario {
  id: number;
  title: string;
  checkpoint: string;
  standardTag: string;
  cueTitle: string;
  cueLines: Array<{ label: string; value: string }>;
  startNodeId: string;
  nodes: Record<string, DialogueNode>;
  breakdown: {
    standardCode: string;
    standardTitle: string;
    ruleSummary: string;
    takeaway: string;
  };
}

export const SPANISH_SCENARIOS: SpanishScenario[] = [
  {
    id: 1,
    title: 'Estación de Atocha',
    checkpoint: 'Checkpoint A',
    standardTag: 'NYS World Languages · Std 1 & 2 (Checkpoint A)',
    cueTitle: 'TABLERO DE SALIDAS · RELOJ 14:10',
    cueLines: [
      { label: '14:20 · SEVILLA', value: 'ANDÉN 2' },
      { label: '14:35 · TOLEDO', value: 'ANDÉN 4' },
      { label: '15:00 · CÓRDOBA', value: 'ANDÉN 7' },
      { label: 'TU META', value: 'TOLEDO · IDA Y VUELTA' },
    ],
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'Taquillera (Ventanilla 3)',
        npcLine: '¡Buenas tardes! ¿Adónde viaja hoy y necesita billete solo de ida o de ida y vuelta?',
        choices: [
          {
            id: 'c1a',
            spanish: 'Buenas tardes. Quiero un billete de ida y vuelta para Toledo, por favor.',
            npcReaction: 'Perfecto, Toledo ida y vuelta. Son catorce euros. El tren sale a las dos y treinta y cinco.',
            nextNodeId: 'n2',
          },
          {
            id: 'c1b',
            spanish: 'Hola, necesito solo de ida para Sevilla hoy.',
            npcReaction: '¿Sevilla solo de ida? Aquí tiene el horario de Sevilla, pero veo que mira el tren de Toledo en el tablero… ¿seguro que quiere Sevilla?',
            nextNodeId: null,
          },
          {
            id: 'c1c',
            spanish: 'Quiero una carpeta para el tren de las tres.',
            npcReaction: '¿Una carpeta? Aquí solo vendemos billetes de tren, no material de oficina. ¿Para qué ciudad necesita su billete?',
            nextNodeId: null,
          },
        ],
      },
      n2: {
        id: 'n2',
        speaker: 'Taquillera (Ventanilla 3)',
        npcLine: 'Aquí tiene su billete para Toledo. ¿Sabe por qué andén sale el tren de las 14:35?',
        choices: [
          {
            id: 'c2a',
            spanish: 'Sí, muchas gracias. Sale por el andén cuatro.',
            npcReaction: '¡Exacto! Andén cuatro, al fondo a la derecha. ¡Buen viaje a Toledo!',
            nextNodeId: 'done',
            completesScenario: true,
          },
          {
            id: 'c2b',
            spanish: 'Creo que sale por el andén siete.',
            npcReaction: '¡Cuidado! El andén siete es para Córdoba a las tres. Mire otra vez el tablero para el tren de Toledo.',
            nextNodeId: null,
          },
          {
            id: 'c2c',
            spanish: 'Estoy embarazada porque no sé el andén.',
            npcReaction: '¡Ay, enhorabuena! Siéntese si lo necesita… aunque no hace falta preocuparse por el andén, mire el número junto a Toledo en la pantalla.',
            nextNodeId: null,
          },
        ],
      },
    },
    breakdown: {
      standardCode: 'NYS World Languages (2021) · Std 1 & 2 (Checkpoint A)',
      standardTitle: 'Interpretive Signs & Interpersonal Requests',
      ruleSummary: 'ida y vuelta (round-trip) · andén (platform) · false cognates: carpeta ≠ carpet, embarazada ≠ embarrassed.',
      takeaway:
        'Reading authentic signage (tablero de salidas) and watching how the clerk reacts to misunderstandings builds real communicative agility without English translation crutches.',
    },
  },
  {
    id: 2,
    title: 'Café del Barrio',
    checkpoint: 'Checkpoint B',
    standardTag: 'NYS World Languages · Std 2 & 4 (Checkpoint B)',
    cueTitle: 'PIZARRA · CAFÉ EL SOL',
    cueLines: [
      { label: 'CAFÉ CON LECHE', value: '2,20 € (LECHE DE AVENA +0,30 €)' },
      { label: 'TÉ VERDE', value: '2,00 €' },
      { label: 'TOSTADA CON TOMATE', value: '2,80 €' },
      { label: 'NOTA DE TU AMIGA', value: 'SIN LACTOSA · PARA LLEVAR' },
    ],
    startNodeId: 'm1',
    nodes: {
      m1: {
        id: 'm1',
        speaker: 'Camarero',
        npcLine: '¡Hola! ¿Qué le pongo hoy? ¿Es para tomar aquí o para llevar?',
        choices: [
          {
            id: 'm1a',
            spanish: 'Hola, por favor: un café con leche de avena y una tostada con tomate, todo para llevar.',
            npcReaction: 'Marchando: café con leche de avena sin lactosa y tostada con tomate, en bolsa para llevar.',
            nextNodeId: 'm2',
          },
          {
            id: 'm1b',
            spanish: 'Dame un café con leche normal para tomar aquí.',
            npcReaction: 'Muy bien, se lo pongo en taza de cerámica con leche de vaca… un momento, ¿no me dijo su amiga que no toma lactosa y que tienen prisa?',
            nextNodeId: null,
          },
          {
            id: 'm1c',
            spanish: 'Quiero asistir un té verde por llevar.',
            npcReaction: '¿Asistir a un té? Perdón, no entiendo bien si quiere pedir un té o un café, y si es para llevar.',
            nextNodeId: null,
          },
        ],
      },
      m2: {
        id: 'm2',
        speaker: 'Camarero',
        npcLine: 'Son cinco euros con treinta. ¿Necesita servilletas o azúcar aparte?',
        choices: [
          {
            id: 'm2a',
            spanish: 'Un par de servilletas, por favor. Aquí tiene, muchas gracias.',
            npcReaction: '¡Todo listo! Aquí tiene su bolsa y el cambio. ¡Que aproveche!',
            nextNodeId: 'done',
            completesScenario: true,
          },
          {
            id: 'm2b',
            spanish: 'Sí, ponme leche entera dentro del café.',
            npcReaction: '¡Ojo! Si le pongo leche entera ya lleva lactosa. ¿Mejor solo servilletas y se lo dejo con leche de avena?',
            nextNodeId: null,
          },
        ],
      },
    },
    breakdown: {
      standardCode: 'NYS World Languages (2021) · Std 2 & 4 (Checkpoint B)',
      standardTitle: 'Polite Ordering, para llevar, & False Cognates',
      ruleSummary: 'para llevar (to go) · leche de avena (oat milk) · asistir means "to attend", not "to assist".',
      takeaway:
        'Using polite register (por favor instead of blunt commands), choosing para for destination/purpose (para llevar), and respecting dietary needs completes the transaction naturally.',
    },
  },
  {
    id: 3,
    title: 'Objetos Perdidos',
    checkpoint: 'Checkpoint C',
    standardTag: 'NYS World Languages · Std 2 & 3 (Checkpoint C)',
    cueTitle: 'REGISTRO DE HALLAZGOS · AYER',
    cueLines: [
      { label: 'OBJETO #12', value: 'MALETA ROJA · TREN 09:15' },
      { label: 'OBJETO #19', value: 'MOCHILA VERDE OSCURO · TREN 20:40' },
      { label: 'OBJETO #24', value: 'PARAGUAS NEGRO · ANDÉN 1' },
      { label: 'TU OBJETO', value: 'MOCHILA VERDE · CUADERNO DENTRO' },
    ],
    startNodeId: 'l1',
    nodes: {
      l1: {
        id: 'l1',
        speaker: 'Encargada de Objetos Perdidos',
        npcLine: 'Buenos días. Dígame qué perdió ayer y cuándo viajaba en el tren.',
        choices: [
          {
            id: 'l1a',
            spanish: 'Buenos días. Ayer dejé mi mochila verde oscuro en el tren de la noche mientras volvía a casa.',
            npcReaction: 'Ajá, tenemos una mochila verde oscuro del tren de las 20:40. Para confirmar que es suya, ¿qué había dentro?',
            nextNodeId: 'l2',
          },
          {
            id: 'l1b',
            spanish: 'Cada mañana dejo una maleta roja en el tren de las nueve.',
            npcReaction: '¿Cada mañana? Aquí tengo una maleta roja de las 09:15, pero parece que usted busca una mochila de anoche, ¿no?',
            nextNodeId: null,
          },
          {
            id: 'l1c',
            spanish: 'Ayer perdí un paraguas negro en el andén uno.',
            npcReaction: 'El paraguas negro ya lo reclamó otro viajero hace diez minutos. Revise bien la lista: ¿era un paraguas o una mochila?',
            nextNodeId: null,
          },
        ],
      },
      l2: {
        id: 'l2',
        speaker: 'Encargada de Objetos Perdidos',
        npcLine: 'Solo dígame un objeto que estaba dentro de la mochila para poder entregársela.',
        choices: [
          {
            id: 'l2a',
            spanish: 'Había un cuaderno dentro; lo usaba durante todo el viaje.',
            npcReaction: '¡Comprobado! Aquí tiene su mochila verde oscuro con el cuaderno intacto. Firme aquí, por favor.',
            nextNodeId: 'done',
            completesScenario: true,
          },
          {
            id: 'l2b',
            spanish: 'No sé, es una sopa caliente.',
            npcReaction: 'Jaja, menos mal que no hay sopa dentro… solo veo papel y apuntes. ¿Qué lleva normalmente para escribir?',
            nextNodeId: null,
          },
        ],
      },
    },
    breakdown: {
      standardCode: 'NYS World Languages (2021) · Std 2 & 3 (Checkpoint C)',
      standardTitle: 'Preterite vs. Imperfect in Past Narration',
      ruleSummary: 'Dejé / perdí (preterite completed event) vs. volvía / había / usaba (imperfect background & description).',
      takeaway:
        'Spanish contrasts completed past actions (dejé mi mochila) with ongoing background or descriptions (mientras volvía, había un cuaderno). Getting the aspect right lets the clerk match the exact record.',
    },
  },
];

export interface CodexWord {
  id: string;
  spanish: string;
  /** Exact substrings to highlight & link inside Spanish text (case-insensitive) */
  matchForms: string[];
  meaningId: string;
  correctGloss: string;
  stageId: number;
  standardCode: string;
  fieldNote: string;
}

export interface MeaningOption {
  id: string;
  gloss: string;
  icon:
    | 'ticket'
    | 'roundtrip'
    | 'oneway'
    | 'folder'
    | 'platform'
    | 'right'
    | 'left'
    | 'pregnant'
    | 'polite'
    | 'oatmilk'
    | 'togo'
    | 'attend'
    | 'past'
    | 'ongoing'
    | 'therewas'
    | 'notebook'
    | 'across'
    | 'halfpast'
    | 'wesaw'
    | 'couldyou';
}

export interface SceneProp {
  id: string;
  /** Logical 960x500 canvas hit rect */
  x: number;
  y: number;
  w: number;
  h: number;
  labelEs: string;
  speakerEs: string;
  utteranceEs: string;
  /** Optional visual reaction key animated on Canvas */
  visualCue: string;
  revealsWords: string[];
}

export interface PhraseChoice {
  id: string;
  spanish: string;
  isCorrect: boolean;
  /** Causal in-world Spanish reaction if chosen wrongly */
  wrongSpeaker?: string;
  wrongReplyEs?: string;
  /** Visual prop/gesture the NPC performs on canvas during this mistake */
  wrongGesture?:
    | 'folder'
    | 'oneway'
    | 'sevilla'
    | 'bench'
    | 'platform7'
    | 'point-left'
    | 'eyebrow'
    | 'attend'
    | 'dairy'
    | 'sitdown'
    | 'morning-log'
    | 'suitcase'
    | 'soup'
    | 'rude-plaza'
    | 'flowers'
    | 'clock';
}

export interface PhraseSlot {
  id: string;
  promptEs: string;
  choices: PhraseChoice[];
}

export interface StageDef {
  id: number;
  titleEs: string;
  locationEs: string;
  checkpoint: 'Checkpoint A' | 'Checkpoint B' | 'Checkpoint C';
  standardCode: string;
  npcNameEs: string;
  npcOpeningEs: string;
  npcSuccessEs: string;
  successNote: string;
  sceneTheme: 'atocha-ticket' | 'atocha-board' | 'cafe' | 'lost-found' | 'plaza';
  props: SceneProp[];
  slots: PhraseSlot[];
  wordIds: string[];
}

export const MEANING_OPTIONS: MeaningOption[] = [
  { id: 'ticket', gloss: 'train ticket', icon: 'ticket' },
  { id: 'roundtrip', gloss: 'round-trip', icon: 'roundtrip' },
  { id: 'oneway', gloss: 'one-way only', icon: 'oneway' },
  { id: 'folder', gloss: 'office folder', icon: 'folder' },
  { id: 'platform', gloss: 'train platform', icon: 'platform' },
  { id: 'right', gloss: 'to the right', icon: 'right' },
  { id: 'left', gloss: 'to the left', icon: 'left' },
  { id: 'pregnant', gloss: 'pregnant (not embarrassed)', icon: 'pregnant' },
  { id: 'polite', gloss: 'please (polite)', icon: 'polite' },
  { id: 'oatmilk', gloss: 'oat milk (dairy-free)', icon: 'oatmilk' },
  { id: 'togo', gloss: 'to go / takeaway', icon: 'togo' },
  { id: 'attend', gloss: 'to attend an event', icon: 'attend' },
  { id: 'past', gloss: 'yesterday I left (completed)', icon: 'past' },
  { id: 'ongoing', gloss: 'was returning (ongoing)', icon: 'ongoing' },
  { id: 'therewas', gloss: 'there was (description)', icon: 'therewas' },
  { id: 'notebook', gloss: 'notebook', icon: 'notebook' },
  { id: 'across', gloss: 'across from / facing', icon: 'across' },
  { id: 'halfpast', gloss: 'at 5:30', icon: 'halfpast' },
  { id: 'wesaw', gloss: 'we met / saw each other', icon: 'wesaw' },
  { id: 'couldyou', gloss: 'could you tell me…', icon: 'couldyou' },
];

export const CODEX_WORDS: CodexWord[] = [
  // Stage 1
  {
    id: 'billete',
    spanish: 'billete',
    matchForms: ['billete', 'billetes'],
    meaningId: 'ticket',
    correctGloss: 'train ticket',
    stageId: 1,
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    fieldNote: 'In Spain, billete is the everyday word for a train, bus, or transit ticket (boleto is common in Latin America).',
  },
  {
    id: 'ida-y-vuelta',
    spanish: 'ida y vuelta',
    matchForms: ['ida y vuelta'],
    meaningId: 'roundtrip',
    correctGloss: 'round-trip',
    stageId: 1,
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    fieldNote: 'Literally "going and return" — always specifies a round-trip ticket.',
  },
  {
    id: 'solo-ida',
    spanish: 'solo de ida',
    matchForms: ['solo de ida', 'solo ida'],
    meaningId: 'oneway',
    correctGloss: 'one-way only',
    stageId: 1,
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    fieldNote: 'Solo de ida (or solo ida) asks for a single outward journey with no return leg.',
  },
  {
    id: 'carpeta',
    spanish: 'carpeta',
    matchForms: ['carpeta'],
    meaningId: 'folder',
    correctGloss: 'office folder',
    stageId: 1,
    standardCode: 'NYS WL Std 1 · False Cognate',
    fieldNote: 'False cognate: carpeta means a file folder, not a carpet (alfombra) or a ticket.',
  },

  // Stage 2
  {
    id: 'anden',
    spanish: 'andén',
    matchForms: ['andén', 'andenes'],
    meaningId: 'platform',
    correctGloss: 'train platform',
    stageId: 2,
    standardCode: 'NYS WL Std 1 · Checkpoint A',
    fieldNote: 'Andén refers to the boarding platform beside train tracks; plural drops the accent: andenes.',
  },
  {
    id: 'derecha',
    spanish: 'a la derecha',
    matchForms: ['a la derecha', 'derecha'],
    meaningId: 'right',
    correctGloss: 'to the right',
    stageId: 2,
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    fieldNote: 'Spatial orientation phrase paired with estar or quedar: queda a la derecha.',
  },
  {
    id: 'izquierda',
    spanish: 'a la izquierda',
    matchForms: ['a la izquierda', 'izquierda'],
    meaningId: 'left',
    correctGloss: 'to the left',
    stageId: 2,
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    fieldNote: 'Opposite of a la derecha; watch directional arrows on station overhead signs.',
  },
  {
    id: 'embarazada',
    spanish: 'embarazada',
    matchForms: ['embarazada'],
    meaningId: 'pregnant',
    correctGloss: 'pregnant (not embarrassed)',
    stageId: 2,
    standardCode: 'NYS WL Std 2 · False Cognate',
    fieldNote: 'Classic false cognate: embarazada means pregnant. To say embarrassed, use avergonzado/a or me da vergüenza.',
  },

  // Stage 3
  {
    id: 'por-favor',
    spanish: 'por favor',
    matchForms: ['por favor'],
    meaningId: 'polite',
    correctGloss: 'please (polite)',
    stageId: 3,
    standardCode: 'NYS WL Std 4 · Register (Checkpoint B)',
    fieldNote: 'Framing a request with saludo + por favor avoids the abrupt tone of bare imperative commands like dame.',
  },
  {
    id: 'avena',
    spanish: 'leche de avena',
    matchForms: ['leche de avena', 'avena'],
    meaningId: 'oatmilk',
    correctGloss: 'oat milk (dairy-free)',
    stageId: 3,
    standardCode: 'NYS WL Std 2 · Checkpoint B',
    fieldNote: 'Avena means oats; sin lactosa signals lactose-free dietary requirements.',
  },
  {
    id: 'para-llevar',
    spanish: 'para llevar',
    matchForms: ['para llevar'],
    meaningId: 'togo',
    correctGloss: 'to go / takeaway',
    stageId: 3,
    standardCode: 'NYS WL Std 2 · Preposition para (Checkpoint B)',
    fieldNote: 'Para expresses purpose or destination: para llevar (to take away) contrasts with para tomar aquí (for here).',
  },
  {
    id: 'asistir',
    spanish: 'asistir',
    matchForms: ['asistir', 'asiste'],
    meaningId: 'attend',
    correctGloss: 'to attend an event',
    stageId: 3,
    standardCode: 'NYS WL Std 2 · False Cognate',
    fieldNote: 'False cognate: asistir a means to attend a class or concert, not to help (ayudar) or order (pedir).',
  },

  // Stage 4
  {
    id: 'ayer-deje',
    spanish: 'ayer dejé',
    matchForms: ['ayer dejé', 'dejé'],
    meaningId: 'past',
    correctGloss: 'yesterday I left (completed)',
    stageId: 4,
    standardCode: 'NYS WL Std 2 & 3 · Preterite (Checkpoint C)',
    fieldNote: 'Preterite (dejé) marks a single completed past action tied to a specific time like ayer.',
  },
  {
    id: 'volvia',
    spanish: 'volvía',
    matchForms: ['volvía'],
    meaningId: 'ongoing',
    correctGloss: 'was returning (ongoing)',
    stageId: 4,
    standardCode: 'NYS WL Std 3 · Imperfect (Checkpoint C)',
    fieldNote: 'Imperfect (volvía) sets the ongoing background action during which a preterite event happened.',
  },
  {
    id: 'habia',
    spanish: 'había',
    matchForms: ['había'],
    meaningId: 'therewas',
    correctGloss: 'there was (description)',
    stageId: 4,
    standardCode: 'NYS WL Std 3 · Imperfect (Checkpoint C)',
    fieldNote: 'Había (imperfect of haber) describes what existed or was inside something in the past.',
  },
  {
    id: 'cuaderno',
    spanish: 'cuaderno',
    matchForms: ['cuaderno'],
    meaningId: 'notebook',
    correctGloss: 'notebook',
    stageId: 4,
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint B/C',
    fieldNote: 'Cuaderno means a bound notebook; distinct from carpeta (folder) and papel (paper).',
  },

  // Stage 5
  {
    id: 'enfrente',
    spanish: 'enfrente de',
    matchForms: ['enfrente de', 'enfrente'],
    meaningId: 'across',
    correctGloss: 'across from / facing',
    stageId: 5,
    standardCode: 'NYS WL Std 1 & 2 · Spatial Landmarks',
    fieldNote: 'Enfrente de places one landmark directly facing another across a street or square.',
  },
  {
    id: 'cinco-y-media',
    spanish: 'a las cinco y media',
    matchForms: ['a las cinco y media', 'cinco y media'],
    meaningId: 'halfpast',
    correctGloss: 'at 5:30',
    stageId: 5,
    standardCode: 'NYS WL Std 2 · Time Expressions',
    fieldNote: 'Use a las + hour + y media for half-past times when stating when an event occurs.',
  },
  {
    id: 'nos-vimos',
    spanish: 'nos vimos',
    matchForms: ['nos vimos'],
    meaningId: 'wesaw',
    correctGloss: 'we met / saw each other',
    stageId: 5,
    standardCode: 'NYS WL Std 3 · Reciprocal Preterite (Checkpoint C)',
    fieldNote: 'Reciprocal verb verse in the preterite (nos vimos) narrates a completed past meeting.',
  },
  {
    id: 'podria',
    spanish: '¿podría decirme…?',
    matchForms: ['¿podría decirme', 'podría decirme'],
    meaningId: 'couldyou',
    correctGloss: 'could you tell me…',
    stageId: 5,
    standardCode: 'NYS WL Std 4 · Conditional Politeness (Checkpoint C)',
    fieldNote: 'The conditional podría softens a question to strangers, pairing naturally with disculpe.',
  },
];

export const STAGES: StageDef[] = [
  {
    id: 1,
    titleEs: 'El Billete',
    locationEs: 'Estación de Atocha · Taquilla',
    checkpoint: 'Checkpoint A',
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    npcNameEs: 'Taquillera',
    npcOpeningEs: '¡Buenas tardes! ¿Qué necesita hoy para su viaje?',
    npcSuccessEs: 'Perfecto: un billete de ida y vuelta para Toledo. Son catorce euros. ¡Pase a los andenes!',
    successNote: 'You deduced billete, ida y vuelta, and avoided the false cognate carpeta using the poster and slip.',
    sceneTheme: 'atocha-ticket',
    wordIds: ['billete', 'ida-y-vuelta', 'solo-ida', 'carpeta'],
    props: [
      {
        id: 'poster',
        x: 68,
        y: 66,
        w: 196,
        h: 162,
        labelEs: 'Cartel de tarifas',
        speakerEs: 'Cartel',
        utteranceEs: 'TARIFAS: → SOLO IDA (8 €)  ·  ⇄ IDA Y VUELTA (14 €).',
        visualCue: 'poster-highlight',
        revealsWords: ['solo-ida', 'ida-y-vuelta'],
      },
      {
        id: 'bystander',
        x: 296,
        y: 195,
        w: 132,
        h: 225,
        labelEs: 'Viajero en ventanilla 2',
        speakerEs: 'Viajero',
        utteranceEs: 'Un billete solo de ida para Sevilla, por favor. No vuelvo hasta el lunes.',
        visualCue: 'bystander-wave',
        revealsWords: ['billete', 'solo-ida'],
      },
      {
        id: 'desk-stack',
        x: 515,
        y: 235,
        w: 175,
        h: 92,
        labelEs: 'Mostrador',
        speakerEs: 'Observación',
        utteranceEs: 'Sobre el mostrador hay billetes azules de tren junto a una carpeta de oficina.',
        visualCue: 'desk-inspect',
        revealsWords: ['billete', 'carpeta'],
      },
      {
        id: 'pocket-note',
        x: 730,
        y: 280,
        w: 175,
        h: 130,
        labelEs: 'Tu nota de viaje',
        speakerEs: 'Tu nota',
        utteranceEs: 'TOLEDO ⇄  (salir 14:35 · volver 19:10).',
        visualCue: 'note-inspect',
        revealsWords: ['ida-y-vuelta'],
      },
    ],
    slots: [
      {
        id: 'obj',
        promptEs: 'Objeto',
        choices: [
          {
            id: 'carpeta',
            spanish: 'Quiero una carpeta',
            isCorrect: false,
            wrongSpeaker: 'Taquillera',
            wrongReplyEs: '¿Una carpeta? Aquí vendemos billetes de tren, no material de oficina.',
            wrongGesture: 'folder',
          },
          {
            id: 'billete',
            spanish: 'Quiero un billete',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'type',
        promptEs: 'Trayecto',
        choices: [
          {
            id: 'solo',
            spanish: 'solo de ida',
            isCorrect: false,
            wrongSpeaker: 'Taquillera',
            wrongReplyEs: '¿Solo de ida? Veo en su nota que quiere volver esta noche… ¿no prefiere ida y vuelta?',
            wrongGesture: 'oneway',
          },
          {
            id: 'round',
            spanish: 'de ida y vuelta',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'dest',
        promptEs: 'Destino',
        choices: [
          {
            id: 'toledo',
            spanish: 'para Toledo, por favor.',
            isCorrect: true,
          },
          {
            id: 'sevilla',
            spanish: 'para Sevilla, por favor.',
            isCorrect: false,
            wrongSpeaker: 'Taquillera',
            wrongReplyEs: '¿Sevilla? Mire otra vez su nota: ahí pone Toledo.',
            wrongGesture: 'sevilla',
          },
        ],
      },
    ],
  },

  {
    id: 2,
    titleEs: 'El Andén',
    locationEs: 'Estación de Atocha · Vestíbulo',
    checkpoint: 'Checkpoint A',
    standardCode: 'NYS WL Std 1 & 2 · Checkpoint A',
    npcNameEs: 'Revisor',
    npcOpeningEs: 'Buenas tardes. ¿Busca algún tren? El de las 14:35 está a punto de salir.',
    npcSuccessEs: '¡Exacto! El andén cuatro está al fondo a la derecha. ¡Buen viaje a Toledo!',
    successNote: 'You read the live departure board, matched right/left signs, and avoided the false cognate embarazada.',
    sceneTheme: 'atocha-board',
    wordIds: ['anden', 'derecha', 'izquierda', 'embarazada'],
    props: [
      {
        id: 'board',
        x: 110,
        y: 52,
        w: 440,
        h: 172,
        labelEs: 'Tablero de salidas',
        speakerEs: 'Tablero',
        utteranceEs: '14:20 SEVILLA · ANDÉN 2  |  14:35 TOLEDO · ANDÉN 4  |  15:00 CÓRDOBA · ANDÉN 7.',
        visualCue: 'board-flip',
        revealsWords: ['anden'],
      },
      {
        id: 'arrows',
        x: 590,
        y: 66,
        w: 295,
        h: 98,
        labelEs: 'Señal superior',
        speakerEs: 'Señal',
        utteranceEs: '← A LA IZQUIERDA: ANDENES 5–8   ·   A LA DERECHA: ANDENES 1–4 →',
        visualCue: 'sign-glow',
        revealsWords: ['izquierda', 'derecha', 'anden'],
      },
      {
        id: 'bench-notice',
        x: 68,
        y: 280,
        w: 210,
        h: 120,
        labelEs: 'Asiento reservado',
        speakerEs: 'Cartel del banco',
        utteranceEs: 'Asiento reservado para personas mayores y mujeres embarazadas.',
        visualCue: 'bench-inspect',
        revealsWords: ['embarazada'],
      },
      {
        id: 'ticket-stub',
        x: 680,
        y: 292,
        w: 205,
        h: 112,
        labelEs: 'Tu billete de Toledo',
        speakerEs: 'Tu billete',
        utteranceEs: 'MADRID → TOLEDO · SALIDA 14:35.',
        visualCue: 'stub-inspect',
        revealsWords: ['anden'],
      },
    ],
    slots: [
      {
        id: 'opener',
        promptEs: 'Inicio',
        choices: [
          {
            id: 'embarazada',
            spanish: 'Estoy embarazada porque busco',
            isCorrect: false,
            wrongSpeaker: 'Revisor',
            wrongReplyEs: '¡Ay, enhorabuena! Siéntese en el banco si lo necesita… aunque no hace falta decir eso para buscar un tren.',
            wrongGesture: 'bench',
          },
          {
            id: 'perdon',
            spanish: 'Perdón, busco',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'plat',
        promptEs: 'Andén',
        choices: [
          {
            id: 'p7',
            spanish: 'el andén siete,',
            isCorrect: false,
            wrongSpeaker: 'Revisor',
            wrongReplyEs: '¡Cuidado! El andén siete es para Córdoba a las tres. Mire Toledo en el tablero.',
            wrongGesture: 'platform7',
          },
          {
            id: 'p4',
            spanish: 'el andén cuatro,',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'dir',
        promptEs: 'Dirección',
        choices: [
          {
            id: 'izq',
            spanish: '¿queda a la izquierda?',
            isCorrect: false,
            wrongSpeaker: 'Revisor',
            wrongReplyEs: 'No, a la izquierda están del cinco al ocho. Mire la flecha de arriba para el cuatro.',
            wrongGesture: 'point-left',
          },
          {
            id: 'der',
            spanish: '¿queda a la derecha?',
            isCorrect: true,
          },
        ],
      },
    ],
  },

  {
    id: 3,
    titleEs: 'Sin Lactosa',
    locationEs: 'Café del Barrio',
    checkpoint: 'Checkpoint B',
    standardCode: 'NYS WL Std 2 & 4 · Checkpoint B',
    npcNameEs: 'Camarero',
    npcOpeningEs: '¡Hola! ¿Qué le pongo hoy? ¿Es para tomar aquí o para llevar?',
    npcSuccessEs: '¡Marchando! Un café con leche de avena sin lactosa en vaso para llevar. ¡Que tenga buen viaje!',
    successNote: 'You used polite register (por favor), matched dietary needs (leche de avena), chose para llevar, and avoided asistir.',
    sceneTheme: 'cafe',
    wordIds: ['por-favor', 'avena', 'para-llevar', 'asistir'],
    props: [
      {
        id: 'chalkboard',
        x: 64,
        y: 54,
        w: 310,
        h: 184,
        labelEs: 'Pizarra del café',
        speakerEs: 'Pizarra',
        utteranceEs: 'CAFÉ CON LECHE 2,20 € · LECHE DE AVENA (SIN LACTOSA) +0,30 € · TÉ VERDE 2,00 €.',
        visualCue: 'board-chalk',
        revealsWords: ['avena'],
      },
      {
        id: 'bar-counter',
        x: 425,
        y: 185,
        w: 245,
        h: 135,
        labelEs: 'Barra de café',
        speakerEs: 'Observación',
        utteranceEs: 'Tazas de cerámica para tomar aquí, y bolsas de papel para llevar por la puerta.',
        visualCue: 'counter-steam',
        revealsWords: ['para-llevar'],
      },
      {
        id: 'concert-flyer',
        x: 720,
        y: 62,
        w: 175,
        h: 125,
        labelEs: 'Folleto en la pared',
        speakerEs: 'Cartel cultural',
        utteranceEs: 'CONCIERTO EN LA PLAZA · Ven a asistir esta noche a las 20:00.',
        visualCue: 'flyer-inspect',
        revealsWords: ['asistir'],
      },
      {
        id: 'friend-sketch',
        x: 705,
        y: 268,
        w: 196,
        h: 142,
        labelEs: 'Mensaje de tu amiga',
        speakerEs: 'Nota de tu amiga',
        utteranceEs: '¡Gracias por pedir por favor! Recuerda: SIN LACTOSA (nada de vaca) y tenemos prisa.',
        visualCue: 'friend-note',
        revealsWords: ['por-favor', 'avena', 'para-llevar'],
      },
    ],
    slots: [
      {
        id: 'register',
        promptEs: 'Trato',
        choices: [
          {
            id: 'dame',
            spanish: '¡Oye, dame',
            isCorrect: false,
            wrongSpeaker: 'Camarero',
            wrongReplyEs: '¿«Dame»? Aquí en el barrio nos saludamos y pedimos las cosas «por favor».',
            wrongGesture: 'eyebrow',
          },
          {
            id: 'porfavor',
            spanish: 'Hola, por favor:',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'drink',
        promptEs: 'Bebida',
        choices: [
          {
            id: 'asistir-te',
            spanish: 'quiero asistir un té verde,',
            isCorrect: false,
            wrongSpeaker: 'Camarero',
            wrongReplyEs: '¿Asistir a un té? Uno asiste a un concierto o a una clase, no a una bebida.',
            wrongGesture: 'attend',
          },
          {
            id: 'avena',
            spanish: 'un café con leche de avena,',
            isCorrect: true,
          },
          {
            id: 'entera',
            spanish: 'un café con leche entera,',
            isCorrect: false,
            wrongSpeaker: 'Tu amiga',
            wrongReplyEs: '¡No, para! La leche entera lleva lactosa. Pide leche de avena, por favor.',
            wrongGesture: 'dairy',
          },
        ],
      },
      {
        id: 'place',
        promptEs: 'Modalidad',
        choices: [
          {
            id: 'aqui',
            spanish: 'para tomar aquí.',
            isCorrect: false,
            wrongSpeaker: 'Tu amiga',
            wrongReplyEs: '¡Si nos sentamos perdemos el tren! Pídelo para llevar.',
            wrongGesture: 'sitdown',
          },
          {
            id: 'llevar',
            spanish: 'todo para llevar.',
            isCorrect: true,
          },
        ],
      },
    ],
  },

  {
    id: 4,
    titleEs: 'Ayer en el Tren',
    locationEs: 'Oficina de Objetos Perdidos',
    checkpoint: 'Checkpoint C',
    standardCode: 'NYS WL Std 2 & 3 · Checkpoint C',
    npcNameEs: 'Encargada',
    npcOpeningEs: 'Buenos días. Cuénteme qué perdió ayer y qué había dentro para comprobarlo.',
    npcSuccessEs: '¡Comprobado! Aquí tiene su mochila verde oscuro del tren de anoche con el cuaderno intacto.',
    successNote: 'You contrasted preterite (ayer dejé) for the completed loss with imperfect (volvía, había) for background and description.',
    sceneTheme: 'lost-found',
    wordIds: ['ayer-deje', 'volvia', 'habia', 'cuaderno'],
    props: [
      {
        id: 'calendar',
        x: 68,
        y: 62,
        w: 175,
        h: 155,
        labelEs: 'Calendario de pared',
        speakerEs: 'Calendario',
        utteranceEs: 'AYER · 20:40 (tren nocturno). HOY · mañana.',
        visualCue: 'calendar-check',
        revealsWords: ['ayer-deje'],
      },
      {
        id: 'shelves',
        x: 282,
        y: 58,
        w: 390,
        h: 195,
        labelEs: 'Estantería de hallazgos',
        speakerEs: 'Estantería',
        utteranceEs: '#12 Maleta roja (09:15) · #19 Mochila verde (20:40, dentro había un cuaderno) · #24 Paraguas negro.',
        visualCue: 'shelf-peek',
        revealsWords: ['habia', 'cuaderno'],
      },
      {
        id: 'ledger',
        x: 410,
        y: 280,
        w: 225,
        h: 112,
        labelEs: 'Libro de registro',
        speakerEs: 'Registro',
        utteranceEs: 'Nota del revisor: «Un viajero dejó una mochila verde mientras volvía a casa a las 20:40.»',
        visualCue: 'ledger-open',
        revealsWords: ['ayer-deje', 'volvia'],
      },
      {
        id: 'memory-sketch',
        x: 710,
        y: 256,
        w: 185,
        h: 148,
        labelEs: 'Tu recuerdo',
        speakerEs: 'Recuerdo',
        utteranceEs: 'Anoche en el tren: tu mochila verde oscuro con el cuaderno de apuntes dentro.',
        visualCue: 'memory-glow',
        revealsWords: ['cuaderno', 'habia'],
      },
    ],
    slots: [
      {
        id: 'aspect',
        promptEs: 'Tiempo verbal',
        choices: [
          {
            id: 'present',
            spanish: 'Cada mañana dejo',
            isCorrect: false,
            wrongSpeaker: 'Encargada',
            wrongReplyEs: '¿Cada mañana? Eso suena a costumbre diaria… dígame qué pasó ayer por la noche.',
            wrongGesture: 'morning-log',
          },
          {
            id: 'preterite',
            spanish: 'Ayer dejé',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'item',
        promptEs: 'Objeto',
        choices: [
          {
            id: 'maleta',
            spanish: 'una maleta roja',
            isCorrect: false,
            wrongSpeaker: 'Encargada',
            wrongReplyEs: 'Esta maleta roja es del tren de las nueve de la mañana. ¿Seguro que no busca una mochila?',
            wrongGesture: 'suitcase',
          },
          {
            id: 'mochila',
            spanish: 'mi mochila verde',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'background',
        promptEs: 'Contexto y contenido',
        choices: [
          {
            id: 'imperfect',
            spanish: 'mientras volvía a casa; había un cuaderno dentro.',
            isCorrect: true,
          },
          {
            id: 'sopa',
            spanish: 'porque había una sopa caliente dentro.',
            isCorrect: false,
            wrongSpeaker: 'Encargada',
            wrongReplyEs: 'Jaja, menos mal que no hay sopa aquí… solo veo papel y apuntes para escribir.',
            wrongGesture: 'soup',
          },
        ],
      },
    ],
  },

  {
    id: 5,
    titleEs: 'El Encuentro',
    locationEs: 'Plaza Mayor · Atardecer',
    checkpoint: 'Checkpoint C',
    standardCode: 'NYS WL Std 1, 2, 3 & 4 · Synthesis',
    npcNameEs: 'Vecino de la plaza',
    npcOpeningEs: 'Buenas tardes. Parece que busca un sitio en la plaza, ¿en qué puedo ayudarle?',
    npcSuccessEs: '¡Ah, el quiosco azul! Está justo enfrente de la fuente central. Son las cinco y veinte; llega a tiempo.',
    successNote: 'You combined polite conditional phrasing (¿podría decirme…?), spatial landmarks (enfrente de), and time (a las cinco y media).',
    sceneTheme: 'plaza',
    wordIds: ['enfrente', 'cinco-y-media', 'nos-vimos', 'podria'],
    props: [
      {
        id: 'postcard',
        x: 66,
        y: 266,
        w: 222,
        h: 145,
        labelEs: 'Postal de tu amiga',
        speakerEs: 'Postal',
        utteranceEs: '«Nos vimos ayer en el café. Hoy te espero a las cinco y media en el quiosco azul, enfrente de la fuente.»',
        visualCue: 'postcard-read',
        revealsWords: ['nos-vimos', 'cinco-y-media', 'enfrente'],
      },
      {
        id: 'clock-tower',
        x: 412,
        y: 44,
        w: 136,
        h: 148,
        labelEs: 'Reloj de la plaza',
        speakerEs: 'Reloj',
        utteranceEs: '17:20 — Faltan diez minutos para las cinco y media.',
        visualCue: 'clock-chime',
        revealsWords: ['cinco-y-media'],
      },
      {
        id: 'fountain',
        x: 375,
        y: 228,
        w: 210,
        h: 150,
        labelEs: 'Fuente central',
        speakerEs: 'Observación',
        utteranceEs: 'La fuente de piedra está en el centro. Justo enfrente está el quiosco azul; a la izquierda, las flores.',
        visualCue: 'fountain-ripple',
        revealsWords: ['enfrente'],
      },
      {
        id: 'kiosk',
        x: 684,
        y: 120,
        w: 205,
        h: 170,
        labelEs: 'Quiosco azul',
        speakerEs: 'Cartel del quiosco',
        utteranceEs: 'QUIOSCO DE PRENSA · «Disculpe, ¿podría decirme la hora?»',
        visualCue: 'kiosk-wave',
        revealsWords: ['podria'],
      },
    ],
    slots: [
      {
        id: 'polite',
        promptEs: 'Cortesía',
        choices: [
          {
            id: 'rude',
            spanish: 'Oye, dime',
            isCorrect: false,
            wrongSpeaker: 'Vecino de la plaza',
            wrongReplyEs: 'Con un «disculpe, ¿podría decirme…?» siempre se entiende uno mejor en esta plaza.',
            wrongGesture: 'rude-plaza',
          },
          {
            id: 'podria',
            spanish: 'Disculpe, ¿podría decirme',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'landmark',
        promptEs: 'Lugar',
        choices: [
          {
            id: 'carpeta-flores',
            spanish: 'dónde está la carpeta de flores?',
            isCorrect: false,
            wrongSpeaker: 'Vecino de la plaza',
            wrongReplyEs: '¿Carpeta de flores? Las flores están a la izquierda, pero su postal habla del quiosco enfrente de la fuente.',
            wrongGesture: 'flowers',
          },
          {
            id: 'quiosco',
            spanish: 'dónde está el quiosco enfrente de la fuente?',
            isCorrect: true,
          },
        ],
      },
      {
        id: 'meeting',
        promptEs: 'Cita',
        choices: [
          {
            id: 'five-thirty',
            spanish: 'Nos vimos ayer y hoy quedamos a las cinco y media.',
            isCorrect: true,
          },
          {
            id: 'morning',
            spanish: 'Quedamos cada mañana a las nueve.',
            isCorrect: false,
            wrongSpeaker: 'Vecino de la plaza',
            wrongReplyEs: 'Mire el reloj de la torre: son casi las cinco y media de la tarde, no la mañana.',
            wrongGesture: 'clock',
          },
        ],
      },
    ],
  },
];

export function getWordById(id: string): CodexWord | undefined {
  return CODEX_WORDS.find((w) => w.id === id);
}

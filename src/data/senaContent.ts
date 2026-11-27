import {
  CaseScenario,
  HymnStanza,
  IdentitySymbol,
  LivePromptTemplate,
  PresentationChapter,
  QuizQuestion,
  ReglamentoArticle,
  SenaBadge,
  ThematicAxis,
} from '../types/sena';

export const AXIS_LABELS: Record<ThematicAxis, string> = {
  identidad: 'Identidad SENA',
  derechos_deberes: 'Derechos y Deberes',
  prohibiciones_faltas: 'Prohibiciones y Faltas',
  etapa_productiva: 'Etapa Productiva y Debido Proceso',
};

export const SENA_BADGES: SenaBadge[] = [
  {
    id: 'identidad_tricolor',
    name: 'Identidad SENA',
    description: 'Dominio total de símbolos, himno y principios institucionales.',
    criteria: '100% en Identidad SENA',
  },
  {
    id: 'guardian_reglamento',
    name: 'Guardián del Reglamento',
    description: 'Apropiación completa de derechos, deberes y prohibiciones.',
    criteria: '100% en Derechos/Deberes y Prohibiciones',
  },
  {
    id: 'rumbo_productivo',
    name: 'Rumbo Productivo',
    description: 'Claridad en alternativas de etapa productiva y debido proceso.',
    criteria: '100% en Etapa Productiva',
  },
  {
    id: 'racha_imparable',
    name: 'Racha Imparable',
    description: 'Consistencia de cuatro o más respuestas correctas seguidas.',
    criteria: 'Racha máxima >= 4',
  },
  {
    id: 'excelencia_sena',
    name: 'Aprendiz Ejemplar',
    description: 'Desempeño sobresaliente en la evaluación integral de inducción.',
    criteria: 'Puntaje >= 85%',
  },
];

export const SENA_PRINCIPLES = [
  {
    code: '01',
    title: 'Formación Profesional Integral',
    description:
      'Proceso educativo teórico-práctico que integra conocimientos técnicos, habilidades operativas y valores éticos para el desempeño laboral y ciudadano.',
  },
  {
    code: '02',
    title: 'Aprender a Aprender, Hacer y Ser',
    description:
      'El aprendiz desarrolla autonomía intelectual, destreza productiva en ambientes reales o simulados y convivencia respetuosa en comunidad.',
  },
  {
    code: '03',
    title: 'Equidad Social y Gratuidad',
    description:
      'Todos los servicios de formación, bienestar y certificación del SENA son gratuitos y promueven oportunidades sin discriminación.',
  },
  {
    code: '04',
    title: 'Trabajo Productivo y Digno',
    description:
      'La formación se orienta al desarrollo social, económico y tecnológico del país mediante el trabajo competente, ético y seguro.',
  },
];

export const IDENTITY_SYMBOLS: IdentitySymbol[] = [
  {
    id: 'escudo',
    name: 'El Escudo del SENA',
    subtitle: 'Representación de los tres sectores productivos de Colombia',
    meaning:
      'Cada elemento del escudo sintetiza los grandes sectores económicos en los que el SENA forma talento humano calificado.',
    pedagogicalKey: 'Articula la técnica industrial, el servicio y la vocación agropecuaria.',
    elements: [
      {
        label: 'El Piñón',
        detail: 'Representa el sector industrial, manufacturero y de innovación tecnológica.',
      },
      {
        label: 'El Caduceo',
        detail: 'Simboliza el sector de comercio, gestión empresarial y servicios.',
      },
      {
        label: 'El Café',
        detail: 'Representa el sector primario, agropecuario y extractivo del país.',
      },
    ],
  },
  {
    id: 'bandera',
    name: 'La Bandera Institucional',
    subtitle: 'Fondo blanco con el escudo SENA en el centro',
    meaning:
      'El color blanco simboliza la paz, la tranquilidad, la transparencia y la libertad con la que se construye conocimiento.',
    pedagogicalKey: 'Acompaña ceremonias de inducción, grados y actos representativos.',
    elements: [
      {
        label: 'Color Blanco',
        detail: 'Paz, convivencia armónica en los ambientes de formación y ética pública.',
      },
      {
        label: 'Escudo Central',
        detail: 'Unidad de la institución alrededor de los sectores productivos nacionales.',
      },
    ],
  },
  {
    id: 'logosimbolo',
    name: 'El Logosímbolo',
    subtitle: 'La persona como centro y protagonista de su aprendizaje',
    meaning:
      'Muestra gráficamente los enfoques de la formación: la figura humana y el camino abierto representan al aprendiz como gestor de su proyecto de vida.',
    pedagogicalKey: 'Recuerda que el aprendizaje es activo y autónomo.',
    elements: [
      {
        label: 'Figura Humana',
        detail: 'El aprendiz en el centro del proceso formativo, con dignidad y propósito.',
      },
      {
        label: 'Los Caminos',
        detail: 'Las rutas de aprendizaje permanente hacia el mundo productivo.',
      },
    ],
  },
];

export const HYMN_STANZAS: HymnStanza[] = [
  {
    index: 1,
    title: 'Coro',
    startSec: 0,
    endSec: 28,
    lines: [
      'Estudiantes del SENA adelante',
      'Por Colombia luchad con amor',
      'Con el ánimo noble y radiante',
      'Transformémosla en mundo mejor.',
    ],
    meaning:
      'Invoca el compromiso ciudadano del aprendiz: formarse no solo para conseguir empleo, sino para aportar a una Colombia más justa y productiva.',
  },
  {
    index: 2,
    title: 'Estrofa I',
    startSec: 28,
    endSec: 56,
    lines: [
      'De la patria el futuro destino,',
      'en las manos del joven está,',
      'el trabajo es seguro camino,',
      'que el progreso a Colombia dará.',
    ],
    meaning:
      'Destaca la dignidad del trabajo técnico y tecnológico como motor de movilidad social y progreso nacional.',
  },
  {
    index: 3,
    title: 'Estrofa II',
    startSec: 56,
    endSec: 84,
    lines: [
      'En la forja del SENA se forman,',
      'hombres libres que anhelan triunfar,',
      'con la ciencia y la técnica unidas,',
      'nuevos rumbos de paz trazarán.',
    ],
    meaning:
      'Une el rigor científico y técnico con la autonomía personal ("hombres libres") y la construcción de paz desde los territorios.',
  },
  {
    index: 4,
    title: 'Estrofa III',
    startSec: 84,
    endSec: 120,
    lines: [
      'Hoy la patria nos grita sentida,',
      '¡estudiantes del SENA triunfad!',
      'solo así lograréis en la vida,',
      'más justicia, mayor libertad.',
    ],
    meaning:
      'Cierra vinculando el esfuerzo académico y ético del aprendiz con la conquista de mayor equidad y libertad.',
  },
];

export const PRESENTATION_CHAPTERS: PresentationChapter[] = [
  {
    index: 1,
    title: '01. Creación y Misión SENA (1957)',
    startSec: 0,
    endSec: 45,
    summary:
      'Origen bajo el Decreto 118 de 1957 impulsado por Rodolfo Martínez Tono para fortalecer el desarrollo social y técnico de los trabajadores colombianos.',
    keyIdea: 'Formación gratuita, pertinente y al servicio de todo el territorio nacional.',
  },
  {
    index: 2,
    title: '02. Formación Profesional Integral',
    startSec: 45,
    endSec: 95,
    summary:
      'Articulación del saber, el hacer y el ser mediante aprendizaje por proyectos en ambientes reales, talleres y plataformas digitales.',
    keyIdea: 'El aprendiz es protagonista y gestor de su ruta de aprendizaje.',
  },
  {
    index: 3,
    title: '03. Bienestar al Aprendiz y Acompañamiento',
    startSec: 95,
    endSec: 145,
    summary:
      'Programas de salud, cultura, deporte, apoyos de sostenimiento y orientación psicosocial para prevenir la deserción y potenciar el talento.',
    keyIdea: 'Permanecer y culminar con éxito es un propósito compartido con el Centro.',
  },
  {
    index: 4,
    title: '04. Proyección hacia Etapa Productiva',
    startSec: 145,
    endSec: 210,
    summary:
      'Transición del ambiente formativo al mundo laboral mediante contrato de aprendizaje, proyecto productivo, pasantía o vinculación laboral.',
    keyIdea: 'Competencias técnicas respaldadas por ética y cumplimiento reglamentario.',
  },
];

export const LEARNING_STAGES = [
  {
    stage: 'Etapa 01 · Inducción y Etapa Lectiva',
    duration: 'Desarrollo de competencias en Centro y LMS',
    focus: 'Apropiación técnica, cultura institucional, proyectos formativos y trabajo colaborativo.',
    milestones: [
      'Inducción institucional: Reglamento, Identidad, Bienestar y plataforma LMS.',
      'Ejecución de guías de aprendizaje, talleres y evidencias de conocimiento y producto.',
      'Acompañamiento del instructor técnico y equipo de seguimiento.',
    ],
  },
  {
    stage: 'Etapa 02 · Etapa Productiva',
    duration: 'Aplicación en entorno real productivo',
    focus: 'Desempeño en empresa o proyecto real bajo seguimiento conjunto.',
    milestones: [
      'Alternativas válidas: Contrato de aprendizaje, vinculación laboral, proyecto productivo, pasantía o monitoría.',
      'Registro oportuno de bitácoras quincenales y evaluación del ente coformador.',
      'Cumplimiento estricto del Reglamento durante todo el vínculo productivo.',
    ],
  },
];

export const REGLAMENTO_ARTICLES: ReglamentoArticle[] = [
  {
    id: 'reg-der-1',
    code: 'Capítulo II · Derechos',
    category: 'Derechos',
    title: 'Formación integral gratuita y ambiente digno',
    summary:
      'Todo aprendiz tiene derecho a recibir formación profesional integral acorde con el programa matriculado, en ambientes seguros, con recursos adecuados y sin cobros indebidos.',
    centerExample:
      'En el laboratorio de electrónica o taller industrial, cuentas con herramientas seguras, guía clara y orientación oportuna del instructor sin costo alguno.',
    keyPoints: [
      'Trato respetuoso y libre de cualquier forma de discriminación.',
      'Acceso a los programas de Bienestar al Aprendiz (salud, cultura, deporte y apoyos).',
      'Evaluación objetiva y derecho a conocer los juicios evaluativos oportunamente.',
    ],
  },
  {
    id: 'reg-der-2',
    code: 'Capítulo II · Derechos',
    category: 'Derechos',
    title: 'Revisión de evaluaciones y debido proceso',
    summary:
      'Si un aprendiz considera que una evidencia fue valorada de forma imprecisa o enfrenta un proceso disciplinario, tiene derecho a solicitar revisión motivada, ser escuchado y presentar descargos.',
    centerExample:
      'Si tu evidencia aparece como "No Aprobada" y cumple la lista de chequeo, puedes solicitar revisión formal ante tu instructor y, de ser necesario, ante coordinación académica.',
    keyPoints: [
      'Derecho a la defensa y contradicción ante el Comité de Evaluación y Seguimiento.',
      'Notificación oportuna de citaciones y decisiones académicas o disciplinarias.',
    ],
  },
  {
    id: 'reg-deb-1',
    code: 'Capítulo III · Deberes',
    category: 'Deberes',
    title: 'Asistencia, puntualidad y cumplimiento de evidencias',
    summary:
      'El aprendiz debe asistir puntualmente a las sesiones presenciales o sincrónicas, participar activamente y entregar sus evidencias dentro de los tiempos concertados en el cronograma.',
    centerExample:
      'Cuando ocurra una incapacidad médica o calamidad, se debe informar al instructor y radicar el soporte dentro de los plazos institucionales para evitar reporte de inasistencia injustificada.',
    keyPoints: [
      'Mantener actualizados tus datos de contacto en el sistema académico.',
      'Revisar diariamente los anuncios y actividades en la plataforma LMS.',
      'Cumplir el plan de trabajo de la etapa lectiva y la etapa productiva.',
    ],
  },
  {
    id: 'reg-deb-2',
    code: 'Capítulo III · Deberes',
    category: 'Deberes',
    title: 'Porte del carné, uniforme y elementos de protección (EPP)',
    summary:
      'Por seguridad y sentido de pertenencia, el aprendiz debe portar el carné institucional en lugar visible y usar el uniforme y EPP requeridos en cada ambiente de aprendizaje.',
    centerExample:
      'Para ingresar al taller de soldadura, cocina o mantenimiento es obligatorio contar con botas, gafas o dotación de seguridad antes de operar equipos.',
    keyPoints: [
      'Cuidar las instalaciones, equipos de cómputo, herramientas y entorno ambiental.',
      'Hacer uso responsable de la red y los recursos tecnológicos del Centro.',
    ],
  },
  {
    id: 'reg-proh-1',
    code: 'Capítulo IV · Prohibiciones',
    category: 'Prohibiciones',
    title: 'Plagio, fraude académico y suplantación',
    summary:
      'Está estrictamente prohibido copiar trabajos de compañeros o internet sin citación, presentar evidencias ajenas como propias o suplantar a otro aprendiz en evaluaciones o asistencia.',
    centerExample:
      'Entregar el mismo código o informe de otro compañero cambiando solo la portada constituye falta académica grave y anula la evidencia.',
    keyPoints: [
      'Aplica tanto para evaluaciones presenciales como para entregas en plataforma virtual.',
      'También incluye adulterar incapacidades, firmas o certificados de etapa productiva.',
    ],
  },
  {
    id: 'reg-proh-2',
    code: 'Capítulo IV · Prohibiciones',
    category: 'Prohibiciones',
    title: 'Sustancias psicoactivas, armas y convivencia segura',
    summary:
      'Se prohíbe ingresar, portar, distribuir o consumir alcohol o sustancias psicoactivas en las sedes del SENA o en actividades formativas externas, así como portar armas o ejercer violencia.',
    centerExample:
      'Durante visitas técnicas empresariales o jornadas deportivas del Centro siguen vigentes las normas de convivencia del Reglamento del Aprendiz.',
    keyPoints: [
      'Prohibido el acoso físico, verbal o digital (ciberacoso) hacia cualquier miembro de la comunidad.',
      'Prohibido dañar o sustraer bienes institucionales o de compañeros.',
    ],
  },
  {
    id: 'reg-fal-1',
    code: 'Capítulo V · Faltas y Deserción',
    category: 'Faltas y Sanciones',
    title: 'Faltas académicas, disciplinarias y causal de deserción',
    summary:
      'Las faltas se califican como leves, graves o gravísimas según su impacto. Además, la inasistencia injustificada durante 3 días hábiles consecutivos activa el procedimiento de deserción.',
    centerExample:
      'Si un aprendiz falta 3 días seguidos sin excusa ni comunicación, el instructor reporta la novedad y el Centro envía requerimiento formal para que justifique dentro del plazo reglamentario.',
    keyPoints: [
      'Medidas formativas: llamado de atención verbal y plan de mejoramiento.',
      'Sanciones: llamado de atención escrito, condicionamiento de matrícula y cancelación de matrícula.',
    ],
  },
  {
    id: 'reg-proc-1',
    code: 'Capítulo VI · Debido Proceso',
    category: 'Proceso Disciplinario',
    title: 'Comité de Evaluación y Seguimiento y derecho a la defensa',
    summary:
      'Ninguna sanción grave puede imponerse de forma arbitraria. El caso se documenta, se cita formalmente al aprendiz al Comité, se escuchan sus descargos y se emite decisión motivada con recurso de reposición.',
    centerExample:
      'Antes de condicionar o cancelar una matrícula, el aprendiz recibe citación escrita con los hechos y pruebas para ejercer su defensa.',
    keyPoints: [
      'Proporcionalidad entre la falta cometida y la medida formativa o sanción.',
      'Posibilidad de interponer recurso de reposición dentro de los términos legales.',
    ],
  },
];

export const CASE_SCENARIOS: CaseScenario[] = [
  {
    id: 'case-1',
    axis: 'prohibiciones_faltas',
    title: 'Entrega duplicada de evidencia en plataforma',
    context:
      'Faltan 20 minutos para el cierre de una evidencia en el LMS. Un compañero te ofrece enviarte su documento resuelto para que cambies el nombre y lo subas.',
    dilemma: '¿Cuál es la actuación coherente con la Identidad SENA y el Reglamento del Aprendiz?',
    options: [
      {
        id: 'a',
        label: 'Subir el documento modificado y luego explicarle al instructor.',
        isCorrect: false,
        feedback:
          'Incorrecto. Modificar y entregar un trabajo ajeno como propio configura plagio (prohibición reglamentaria) y acarrea medida académica y disciplinaria.',
      },
      {
        id: 'b',
        label: 'Solicitar orientación sobre las dudas reales y presentar tu propio avance aunque requiera plan de mejoramiento.',
        isCorrect: true,
        feedback:
          'Correcto. La honestidad académica es un pilar de la formación integral. Si la evidencia no alcanza el logro, tienes derecho a retroalimentación y plan de mejoramiento.',
      },
      {
        id: 'c',
        label: 'No entregar nada y dejar de asistir el resto de la semana.',
        isCorrect: false,
        feedback:
          'Incorrecto. Ausentarse 3 días consecutivos sin justificación puede iniciar proceso de deserción. Siempre es mejor dialogar oportunamente.',
      },
    ],
    normativeRef: 'Capítulo III (Deberes) y Capítulo IV (Prohibiciones sobre plagio y fraude)',
  },
  {
    id: 'case-2',
    axis: 'derechos_deberes',
    title: 'Ausencia por urgencia médica durante semana de taller',
    context:
      'Sufres una incapacidad médica de 4 días hábiles consecutivos durante la etapa lectiva y no puedes asistir presencialmente al Centro.',
    dilemma: '¿Qué debes hacer para proteger tu proceso formativo conforme al Reglamento?',
    options: [
      {
        id: 'a',
        label: 'Esperar a regresar al Centro la siguiente semana sin avisar.',
        isCorrect: false,
        feedback:
          'Incorrecto. Al tercer día hábil consecutivo sin comunicación ni soporte, el instructor debe reportar posible deserción.',
      },
      {
        id: 'b',
        label: 'Informar oportunamente al instructor/coordinación y adjuntar el soporte médico oficial.',
        isCorrect: true,
        feedback:
          'Correcto. Comunicar de forma oportuna con soporte válido evita el reporte de deserción y habilita la reprogramación concertada de evidencias.',
      },
      {
        id: 'c',
        label: 'Pedirle a un amigo que firme la planilla de asistencia por ti.',
        isCorrect: false,
        feedback:
          'Incorrecto. Firmar asistencia por otra persona constituye suplantación y adulteración de registros, una falta disciplinaria grave.',
      },
    ],
    normativeRef: 'Capítulo III (Deberes) y Capítulo V (Causal y trámite de deserción)',
  },
  {
    id: 'case-3',
    axis: 'etapa_productiva',
    title: 'Desacuerdo con un juicio evaluativo y etapa productiva',
    context:
      'Recibes un juicio "No Aprobado" en una competencia clave previa a tu etapa productiva, pero consideras que tu proyecto cumple con todos los criterios de la lista de chequeo.',
    dilemma: '¿Cuál es el conducto regular que garantiza tus derechos como aprendiz?',
    options: [
      {
        id: 'a',
        label: 'Solicitar revisión motivada y dialogar respetuosamente con el instructor aportando tus evidencias.',
        isCorrect: true,
        feedback:
          'Correcto. El Reglamento garantiza el derecho a conocer criterios claros de evaluación y solicitar revisión formal siguiendo el conducto regular.',
      },
      {
        id: 'b',
        label: 'Iniciar contrato de aprendizaje sin aprobar la etapa lectiva.',
        isCorrect: false,
        feedback:
          'Incorrecto. Para pasar a etapa productiva se requiere cumplir con la ruta de evaluación lectiva y contar con el aval institucional correspondiente.',
      },
      {
        id: 'c',
        label: 'Publicar reclamos ofensivos contra el instructor en redes sociales del Centro.',
        isCorrect: false,
        feedback:
          'Incorrecto. El trato irrespetuoso o difamatorio vulnera los deberes de convivencia y no resuelve la revisión académica.',
      },
    ],
    normativeRef: 'Capítulo II (Derechos académicos) y Etapa Productiva',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    axis: 'identidad',
    axisLabel: 'Identidad SENA',
    prompt: '¿Qué representan los tres símbolos del Escudo del SENA (piñón, caduceo y café)?',
    options: [
      { id: 'a', text: 'Las tres regiones geográficas principales de Colombia.' },
      {
        id: 'b',
        text: 'Los tres sectores económicos: industria, comercio/servicios y sector primario/agropecuario.',
      },
      { id: 'c', text: 'Los tres niveles jerárquicos de dirección de la entidad.' },
      { id: 'd', text: 'Las tres modalidades de contrato de aprendizaje.' },
    ],
    correctOptionId: 'b',
    explanation:
      'El piñón simboliza la industria, el caduceo el comercio y los servicios, y el ramo de café el sector primario y extractivo.',
    normativeRef: 'Identidad Institucional SENA · Símbolos',
  },
  {
    id: 'q2',
    axis: 'identidad',
    axisLabel: 'Identidad SENA',
    prompt: '¿Qué simboliza principalmente el Logosímbolo del SENA (figura humana y camino)?',
    options: [
      { id: 'a', text: 'La disciplina militar y la jerarquía del aula tradicional.' },
      {
        id: 'b',
        text: 'Que el aprendiz es el centro y protagonista autónomo de su proceso formativo.',
      },
      { id: 'c', text: 'La obligatoriedad de estudiar únicamente de manera presencial.' },
      { id: 'd', text: 'El crecimiento exclusivo de las grandes industrias.' },
    ],
    correctOptionId: 'b',
    explanation:
      'El logosímbolo expresa la Formación Profesional Integral donde la persona es responsable y gestora de su propio aprendizaje y proyecto de vida.',
    normativeRef: 'Identidad Institucional SENA · Logosímbolo',
  },
  {
    id: 'q3',
    axis: 'derechos_deberes',
    axisLabel: 'Derechos y Deberes',
    prompt: '¿Cuál de las siguientes afirmaciones corresponde a un DERECHO fundamental del aprendiz SENA?',
    options: [
      { id: 'a', text: 'Elegir libremente no presentar evidencias si ya trabaja en el área.' },
      {
        id: 'b',
        text: 'Recibir formación profesional integral gratuita, trato digno y conocer oportunamente sus resultados de evaluación.',
      },
      { id: 'c', text: 'Ingresar a talleres especializados sin elementos de protección personal.' },
      { id: 'd', text: 'Modificar las fechas de cierre del sistema académico sin autorización.' },
    ],
    correctOptionId: 'b',
    explanation:
      'La gratuidad, la calidad formativa, el respeto sin discriminación y la transparencia evaluativa son derechos consagrados en el Reglamento.',
    normativeRef: 'Reglamento del Aprendiz · Capítulo II (Derechos)',
  },
  {
    id: 'q4',
    axis: 'derechos_deberes',
    axisLabel: 'Derechos y Deberes',
    prompt: '¿Cuántos días hábiles consecutivos de inasistencia injustificada activan el reporte de deserción en etapa lectiva?',
    options: [
      { id: 'a', text: '1 día hábil consecutivo.' },
      { id: 'b', text: '3 días hábiles consecutivos.' },
      { id: 'c', text: '10 días calendario sin importar la excusa.' },
      { id: 'd', text: '15 días hábiles continuos.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Tres (3) días hábiles consecutivos de inasistencia sin justa causa ni soporte activan el procedimiento formal de verificación y deserción, garantizando derecho a justificar.',
    normativeRef: 'Reglamento del Aprendiz · Deserción y Seguimiento',
  },
  {
    id: 'q5',
    axis: 'prohibiciones_faltas',
    axisLabel: 'Prohibiciones y Faltas',
    prompt: 'Si un aprendiz copia el código o informe de otro compañero y lo presenta como propio, incurre en:',
    options: [
      { id: 'a', text: 'Una práctica válida de aprendizaje colaborativo.' },
      { id: 'b', text: 'Un error menor sin consecuencias reglamentarias.' },
      {
        id: 'c',
        text: 'Plagio y fraude académico, prohibidos expresamente por el Reglamento del Aprendiz.',
      },
      { id: 'd', text: 'Un derecho de reutilización de evidencias.' },
    ],
    correctOptionId: 'c',
    explanation:
      'El plagio vulnera el deber de respetar la propiedad intelectual y constituye una prohibición que conlleva medidas académicas y disciplinarias.',
    normativeRef: 'Reglamento del Aprendiz · Capítulo IV (Prohibiciones)',
  },
  {
    id: 'q6',
    axis: 'prohibiciones_faltas',
    axisLabel: 'Prohibiciones y Faltas',
    prompt: '¿Cuál es la diferencia correcta entre una medida formativa y una sanción disciplinaria?',
    options: [
      { id: 'a', text: 'Ambas implican expulsión inmediata del Centro.' },
      {
        id: 'b',
        text: 'Las medidas formativas (como el llamado verbal o plan de mejoramiento) buscan corregir pedagógicamente; las sanciones (escrito, condicionamiento o cancelación) siguen debido proceso.',
      },
      { id: 'c', text: 'Las sanciones no requieren escuchar al aprendiz.' },
      { id: 'd', text: 'El plan de mejoramiento solo aplica para etapa productiva.' },
    ],
    correctOptionId: 'b',
    explanation:
      'El enfoque SENA prioriza la acción formativa pedagógica, reservando las sanciones formales para casos evaluados con debido proceso en Comité.',
    normativeRef: 'Reglamento del Aprendiz · Medidas Formativas y Sanciones',
  },
  {
    id: 'q7',
    axis: 'etapa_productiva',
    axisLabel: 'Etapa Productiva y Debido Proceso',
    prompt: '¿Cuál de las siguientes NO es una alternativa válida para desarrollar la Etapa Productiva en el SENA?',
    options: [
      { id: 'a', text: 'Contrato de aprendizaje o vinculación laboral relacionada con el programa.' },
      { id: 'b', text: 'Proyecto productivo o apoyo a entidad estatal / unidad productiva familiar.' },
      { id: 'c', text: 'Presentar únicamente un examen teórico final sin práctica real.' },
      { id: 'd', text: 'Monitoría en especialidad afín autorizada por el Centro.' },
    ],
    correctOptionId: 'c',
    explanation:
      'La etapa productiva exige aplicar las competencias en un entorno productivo real (empresa, proyecto productivo, pasantía o monitoría) con seguimiento de bitácoras.',
    normativeRef: 'Reglamento del Aprendiz · Alternativas de Etapa Productiva',
  },
  {
    id: 'q8',
    axis: 'etapa_productiva',
    axisLabel: 'Etapa Productiva y Debido Proceso',
    prompt: 'Ante una posible sanción de condicionamiento o cancelación de matrícula, ¿qué instancia analiza el caso escuchando al aprendiz?',
    options: [
      { id: 'a', text: 'Únicamente la decisión verbal del vigilante del Centro.' },
      { id: 'b', text: 'El Comité de Evaluación y Seguimiento, garantizando descargos y defensa.' },
      { id: 'c', text: 'Una votación anónima en redes sociales.' },
      { id: 'd', text: 'El sistema automático sin intervención humana.' },
    ],
    correctOptionId: 'b',
    explanation:
      'El Comité de Evaluación y Seguimiento garantiza el debido proceso, analiza las pruebas y escucha los descargos del aprendiz antes de recomendar cualquier sanción.',
    normativeRef: 'Reglamento del Aprendiz · Comité de Evaluación y Seguimiento',
  },
];

export const LIVE_PROMPT_TEMPLATES: LivePromptTemplate[] = [
  {
    id: 'live-1',
    kind: 'dilemma',
    axis: 'identidad',
    axisLabel: 'Identidad SENA',
    title: 'Sensibilización 1 · Sentido de Pertenencia',
    question:
      'Cuando decimos que el SENA forma integralmente en "Aprender a Aprender, Hacer y Ser", ¿qué refleja mejor el "Aprender a Ser" en el ambiente?',
    normativeRef: 'Principios de Formación Profesional Integral',
    options: [
      { id: 'a', text: 'Memorizar artículos sin aplicarlos en el taller.' },
      {
        id: 'b',
        text: 'Actuar con ética, respeto, trabajo en equipo y cuidado de los recursos comunes.',
      },
      { id: 'c', text: 'Competir individualmente ocultando información a los compañeros.' },
    ],
    correctOptionId: 'b',
    explanation:
      'El "Ser" se evidencia en la ética cotidiana, el respeto por el otro, el porte digno de la identidad SENA y la responsabilidad social.',
  },
  {
    id: 'live-2',
    kind: 'poll',
    axis: 'prohibiciones_faltas',
    axisLabel: 'Prohibiciones y Faltas',
    title: 'Sensibilización 2 · Integridad Académica en Vivo',
    question:
      'Un compañero te pide que le prestes tu evidencia ya aprobada "solo para guiarse", pero sospechas que la enviará igual. ¿Qué decisión protege a ambos?',
    normativeRef: 'Capítulo IV · Prohibiciones (Plagio y suplantación)',
    options: [
      { id: 'a', text: 'Enviarle el archivo completo para evitar problemas personales.' },
      {
        id: 'b',
        text: 'Explicarle cómo resolver los puntos clave sin entregarle tu archivo final.',
      },
      { id: 'c', text: 'Subirlo por él desde tu propio computador.' },
    ],
    correctOptionId: 'b',
    explanation:
      'En caso de entregas idénticas, ambos aprendices pueden verse involucrados en investigación por fraude académico. Explicar fortalece la solidaridad real.',
  },
  {
    id: 'live-3',
    kind: 'dilemma',
    axis: 'derechos_deberes',
    axisLabel: 'Derechos y Deberes',
    title: 'Sensibilización 3 · Prevención de la Deserción',
    question:
      'Si enfrentas una dificultad laboral, económica o familiar que te impide asistir durante varios días, ¿cuál es la acción que evita perder tu cupo?',
    normativeRef: 'Capítulo III (Deberes) y Trámite de Novedades / Aplazamiento',
    options: [
      { id: 'a', text: 'Dejar de ir esperando que pase el mes para volver.' },
      {
        id: 'b',
        text: 'Comunicar de inmediato al instructor y gestionar novedad (aplazamiento o justificación) con Bienestar y Coordinación.',
      },
      { id: 'c', text: 'Pedir a un compañero que diga que estás enfermo sin soporte.' },
    ],
    correctOptionId: 'b',
    explanation:
      'El SENA cuenta con rutas de acompañamiento, Bienestar al Aprendiz y trámite formal de aplazamiento para evitar que una dificultad temporal termine en deserción.',
  },
  {
    id: 'live-4',
    kind: 'reflection',
    axis: 'identidad',
    axisLabel: 'Identidad SENA',
    title: 'Muro de Compromiso · Tu Meta como Aprendiz SENA',
    question:
      'Escribe en una frase breve: ¿Qué hábito o compromiso personal asumes desde hoy para honrar tu cupo y construir convivencia en tu Ficha?',
    normativeRef: 'Pacto de Convivencia e Identidad del Aprendiz',
  },
];

const CF_STICKERS =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261118_061547_979f8673-f904-4102-90a0-6458bce33bc8.png';

function proxyTransparent(url: string, width: number): string {
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(
    url
  )}&w=${width}&q=85`;
}

export const SUPLETIVO_ASSETS = {
  gridA: '/images/grid-a.jpg',
  gridB: '/images/grid-b.jpg',
  gridC: '/images/grid-c.jpg',
  dawnSky: '/images/dawn-sky.jpg',
  diplomaSeal: '/images/diploma-seal.jpg',
  planeSprite: proxyTransparent(CF_STICKERS, 1200),
  trinketSprite: proxyTransparent(CF_STICKERS, 700),
} as const;

export type CropBox = readonly [number, number, number, number];

export const SPRITE_CROPS = {
  plane: [0.594, 0.613, 0.891, 0.816] as CropBox,
  pearl: [0.625, 0.152, 0.863, 0.395] as CropBox,
  capsule: [0.094, 0.656, 0.418, 0.793] as CropBox,
} as const;

export const HEADLINE_TEXT = 'Mas não acabou.';
export const HERO_CARD_ORDER = [5, 2, 0, 1, 3, 4] as const;
export const HERO_CARD_START_TIMES = [0.28, 0.34, 0.38, 0.44, 0.52, 0.58] as const;

export const PIXEL_PALETTE: Record<string, string> = {
  k: '#0B1324', // deep institutional navy ink
  g: '#0B5D43', // deep forest emerald
  y: '#C59017', // brushed antique gold
  w: '#FFFFFF', // crisp cotton white
};

export interface PixelIconDef {
  id: string;
  label: string;
  rows: readonly string[];
}

export const PIXEL_ICONS: readonly PixelIconDef[] = [
  {
    id: 'aviao',
    label: 'Avião de papel',
    rows: [
      '........k',
      '......kkg',
      '....kkwkg',
      '..kkwwkg.',
      'kkwwwkgg.',
      '..kkkgg..',
      '....kg...',
      '....k....',
      '.........',
    ],
  },
  {
    id: 'caderno',
    label: 'Caderno de retomada',
    rows: [
      '.kkkkkkk.',
      'kgwwwwwgk',
      'kgwyyywgk',
      'kgwwwwwgk',
      'kgwkkkwgk',
      'kgwwwwwgk',
      'kgggggggk',
      '.kkkkkkk.',
      '.........',
    ],
  },
  {
    id: 'livro',
    label: 'Livro aberto',
    rows: [
      '.........',
      '.kkk.kkk.',
      'kwwwkwwwk',
      'kwywkwywk',
      'kwwwkwwwk',
      'kgggggggk',
      '.kkkkkkk.',
      '....k....',
      '.........',
    ],
  },
  {
    id: 'relogio',
    label: 'No seu tempo',
    rows: [
      '..kkkkk..',
      '.kwwwwwk.',
      'kwwwkwwwk',
      'kwwwkwwwk',
      'kwwwkyywk',
      'kwwwwwwwk',
      '.kwwwwwk.',
      '..kkkkk..',
      '.........',
    ],
  },
  {
    id: 'capelo',
    label: 'Capelo de formatura',
    rows: [
      '....k....',
      '..kkggk..',
      'kkgggggkk',
      '.kkgggkk.',
      '..kgggk.y',
      '..kgggk.y',
      '..kkkkk.y',
      '.........',
      '.........',
    ],
  },
  {
    id: 'escudo',
    label: 'Escudo LDB Federal',
    rows: [
      '.kkkkkkk.',
      'kgggggggk',
      'kggwggggk',
      'kgggwgggk',
      'kggggwggk',
      '.kgggggk.',
      '..kgggk..',
      '...kkk...',
      '....k....',
    ],
  },
  {
    id: 'diploma',
    label: 'Diploma oficial',
    rows: [
      '....y....',
      '.y..k..y.',
      '...kyk...',
      '..kyyyk..',
      'ykyyyyyky',
      '..kyyyk..',
      '...kyk...',
      '.y..k..y.',
      '....y....',
    ],
  },
] as const;

export type StoryCardCategory = 'passos' | 'historias' | 'seguranca';

export interface StoryCardItem {
  index: number;
  id: string;
  url: string;
  col: 0 | 1;
  row: 0 | 1;
  category: StoryCardCategory;
  categoryLabel: string;
  tag: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  /** When true, the card shows the current API price instead of `metricValue` (kept as the offline fallback). */
  metricValueFromPricing?: boolean;
  detailPoints: readonly string[];
  ctaLabel: string;
  ctaStage: 'medio' | 'fundamental';
}

export const STORY_CARDS: readonly StoryCardItem[] = [
  {
    index: 0,
    id: 'o-recomeco',
    url: SUPLETIVO_ASSETS.gridA,
    col: 0,
    row: 0,
    category: 'passos',
    categoryLabel: 'Passo a Passo',
    tag: 'CAPÍTULO 01',
    shortLabel: 'O recomeço',
    title: 'A decisão que muda tudo',
    subtitle: 'Sem filas, sem julgamento e com acolhimento humano',
    summary:
      'Quase todo adulto que parou os estudos carrega essa pendência em silêncio. Aqui a inscrição é simples, respeitosa e começa com orientação pedagógica de verdade.',
    metricLabel: 'Primeiro passo',
    metricValue: 'Acolhimento imediato',
    detailPoints: [
      'Você não precisa explicar nem justificar por que parou',
      'Atendimento humano do primeiro contato até o certificado',
      'Acesso organizado ao ambiente de preparação EJA',
    ],
    ctaLabel: 'Dar o primeiro passo',
    ctaStage: 'medio',
  },
  {
    index: 1,
    id: 'conquista-diploma',
    url: SUPLETIVO_ASSETS.gridA,
    col: 1,
    row: 0,
    category: 'passos',
    categoryLabel: 'Passo a Passo',
    tag: 'CERTIFICADO',
    shortLabel: 'Diploma oficial',
    title: 'Um ciclo fechado de verdade',
    subtitle: 'O alívio de transformar uma pausa em conquista',
    summary:
      'Para quem precisou trabalhar cedo, cuidar da família ou assumir responsabilidades antes da hora. Agora você encerra essa etapa com dignidade e respaldo em lei.',
    metricLabel: 'Validade',
    metricValue: 'Todo o Brasil',
    detailPoints: [
      'Aceito em faculdades públicas e privadas',
      'Válido para empresas, carteira assinada e promoções',
      'Válido para concursos públicos e cursos técnicos',
    ],
    ctaLabel: 'Quero meu diploma',
    ctaStage: 'medio',
  },
  {
    index: 2,
    id: 'acesso-faculdade',
    url: SUPLETIVO_ASSETS.gridA,
    col: 0,
    row: 1,
    category: 'historias',
    categoryLabel: 'Histórias Reais',
    tag: 'FACULDADE',
    shortLabel: 'Acesso à faculdade',
    title: 'O sonho da graduação volta à mesa',
    subtitle: 'Enem, ProUni, Fies e vestibulares abertos',
    summary:
      'Milhares de adultos adiam o ensino superior por causa de um único documento. Com o diploma oficial homologado, o próximo capítulo deixa de ser distante.',
    metricLabel: 'Destino comum',
    metricValue: 'Graduação & Tecnólogo',
    detailPoints: [
      'Aceito em universidades presenciais e EAD',
      'Certificado com histórico escolar completo',
      'Mesma força jurídica do ensino médio regular',
    ],
    ctaLabel: 'Quero ir para a faculdade',
    ctaStage: 'medio',
  },
  {
    index: 3,
    id: 'diario-oficial',
    url: SUPLETIVO_ASSETS.gridA,
    col: 1,
    row: 1,
    category: 'seguranca',
    categoryLabel: 'Segurança Legal',
    tag: 'HOMOLOGAÇÃO',
    shortLabel: 'Diário Oficial',
    title: 'Seu nome no Diário Oficial',
    subtitle: 'Conferência pública e autenticidade incontestável',
    summary:
      'Todo certificado emitido pela instituição parceira credenciada pelo CEE recebe registro público consultável — segurança real para apresentar em qualquer lugar.',
    metricLabel: 'Registro',
    metricValue: 'CEE + Diário Oficial',
    detailPoints: [
      'Instituição de ensino autorizada pelo Conselho Estadual de Educação',
      'Documentação auditável por RHs, faculdades e bancas',
      'Transparência total em cada etapa do processo',
    ],
    ctaLabel: 'Garantir certificado oficial',
    ctaStage: 'medio',
  },
  {
    index: 4,
    id: 'orgulho-familia',
    url: SUPLETIVO_ASSETS.gridB,
    col: 0,
    row: 0,
    category: 'historias',
    categoryLabel: 'Histórias Reais',
    tag: 'SUPERAÇÃO',
    shortLabel: 'Orgulho em família',
    title: 'O peso que sai das costas',
    subtitle: 'Camila R., 34 anos · Voltou após 12 anos parada',
    summary:
      '“Parei no 2º ano quando minha filha nasceu. Por anos eu travava quando perguntavam sobre escolaridade. Estudei no silêncio das noites em casa e hoje faço Pedagogia.”',
    metricLabel: 'Rotina de estudo',
    metricValue: '30 min por noite',
    detailPoints: [
      'Sem julgamento pelo tempo fora da escola',
      'Material direto ao ponto para adultos que trabalham',
      'Exemplo vivo de persistência para filhos e família',
    ],
    ctaLabel: 'Retomar minha história',
    ctaStage: 'medio',
  },
  {
    index: 5,
    id: 'estudo-no-ritmo',
    url: SUPLETIVO_ASSETS.gridB,
    col: 1,
    row: 0,
    category: 'passos',
    categoryLabel: 'Passo a Passo',
    tag: 'CAPÍTULO 02',
    shortLabel: 'No seu ritmo',
    title: 'Estudo que cabe na vida adulta',
    subtitle: 'No silêncio da noite, no intervalo ou no fim de semana',
    summary:
      'Esqueça horários rígidos e deslocamento noturno até a escola. Nossa plataforma de preparação a distância respeita sua rotina com apostilas objetivas e simulados práticos.',
    metricLabel: 'Preparação',
    metricValue: 'A distância · No seu ritmo',
    detailPoints: [
      'Conteúdo enxuto que funciona em qualquer tela com internet',
      'Simulados objetivos no formato da avaliação oficial',
      'Avance com segurança pelos temas que você já domina',
    ],
    ctaLabel: 'Quero estudar no meu tempo',
    ctaStage: 'medio',
  },
  {
    index: 6,
    id: 'prova-presencial',
    url: SUPLETIVO_ASSETS.gridB,
    col: 0,
    row: 1,
    category: 'passos',
    categoryLabel: 'Passo a Passo',
    tag: 'CAPÍTULO 03',
    shortLabel: 'Prova presencial',
    title: 'A prova presencial que legitima tudo',
    subtitle: 'Agendamento flexível no polo parceiro credenciado',
    summary:
      'Quando estiver pronto(a), você realiza a avaliação presencial oficial exigida pela legislação brasileira. É esse rigor que garante que seu diploma seja aceito sem ressalvas.',
    metricLabel: 'Exigência legal',
    metricValue: 'Avaliação presencial CEE',
    detailPoints: [
      'É a prova presencial que dá 100% de legitimidade ao certificado',
      'Você só agenda quando se sentir confiante nos simulados',
      'Acompanhamento completo até a entrega do certificado',
    ],
    ctaLabel: 'Entender a prova presencial',
    ctaStage: 'medio',
  },
  {
    index: 7,
    id: 'degrau-a-degrau',
    url: SUPLETIVO_ASSETS.gridB,
    col: 1,
    row: 1,
    category: 'passos',
    categoryLabel: 'Passo a Passo',
    tag: 'MÉTODO EJA',
    shortLabel: 'Método para adultos',
    title: 'Feito para quem já tem bagagem de vida',
    subtitle: 'Foco no essencial que cai na avaliação oficial',
    summary:
      'Você não precisa repetir três anos de aulas expositivas. A metodologia EJA reconhece sua experiência de adulto e organiza o conteúdo com clareza e respeito.',
    metricLabel: 'Modalidade',
    metricValue: 'Fundamental e Médio',
    detailPoints: [
      'Ensino Fundamental a partir de 15 anos completos',
      'Ensino Médio a partir de 18 anos completos',
      'Linguagem clara, respeitosa e aplicada',
    ],
    ctaLabel: 'Ver qual etapa posso fazer',
    ctaStage: 'fundamental',
  },
  {
    index: 8,
    id: 'amparo-ldb',
    url: SUPLETIVO_ASSETS.gridC,
    col: 0,
    row: 0,
    category: 'seguranca',
    categoryLabel: 'Segurança Legal',
    tag: 'LEI FEDERAL',
    shortLabel: 'Lei 9.394/96',
    title: 'Direito amparado pela Lei 9.394/96',
    subtitle: 'Educação de Jovens e Adultos prevista na LDB',
    summary:
      'A conclusão pela modalidade EJA é um direito previsto na Lei de Diretrizes e Bases da Educação Nacional (Art. 37 e 38) — caminho sério, regulamentado e sem atalhos.',
    metricLabel: 'Base legal',
    metricValue: 'LDB · Art. 37 e 38',
    detailPoints: [
      'Legislação federal vigente em todos os estados',
      'Certificado com a mesma força legal do ensino tradicional',
      'Sem promessas milagrosas ou atalhos fora da lei',
    ],
    ctaLabel: 'Matricular com segurança',
    ctaStage: 'medio',
  },
  {
    index: 9,
    id: 'promocao-carreira',
    url: SUPLETIVO_ASSETS.gridC,
    col: 1,
    row: 0,
    category: 'historias',
    categoryLabel: 'Histórias Reais',
    tag: 'CARREIRA',
    shortLabel: 'Carreira destravada',
    title: 'A promoção que só esperava um papel',
    subtitle: 'Rafael M., 29 anos · Promovido a supervisor logístico',
    summary:
      '“Eu já liderava o turno inteiro, mas o RH não podia formalizar meu cargo sem o Ensino Médio. Encarei os estudos à noite, fiz a prova presencial e assinei minha promoção.”',
    metricLabel: 'Impacto real',
    metricValue: 'Vaga & aumento destravados',
    detailPoints: [
      'Atende exigência imediata de RH e grandes empresas',
      'Permite ingresso em cursos técnicos (SENAI, ETEC, etc.)',
      'Valoriza toda a experiência profissional que você já construiu',
    ],
    ctaLabel: 'Destravar minha carreira',
    ctaStage: 'medio',
  },
  {
    index: 10,
    id: 'concursos-publicos',
    url: SUPLETIVO_ASSETS.gridC,
    col: 0,
    row: 1,
    category: 'historias',
    categoryLabel: 'Histórias Reais',
    tag: 'CONCURSOS',
    shortLabel: 'Concursos públicos',
    title: 'Pronto para editais e concursos públicos',
    subtitle: 'Esferas municipais, estaduais e federais',
    summary:
      'Concursos de nível médio abrem caminho para estabilidade real. Com seu certificado homologado e publicado oficialmente, você cumpre a escolaridade exigida na posse.',
    metricLabel: 'Reconhecimento',
    metricValue: 'Bancas oficiais do país',
    detailPoints: [
      'Documentação aceita na posse de cargos públicos',
      'Histórico e certificado emitidos conforme normas oficiais',
      'Prepare-se para o próximo passo com tranquilidade',
    ],
    ctaLabel: 'Garantir requisito para concurso',
    ctaStage: 'medio',
  },
  {
    index: 11,
    id: 'garantia-7-dias',
    url: SUPLETIVO_ASSETS.gridC,
    col: 1,
    row: 1,
    category: 'seguranca',
    categoryLabel: 'Segurança Legal',
    tag: 'GARANTIA CDC',
    shortLabel: 'Garantia 7 dias',
    title: '7 dias para conhecer sem pressão',
    subtitle: 'Art. 49 do Código de Defesa do Consumidor + LGPD',
    summary:
      'Entre na plataforma, explore o material com calma e tire todas as dúvidas. Se nos primeiros 7 dias decidir que ainda não é a hora, devolvemos 100% do valor.',
    metricLabel: 'Investimento único',
    metricValue: 'Cartão ou Pix',
    metricValueFromPricing: true,
    detailPoints: [
      'Sem mensalidades recorrentes ou taxas surpresa',
      'Direito de arrependimento garantido em lei (7 dias)',
      'Dados protegidos conforme a LGPD (Lei 13.709/18)',
    ],
    ctaLabel: 'Conhecer sem risco',
    ctaStage: 'medio',
  },
] as const;

export interface StudentOutcome {
  id: string;
  name: string;
  age: string;
  location: string;
  arcLabel: string;
  achievement: string;
  quote: string;
  stageLabel: string;
  photoUrl: string;
  col: 0 | 1;
  row: 0 | 1;
  cardIndex: number;
}

export const STUDENT_OUTCOMES: readonly StudentOutcome[] = [
  {
    id: 'rafael',
    name: 'Rafael Mendes',
    age: '29 anos',
    location: 'São Paulo · SP',
    arcLabel: '8 anos de pausa → Promoção formalizada',
    achievement: 'Promovido a supervisor logístico',
    quote:
      '“Eu já liderava a equipe há dois anos, mas o RH não podia assinar minha promoção sem o Ensino Médio. Estudei trinta minutos toda noite, fiz minha prova oficial e finalmente destravei minha carreira.”',
    stageLabel: 'Ensino Médio EJA',
    photoUrl: SUPLETIVO_ASSETS.gridC,
    col: 1,
    row: 0,
    cardIndex: 9,
  },
  {
    id: 'camila',
    name: 'Camila Rodrigues',
    age: '34 anos',
    location: 'Belo Horizonte · MG',
    arcLabel: '12 anos fora da escola → Ensino Superior',
    achievement: 'Ingressou na faculdade de Pedagogia',
    quote:
      '“Parei no segundo ano quando minha filha nasceu e carreguei essa vergonha em silêncio por mais de uma década. Voltei sem julgamento, fechei meu ciclo e hoje ela me vê estudando na faculdade.”',
    stageLabel: 'Ensino Médio EJA',
    photoUrl: SUPLETIVO_ASSETS.gridB,
    col: 0,
    row: 0,
    cardIndex: 4,
  },
  {
    id: 'patricia',
    name: 'Patrícia Alves',
    age: '31 anos',
    location: 'Curitiba · PR',
    arcLabel: '10 anos adiando → Cargo público',
    achievement: 'Certificado aceito em concurso municipal',
    quote:
      '“Tinha muito receio de promessas fáceis na internet. Quando entendi o amparo da LDB e vi que a avaliação final era presencial em polo credenciado, fiz com paz de espírito e tomei posse.”',
    stageLabel: 'Ensino Médio EJA',
    photoUrl: SUPLETIVO_ASSETS.gridA,
    col: 0,
    row: 0,
    cardIndex: 10,
  },
] as const;

export type AgeBracket = '18plus' | '15to17' | 'under15';

export interface EligibilityResult {
  bracket: AgeBracket;
  eligible: boolean;
  badge: string;
  headline: string;
  explanation: string;
  recommendedStage: 'medio' | 'fundamental' | null;
  ctaLabel: string | null;
  legalNote: string;
}

export function evaluateEligibility(bracket: AgeBracket): EligibilityResult {
  if (bracket === '18plus') {
    return {
      bracket,
      eligible: true,
      badge: 'Apto para Ensino Médio e Fundamental',
      headline: 'Sim — a lei já garante seu direito de concluir o Ensino Médio.',
      explanation:
        'Com 18 anos completos ou mais, você cumpre integralmente a exigência da Lei Federal nº 9.394/96 (LDB) para retomar e concluir o Ensino Médio pela modalidade EJA, com preparação a distância no seu ritmo e avaliação presencial oficial.',
      recommendedStage: 'medio',
      ctaLabel: 'Iniciar minha retomada no Ensino Médio',
      legalNote: 'Base legal: LDB Art. 38, §1º, inciso II — idade mínima de 18 anos para o Ensino Médio.',
    };
  }
  if (bracket === '15to17') {
    return {
      bracket,
      eligible: true,
      badge: 'Apto para Ensino Fundamental',
      headline: 'Você já pode concluir o Ensino Fundamental pela modalidade EJA.',
      explanation:
        'Entre 15 e 17 anos completos, a legislação brasileira já autoriza a conclusão do Ensino Fundamental na modalidade EJA com prova presencial oficial. Para o Ensino Médio, a lei exige aguardar completar 18 anos.',
      recommendedStage: 'fundamental',
      ctaLabel: 'Iniciar matrícula no Ensino Fundamental',
      legalNote: 'Base legal: LDB Art. 38, §1º, inciso I — idade mínima de 15 anos para o Ensino Fundamental.',
    };
  }
  return {
    bracket,
    eligible: false,
    badge: 'Ainda não atingiu a idade mínima legal',
    headline: 'Pela lei brasileira, o supletivo EJA começa aos 15 anos.',
    explanation:
      'Levamos sua história e a legislação a sério: pela Lei Federal nº 9.394/96 (LDB), nenhuma instituição pode certificar via EJA menores de 15 anos. Siga firme na escola regular e, se precisar no futuro, estaremos de portas abertas.',
    recommendedStage: null,
    ctaLabel: null,
    legalNote: 'Compromisso com transparência: seguimos rigorosamente a Lei nº 9.394/96.',
  };
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'validade',
    question: 'O certificado do Supletivo Brasil é reconhecido e válido em todo o Brasil?',
    answer:
      'Sim. Todo o processo segue a Lei Federal nº 9.394/96 (LDB) para Educação de Jovens e Adultos (EJA), com certificação emitida por instituição de ensino parceira autorizada pelo Conselho Estadual de Educação (CEE) e publicação/homologação oficial. É aceito em faculdades, empresas, cursos técnicos e concursos públicos em todo o território nacional.',
  },
  {
    id: 'prova',
    question: 'Por que a avaliação final precisa ser presencial?',
    answer:
      'Porque a legislação brasileira exige que a prova de certificação EJA seja presencial em polo credenciado. Longe de ser um obstáculo, essa etapa é a sua maior proteção — é ela que comprova a legitimidade do diploma. Desconfie de qualquer promessa de certificado sem avaliação oficial. Você estuda no seu ritmo com nosso material preparatório a distância e agenda a prova quando se sentir seguro(a).',
  },
  {
    id: 'preco',
    question: 'Existe alguma mensalidade além do valor da matrícula?',
    answer:
      'Não. O investimento é transparente e fechado: você escolhe entre o cartão de crédito parcelado ou o Pix à vista, com o valor à vista vigente exibido na seção de investimento (no cartão, o valor das parcelas aparece no checkout, antes de você confirmar), sem mensalidades recorrentes nem surpresas no meio do caminho. Inclui inscrição, acesso completo ao ambiente de estudos a distância, simulados preparatórios e orientação humana até a emissão do certificado.',
  },
  {
    id: 'tempo',
    question: 'Quanto tempo leva para concluir o Ensino Médio?',
    answer:
      'Cada história tem o seu ritmo. Como a preparação a distância é direta ao ponto e feita para adultos que trabalham, quem dedica de 30 a 45 minutos por dia avança com constância até se sentir pronto para a avaliação presencial oficial, sempre respeitando os prazos regimentais e legais da instituição credenciada.',
  },
  {
    id: 'faculdade-concurso',
    question: 'Posso usar o diploma para faculdade, Enem e concurso público?',
    answer:
      'Sim. O certificado de conclusão do Ensino Médio EJA tem exatamente a mesma validade jurídica do certificado obtido no ensino regular. Você pode se matricular em universidades presenciais ou EAD, prestar Enem, ProUni, Fies, cursos técnicos e tomar posse em concursos públicos.',
  },
  {
    id: 'garantia',
    question: 'E se eu começar e perceber que ainda não é o meu momento?',
    answer:
      'Você tem garantia legal incondicional de 7 dias corridos após a matrícula (Art. 49 do Código de Defesa do Consumidor). Se explorar o material e decidir não seguir agora, basta solicitar o cancelamento dentro do prazo para reembolso integral.',
  },
] as const;

export type EnrollmentFieldId = 'whatsapp' | 'cpf' | 'name' | 'email' | 'birthDate' | 'gender';

export type DeclaredGender = 'M' | 'F' | 'OTHER';

export interface EnrollmentFormInput {
  /** The name, birth date and gender are only filled when the CPF search failed; the API otherwise finds them. */
  name: string;
  /** DD/MM/AAAA as typed; `parseBirthDate` turns it into the ISO date the API takes. */
  birthDate: string;
  gender: DeclaredGender | '';
  whatsapp: string;
  cpf: string;
  email: string;
}

export interface EnrollmentFormValidation {
  valid: boolean;
  errors: Partial<Record<EnrollmentFieldId, string>>;
}

/** Longest national number: DDD + 9-digit mobile. */
const BRAZIL_PHONE_MAX_DIGITS = 11;

/**
 * Digits of a pasted/typed WhatsApp number without the country code. The DDI 55 is removed only when it is
 * certain to be one (12 or 13 digits starting with 55); a national number that merely starts with the DDD 55
 * is kept. Any other oversized input is returned as is so validation can reject it instead of truncating it.
 */
export function extractBrazilPhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    return digits.slice(2);
  }
  return digits;
}

export function formatBrazilPhone(raw: string): string {
  const national = extractBrazilPhoneDigits(raw);
  // Digits beyond the national length are shown after the mask, never dropped silently.
  const digits = national.slice(0, BRAZIL_PHONE_MAX_DIGITS);
  const overflow = national.slice(BRAZIL_PHONE_MAX_DIGITS);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}${overflow}`;
}

const CPF_DIGITS = 11;

/** Only the digits of a typed or pasted CPF, cut at the 11 a CPF has. */
export function extractCpfDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, CPF_DIGITS);
}

/** Applies the 000.000.000-00 mask to whatever digits exist so far. */
export function formatCpf(raw: string): string {
  const digits = extractCpfDigits(raw);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function cpfCheckDigit(digits: readonly number[]): number {
  // Weights run from length + 1 down to 2 over the digits before the one being computed.
  const sum = digits.reduce((total, digit, index) => total + digit * (digits.length + 1 - index), 0);
  const remainder = (sum * 10) % 11;
  return remainder === 10 ? 0 : remainder;
}

/** True when the value has 11 digits, is not a repeated digit and both check digits match. */
export function isValidCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== CPF_DIGITS || /^(\d)\1{10}$/.test(digits)) return false;
  const numbers = Array.from(digits, Number);
  return (
    cpfCheckDigit(numbers.slice(0, 9)) === numbers[9] &&
    cpfCheckDigit(numbers.slice(0, 10)) === numbers[10]
  );
}

const BIRTH_DATE_DIGITS = 8;

/** Applies the DD/MM/AAAA mask to whatever digits exist so far. */
export function formatBirthDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, BIRTH_DATE_DIGITS);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** The API refuses earlier dates. */
const EARLIEST_BIRTH_YEAR = 1900;

/**
 * ISO date (YYYY-MM-DD) of a complete DD/MM/AAAA value, or null when it is incomplete, not a real calendar
 * date, before 1900 or not before today. "Today" is the UTC day, the same one the API compares against, so a
 * date accepted here is not refused there for being in the future, as long as the device clock is right.
 */
export function parseBirthDate(raw: string, now: Date = new Date()): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw.trim());
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  if (year < EARLIEST_BIRTH_YEAR || month < 1 || month > 12 || day < 1) return null;
  // Day 0 of the next month is the last day of this one, which also settles leap years.
  if (day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  const iso = `${yyyy}-${mm}-${dd}`;
  return iso < now.toISOString().slice(0, 10) ? iso : null;
}

const NAME_MAX_LENGTH = 150;
/** One word of a name: letters, with single apostrophes or hyphens between letters (D'Ávila, Maria-Clara). */
const NAME_WORD = /^\p{L}+(?:['’-]\p{L}+)*$/u;

/** True for a full name of at least two words, in the shape the API accepts. */
export function isValidFullName(raw: string): boolean {
  const name = raw.trim().normalize('NFC');
  if (name.length > NAME_MAX_LENGTH) return false;
  const words = name.split(/ +/);
  return words.length >= 2 && words.every((word) => NAME_WORD.test(word));
}

/** Validates one field; returns the PT-BR message to show, or null when the value is acceptable. */
export function validateEnrollmentField(
  field: EnrollmentFieldId,
  input: Readonly<EnrollmentFormInput>
): string | null {
  switch (field) {
    case 'name':
      return isValidFullName(input.name)
        ? null
        : 'Informe seu nome completo, com nome e sobrenome. Use só letras, espaços, apóstrofo ou hífen.';
    case 'birthDate':
      return parseBirthDate(input.birthDate)
        ? null
        : 'Informe uma data de nascimento válida, a partir de 1900 e anterior a hoje, no formato dia/mês/ano (ex.: 25/03/1990).';
    case 'gender':
      return input.gender === '' ? 'Escolha uma das opções.' : null;
    case 'cpf': {
      if (extractCpfDigits(input.cpf).length < CPF_DIGITS) {
        return 'Informe seu CPF com os 11 números.';
      }
      return isValidCpf(input.cpf) ? null : 'Este CPF não parece válido. Confira os números e tente de novo.';
    }
    case 'whatsapp': {
      const digits = extractBrazilPhoneDigits(input.whatsapp);
      if (digits.length > BRAZIL_PHONE_MAX_DIGITS) {
        return 'O número tem dígitos a mais. Informe só o DDD e o número (ex: 11 99999-9999); o +55 é opcional.';
      }
      if (digits.length < 10) {
        return 'Informe um WhatsApp válido com DDD (ex: 11 99999-9999).';
      }
      return null;
    }
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
        ? null
        : 'Informe um e-mail válido para envio dos dados de acesso.';
  }
}

/**
 * Ordered cards of the pre-enrollment modal, one field per card. The name, birth date and gender are
 * deliberately not here: the API finds them from the CPF, so IDENTITY_FALLBACK_STEPS are added only when
 * that search failed.
 */
export interface EnrollmentStep {
  field: EnrollmentFieldId;
  /** Question shown as the card title. */
  title: string;
  /** Short helper text under the title. */
  hint: string;
  label: string;
  placeholder: string;
  /** 'choice' renders `options` as a radio group instead of a text input. */
  type: 'text' | 'tel' | 'email' | 'choice';
  inputMode: 'text' | 'tel' | 'email' | 'numeric';
  autoComplete: string;
  options?: readonly { value: DeclaredGender; label: string }[];
}

export const ENROLLMENT_STEPS: readonly EnrollmentStep[] = [
  {
    field: 'whatsapp',
    title: 'Qual é o seu WhatsApp?',
    hint: 'Com DDD. É por ele que um orientador fala com você; o +55 é opcional.',
    label: 'WhatsApp com DDD',
    placeholder: '(11) 99999-9999',
    type: 'tel',
    inputMode: 'tel',
    autoComplete: 'tel-national',
  },
  {
    field: 'cpf',
    title: 'Qual é o seu CPF?',
    hint: 'Digite só os números. Buscamos seu nome, data de nascimento e gênero pelo CPF, então você não precisa digitar.',
    label: 'CPF',
    placeholder: '000.000.000-00',
    type: 'text',
    inputMode: 'numeric',
    // The browser has no reason to offer saved values for a document number.
    autoComplete: 'off',
  },
  {
    field: 'email',
    title: 'Qual é o seu e-mail?',
    hint: 'Os dados de acesso e os próximos passos chegam por ele.',
    label: 'E-mail',
    placeholder: 'voce@exemplo.com',
    type: 'email',
    inputMode: 'email',
    autoComplete: 'email',
  },
] as const;

/**
 * Extra cards shown after the e-mail card, only when the CPF search failed. They ask for what that search
 * would have returned, and the hint of the first one says why they appear.
 */
export const IDENTITY_FALLBACK_STEPS: readonly EnrollmentStep[] = [
  {
    field: 'name',
    title: 'Como você se chama?',
    hint: 'Não conseguimos concluir seu cadastro agora. Para continuar, precisamos de mais três informações. Primeiro, seu nome completo, como está no documento.',
    label: 'Nome completo',
    placeholder: 'Seu nome completo',
    type: 'text',
    inputMode: 'text',
    autoComplete: 'name',
  },
  {
    field: 'birthDate',
    title: 'Qual é a sua data de nascimento?',
    hint: 'Segunda de três informações. Digite só os números: dia, mês e ano.',
    label: 'Data de nascimento',
    placeholder: 'DD/MM/AAAA',
    type: 'text',
    inputMode: 'numeric',
    autoComplete: 'bday',
  },
  {
    field: 'gender',
    title: 'Qual é o seu gênero?',
    hint: 'Última informação. Escolha a opção que você preferir.',
    label: 'Gênero',
    placeholder: '',
    type: 'choice',
    inputMode: 'text',
    autoComplete: 'off',
    options: [
      { value: 'M', label: 'Masculino' },
      { value: 'F', label: 'Feminino' },
      { value: 'OTHER', label: 'Outro ou prefiro não informar' },
    ],
  },
];

/** Validates every field of the given cards (used right before submitting). */
export function validateEnrollmentForm(
  input: Readonly<EnrollmentFormInput>,
  steps: readonly EnrollmentStep[] = ENROLLMENT_STEPS
): EnrollmentFormValidation {
  const errors: Partial<Record<EnrollmentFieldId, string>> = {};
  for (const step of steps) {
    const message = validateEnrollmentField(step.field, input);
    if (message) errors[step.field] = message;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

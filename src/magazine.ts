/**
 * PODRETRÔ — CONFIGURAÇÃO DA REVISTA
 *
 * Coloque as artes em public/magazine e configure cada página abaixo.
 * Todas as páginas podem ser ampliadas automaticamente ao clicar nelas.
 * Para transformar uma página em atividade, adicione `interaction`.
 */

export type Hotspot = {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  href?: string;
  message?: string;
};

export type QuizChoice = {
  id: string;
  label: string;
  /** Pontos atribuídos a cada resultado. Ex.: { lobos: 2, pirata: 1 } */
  points: Record<string, number>;
};

export type QuizInteraction = {
  type: "quiz";
  title: string;
  description?: string;
  questions: { id: string; prompt: string; choices: QuizChoice[] }[];
  outcomes: Record<string, { title: string; description: string }>;
};

export type QuizArtworkChoice = {
  id: "A" | "B" | "C" | "D" | "E" | "F";
  label: string;
};

export type QuizArtworkQuestion = {
  id: string;
  prompt: string;
  choices: QuizArtworkChoice[];
};

export type QuizArtworkOutcome = {
  title: string;
  image: string;
};

/** Quiz com hotspots invisíveis posicionados sobre as alternativas já impressas na arte. */
export type QuizArtworkInteraction = {
  type: "quiz-artwork";
  title: string;
  questions: QuizArtworkQuestion[];
  outcomes: Record<string, QuizArtworkOutcome>;
};

export type CrosswordEntry = {
  clue: string;
  /** O gabarito é opcional para permitir cadastrar primeiro a arte e as casas. */
  answer?: string;
  /** Quantidade de casas, usada quando o gabarito ainda não foi cadastrado. */
  length?: number;
  number?: number;
  row: number;
  col: number;
  direction: "across" | "down";
};

export type CrosswordInteraction = {
  type: "crossword";
  /** "artwork" posiciona campos transparentes sobre a grade já impressa na arte. */
  layout?: "standard" | "artwork";
  title: string;
  description?: string;
  rows: number;
  cols: number;
  entries: CrosswordEntry[];
};

export type PageInteraction = QuizInteraction | QuizArtworkInteraction | CrosswordInteraction;

export type MagazinePage = {
  id: string;
  src: string;
  alt: string;
  title?: string;
  hotspots?: Hotspot[];
  interaction?: PageInteraction;
};

export const magazineTitle = "Memórias Póstumas";
export const editionLabel = "Edição especial • Pod Lobers";

/**
 * EXEMPLOS DE CONFIGURAÇÃO (copie para a página desejada):
 *
 * Quiz:
 * interaction: {
 *   type: "quiz",
 *   title: "Qual álbum do Jão é você?",
 *   questions: [{ id: "q1", prompt: "Como seria seu rolê perfeito?", choices: [
 *     { id: "a", label: "Uma aventura improvisada", points: { lobos: 2 } },
 *     { id: "b", label: "Uma noite tranquila", points: { super: 2 } }
 *   ] }],
 *   outcomes: {
 *     lobos: { title: "Lobos", description: "Você gosta de intensidade e descobertas." },
 *     super: { title: "SUPER", description: "Você encontra beleza nos detalhes." }
 *   }
 * }
 *
 * Palavras cruzadas:
 * interaction: {
 *   type: "crossword", title: "Palavras cruzadas", rows: 8, cols: 8,
 *   entries: [
 *     { clue: "Uma pista", answer: "JÃO", row: 0, col: 0, direction: "across" },
 *     { clue: "Outra pista", answer: "LOBO", row: 0, col: 0, direction: "down" }
 *   ]
 * }
 *
 * As coordenadas começam em zero. Use respostas sem acentos na grade
 * (ex.: CORACAO), para facilitar a digitação e a conferência.
 */
export const pages: MagazinePage[] = [
  { id: "capa", src: "/magazine/capa.webp", alt: "Capa da edição PodRetrô", title: "Capa" },
  { id: "01", src: "/magazine/pagina-01.webp", alt: "Página 1 da revista", title: "Jão está de Volta!" },
  { id: "02", src: "/magazine/pagina-02.webp", alt: "Página 2 da revista", title: "O Quinto Álbum de Estúdio" },
  { id: "03", src: "/magazine/pagina-03.webp", alt: "Página 3 da revista", title: "Videoclipes da Era" },
   
  { id: "04", src: "/magazine/pagina-04.webp", alt: "Página 4 da revista", title: "Uma música, Um livro" },
  { id: "05", src: "/magazine/pagina-05.webp", alt: "Página 5 da revista", title: "Requisitado!" },
  { id: "06", src: "/magazine/pagina-06.webp", alt: "Página 6 da revista", title: "Apresentações" },
  { id: "07", src: "/magazine/pagina-07.webp", alt: "Página 7 da revista", title: "A Turnê" },
  { id: "08", src: "/magazine/pagina-08.webp", alt: "Página 8 da revista", title: "JãoBoxd" },
  { id: "09", src: "/magazine/pagina-09.webp", alt: "Página 9 da revista", title: "Jão na Cena Política" },
  { id: "10", src: "/magazine/pagina-10.webp", alt: "Página 10 da revista", title: "Homem do Ano" },
  { id: "11", src: "/magazine/pagina-11.webp", alt: "Página 11 da revista", title: "Pejão!" },
  {
    id: "quiz-album-jao",
    src: "/magazine/quiz-album-jao.webp",
    alt: "Quiz ilustrado: qual álbum do Jão combina com você?",
    title: "Qual álbum do Jão você é?",
    interaction: {
      type: "quiz-artwork",
      title: "Qual álbum do Jão você é?",
      questions: [
        {
          id: "q1",
          prompt: "Quando te chamam pra sair, você:",
          choices: [
            { id: "A", label: "Bebe até cair" },
            { id: "B", label: "Cuida dos bêbados" },
            { id: "C", label: "Beija todo mundo (inclusive seus amigos)" },
            { id: "D", label: "Fica de casal" },
            { id: "E", label: "Manda mensagem pro seu/sua ex" },
            { id: "F", label: "Não bebe" }
          ]
        },
        {
          id: "q2",
          prompt: "Qual é o lugar perfeito pra um date?",
          choices: [
            { id: "A", label: "No meio dos carros da rua" },
            { id: "B", label: "O alto de um prédio" },
            { id: "C", label: "Uma praia" },
            { id: "D", label: "O meio de uma sala" },
            { id: "E", label: "Um bloco de carnaval" },
            { id: "F", label: "Um cinema" }
          ]
        },
        {
          id: "q3",
          prompt: "O Jão anunciou show na sua cidade! O que você faz primeiro?",
          choices: [
            { id: "A", label: "Vejo o preço da bebida no local" },
            { id: "B", label: "Aviso pros meus amigos" },
            { id: "C", label: "Vou atrás de um after" },
            { id: "D", label: "Compro roupas pra combinar com o show" },
            { id: "E", label: "Surto no twitter" },
            { id: "F", label: "Me preparo pra acampar e pegar grade" }
          ]
        },
        {
          id: "q4",
          prompt: "Qual é seu gênero de filme favorito?",
          choices: [
            { id: "A", label: "Drama" },
            { id: "B", label: "Suspense" },
            { id: "C", label: "Comédia" },
            { id: "D", label: "Romance" },
            { id: "E", label: "Terror" },
            { id: "F", label: "Ficção" }
          ]
        },
        {
          id: "q5",
          prompt: "Por fim, qual álbum você acha que é?",
          choices: [
            { id: "A", label: "Lobos" },
            { id: "B", label: "Anti-Herói" },
            { id: "C", label: "Pirata" },
            { id: "D", label: "Super" },
            { id: "E", label: "Supernova" },
            { id: "F", label: "Memórias Póstumas" }
          ]
        }
      ],
      outcomes: {
        A: { title: "Lobos", image: "/quiz-results/lobos.webp" },
        B: { title: "Anti-Herói", image: "/quiz-results/anti.webp" },
        C: { title: "Pirata", image: "/quiz-results/pirata.webp" },
        D: { title: "Super", image: "/quiz-results/super.webp" },
        E: { title: "Supernova", image: "/quiz-results/supernova.webp" },
        F: { title: "Memórias Póstumas", image: "/quiz-results/memorias.webp" }
      }
    }
  },
  { id: "12", src: "/magazine/pagina-12.webp", alt: "Página 12 da revista", title: "O Documentário" },
  { id: "13", src: "/magazine/pagina-13.webp", alt: "Página 13 da revista", title: "Tchau, 2026" },
  {
    id: "palavras-cruzadas",
    src: "/magazine/palavras-cruzadas-postumo.webp",
    alt: "Página de palavras cruzadas Póstumo, com fundo creme, flores e grade verde",
    title: "Palavras cruzadas Póstumo",
    interaction: {
      type: "crossword",
      layout: "artwork",
      title: "Palavras cruzadas Póstumo",
      description: "Preencha as casas diretamente na arte. Selecione LINHAS ou COLUNAS para avançar letra por letra.",
      rows: 19,
      cols: 20,
      entries: [
        { number: 1, clue: "Música que menciona orquídeas (13 letras)", answer: "JABUTICABEIRA", row: 0, col: 0, direction: "down", length: 13 },
        { number: 2, clue: "A primeira-dama dos gatos Romania (8 letras)", answer: "CHICORIA", row: 0, col: 9, direction: "down", length: 8 },
        { number: 3, clue: "“______, o mundo ainda gira” (7 letras)", answer: "CURIOSO", row: 0, col: 18, direction: "down", length: 7 },
        { number: 4, clue: "Música com a maior duração do álbum (10 letras)", answer: "LITERATURA", row: 2, col: 4, direction: "down", length: 10 },
        { number: 5, clue: "Nome do site do Jão logo antes do álbum novo ser anunciado (13 letras)", answer: "EUSEMPREVOLTO", row: 3, col: 12, direction: "down", length: 13 },
        { number: 6, clue: "Memórias ______, o quinto álbum de estúdio de Jão (8 letras)", answer: "POSTUMAS", row: 4, col: 8, direction: "across", length: 8 },
        { number: 7, clue: "______ Teixeira, a Morte (6 letras)", answer: "ISABEL", row: 5, col: 0, direction: "across", length: 6 },
        { number: 8, clue: "Música com trecho sobre tarô (13 letras)", answer: "COINCIDENCIAS", row: 6, col: 7, direction: "down", length: 13 },
        { number: 9, clue: "10 de ______, data de lançamento do single novo (8 letras)", answer: "DEZEMBRO", row: 6, col: 11, direction: "across", length: 8 },
        { number: 10, clue: "Música de abertura do show (6 letras)", answer: "AURORA", row: 7, col: 4, direction: "across", length: 6 },
        { number: 11, clue: "___ Sounds, a empresa de gestão do Jão (3 letras)", answer: "UFO", row: 7, col: 19, direction: "down", length: 3 },
        { number: 12, clue: "Música que quase não entrou no álbum (10 letras)", answer: "OARQUITETO", row: 9, col: 10, direction: "across", length: 10 },
        { number: 13, clue: "A primeira convidada de “Meninos e Meninas” da turnê (5 letras)", answer: "ERIKA", row: 9, col: 17, direction: "down", length: 5 },
        { number: 14, clue: "Música dos edits postados por Pedro e Jão depois da aparição no Altas Horas (7 letras)", answer: "PORVOCE", row: 10, col: 2, direction: "across", length: 7 },
        { number: 15, clue: "______ Particular, cantada ao vivo no show de Brasília (6 letras)", answer: "LINGUA", row: 13, col: 12, direction: "across", length: 6 },
        { number: 16, clue: "O local da audição do álbum (10 letras)", answer: "ANHANGABAU", row: 17, col: 4, direction: "across", length: 10 }
      ]
    }
  },
  
 
  { id: "contracapa", src: "/magazine/contracapa.webp", alt: "Contracapa da edição PodRetrô", title: "Contracapa" }
];

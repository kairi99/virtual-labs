// Every user-facing text of the hub, as `{ en, es }` objects. Lab and experiment texts live in labs.ts.
import type { Text } from './labs.ts'

export const S = {
  siteName: { en: 'Virtual Physics Lab', es: 'Laboratorio Virtual de Física' },
  skip: { en: 'Skip to main content', es: 'Saltar al contenido principal' },
  chooserTitle: { en: 'Choose a laboratory', es: 'Elige un laboratorio' },
  chooserSub: {
    en: 'Interactive physics simulations that run in your browser, on a computer or a phone. Pick a laboratory, then an experiment.',
    es: 'Simulaciones interactivas de física que funcionan en el navegador, en computador o celular. Elige un laboratorio y luego un experimento.',
  },
  labsRegion: { en: 'Laboratories', es: 'Laboratorios' },
  experimentsRegion: { en: 'Experiments', es: 'Experimentos' },
  experimentCount: {
    one: { en: '{n} experiment', es: '{n} experimento' },
    many: { en: '{n} experiments', es: '{n} experimentos' },
  },
  enterLab: { en: 'Enter laboratory', es: 'Entrar al laboratorio' },
  open: { en: 'Open', es: 'Abrir' },
  soon: { en: 'Coming soon', es: 'Próximamente' },
  guide: { en: 'Practice {n}', es: 'Práctica {n}' },
  guidePdf: { en: 'Guide (PDF, in Spanish)', es: 'Guía (PDF)' },
  guidesTitle: { en: 'Lab guides', es: 'Guías de laboratorio' },
  guidesSub: {
    en: 'Printable guides for each experiment, as PDF. The guides are in Spanish.',
    es: 'Guías para imprimir de cada experimento, en PDF.',
  },
  back: { en: 'All laboratories', es: 'Todos los laboratorios' },
  backAria: { en: 'Back to all laboratories', es: 'Volver a todos los laboratorios' },
  labSub: { en: 'Choose an experiment.', es: 'Elige un experimento.' },
  language: { en: 'Language', es: 'Idioma' },
  theme: { en: 'Theme', es: 'Tema' },
  themes: {
    auto: { en: 'Automatic', es: 'Automático' },
    light: { en: 'Light', es: 'Claro' },
    dark: { en: 'Dark', es: 'Oscuro' },
  },
  noscript: { en: 'This site needs JavaScript to list the experiments. Direct links:', es: 'Este sitio necesita JavaScript para listar los experimentos. Enlaces directos:' },
  credits: { en: 'Free educational simulations for physics laboratory courses.', es: 'Simulaciones educativas gratuitas para cursos de laboratorio de física.' },
  report: { en: 'Report a problem', es: 'Informar de un problema' },
  downloadTitle: { en: 'Download for Windows / Linux', es: 'Descargar para Windows / Linux' },
  downloadSub: {
    en: 'The same laboratories as a program that works without internet.',
    es: 'Los mismos laboratorios como un programa que funciona sin internet.',
  },
  downloadWindows: {
    en: 'Windows: download the file, open it and the program installs and starts. Windows may show a “SmartScreen” warning because the program isn’t signed: choose “More info”, then “Run anyway”.',
    es: 'Windows: descarga el archivo y ábrelo; el programa se instala y se abre. Windows puede mostrar una advertencia de “SmartScreen” porque el programa no está firmado: elige “Más información” y luego “Ejecutar de todas formas”.',
  },
  downloadLinux: {
    en: 'Linux: open the .deb with your software installer and click Install. Or use the AppImage without installing: in the file’s properties allow it to run as a program, then open it.',
    es: 'Linux: abre el .deb con el instalador de programas y pulsa Instalar. O usa el AppImage sin instalar: en las propiedades del archivo permite ejecutarlo como programa y ábrelo.',
  },
  inside: { en: 'Experiments inside', es: 'Experimentos incluidos' },
} satisfies Record<string, Text | Record<string, Text>>

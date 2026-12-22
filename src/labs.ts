// The single place to add laboratories and experiments. Pure data: the pages, the build inputs and the assembly
// script are all derived from it. Erasable TypeScript only (Node loads this file directly in scripts/assemble.mjs).

export type Lang = 'en' | 'es'
export interface Text { en: string; es: string }

export type ThumbKind = 'incline' | 'arc' | 'pulley' | 'block' | 'spring' | 'cart-pendulum' | 'crystal' | 'attenuation' | 'fluorescence' | 'photocell' | 'interferometer' | 'pfund' | 'malus' | 'fresnel'

/** Where an experiment's site comes from and how it is built and mounted. */
export interface Source {
  /** Folder name of the checkout, a sibling of this repo by default (also github.com/kairi99/<repo>). */
  repo: string
  /**
   * Build step, or null when the source is already static (parametricResonance).
   * `cwd` is relative to the repo; `out` is the folder with the built site, relative to the repo.
   */
  build: { cwd: string; command: string; out: string } | null
  /** Folder with the site when `build` is null (relative to the repo). */
  folder?: string
  /**
   * 'experiment': the site is copied to /<lab>/<experiment>/.
   * 'lab': the site holds several experiments (one folder per slug) and is copied to /<lab>/.
   */
  mount: 'experiment' | 'lab'
  /** Top-level files or folders of the source that are not copied. */
  exclude?: string[]
  /** When set, only these top-level files or folders are copied (lets one build feed two labs; the build runs once). */
  include?: string[]
}

export interface Experiment {
  id: string
  slug: string
  /** Query that opens this experiment in an app shared by several (they share `slug` and `source`), e.g. 'exp=xrf'. */
  query?: string
  title: Text
  summary: Text
  /** Short subject shown above the title on the card. */
  topic: Text
  /** Number of the lab guide ("Práctica n"), when the experiment follows one. */
  guide?: number
  /** File name of the printed lab guide (PDF, in Spanish) in public/guides/. */
  guideFile?: string
  thumb: ThumbKind
  status: 'ready' | 'soon'
  /** Required when ready. */
  source?: Source
}

export interface Lab {
  id: string
  slug: string
  title: Text
  summary: Text
  experiments: Experiment[]
}

// One app for the three X-ray experiments: built and copied once, `?exp=` picks the experiment.
const xray: Source = { repo: 'AtomicSimulation', build: { cwd: 'web', command: 'npm run build', out: 'web/dist' }, mount: 'experiment' }

const mecanica: Source = {
  repo: 'mecanica-labs',
  build: { cwd: '.', command: 'npm run build', out: 'dist' },
  mount: 'lab',
  // the hub's own lab page lives at /mechanics/; the gravitational-wave detector (and its data) is served under /gravitation/
  exclude: ['index.html', 'gravitational-waves', 'gw', 'pfund', 'malus', 'fresnel'],
}

// The same mecanica-labs build, but only the detector, its runtime data and the shared assets, mounted at /gravitation/.
const gravitationSource: Source = {
  ...mecanica,
  exclude: undefined,
  include: ['gravitational-waves', 'gw', 'assets', 'favicon.svg'],
}

// The same build again, only the three optics experiments (pfund, malus, fresnel) and the shared assets, mounted at /optics/.
const opticsSource: Source = {
  ...mecanica,
  exclude: undefined,
  include: ['pfund', 'malus', 'fresnel', 'assets', 'favicon.svg'],
}

export const labs: Lab[] = [
  {
    id: 'mechanics',
    slug: 'mechanics',
    title: { en: 'Principles of Newtonian Mechanics', es: 'Principios de Mecánica Newtoniana' },
    summary: {
      en: 'Motion, forces, friction and oscillations: assemble the setup, take your own measurements and analyse the data.',
      es: 'Movimiento, fuerzas, rozamiento y oscilaciones: arma el montaje, toma tus propias medidas y analiza los datos.',
    },
    experiments: [
      {
        id: 'mruv', slug: 'mruv', guide: 1, thumb: 'incline', status: 'ready', guideFile: 'guia-mruv.pdf', source: mecanica,
        topic: { en: 'Kinematics', es: 'Cinemática' },
        title: { en: 'Uniformly accelerated rectilinear motion', es: 'Movimiento rectilíneo uniformemente variado' },
        summary: {
          en: 'A DigiCart rolls down an inclined rail: assemble the setup, time it, measure and analyse the acceleration.',
          es: 'Un DigiCart rueda por una riel inclinada: arma el montaje, cronometra, mide y analiza la aceleración.',
        },
      },
      {
        id: 'parabolic', slug: 'parabolico', guide: 2, thumb: 'arc', status: 'ready', guideFile: 'guia-movimiento-parabolico.pdf', source: mecanica,
        topic: { en: 'Kinematics in 2D', es: 'Cinemática en 2D' },
        title: { en: 'Projectile motion', es: 'Movimiento parabólico' },
        summary: {
          en: 'Horizontal launch of a marble and a ping-pong ball from the edge of the table.',
          es: 'Lanzamiento horizontal de una canica y de una pelota de ping-pong desde el borde de la mesa.',
        },
      },
      {
        id: 'newton2', slug: 'segunda-ley', guide: 3, thumb: 'pulley', status: 'ready', guideFile: 'guia-fuerza-aceleracion.pdf', source: mecanica,
        topic: { en: 'Dynamics', es: 'Dinámica' },
        title: { en: 'Force and acceleration', es: 'Relación fuerza–aceleración' },
        summary: {
          en: 'A DigiCart on a levelled rail is pulled by a hanging canister: measure force and acceleration and test Newton’s second law.',
          es: 'Un DigiCart en una riel nivelada es jalado por un contenedor colgante: mide la fuerza y la aceleración y comprueba la segunda ley de Newton.',
        },
      },
      {
        id: 'friction', slug: 'rozamiento', guide: 4, thumb: 'block', status: 'ready', guideFile: 'guia-rozamiento.pdf', source: mecanica,
        topic: { en: 'Friction', es: 'Rozamiento' },
        title: { en: 'Friction force', es: 'Fuerza de rozamiento' },
        summary: {
          en: 'Static and kinetic friction: a block on paper pulled with spring scales and bars sliding down a raised rail.',
          es: 'Rozamiento estático y cinético: un taco sobre papel jalado con dinamómetros y barras que deslizan por un riel inclinado.',
        },
      },
      {
        id: 'parametric-resonance', slug: 'parametric-resonance', thumb: 'spring', status: 'ready', guideFile: 'guia-resonancia-parametrica.pdf',
        topic: { en: 'Oscillations', es: 'Oscilaciones' },
        title: { en: 'Parametric resonance: the elastic pendulum', es: 'Resonancia paramétrica: el péndulo elástico' },
        summary: {
          en: 'A smartphone hangs from a spring: watch energy flow between stretching and swinging at the 2:1 resonance.',
          es: 'Un teléfono cuelga de un resorte: observa cómo la energía pasa del estiramiento al balanceo en la resonancia 2:1.',
        },
        source: {
          repo: 'parametricResonance', build: null, folder: 'simulator', mount: 'experiment',
          exclude: ['tests', 'dev', 'tools', 'README.md'],
        },
      },
      {
        id: 'pendulum-incline', slug: 'pendulum-incline', thumb: 'cart-pendulum', status: 'ready', guideFile: 'guia-pendulo-carrito.pdf', source: mecanica,
        topic: { en: 'Non-inertial frames', es: 'Sistemas no inerciales' },
        title: { en: 'Physical pendulum on an accelerating cart', es: 'Péndulo físico sobre un carrito acelerado' },
        summary: {
          en: 'A pendulum on a cart rolling down an incline, seen from the lab frame and from the cart.',
          es: 'Un péndulo sobre un carrito que baja por un plano inclinado, visto desde el laboratorio y desde el carrito.',
        },
      },
    ],
  },
  {
    id: 'atomic',
    slug: 'atomic',
    title: { en: 'Atomic Physics', es: 'Física Atómica' },
    summary: {
      en: 'Light and matter at the atomic scale: X-rays in crystals and the photoelectric effect.',
      es: 'Luz y materia a escala atómica: rayos X en cristales y efecto fotoeléctrico.',
    },
    experiments: [
      {
        id: 'bragg', slug: 'x-ray', query: 'exp=bragg', thumb: 'crystal', status: 'ready', guideFile: 'guia-bragg.pdf', source: xray,
        topic: { en: 'X-rays', es: 'Rayos X' },
        title: { en: 'Bragg reflection', es: 'Reflexión de Bragg' },
        summary: {
          en: 'Turn an NaCl crystal in the beam of an X-ray apparatus and find the lines of molybdenum and their wavelengths.',
          es: 'Gira un cristal de NaCl en el haz de un equipo de rayos X y halla las líneas del molibdeno y sus longitudes de onda.',
        },
      },
      {
        id: 'attenuation', slug: 'x-ray', query: 'exp=attenuation', thumb: 'attenuation', status: 'ready', guideFile: 'guia-atenuacion.pdf', source: xray,
        topic: { en: 'X-rays', es: 'Rayos X' },
        title: { en: 'X-ray attenuation', es: 'Atenuación de rayos X' },
        summary: {
          en: 'Put absorbers in the X-ray beam and measure how the count rate falls with thickness and material.',
          es: 'Coloca absorbentes en el haz de rayos X y mide cómo baja la tasa de conteo con el espesor y el material.',
        },
      },
      {
        id: 'xrf', slug: 'x-ray', query: 'exp=xrf', thumb: 'fluorescence', status: 'ready', guideFile: 'guia-fluorescencia.pdf', source: xray,
        topic: { en: 'X-rays', es: 'Rayos X' },
        title: { en: 'X-ray fluorescence of brass', es: 'Fluorescencia de rayos X del latón' },
        summary: {
          en: 'Irradiate a brass sample, record the fluorescence spectrum and find out what the alloy is made of.',
          es: 'Irradia una muestra de latón, registra el espectro de fluorescencia y averigua de qué está hecha la aleación.',
        },
      },
      {
        id: 'photoelectric', slug: 'photoelectric', thumb: 'photocell', status: 'ready', guideFile: 'guia-fotoelectrico.pdf',
        topic: { en: 'Quantum physics', es: 'Física cuántica' },
        title: { en: 'Photoelectric effect: Planck’s constant', es: 'Efecto fotoeléctrico: constante de Planck' },
        summary: {
          en: 'A mercury lamp, a prism and a photocell: find the limit voltage for each line and determine h.',
          es: 'Una lámpara de mercurio, un prisma y una fotocelda: halla el voltaje límite de cada línea y determina h.',
        },
        source: { repo: 'photoelectric-sim', build: { cwd: '.', command: 'npm run build', out: 'dist' }, mount: 'experiment' },
      },
    ],
  },
  {
    id: 'gravitation',
    slug: 'gravitation',
    title: { en: 'Gravitation and Relativity', es: 'Gravitación y Relatividad' },
    summary: {
      en: 'Gravity beyond Newton: detect gravitational waves with a laser interferometer.',
      es: 'La gravedad más allá de Newton: detecta ondas gravitacionales con un interferómetro láser.',
    },
    experiments: [
      {
        id: 'gw', slug: 'gravitational-waves', thumb: 'interferometer', status: 'ready', guideFile: 'guia-ondas-gravitacionales.pdf', source: gravitationSource,
        topic: { en: 'Gravitational waves', es: 'Ondas gravitacionales' },
        title: { en: 'Gravitational-wave detector', es: 'Detector de ondas gravitacionales' },
        summary: {
          en: 'Operate a laser interferometer, study its noise and find a black-hole merger in real detector data.',
          es: 'Opera un interferómetro láser, estudia su ruido y encuentra la fusión de dos agujeros negros en datos reales de un detector.',
        },
      },
    ],
  },
  {
    id: 'optics',
    slug: 'optics',
    title: { en: 'Optics', es: 'Óptica' },
    summary: {
      en: 'Refraction and polarization of light: assemble the setup, take your own measurements and analyse the data.',
      es: 'Refracción y polarización de la luz: arma el montaje, toma tus propias medidas y analiza los datos.',
    },
    experiments: [
      {
        id: 'pfund', slug: 'pfund', guide: 3, thumb: 'pfund', status: 'ready', guideFile: 'guia-pfund.pdf', source: opticsSource,
        topic: { en: 'Refraction', es: 'Refracción' },
        title: { en: 'Refractive index: Pfund’s method', es: 'Índice de refracción: método de Pfund' },
        summary: {
          en: 'A laser on a glass plate draws a circle: measure its diameter and the thickness of the plate.',
          es: 'Un láser sobre una placa de vidrio dibuja un círculo: mide su diámetro y el espesor de la placa.',
        },
      },
      {
        id: 'malus', slug: 'malus', guide: 6, thumb: 'malus', status: 'ready', guideFile: 'guia-malus.pdf', source: opticsSource,
        topic: { en: 'Polarization', es: 'Polarización' },
        title: { en: 'Polarization: Malus’s law', es: 'Polarización: ley de Malus' },
        summary: {
          en: 'Turn a polarizing filter in front of a laser and measure the current of a photocell.',
          es: 'Gira un filtro polarizador delante de un láser y mide la corriente de una fotocelda.',
        },
      },
      {
        id: 'fresnel', slug: 'fresnel', guide: 8, thumb: 'fresnel', status: 'ready', guideFile: 'guia-fresnel.pdf', source: opticsSource,
        topic: { en: 'Reflection and polarization', es: 'Reflexión y polarización' },
        title: { en: 'Fresnel equations and Brewster’s angle', es: 'Ecuaciones de Fresnel y ángulo de Brewster' },
        summary: {
          en: 'Reflect polarized light off a prism and measure how much is reflected at each angle of incidence.',
          es: 'Refleja luz polarizada en un prisma y mide cuánta se refleja según el ángulo de incidencia.',
        },
      },
    ],
  },
]

/** Experiments that are open now (the "soon" ones are not counted on the lab card). */
export const readyCount = (lab: Pick<Lab, 'experiments'>): number => lab.experiments.filter((x) => x.status === 'ready').length

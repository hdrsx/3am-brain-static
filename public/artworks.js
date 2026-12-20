export const PALETTES = [
  {
    id: 'neon',
    name: { es: 'Ansiedad Neón', en: 'Neon Anxiety' },
    colors: [
      '#FF2A85', '#FF6B00', '#FFE600', '#00F5A0', '#00D9F5',
      '#7B61FF', '#D946EF', '#FF3B30', '#A3E635', '#38BDF8',
      '#F472B6', '#18181B'
    ]
  },
  {
    id: 'pastel',
    name: { es: '3 AM Pastel', en: '3 AM Pastel' },
    colors: [
      '#F9A8D4', '#FDBA74', '#FDE68A', '#A7F3D0', '#93C5FD',
      '#C4B5FD', '#E9D5FF', '#FDA4AF', '#99F6E4', '#CBD5E1',
      '#F5D0FE', '#475569'
    ]
  },
  {
    id: 'acid',
    name: { es: 'Viaje Ácido', en: 'Acid Trip' },
    colors: [
      '#E11D48', '#F97316', '#EAB308', '#84CC16', '#06B6D4',
      '#6366F1', '#9333EA', '#EC4899', '#14B8A6', '#F59E0B',
      '#4F46E5', '#1E1B4B'
    ]
  },
  {
    id: 'liminal',
    name: { es: 'Liminal VHS', en: 'Liminal VHS' },
    colors: [
      '#7DD3C8', '#3B8E8C', '#1D4E56', '#E6DFC5', '#C9B98A',
      '#9E8B66', '#B5C4C9', '#6C7A82', '#3D484E', '#D97757',
      '#8C3B3B', '#1C1F22'
    ]
  },
  {
    id: 'blood',
    name: { es: 'Tinta & Óxido', en: 'Ink & Rust' },
    colors: [
      '#B91C1C', '#7F1D1D', '#EF4444', '#D97706', '#78350F',
      '#E7E5E4', '#A8A29E', '#57534E', '#292524', '#4C1D95',
      '#BE123C', '#09090B'
    ]
  }
];

export const ARTWORKS = [
  {
    id: 'world4-pareidolia',
    worldNum: 4,
    worldTag: { es: 'Mundo 4 · Personajes Ocultos', en: 'World 4 · Hidden Figures' },
    title: { es: 'El Tapiz Te Está Mirando', en: 'The Wallpaper Is Watching' },
    subtitle: {
      es: 'Parece un patrón botánico… hasta que encuentras los 5 entes escondidos.',
      en: 'Looks like vintage wallpaper… until you spot the 5 hidden entities.'
    },
    chaosLevel: 5,
    src: 'art/world4-pareidolia-wallpaper.png',
    defaultPalette: 'blood',
    xrayHint: {
      es: 'Pasa la linterna sobre el tapiz: hay 5 figuras ocultas mirándote.',
      en: 'Sweep the flashlight over the wallpaper: 5 hidden figures are watching.'
    },
    secrets: [
      {
        id: 'face-tl',
        x: 0.28, y: 0.27, rx: 0.13, ry: 0.14,
        label: { es: 'El Vecino del Tapiz', en: 'The Wallpaper Neighbor' },
        note: {
          es: 'No eran hojas. Lleva despierto desde las 2:40 AM mirando tu techo.',
          en: 'Those were not leaves. It has been staring at your ceiling since 2:40 AM.'
        }
      },
      {
        id: 'eyes-tr',
        x: 0.72, y: 0.10, rx: 0.10, ry: 0.055,
        label: { es: 'Vigilancia en la Esquina', en: 'Corner Surveillance' },
        note: {
          es: 'Si creías que estabas pintando solo en el cuarto, revisa arriba a la derecha.',
          en: 'Thought you were coloring alone? Check the upper right corner.'
        }
      },
      {
        id: 'hand-tr',
        x: 0.61, y: 0.27, rx: 0.09, ry: 0.09,
        label: { es: 'La Rama con Uñas', en: 'Branch With Fingers' },
        note: {
          es: 'Las plantas de interior normalmente no tienen cinco dedos.',
          en: 'Houseplants are not supposed to have five fingers.'
        }
      },
      {
        id: 'hand-bl',
        x: 0.20, y: 0.76, rx: 0.10, ry: 0.11,
        label: { es: 'Alguien Saliendo del Tallo', en: 'Reaching From the Stem' },
        note: {
          es: 'Tranquilo, solo quiere pedirte prestado el plumón neón.',
          en: 'Relax, it just wants to borrow your neon marker.'
        }
      },
      {
        id: 'face-br',
        x: 0.72, y: 0.73, rx: 0.13, ry: 0.14,
        label: { es: 'Tu Doble de las 3 AM', en: 'Your 3 AM Double' },
        note: {
          es: 'Sonríele. O mejor no… porque sonríe de vuelta.',
          en: 'Smile at it. Actually don’t — it smiles back.'
        }
      }
    ]
  },
  {
    id: 'world3-liminal',
    worldNum: 3,
    worldTag: { es: 'Mundo 3 · Miedo sin Personajes', en: 'World 3 · Characterless Horror' },
    title: { es: 'Alberca Infinita #04', en: 'Endless Poolroom #04' },
    subtitle: {
      es: 'Cero monstruos, cero personas. Solo silencio, eco y puertas entreabiertas.',
      en: 'Zero monsters, zero people. Just echo, tiles, and doors left ajar.'
    },
    chaosLevel: 4,
    src: 'art/world3-liminal-poolroom.png',
    defaultPalette: 'liminal',
    xrayHint: {
      es: 'Explora las 3 anomalías liminales en la arquitectura vacía.',
      en: 'Scan the 3 liminal anomalies hiding in the empty architecture.'
    },
    secrets: [
      {
        id: 'phone',
        x: 0.13, y: 0.45, rx: 0.06, ry: 0.12,
        label: { es: 'Línea Abierta', en: 'Open Line' },
        note: {
          es: 'El teléfono dejó de sonar hace horas, pero alguien sigue respirando del otro lado.',
          en: 'It stopped ringing hours ago, yet someone is still breathing on the line.'
        }
      },
      {
        id: 'door',
        x: 0.56, y: 0.47, rx: 0.08, ry: 0.15,
        label: { es: 'La Puerta Entreabierta', en: 'The Door Ajar' },
        note: {
          es: 'Jurabas que esa puerta estaba cerrada hace tres segundos.',
          en: 'You could have sworn that door was closed three seconds ago.'
        }
      },
      {
        id: 'chairs',
        x: 0.50, y: 0.77, rx: 0.25, ry: 0.11,
        label: { es: 'Primera Fila', en: 'Front Row Seats' },
        note: {
          es: 'Las tres sillas están vacías… y todas están apuntando directo hacia ti.',
          en: 'All three chairs are empty — and all three are facing straight at you.'
        }
      }
    ]
  },
  {
    id: 'world2-psychedelic',
    worldNum: 2,
    worldTag: { es: 'Mundo 2 · Psicodélico & Derretido', en: 'World 2 · Psychedelic & Melting' },
    title: { es: 'Cocina Derritiéndose a las 3 AM', en: 'Melting 3 AM Kitchen' },
    subtitle: {
      es: 'Solo bajaste por un vaso de agua y la tostadora abrió un portal.',
      en: 'You just went downstairs for water and the toaster opened a wormhole.'
    },
    chaosLevel: 4,
    src: 'art/world2-melting-kitchen.png',
    defaultPalette: 'neon',
    xrayHint: {
      es: 'Encuentra los 3 síntomas del viaje ácido en la cocina.',
      en: 'Find the 3 acid-trip anomalies inside the kitchen.'
    },
    secrets: [
      {
        id: 'toaster',
        x: 0.22, y: 0.35, rx: 0.14, ry: 0.14,
        label: { es: 'Tostadora Cósmica', en: 'Cosmic Toaster' },
        note: {
          es: 'Nivel de tostado: Saturno retrógrado.',
          en: 'Toast setting: Saturn in retrograde.'
        }
      },
      {
        id: 'flowers',
        x: 0.45, y: 0.28, rx: 0.11, ry: 0.12,
        label: { es: 'Té de Ojos', en: 'Eyeball Tea' },
        note: {
          es: 'Te juzgan por haber tomado café a las 11 de la noche.',
          en: 'They are judging you for drinking coffee at 11 PM.'
        }
      },
      {
        id: 'cat',
        x: 0.77, y: 0.48, rx: 0.14, ry: 0.20,
        label: { es: 'Gato en 4ª Dimensión', en: '4th-Dimension Cat' },
        note: {
          es: 'Los gatos son líquidos. A las 3 AM son directamente cuánticos.',
          en: 'Cats are liquid. At 3 AM they become strictly quantum.'
        }
      }
    ]
  },
  {
    id: 'world1-abstract',
    worldNum: 1,
    worldTag: { es: 'Mundo 1 · Abstracto & Ruido Mental', en: 'World 1 · Abstract & Brain Static' },
    title: { es: 'Bucle de Sobrepensamiento 3:17 AM', en: '3:17 AM Overthinking Loop' },
    subtitle: {
      es: 'Exactamente así se ve tu cerebro recordando algo penoso de 2016.',
      en: 'This is literally what your brain looks like replaying an awkward moment from 2016.'
    },
    chaosLevel: 3,
    src: 'art/world1-overthinking.png',
    defaultPalette: 'acid',
    xrayHint: {
      es: 'Detecta los 2 bucles de ansiedad escondidos en el laberinto.',
      en: 'Detect the 2 anxiety loops hidden inside the tangle.'
    },
    secrets: [
      {
        id: 'spiral-center',
        x: 0.37, y: 0.32, rx: 0.12, ry: 0.12,
        label: { es: 'Vórtice de "¿Y si...?"', en: 'The "What If..." Vortex' },
        note: {
          es: 'Pinta esta espiral despacio. Cada vuelta apaga un pensamiento intrusivo.',
          en: 'Color this spiral slowly. Each ring mutes one intrusive thought.'
        }
      },
      {
        id: 'stairs',
        x: 0.60, y: 0.43, rx: 0.12, ry: 0.10,
        label: { es: 'Escaleras a Ningún Lado', en: 'Stairs to Nowhere' },
        note: {
          es: 'Excelente metáfora de discutir en tu cabeza con alguien que está durmiendo.',
          en: 'A great metaphor for winning imaginary arguments at 3 AM.'
        }
      }
    ]
  }
];

export const LOCKED_PREVIEWS = [
  {
    id: 'locked-1',
    worldTag: { es: 'Vol. 1 · #05 · Liminal', en: 'Vol. 1 · #05 · Liminal' },
    title: { es: 'Estacionamiento Subterráneo Infinito', en: 'Endless Underground Parking' },
    src: 'art/world3-liminal-poolroom.png'
  },
  {
    id: 'locked-2',
    worldTag: { es: 'Vol. 1 · #06 · Pareidolia', en: 'Vol. 1 · #06 · Pareidolia' },
    title: { es: 'Bosque de 7 Rostros', en: 'Forest of 7 Faces' },
    src: 'art/world4-pareidolia-wallpaper.png'
  }
];

export const I18N = {
  es: {
    brandSub: 'Ruido Mental de las 3 AM',
    pagesBtn: 'Láminas',
    xrayBtn: 'Rayos-X',
    saveBtn: 'Guardar',
    insideLinesOn: 'Sin salir de la raya',
    insideLinesOff: 'Trazo libre',
    sizeLabel: 'Grosor',
    tools: {
      marker: 'Plumón',
      crayon: 'Crayola',
      pencil: 'Lápiz',
      brush: 'Pincel',
      fill: 'Relleno',
      eraser: 'Goma'
    },
    hintTouch: 'Toca un espacio y desliza el dedo para pintar sin salirte de la raya · 2 dedos para zoom',
    hintXray: 'Desliza tu dedo sobre el dibujo como una linterna UV para revelar secretos',
    foundCount: (a, b) => `${a}/${b} hallazgos`,
    resetZoom: '1:1',
    clearConfirm: '¿Limpiar toda la pintura de esta lámina?',
    galleryTitle: 'Catálogo Piloto · Vol. 1',
    gallerySub: '4 láminas gratis para probar con el dedo + adelanto del libro completo (44 láminas)',
    freeBadge: 'GRATIS',
    lockedBadge: 'VOL. 1 / CLUB',
    unlockCtaTitle: '¿Te enganchó pintar a las 3 AM?',
    unlockCtaSub: 'Elige cómo quieres desbloquear las 44 láminas del Vol. 1 y las láminas nuevas cada semana:',
    amazonTitle: 'Libro Físico en Amazon KDP',
    amazonPrice: '$10.99 USD',
    amazonDesc: 'Formato cuadrado 8.5×8.5", reverso oscuro anti-traspaso para plumones + códigos QR que desbloquean las 44 láminas en la app.',
    amazonBtn: 'Notificarme en Amazon (Próximamente)',
    clubTitle: 'Suscripción Digital "3 AM Club"',
    clubPrice: '$4.99 / mes',
    clubDesc: 'Colorea todo el catálogo directo en tu celular o tablet, recibe láminas nuevas cada semana y descarga PDFs imprimibles.',
    clubBtn: 'Unirme al 3 AM Club (Demo)',
    demoToast: '¡Modo prototipo! Aquí irá el enlace real de Amazon KDP / Stripe.',
    savedToast: 'Imagen guardada con tus colores.'
  },
  en: {
    brandSub: '3 AM Brain Static',
    pagesBtn: 'Pages',
    xrayBtn: 'X-Ray',
    saveBtn: 'Save',
    insideLinesOn: 'Stay in lines',
    insideLinesOff: 'Freehand',
    sizeLabel: 'Size',
    tools: {
      marker: 'Marker',
      crayon: 'Crayon',
      pencil: 'Pencil',
      brush: 'Brush',
      fill: 'Fill',
      eraser: 'Eraser'
    },
    hintTouch: 'Touch any space & rub with your finger to stay inside the lines · 2 fingers to zoom',
    hintXray: 'Drag your finger like a UV flashlight to uncover hidden figures & notes',
    foundCount: (a, b) => `${a}/${b} found`,
    resetZoom: '1:1',
    clearConfirm: 'Clear all paint on this page?',
    galleryTitle: 'Pilot Gallery · Vol. 1',
    gallerySub: '4 free playable pages + preview of the full 44-page book',
    freeBadge: 'FREE',
    lockedBadge: 'VOL. 1 / CLUB',
    unlockCtaTitle: 'Hooked on 3 AM coloring?',
    unlockCtaSub: 'Pick how you want to unlock all 44 pages of Vol. 1 plus weekly drops:',
    amazonTitle: 'Paperback on Amazon KDP',
    amazonPrice: '$10.99 USD',
    amazonDesc: '8.5×8.5" square edition, dark bleed-proof backs for alcohol markers + QR codes that unlock all 44 pages online.',
    amazonBtn: 'Notify me on Amazon (Coming Soon)',
    clubTitle: '3 AM Club Digital Pass',
    clubPrice: '$4.99 / mo',
    clubDesc: 'Color the entire library on phone or tablet, get new unhinged pages every week, and export printable PDFs.',
    clubBtn: 'Join 3 AM Club (Demo)',
    demoToast: 'Prototype mode! Real Amazon KDP & Stripe checkout will plug in here.',
    savedToast: 'Artwork saved to your device.'
  }
};

import { normalizarParaBusqueda } from './texto.util';

/**
 * Búsqueda por palabras para los buscadores de menú.
 *
 * En vez de buscar la frase exacta, separa lo escrito en palabras, quita las
 * que no aportan ("de", "por", "la"...), no distingue singular de plural ni
 * tildes, y acepta algunas palabras equivalentes ("pago" también encuentra
 * "abono" o "recaudo"). Un elemento coincide si cada palabra aparece en
 * alguno de sus campos (nombre, palabras clave, grupo...). No usa IA: corre
 * en el navegador y es instantánea.
 */

/** Un texto donde buscar y cuánto pesa una coincidencia ahí (el nombre pesa más que el grupo). */
export interface CampoBusqueda {
  texto: string | string[] | null | undefined;
  peso: number;
}

// Palabras que no ayudan a encontrar nada
const PALABRAS_VACIAS = new Set([
  'a', 'al', 'de', 'del', 'el', 'la', 'las', 'lo', 'los', 'un', 'una', 'unos', 'unas',
  'y', 'e', 'o', 'u', 'en', 'por', 'para', 'con', 'sin', 'que', 'se', 'me', 'mi', 'mis',
  'su', 'sus', 'como', 'donde', 'cual', 'cuales', 'quien', 'quienes', 'hay', 'ver',
  'quiero', 'necesito', 'busco', 'buscar', 'opcion', 'opciones'
]);

// Grupos de palabras equivalentes (ya normalizadas y en su raíz)
const EQUIVALENTES: string[][] = [
  ['pago', 'pagar', 'pagad', 'pagaron', 'abono', 'recaudo'],
  ['debe', 'deben', 'deuda', 'deudor', 'pendiente', 'mora', 'moroso', 'cartera'],
  ['cliente', 'empresa', 'institucion', 'organizacion'],
  ['representante', 'contacto'],
  ['colaborador', 'empleado', 'trabajador'],
  ['cobro', 'cobrar', 'cuenta']
];

/** Raíz sencilla para no distinguir singular y plural: reportes -> report, pagos -> pago. */
function raiz(palabra: string): string {
  if (palabra.length > 4 && palabra.endsWith('es') && !'aeiou'.includes(palabra.charAt(palabra.length - 3))) {
    return palabra.slice(0, -2);
  }
  if (palabra.length > 3 && palabra.endsWith('s')) {
    return palabra.slice(0, -1);
  }
  return palabra;
}

/** Palabras de la búsqueda, cada una con sus variantes equivalentes. */
export function palabrasDeBusqueda(termino: string): string[][] {
  const todas = normalizarParaBusqueda(termino).split(' ').filter(Boolean);
  const utiles = todas.filter(p => !PALABRAS_VACIAS.has(p));
  // Si todo eran palabras vacías, se buscan tal cual
  return (utiles.length > 0 ? utiles : todas).map(p => {
    const r = raiz(p);
    const grupo = EQUIVALENTES.find(g => g.some(e => r.startsWith(e) || e.startsWith(r) && r.length >= 4));
    return grupo ? Array.from(new Set([r, ...grupo])) : [r];
  });
}

function palabrasDe(texto: string | string[] | null | undefined): string[] {
  const unido = Array.isArray(texto) ? texto.join(' ') : (texto || '');
  return normalizarParaBusqueda(unido).split(' ').filter(Boolean);
}

/** true si alguna variante de la palabra buscada está al inicio de alguna palabra del texto. */
function contiene(palabras: string[], variantes: string[]): boolean {
  return palabras.some(p => {
    const r = raiz(p);
    return variantes.some(v => p.startsWith(v) || r.startsWith(v));
  });
}

/**
 * Puntaje de un elemento para la búsqueda: 0 si alguna palabra no aparece en
 * ninguno de sus campos. Si todas aparecen, suma el peso del mejor campo de
 * cada palabra, más un extra si la frase completa está en el primer campo.
 */
export function puntuarBusqueda(termino: string, campos: CampoBusqueda[], palabras = palabrasDeBusqueda(termino)): number {
  if (palabras.length === 0) {
    return 0;
  }
  const camposPalabras = campos.map(c => ({ palabras: palabrasDe(c.texto), peso: c.peso }));

  let puntaje = 0;
  for (const variantes of palabras) {
    const mejor = camposPalabras.reduce((max, c) => contiene(c.palabras, variantes) ? Math.max(max, c.peso) : max, 0);
    if (mejor === 0) {
      return 0;
    }
    puntaje += mejor;
  }

  // Extra si la frase completa está en el primer campo (normalmente el nombre)
  const frase = normalizarParaBusqueda(termino);
  const principal = normalizarParaBusqueda(Array.isArray(campos[0]?.texto) ? campos[0].texto.join(' ') : campos[0]?.texto || '');
  if (frase && principal.startsWith(frase)) {
    puntaje += 30;
  } else if (frase && principal.includes(frase)) {
    puntaje += 15;
  }

  return puntaje;
}

/**
 * Quita las palabras buscadas que no aparecen en ninguno de los textos
 * disponibles. Sirve en los menús internos, donde quien escribe "reportes de
 * pagos" ya está dentro de Reportes y esa palabra no está en las opciones.
 * Si ninguna aparece, las deja todas (y no habrá resultados).
 */
export function palabrasQueAparecen(palabras: string[][], textos: (string | string[] | null | undefined)[]): string[][] {
  const universo = textos.flatMap(t => palabrasDe(t));
  const utiles = palabras.filter(variantes => contiene(universo, variantes));
  return utiles.length > 0 ? utiles : palabras;
}

/**
 * Envuelve en <mark> las palabras del texto que coinciden con la búsqueda.
 * Solo para textos estáticos del menú (el HTML se pinta sin sanear).
 */
export function resaltarPalabras(texto: string, termino: string, abrir: string, cerrar = '</mark>'): string | null {
  const palabras = palabrasDeBusqueda(termino);
  if (!texto || palabras.length === 0) {
    return null;
  }

  let hubo = false;
  const resultado = texto.split(/(\s+)/).map(trozo => {
    if (!trozo.trim()) {
      return trozo;
    }
    const normal = palabrasDe(trozo);
    if (normal.length > 0 && palabras.some(variantes => contiene(normal, variantes))) {
      hubo = true;
      return abrir + trozo + cerrar;
    }
    return trozo;
  }).join('');

  return hubo ? resultado : null;
}

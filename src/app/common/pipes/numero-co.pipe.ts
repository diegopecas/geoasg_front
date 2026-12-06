import { Pipe, PipeTransform } from '@angular/core';

/**
 * Número con formato colombiano (punto de miles y coma decimal).
 * Recibe el mismo formato de decimales que el pipe number: '1.0-2'.
 */
@Pipe({ name: 'numeroCo', standalone: true })
export class NumeroCoPipe implements PipeTransform {
  transform(valor: any, digitos = '1.0-2'): string {
    if (valor === null || valor === undefined || valor === '' || isNaN(Number(valor))) return '';
    const [, fraccion = '0-2'] = digitos.split('.');
    const [min, max] = fraccion.split('-').map(n => parseInt(n, 10));
    return new Intl.NumberFormat('es-CO', { minimumFractionDigits: min || 0, maximumFractionDigits: isNaN(max) ? 2 : max }).format(Number(valor));
  }
}

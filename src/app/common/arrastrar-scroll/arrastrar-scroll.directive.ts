import { Directive, ElementRef, HostBinding, HostListener } from '@angular/core';

/**
 * Permite desplazar un contenedor con scroll arrastrando con el mouse (cursor
 * de mano), sin depender de las barras. No arranca sobre campos, botones,
 * enlaces ni listas desplegables, para no estorbar al escribir o hacer clic.
 * En el celular no hace nada: allí ya se desplaza con el dedo.
 */
@Directive({
  selector: '[appArrastrarScroll]',
  standalone: true
})
export class ArrastrarScrollDirective {

  private arrastrando = false;
  private movio = false;
  private inicioX = 0;
  private inicioY = 0;
  private scrollIzquierda = 0;
  private scrollArriba = 0;

  @HostBinding('style.cursor') cursor = 'grab';

  constructor(private el: ElementRef<HTMLElement>) {}

  @HostListener('mousedown', ['$event'])
  alPresionar(evento: MouseEvent): void {
    const destino = evento.target as HTMLElement;
    if (evento.button !== 0 || destino.closest('input, textarea, select, button, a, label, .dropdown-menu, [contenteditable="true"]')) {
      return;
    }
    const contenedor = this.el.nativeElement;
    this.arrastrando = true;
    this.movio = false;
    this.inicioX = evento.pageX;
    this.inicioY = evento.pageY;
    this.scrollIzquierda = contenedor.scrollLeft;
    this.scrollArriba = contenedor.scrollTop;
    this.cursor = 'grabbing';
  }

  @HostListener('document:mousemove', ['$event'])
  alMover(evento: MouseEvent): void {
    if (!this.arrastrando) {
      return;
    }
    const dx = evento.pageX - this.inicioX;
    const dy = evento.pageY - this.inicioY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      this.movio = true;
      evento.preventDefault();
    }
    this.el.nativeElement.scrollLeft = this.scrollIzquierda - dx;
    this.el.nativeElement.scrollTop = this.scrollArriba - dy;
  }

  @HostListener('document:mouseup')
  alSoltar(): void {
    if (this.arrastrando) {
      this.arrastrando = false;
      this.cursor = 'grab';
    }
  }

  // Si se arrastró, el clic que llega al soltar no debe activar nada de la fila
  @HostListener('click', ['$event'])
  alHacerClic(evento: MouseEvent): void {
    if (this.movio) {
      evento.stopPropagation();
      evento.preventDefault();
      this.movio = false;
    }
  }
}

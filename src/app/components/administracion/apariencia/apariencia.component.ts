import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../common/header/header.component';
import { AparienciaService } from '../../../services/apariencia.service';

/**
 * Colores de la empresa: el principal (botones, bordes y realces) y el de
 * acento (títulos, íconos y textos destacados). Se aplican en toda la
 * aplicación y en las encuestas públicas.
 *
 * Mientras se eligen, la aplicación entera se pinta con ellos como vista
 * previa. Si se sale sin guardar, se vuelve a lo que estaba guardado.
 *
 * También el logo, el logo básico y la imagen de fondo del cliente: se suben
 * y se quitan al momento, aparte de los colores. Lo que no suba sale con lo
 * de GeoASG. En una temporada de fondo sale la imagen de la temporada.
 */
@Component({
  selector: 'app-apariencia',
  templateUrl: './apariencia.component.html',
  styleUrl: './apariencia.component.scss',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
})
export class AparienciaComponent implements OnInit, OnDestroy {
  titulo = 'Apariencia';

  // Colores de GeoASG: los que se ven cuando el cliente no configura nada.
  public readonly PRINCIPAL_GEOASG = '#D98A46';
  public readonly ACENTO_GEOASG = '#B8560F';

  public principal = this.PRINCIPAL_GEOASG;
  public acento = this.ACENTO_GEOASG;
  public configurada = false;
  public guardando = false;
  private guardado = false;

  // Imágenes del cliente: url es la vista previa (null si usa la de GeoASG)
  public imagenes: { tipo: 'logo' | 'logo_basico' | 'fondo'; titulo: string; ayuda: string; url: string | null; subiendo: boolean }[] = [
    { tipo: 'logo', titulo: 'Logo', ayuda: 'El de los comprobantes, los PDF y las encuestas públicas.', url: null, subiendo: false },
    { tipo: 'logo_basico', titulo: 'Logo básico', ayuda: 'El del login y el menú.', url: null, subiendo: false },
    { tipo: 'fondo', titulo: 'Imagen de fondo', ayuda: 'La del login, el menú y las encuestas públicas. En una temporada de fondo sale la de la temporada.', url: null, subiendo: false },
  ];
  private readonly MAX_MB_IMAGEN = 5;

  constructor(
    private aparienciaService: AparienciaService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.aparienciaService.obtener().subscribe({
      next: (response: any) => {
        const body = response.body as any;
        this.configurada = !!body?.color_principal;
        this.principal = body?.color_principal || this.PRINCIPAL_GEOASG;
        this.acento = body?.color_acento || this.ACENTO_GEOASG;
        this.imagenes.forEach((imagen) => {
          const ruta = body?.imagenes?.[imagen.tipo];
          imagen.url = ruta ? this.aparienciaService.urlApi(ruta) : null;
        });
      },
      error: () => {
        Swal.fire('Error', 'No se pudo cargar la apariencia.', 'error');
      },
    });
  }

  ngOnDestroy(): void {
    // Sin guardar, la vista previa no se queda: se vuelve a lo guardado.
    if (!this.guardado) {
      this.aparienciaService.cargarYAplicar();
    }
  }

  // Vista previa en toda la aplicación mientras se elige.
  previsualizar() {
    this.guardado = false;
    if (this.aparienciaService.esColor(this.principal) && this.aparienciaService.esColor(this.acento)) {
      this.aparienciaService.aplicar(this.principal, this.acento);
    }
  }

  cambiarPrincipal(valor: string) {
    this.principal = (valor || '').trim().toLowerCase();
    this.previsualizar();
  }

  cambiarAcento(valor: string) {
    this.acento = (valor || '').trim().toLowerCase();
    this.previsualizar();
  }

  get validos(): boolean {
    return this.aparienciaService.esColor(this.principal) && this.aparienciaService.esColor(this.acento);
  }

  // El principal también rellena algunos botones con texto oscuro encima.
  get principalMuyOscuro(): boolean {
    return this.aparienciaService.esColor(this.principal)
      && this.aparienciaService.contrasteConTextoOscuro(this.principal) < 4.5;
  }

  guardar() {
    if (!this.validos) {
      Swal.fire('Colores inválidos', 'Escribe los colores como #RRGGBB, por ejemplo #1e88e5.', 'warning');
      return;
    }

    this.guardando = true;
    this.aparienciaService.guardar({ color_principal: this.principal, color_acento: this.acento }).subscribe({
      next: () => {
        this.guardando = false;
        this.guardado = true;
        this.configurada = true;
        this.aparienciaService.aplicar(this.principal, this.acento);
        Swal.fire({ icon: 'success', title: 'Colores guardados', timer: 1500, showConfirmButton: false });
      },
      error: (error: any) => {
        this.guardando = false;
        Swal.fire('Error', error?.error?.error || 'No se pudieron guardar los colores.', 'error');
      },
    });
  }

  async volverAGeoasg() {
    const result = await Swal.fire({
      title: '¿Volver a los colores de GeoASG?',
      text: 'Se borran los colores de tu empresa y toda la aplicación vuelve a los dorados.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, volver',
      cancelButtonText: 'Cancelar',
    });

    if (!result.isConfirmed) {
      return;
    }

    this.aparienciaService.restablecer().subscribe({
      next: () => {
        this.guardado = true;
        this.configurada = false;
        this.principal = this.PRINCIPAL_GEOASG;
        this.acento = this.ACENTO_GEOASG;
        this.aparienciaService.aplicar(null, null);
        Swal.fire({ icon: 'success', title: 'Colores de GeoASG', timer: 1500, showConfirmButton: false });
      },
      error: () => {
        Swal.fire('Error', 'No se pudo volver a los colores de GeoASG.', 'error');
      },
    });
  }

  // Sube la imagen apenas se escoge.
  elegirImagen(imagen: { tipo: 'logo' | 'logo_basico' | 'fondo'; titulo: string; url: string | null; subiendo: boolean }, evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files && input.files[0];
    input.value = '';
    if (!archivo) {
      return;
    }
    if (archivo.size > this.MAX_MB_IMAGEN * 1024 * 1024) {
      Swal.fire('Imagen muy pesada', `La imagen pasa de ${this.MAX_MB_IMAGEN} MB. Escoge una más liviana.`, 'warning');
      return;
    }
    imagen.subiendo = true;
    this.aparienciaService.subirImagen(imagen.tipo, archivo).subscribe({
      next: (respuesta: any) => {
        imagen.subiendo = false;
        // El nombre en el back no cambia: la marca de tiempo obliga a pedir la nueva
        imagen.url = respuesta?.ruta ? this.aparienciaService.urlApi(respuesta.ruta) + '&v=' + Date.now() : null;
        this.refrescarFondo();
        Swal.fire({ icon: 'success', title: `${imagen.titulo} guardado`, timer: 1500, showConfirmButton: false });
      },
      error: (error: any) => {
        imagen.subiendo = false;
        Swal.fire('Error', error?.error?.error || 'No se pudo guardar la imagen.', 'error');
      },
    });
  }

  async quitarImagen(imagen: { tipo: 'logo' | 'logo_basico' | 'fondo'; titulo: string; url: string | null }) {
    const result = await Swal.fire({
      title: `¿Quitar ${imagen.titulo.toLowerCase()}?`,
      text: imagen.tipo === 'fondo'
        ? 'Se ve la de la temporada de fondo, si hay una, o la general de GeoASG.'
        : 'Se ve el de GeoASG.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, quitarlo',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) {
      return;
    }
    this.aparienciaService.quitarImagen(imagen.tipo).subscribe({
      next: () => {
        imagen.url = null;
        this.refrescarFondo();
      },
      error: () => Swal.fire('Error', 'No se pudo quitar la imagen.', 'error'),
    });
  }

  // Vuelve a pedir la apariencia para que el menú tome el fondo nuevo, sin
  // tocar la vista previa de colores que se esté haciendo.
  private refrescarFondo() {
    this.aparienciaService.cargarYAplicar().then(() => this.previsualizar());
  }

  cancelar() {
    this.router.navigate(['/administracion/datos-maestros']);
  }
}

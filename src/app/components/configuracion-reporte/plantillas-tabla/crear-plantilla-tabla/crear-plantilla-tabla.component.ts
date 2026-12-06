import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { PlantillasTablaService } from '../../../../services/plantillas-tabla.service';
import { IndicadoresService } from '../../../../services/indicadores.service';
import { mensajeError } from '../../../../services/crud-base.service';

interface ElementoEje {
  id: string | null;
  codigo: string;
  etiqueta: string;
}

/**
 * Plantilla de tabla: cómo se ve un cuadro del informe. Las filas y columnas
 * se pueden escribir una a una o pegar como lista (una por renglón).
 */
@Component({
  selector: 'app-crear-plantilla-tabla',
  templateUrl: './crear-plantilla-tabla.component.html',
  styleUrl: './crear-plantilla-tabla.component.scss',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearPlantillaTablaComponent implements OnInit {

  titulo = 'Crear plantilla de tabla';
  accion = '';
  regresar = '/configuracion-reporte/plantillas';

  model: any = {
    id: null, codigo: '', titulo: '', id_indicador: null, unidad: '', decimales: 0, eje_anios: 'columnas',
    cantidad_anios: 5, totaliza_filas: false, totaliza_columnas: false, porcentaje_alerta_variacion: 10,
    instrucciones_ia: '', orden: 0, filas: [] as ElementoEje[], columnas: [] as ElementoEje[]
  };

  indicadores: any[] = [];
  ejes = [
    { valor: 'columnas', texto: 'Los años van en las columnas' },
    { valor: 'filas', texto: 'Los años van en las filas' },
    { valor: 'ninguno', texto: 'Solo el año del periodo (filas por columnas)' }
  ];
  textoPegarFilas = '';
  textoPegarColumnas = '';

  constructor(
    private servicio: PlantillasTablaService,
    private indicadoresService: IndicadoresService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.indicadoresService.obtenerTodos().subscribe((r: any) => (this.indicadores = r.body));
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar plantilla de tabla';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => {
            const p = response.body;
            this.model = {
              ...p,
              totaliza_filas: p.totaliza_filas == 1,
              totaliza_columnas: p.totaliza_columnas == 1,
              filas: p.filas.map((f: any) => ({ id: f.id, codigo: f.codigo, etiqueta: f.etiqueta })),
              columnas: p.columnas.map((c: any) => ({ id: c.id, codigo: c.codigo, etiqueta: c.etiqueta }))
            };
          },
          error: () => Swal.fire('Error', 'No se pudo cargar la plantilla', 'error')
        });
      }
    });
  }

  /** Qué lista lleva los conceptos según dónde van los años. */
  get usaFilas(): boolean {
    return this.model.eje_anios !== 'filas';
  }

  get usaColumnas(): boolean {
    return this.model.eje_anios !== 'columnas';
  }

  /** Años de ejemplo para la vista previa. */
  get aniosEjemplo(): number[] {
    const fin = new Date().getFullYear() - 1;
    const n = this.model.eje_anios === 'ninguno' ? 1 : Math.max(1, Math.min(10, Number(this.model.cantidad_anios) || 1));
    return Array.from({ length: n }, (_, i) => fin - n + 1 + i);
  }

  agregar(lista: ElementoEje[]): void {
    lista.push({ id: null, codigo: '', etiqueta: '' });
  }

  quitar(lista: ElementoEje[], indice: number): void {
    lista.splice(indice, 1);
  }

  mover(lista: ElementoEje[], indice: number, delta: number): void {
    const destino = indice + delta;
    if (destino >= 0 && destino < lista.length) {
      [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
    }
  }

  /** Crea un código corto a partir de la etiqueta (sin tildes ni espacios). */
  sugerirCodigo(item: ElementoEje): void {
    if (item.codigo || !item.etiqueta) {
      return;
    }
    item.codigo = item.etiqueta.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').substring(0, 30);
  }

  /** Agrega a la lista un elemento por cada renglón pegado. */
  pegarLista(lista: ElementoEje[], texto: string): void {
    texto.split(/\r?\n/).map(t => t.trim()).filter(t => t).forEach(etiqueta => {
      const item: ElementoEje = { id: null, codigo: '', etiqueta };
      this.sugerirCodigo(item);
      lista.push(item);
    });
  }

  pegarFilas(): void {
    this.pegarLista(this.model.filas, this.textoPegarFilas);
    this.textoPegarFilas = '';
  }

  pegarColumnas(): void {
    this.pegarLista(this.model.columnas, this.textoPegarColumnas);
    this.textoPegarColumnas = '';
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.titulo?.trim() || !this.model.id_indicador) {
      Swal.fire('Advertencia', 'Código, título e indicador son obligatorios', 'warning');
      return;
    }
    const data = {
      ...this.model,
      filas: this.usaFilas ? this.model.filas : [],
      columnas: this.usaColumnas ? this.model.columnas : []
    };
    const peticion = this.accion === 'crear' ? this.servicio.crear(data) : this.servicio.actualizar(data);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'La plantilla quedó guardada.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}

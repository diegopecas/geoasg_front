import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { InformeCapitulosService } from '../../../../services/informe-capitulos.service';
import { PlantillasTablaService } from '../../../../services/plantillas-tabla.service';
import { mensajeError } from '../../../../services/crud-base.service';
import { normalizarTexto } from '../../../../common/pipes/search';

/**
 * Capítulo del informe: título, indicaciones para la IA y las tablas que van
 * en él, en orden. Una tabla puede ir en varios capítulos.
 */
@Component({
  selector: 'app-crear-capitulo',
  templateUrl: './crear-capitulo.component.html',
  styleUrls: ['../../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearCapituloComponent implements OnInit {

  titulo = 'Crear capítulo';
  accion = '';
  regresar = '/configuracion-reporte/capitulos';
  model: any = { id: null, orden: 1, titulo: '', instrucciones_ia: '', activo: true };
  seleccionadas: any[] = [];
  todas: any[] = [];
  buscarTabla = '';

  constructor(
    private servicio: InformeCapitulosService,
    private plantillasService: PlantillasTablaService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.plantillasService.obtenerTodos().subscribe((r: any) => (this.todas = r.body));
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar capítulo';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => {
            const r = response.body;
            this.seleccionadas = (r.plantillas || []).map((p: any) => ({ id: p.id_plantilla, codigo: p.codigo, titulo: p.titulo }));
            delete r.plantillas;
            this.model = { ...this.model, ...r, activo: r.activo == 1 };
          },
          error: () => Swal.fire('Error', 'No se pudo cargar el capítulo', 'error')
        });
      }
    });
  }

  /** Tablas que coinciden con la búsqueda y aún no están en el capítulo. */
  get disponibles(): any[] {
    const ids = new Set(this.seleccionadas.map(s => s.id));
    const palabras = normalizarTexto(this.buscarTabla).split(/\s+/).filter(x => x);
    return this.todas
      .filter(t => !ids.has(t.id))
      .filter(t => {
        const texto = normalizarTexto(`${t.codigo} ${t.titulo} ${t.area || ''} ${t.indicador || ''}`);
        return palabras.every(p => texto.includes(p));
      })
      .slice(0, 30);
  }

  agregar(tabla: any): void {
    this.seleccionadas.push({ id: tabla.id, codigo: tabla.codigo, titulo: tabla.titulo });
  }

  quitar(indice: number): void {
    this.seleccionadas.splice(indice, 1);
  }

  mover(indice: number, delta: number): void {
    const destino = indice + delta;
    if (destino < 0 || destino >= this.seleccionadas.length) return;
    const [t] = this.seleccionadas.splice(indice, 1);
    this.seleccionadas.splice(destino, 0, t);
  }

  guardar() {
    if (!this.model.titulo?.trim()) {
      Swal.fire('Advertencia', 'El título es obligatorio', 'warning');
      return;
    }
    const datos = { ...this.model, plantillas: this.seleccionadas.map(s => s.id) };
    const peticion = this.accion === 'crear' ? this.servicio.crear(datos) : this.servicio.actualizar(datos);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'El capítulo quedó guardado.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}

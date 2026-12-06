import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { IndicadoresService } from '../../../../services/indicadores.service';
import { EstandaresService } from '../../../../services/estandares.service';
import { AreasService } from '../../../../services/areas.service';
import { PlantillasTablaService } from '../../../../services/plantillas-tabla.service';
import { mensajeError } from '../../../../services/crud-base.service';

/**
 * Indicador de la Tabla ASG con los estándares a los que le cumple y sus
 * literales. Todo se guarda en una sola llamada.
 */
@Component({
  selector: 'app-crear-indicador',
  templateUrl: './crear-indicador.component.html',
  styleUrl: './crear-indicador.component.scss',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearIndicadorComponent implements OnInit {

  titulo = 'Crear indicador';
  accion = '';
  regresar = '/configuracion-reporte/indicadores';

  model: any = { id: null, codigo: '', nombre: '', descripcion: '', asunto: '', id_area_responsable: null, estandares: [], requisitos: [] };

  areas: any[] = [];
  estandares: any[] = [];
  plantillas: any[] = [];
  tiposRespuesta = [
    { valor: 'tabla', texto: 'Tabla' },
    { valor: 'numero', texto: 'Número' },
    { valor: 'texto', texto: 'Texto' }
  ];

  constructor(
    private servicio: IndicadoresService,
    private estandaresService: EstandaresService,
    private areasService: AreasService,
    private plantillasService: PlantillasTablaService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.areasService.obtenerTodos().subscribe((r: any) => (this.areas = r.body));
    this.estandaresService.obtenerTodos().subscribe((r: any) => (this.estandares = r.body));
    this.plantillasService.obtenerTodos().subscribe((r: any) => (this.plantillas = r.body));
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar indicador';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => (this.model = response.body),
          error: () => Swal.fire('Error', 'No se pudo cargar el indicador', 'error')
        });
      }
    });
  }

  /** ¿El indicador ya está asociado a este estándar? */
  estandarDe(idEstandar: string): any {
    return this.model.estandares.find((e: any) => e.id_estandar === idEstandar);
  }

  alternarEstandar(idEstandar: string, marcado: boolean): void {
    if (marcado && !this.estandarDe(idEstandar)) {
      this.model.estandares.push({ id_estandar: idEstandar, codigo_en_estandar: '' });
    } else if (!marcado) {
      this.model.estandares = this.model.estandares.filter((e: any) => e.id_estandar !== idEstandar);
    }
  }

  agregarLiteral(): void {
    const siguiente = String.fromCharCode(97 + this.model.requisitos.length);
    this.model.requisitos.push({ id: null, literal: siguiente, texto_requisito: '', tipo_respuesta: 'texto', id_plantilla: null });
  }

  quitarLiteral(indice: number): void {
    this.model.requisitos.splice(indice, 1);
  }

  moverLiteral(indice: number, delta: number): void {
    const destino = indice + delta;
    if (destino < 0 || destino >= this.model.requisitos.length) {
      return;
    }
    const lista = this.model.requisitos;
    [lista[indice], lista[destino]] = [lista[destino], lista[indice]];
  }

  guardar() {
    if (!this.model.codigo?.trim() || !this.model.nombre?.trim()) {
      Swal.fire('Advertencia', 'Código y nombre son obligatorios', 'warning');
      return;
    }
    const peticion = this.accion === 'crear' ? this.servicio.crear(this.model) : this.servicio.actualizar(this.model);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'El indicador quedó guardado.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}

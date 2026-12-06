import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { HuellaDatosActividadService } from '../../../../services/huella-datos-actividad.service';
import { HuellaFactoresEmisionService } from '../../../../services/huella-factores-emision.service';
import { SedesService } from '../../../../services/sedes.service';
import { PeriodosReporteService } from '../../../../services/periodos-reporte.service';
import { mensajeError } from '../../../../services/crud-base.service';
import { NumeroCoPipe } from '../../../../common/pipes/numero-co.pipe';

/** Un consumo del periodo con su factor; la emisión la calcula el back. */
@Component({
  selector: 'app-crear-dato-actividad',
  templateUrl: './crear-dato-actividad.component.html',
  styleUrls: ['../../../reporte/reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, NumeroCoPipe]
})
export class CrearDatoActividadComponent implements OnInit {

  titulo = 'Crear dato de actividad';
  accion = '';
  regresar = '/huella/datos-actividad';
  periodos: any[] = [];
  factores: any[] = [];
  sedes: any[] = [];
  meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  model: any = { id: null, id_periodo: '', id_factor: '', id_sede: '', mes: null, cantidad: null, porcentaje_renovable: null, referencia: '', observacion: '' };

  constructor(
    private servicio: HuellaDatosActividadService,
    private factoresService: HuellaFactoresEmisionService,
    private sedesService: SedesService,
    private periodosService: PeriodosReporteService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.factoresService.obtenerTodos().subscribe((r: any) => (this.factores = (r.body as any[]).filter(f => f.activo == 1)));
    this.sedesService.obtenerTodos().subscribe((r: any) => (this.sedes = (r.body as any[]).filter(s => s.activo == 1)));
    this.periodosService.obtenerTodos().subscribe((r: any) => {
      this.periodos = (r.body as any[]).filter(p => p.estado === 'abierto');
      if (!this.model.id_periodo) {
        const guardado = sessionStorage.getItem('periodo_reporte');
        this.model.id_periodo = (this.periodos.find(p => p.id === guardado) || this.periodos[0])?.id || '';
      }
    });
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar dato de actividad';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => (this.model = { ...this.model, ...response.body, id_sede: response.body.id_sede || '' }),
          error: () => Swal.fire('Error', 'No se pudo cargar el dato', 'error')
        });
      }
    });
  }

  get factor(): any {
    return this.factores.find(f => f.id === this.model.id_factor);
  }

  get emision(): number | null {
    const f = this.factor;
    const cantidad = Number(String(this.model.cantidad ?? '').replace(',', '.'));
    return f && !isNaN(cantidad) && this.model.cantidad !== null && this.model.cantidad !== '' ? (cantidad * Number(f.factor)) / 1000 : null;
  }

  guardar() {
    if (!this.model.id_periodo || !this.model.id_factor || this.model.cantidad === null || this.model.cantidad === '') {
      Swal.fire('Advertencia', 'Periodo, factor y cantidad son obligatorios', 'warning');
      return;
    }
    const datos = {
      ...this.model,
      cantidad: String(this.model.cantidad).replace(',', '.'),
      porcentaje_renovable: this.model.porcentaje_renovable === null || this.model.porcentaje_renovable === '' ? null : String(this.model.porcentaje_renovable).replace(',', '.')
    };
    const peticion = this.accion === 'crear' ? this.servicio.crear(datos) : this.servicio.actualizar(datos);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'El dato quedó guardado.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}

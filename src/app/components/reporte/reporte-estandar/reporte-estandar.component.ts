import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { SelectorPeriodoComponent } from '../../../common/selector-periodo/selector-periodo.component';
import { EstandaresService } from '../../../services/estandares.service';
import { ReporteEstandarService } from '../../../services/reporte-estandar.service';

/**
 * Reporte por estándar: cada código del estándar con el indicador que lo cubre,
 * sus tablas y el estado del periodo. Se descarga en Excel desde la tabla.
 */
@Component({
  selector: 'app-reporte-estandar',
  templateUrl: './reporte-estandar.component.html',
  styleUrls: ['../reporte-comun.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TablasComponent, SelectorPeriodoComponent]
})
export class ReporteEstandarComponent implements OnInit {

  titulo = 'Reporte por estándar';
  periodo: any = null;
  estandares: any[] = [];
  idEstandar = '';
  resultado: any = null;
  filas: any[] = [];

  titulos = [
    { clave: 'codigo_en_estandar', alias: 'Código', alinear: 'izquierda' },
    { clave: 'nombre', alias: 'Indicador', alinear: 'izquierda' },
    { clave: 'asunto', alias: 'Asunto', alinear: 'izquierda' },
    { clave: 'area', alias: 'Área', alinear: 'izquierda' },
    { clave: 'titulos_tablas', alias: 'Tablas', alinear: 'izquierda' },
    { clave: 'estado_texto', alias: 'Estado', alinear: 'centrado' },
    { clave: 'pagina', alias: 'Página', alinear: 'centrado' },
    { clave: 'omision', alias: 'Omisión', alinear: 'centrado' },
    { clave: 'verificado', alias: 'Verificado', alinear: 'centrado' },
    { clave: 'otros_estandares', alias: 'También cubre', alinear: 'izquierda' }
  ];

  constructor(private estandaresService: EstandaresService, private servicio: ReporteEstandarService) { }

  ngOnInit(): void {
    this.estandaresService.obtenerTodos().subscribe((r: any) => {
      this.estandares = r.body;
      const gri = this.estandares.find(e => e.codigo === 'GRI');
      this.idEstandar = (gri || this.estandares[0])?.id || '';
      this.cargar();
    });
  }

  alCambiarPeriodo(periodo: any): void {
    this.periodo = periodo;
    this.cargar();
  }

  cargar(): void {
    if (!this.periodo || !this.idEstandar) return;
    this.servicio.obtener(this.idEstandar, this.periodo.id).subscribe((r: any) => {
      this.resultado = r.body;
      this.filas = (r.body.filas as any[]).map((f, i) => ({ ...f, id: i }));
    });
  }
}

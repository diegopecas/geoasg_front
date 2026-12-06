import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PeriodosReporteService } from '../../services/periodos-reporte.service';

/**
 * Selector del año del reporte. Arranca en el periodo escogido antes en la
 * sesión o, si no hay, en el abierto más reciente. Emite el periodo completo.
 */
@Component({
  selector: 'app-selector-periodo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="selector-periodo">
      <label for="selector-periodo" class="form-label mb-1">Periodo</label>
      <select id="selector-periodo" class="form-select" [(ngModel)]="idSeleccionado" (ngModelChange)="cambiar()">
        <option *ngFor="let p of periodos" [ngValue]="p.id">{{ p.anio }} · {{ p.estado === 'abierto' ? 'Abierto' : 'Cerrado' }}</option>
      </select>
    </div>
  `,
  styles: [`
    .selector-periodo { max-width: 260px; }
    .form-label { font-size: 0.85rem; color: #6b7280; }
  `]
})
export class SelectorPeriodoComponent implements OnInit {

  /** Solo los periodos abiertos (por ejemplo, para capturar). */
  @Input() soloAbiertos = false;
  @Output() periodoCambiado = new EventEmitter<any>();

  periodos: any[] = [];
  idSeleccionado: string | null = null;
  private static readonly CLAVE = 'periodo_reporte';

  constructor(private periodosService: PeriodosReporteService) {}

  ngOnInit(): void {
    this.periodosService.obtenerTodos().subscribe((r: any) => {
      this.periodos = (r.body as any[]).filter(p => !this.soloAbiertos || p.estado === 'abierto');
      const guardado = sessionStorage.getItem(SelectorPeriodoComponent.CLAVE);
      const abierto = this.periodos.find(p => p.estado === 'abierto');
      const elegido = this.periodos.find(p => p.id === guardado) || abierto || this.periodos[0];
      if (elegido) {
        this.idSeleccionado = elegido.id;
        this.periodoCambiado.emit(elegido);
      }
    });
  }

  cambiar(): void {
    const periodo = this.periodos.find(p => p.id === this.idSeleccionado);
    if (periodo) {
      sessionStorage.setItem(SelectorPeriodoComponent.CLAVE, periodo.id);
      this.periodoCambiado.emit(periodo);
    }
  }
}

import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import Chart from 'chart.js/auto';
import { HeaderComponent } from '../../../common/header/header.component';
import { TablasComponent } from '../../../common/tablas/tablas.component';
import { ConsumosServiciosService } from '../../../services/consumos-servicios.service';
import { HuellaFactoresEmisionService } from '../../../services/huella-factores-emision.service';
import { PeriodosReporteService } from '../../../services/periodos-reporte.service';
import { PermisosService } from '../../../services/permisos.service';
import { mensajeError } from '../../../services/crud-base.service';
import { NumeroCoPipe } from '../../../common/pipes/numero-co.pipe';

/**
 * Consumos de energía y agua por sede traídos de Energy Master. La energía del
 * año se puede pasar a los datos de actividad de la huella (alcance 2).
 * Energía y agua van en gráficas separadas: tienen unidades distintas.
 */
@Component({
  selector: 'app-consumos',
  templateUrl: './consumos.component.html',
  styleUrls: ['../../reporte/reporte-comun.scss', '../huella-graficas.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, TablasComponent, NumeroCoPipe]
})
export class ConsumosComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('graficaEnergia') graficaEnergiaRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('graficaAgua') graficaAguaRef!: ElementRef<HTMLCanvasElement>;

  titulo = 'Consumos de energía y agua';
  anio = new Date().getFullYear() - 1;
  anios: number[] = [];
  datos: any = null;
  sincronizando = false;
  meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  titulosSedes = [
    { clave: 'codigo', alias: 'Código', alinear: 'izquierda' },
    { clave: 'sede', alias: 'Sede', alinear: 'izquierda' },
    { clave: 'ciudad', alias: 'Ciudad', alinear: 'izquierda' },
    { clave: 'energia_kwh', alias: 'Energía (kWh)', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-0' } },
    { clave: 'agua_m3', alias: 'Agua (m³)', alinear: 'derecha', tipo: 'number', formato: { digitInfo: '1-0-0' } },
    { clave: 'meses', alias: 'Meses con dato', alinear: 'centrado' }
  ];
  titulosSincronizaciones = [
    { clave: 'fecha', alias: 'Fecha', alinear: 'centrado', tipo: 'datetime' },
    { clave: 'estado', alias: 'Resultado', alinear: 'centrado' },
    { clave: 'registros', alias: 'Registros', alinear: 'centrado' },
    { clave: 'mensaje', alias: 'Detalle', alinear: 'izquierda' }
  ];

  private graficas: Chart[] = [];
  private vistaLista = false;

  constructor(
    private servicio: ConsumosServiciosService,
    private factoresService: HuellaFactoresEmisionService,
    private periodosService: PeriodosReporteService,
    private permisosService: PermisosService
  ) { }

  ngOnInit(): void {
    const actual = new Date().getFullYear();
    this.anios = Array.from({ length: 6 }, (_, i) => actual - i);
    this.cargar();
  }

  ngAfterViewInit(): void {
    this.vistaLista = true;
    this.pintar();
  }

  ngOnDestroy(): void {
    this.graficas.forEach(g => g.destroy());
  }

  get puedePasarAHuella(): boolean {
    return this.permisosService.tienePermiso('huella.datos');
  }

  // Se arman una sola vez por carga: un getter crearía un arreglo nuevo en cada ciclo y la tabla se recalcularía sin fin
  sedesTabla: any[] = [];
  sincronizaciones: any[] = [];

  cargar(): void {
    this.servicio.obtener(this.anio).subscribe((r: any) => {
      this.datos = r.body;
      this.sedesTabla = (this.datos.por_sede || []).map((s: any) => ({ ...s, id: s.id_sede }));
      this.sincronizaciones = (this.datos.sincronizaciones || []).map((s: any, i: number) => ({ ...s, id: i }));
      this.pintar();
    });
  }

  sincronizar(): void {
    this.sincronizando = true;
    this.servicio.sincronizar(this.anio).subscribe({
      next: (r: any) => {
        this.sincronizando = false;
        const faltan = r.sedes_sin_crear?.length ? ` Hay ${r.sedes_sin_crear.length} códigos de Energy Master sin sede en GeoASG: ${r.sedes_sin_crear.join(', ')}.` : '';
        Swal.fire('Sincronizado', `${r.mensaje || ''} Se guardaron ${r.registros} registros.${faltan}`, faltan ? 'warning' : 'success');
        this.cargar();
      },
      error: (e: any) => {
        this.sincronizando = false;
        Swal.fire('Error', mensajeError(e, 'No se pudo sincronizar'), 'error');
      }
    });
  }

  /** Escoge el periodo abierto del año y el factor de electricidad, y pasa la energía a la huella. */
  async pasarAHuella(): Promise<void> {
    const [periodos, factores]: any[] = await Promise.all([
      new Promise(res => this.periodosService.obtenerTodos().subscribe((r: any) => res(r.body))),
      new Promise(res => this.factoresService.obtenerTodos().subscribe((r: any) => res(r.body)))
    ]);
    const periodo = (periodos as any[]).find(p => p.anio == this.anio && p.estado === 'abierto');
    if (!periodo) {
      Swal.fire('Sin periodo abierto', `El periodo ${this.anio} no existe o está cerrado.`, 'warning');
      return;
    }
    const electricidad = (factores as any[]).filter(f => f.categoria === 'electricidad' && f.activo == 1);
    if (electricidad.length === 0) {
      Swal.fire('Falta el factor', 'Crea un factor de emisión de la categoría Electricidad comprada.', 'warning');
      return;
    }
    const opciones: any = {};
    electricidad.forEach(f => (opciones[f.id] = `${f.nombre} (${f.factor} kg CO2e/${f.unidad_actividad})`));
    const { value: idFactor } = await Swal.fire({
      title: `Pasar la energía de ${this.anio} a la huella`,
      text: 'Reemplaza los datos de actividad que vinieron de Energy Master en ese periodo.',
      input: 'select',
      inputOptions: opciones,
      inputValue: electricidad[0].id,
      showCancelButton: true,
      confirmButtonText: 'Pasar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: 'var(--color-principal, #667eea)'
    });
    if (!idFactor) return;
    this.servicio.pasarAHuella(periodo.id, idFactor).subscribe({
      next: (r: any) => Swal.fire('Listo', `Se pasaron ${r.registros} datos de actividad a la huella de ${this.anio}.`, 'success'),
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo pasar a la huella'), 'error')
    });
  }

  private pintar(): void {
    if (!this.vistaLista || !this.datos) return;
    setTimeout(() => {
      this.graficas.forEach(g => g.destroy());
      this.graficas = [
        this.barras(this.graficaEnergiaRef, this.datos.series.energia, '#0284c7', 'kWh'),
        this.barras(this.graficaAguaRef, this.datos.series.agua, '#16a34a', 'm³')
      ];
    });
  }

  private barras(ref: ElementRef<HTMLCanvasElement>, valores: (number | null)[], color: string, unidad: string): Chart {
    const formato = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
    return new Chart(ref.nativeElement, {
      type: 'bar',
      data: { labels: this.meses, datasets: [{ label: unidad, data: valores, backgroundColor: color, borderRadius: 4, maxBarThickness: 28 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => ` ${formato.format(Number(c.parsed.y ?? 0))} ${unidad}` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6b7280' } },
          y: { beginAtZero: true, grid: { color: '#eef0f4' }, ticks: { color: '#6b7280', callback: (v) => formato.format(Number(v)) } }
        }
      }
    });
  }
}

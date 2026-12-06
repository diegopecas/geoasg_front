import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../common/header/header.component';
import { NivelesAprobacionService } from '../../../../services/niveles-aprobacion.service';
import { mensajeError } from '../../../../services/crud-base.service';

@Component({
  selector: 'app-crear-nivel-aprobacion',
  templateUrl: './crear-nivel-aprobacion.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearNivelAprobacionComponent implements OnInit {

  titulo = 'Crear nivel de aprobación';
  accion = '';
  regresar = '/configuracion-reporte/niveles-aprobacion';
  editable = true;

  model: any = { id: null, orden: null, codigo: '', nombre: '', codigo_permiso: null, por_area: false };

  constructor(
    private servicio: NivelesAprobacionService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.servicio.obtenerPermisos().subscribe((response: any) => {
      this.permisos = (response.body as string[]).map(p => ({ valor: p, texto: p }));
    });
    this.route.params.subscribe(params => {
      this.accion = params['accion'];
      if (this.accion !== 'crear') {
        this.titulo = 'Editar nivel de aprobación';
        this.servicio.obtenerPorId(params['id']).subscribe({
          next: (response: any) => (this.model = { ...this.model, ...response.body }),
          error: () => Swal.fire('Error', 'No se pudo cargar el registro', 'error')
        });
      }
    });
  }

  guardar() {
    if (!this.model.orden || !this.model.codigo?.trim() || !this.model.nombre?.trim() || !this.model.codigo_permiso) {
      Swal.fire('Advertencia', 'Orden, código, nombre y permiso son obligatorios', 'warning');
      return;
    }
    const peticion = this.accion === 'crear' ? this.servicio.crear(this.model) : this.servicio.actualizar(this.model);
    peticion.subscribe({
      next: () => {
        Swal.fire('Listo', 'La información quedó guardada.', 'success');
        this.volver();
      },
      error: (error: any) => Swal.fire('Error', mensajeError(error, 'No se pudo guardar.'), 'error')
    });
  }

  permisos: { valor: string; texto: string }[] = [];

  volver() {
    this.router.navigate([this.regresar]);
  }
}

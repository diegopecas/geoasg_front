import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import { HeaderComponent } from '../../../../../common/header/header.component';
import { UsuariosService } from '../../../../../services/usuarios.service';
import { RolesService } from '../../../../../services/roles.service';
import { RolesXUsuarioService } from '../../../../../services/roles-x-usuario.service';
import { PermisosService } from '../../../../../services/permisos.service';
import { AreasService } from '../../../../../services/areas.service';
import { TiposIdentificacionService } from '../../../../../services/tipos-identificacion.service';
import { GenerosService } from '../../../../../services/generos.service';
import { mensajeError } from '../../../../../services/crud-base.service';

/**
 * Usuario de GeoASG: la persona, su usuario (el documento), sus roles y las
 * áreas a las que pertenece. Persona, usuario y áreas se guardan en una sola
 * llamada; los roles se sincronizan después con Usuarios por rol.
 */
@Component({
  selector: 'app-crear-usuario',
  templateUrl: './crear-usuario.component.html',
  styleUrl: './crear-usuario.component.scss',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent]
})
export class CrearUsuarioComponent implements OnInit {

  titulo = 'Crear Usuario';
  accion = '';
  regresar = '/administracion/datos-maestros/usuarios';
  submitted = false;
  verClave = false;

  roles: any[] = [];
  areas: any[] = [];
  tiposIdentificacion: any[] = [];
  generos: any[] = [];

  model: any = {
    id: null,
    id_tipo_identificacion: 1,
    numero_identificacion: '',
    primer_nombre: '',
    segundo_nombre: '',
    primer_apellido: '',
    segundo_apellido: '',
    id_genero: null,
    telefono: '',
    correo_electronico: '',
    clave: '',
    activo: true,
    super_admin: false,
    areas: [] as string[]
  };

  constructor(
    private usuariosService: UsuariosService,
    private rolesService: RolesService,
    private rolesXUsuarioService: RolesXUsuarioService,
    private areasService: AreasService,
    private tiposIdentificacionService: TiposIdentificacionService,
    private generosService: GenerosService,
    private route: ActivatedRoute,
    private router: Router,
    public permisosService: PermisosService
  ) { }

  ngOnInit(): void {
    forkJoin([
      this.rolesService.obtenerTodos(),
      this.areasService.obtenerTodos(),
      this.tiposIdentificacionService.obtenerTodos(),
      this.generosService.obtenerTodos()
    ]).subscribe({
      next: ([roles, areas, tipos, generos]: any[]) => {
        this.roles = (roles.body as any[]).map(r => ({ ...r, seleccionado: false }));
        this.areas = (areas.body as any[]).filter(a => a.activo == 1);
        this.tiposIdentificacion = tipos.body;
        this.generos = generos.body;
        this.route.params.subscribe(params => {
          this.accion = params['accion'];
          if (this.accion !== 'crear') {
            this.titulo = 'Editar Usuario';
            this.cargarUsuario(params['id']);
          }
        });
      },
      error: () => Swal.fire('Error', 'No se pudieron cargar los datos del formulario', 'error')
    });
  }

  cargarUsuario(id: string) {
    this.usuariosService.obtenerPorId(id).subscribe({
      next: (response: any) => {
        const u = response.body;
        this.model = { ...this.model, ...u, clave: '', activo: u.activo == 1, super_admin: u.super_admin == 1, areas: u.areas || [] };
        this.titulo = 'Editar Usuario: ' + [u.primer_nombre, u.primer_apellido].filter(x => x).join(' ');
      },
      error: () => Swal.fire('Error', 'No se pudo cargar el usuario', 'error')
    });
    this.rolesXUsuarioService.obtenerRolesPorUsuario(id).subscribe((response: any) => {
      const asignados = (response.body as any[]).map(r => r.id);
      this.roles.forEach(r => (r.seleccionado = asignados.includes(r.id)));
    });
  }

  tieneArea(idArea: string): boolean {
    return this.model.areas.includes(idArea);
  }

  alternarArea(idArea: string, marcado: boolean): void {
    this.model.areas = marcado ? [...this.model.areas, idArea] : this.model.areas.filter((a: string) => a !== idArea);
  }

  get esSuperAdmin(): boolean {
    return this.permisosService.esSuperAdmin();
  }

  guardar() {
    this.submitted = true;
    const m = this.model;
    if (!m.numero_identificacion?.toString().trim() || !m.primer_nombre?.trim() || !m.primer_apellido?.trim() || !m.correo_electronico?.trim()) {
      Swal.fire('Advertencia', 'Documento, primer nombre, primer apellido y correo son obligatorios', 'warning');
      return;
    }
    if (this.accion === 'crear' && (!m.clave || m.clave.trim().length < 4)) {
      Swal.fire('Advertencia', 'La clave debe tener al menos 4 caracteres', 'warning');
      return;
    }
    const data = { ...m, numero_identificacion: String(m.numero_identificacion).trim(), clave: m.clave?.trim() || null };
    const roles = this.roles.filter(r => r.seleccionado).map(r => r.id);
    const peticion = this.accion === 'crear' ? this.usuariosService.crear(data) : this.usuariosService.actualizar(data);
    peticion.subscribe({
      next: (r: any) => {
        const idUsuario = this.accion === 'crear' ? r.id : m.id;
        this.rolesXUsuarioService.sincronizarUsuario({ id_usuario: idUsuario, roles }).subscribe({
          next: () => {
            Swal.fire('Listo', this.accion === 'crear' ? `Usuario creado. Ingresa con el documento ${data.numero_identificacion}.` : 'Usuario actualizado.', 'success');
            this.volver();
          },
          error: () => Swal.fire('Atención', 'El usuario quedó guardado pero no se pudieron asignar los roles.', 'warning')
        });
      },
      error: (e: any) => Swal.fire('Error', mensajeError(e, 'No se pudo guardar el usuario'), 'error')
    });
  }

  volver() {
    this.router.navigate([this.regresar]);
  }
}

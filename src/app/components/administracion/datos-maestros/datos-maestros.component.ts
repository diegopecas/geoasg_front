import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { HeaderComponent } from '../../../common/header/header.component';
import { BuscarComponent } from '../../../common/buscar/buscar.component';
import { Router } from '@angular/router';
import { PermisosService } from '../../../services/permisos.service';
import { GrupoMenuModulo, MenuModulosService, OpcionMenuModulo } from '../../../services/menu-modulos.service';

@Component({
  selector: 'app-datos-maestros',
  standalone: true,
  imports: [CommonModule, HeaderComponent, BuscarComponent],
  templateUrl: './datos-maestros.component.html',
  styleUrl: './datos-maestros.component.scss'
})
export class DatosMaestrosComponent implements OnInit {
  titulo = "Registro de Datos Maestros";
  menuActivo: string | null = null;

  // Grupos del menú ya filtrados por permisos (fuente para render y búsqueda)
  grupos: GrupoMenuModulo[] = [];
  // Grupos visibles en pantalla (todos, o el subconjunto que coincide con la búsqueda)
  gruposVisibles: GrupoMenuModulo[] = [];
  enBusqueda = false;

  constructor(
    private router: Router,
    private menuModulosService: MenuModulosService,
    public permisosService: PermisosService
  ) { }

  ngOnInit(): void {
    this.grupos = this.menuModulosService.filtrarPorPermiso(this.menuModulosService.getDatosMaestros());
    this.gruposVisibles = this.grupos;
  }

  buscar(valor: string | null): void {
    const termino = (valor || '').trim();
    this.enBusqueda = termino.length > 0;
    this.gruposVisibles = this.enBusqueda
      ? this.menuModulosService.filtrarPorTexto(this.grupos, termino)
      : this.grupos;
  }

  trackByGrupo(_indice: number, grupo: GrupoMenuModulo): string {
    return grupo.id;
  }

  trackByOpcion(_indice: number, opcion: OpcionMenuModulo): string {
    return opcion.id;
  }

  toggleMenu(menu: string, event: Event) {
    event.stopPropagation();
    this.menuActivo = this.menuActivo === menu ? null : menu;
  }

  seleccionarOpcion(opcion: string) {
    switch (opcion) {
      case 'configuracion-ia':
        this.router.navigate(['/administracion/datos-maestros/configuracion-ia']);
        break;
      case 'apariencia':
        this.router.navigate(['/administracion/datos-maestros/apariencia']);
        break;
      case 'usuarios':
        this.router.navigate(['/administracion/datos-maestros/usuarios']);
        break;
      case 'roles':
        this.router.navigate(['/administracion/datos-maestros/roles']);
        break;
      case 'usuarios-x-rol':
        this.router.navigate(['/administracion/datos-maestros/usuarios-x-rol']);
        break;
      case 'permisos':
        this.router.navigate(['/administracion/datos-maestros/permisos']);
        break;
      case 'documentacion-sistema':
        this.router.navigate(['/administracion/datos-maestros/documentacion-sistema']);
        break;
    }
  }

  tieneAlguno(codigos: string[]): boolean {
    return codigos.some(c => this.permisosService.tienePermiso(c));
  }
}
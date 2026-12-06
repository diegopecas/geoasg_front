import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HeaderComponent } from '../../../common/header/header.component';
import { BuscarComponent } from '../../../common/buscar/buscar.component';
import { GrupoMenuModulo, MenuModulosService, OpcionMenuModulo } from '../../../services/menu-modulos.service';

/**
 * Pantalla del módulo Huella y territorio: tarjetas con submenú tomadas del catálogo
 * único (menu-modulos.service.ts). Cada opción navega a su ruta.
 */
@Component({
  selector: 'app-huella',
  standalone: true,
  imports: [CommonModule, HeaderComponent, BuscarComponent],
  templateUrl: './huella.component.html',
  styleUrl: './huella.component.scss'
})
export class HuellaComponent implements OnInit {
  titulo = 'Huella y territorio';
  menuActivo: string | null = null;

  grupos: GrupoMenuModulo[] = [];
  gruposVisibles: GrupoMenuModulo[] = [];
  enBusqueda = false;

  constructor(
    private router: Router,
    private menuModulosService: MenuModulosService
  ) { }

  ngOnInit(): void {
    this.grupos = this.menuModulosService.filtrarPorPermiso(this.menuModulosService.getGrupos('huella'));
    this.gruposVisibles = this.grupos;
    // Con una sola tarjeta se muestra abierta
    if (this.grupos.length === 1) {
      this.menuActivo = this.grupos[0].id;
    }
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

  seleccionarOpcion(opcion: OpcionMenuModulo) {
    if (opcion.ruta) {
      this.router.navigate([opcion.ruta]);
    }
  }
}

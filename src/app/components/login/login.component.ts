import { Component, OnInit } from '@angular/core';
import { UsuariosService } from '../../services/usuarios.service';
import { AuthMasterService } from '../../services/auth-master.service';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InstitucionConfigService } from '../../services/institucion-config.service';
import { AuthService } from '../../services/auth.service';
import { AparienciaService } from '../../services/apariencia.service';
import { AutenticacionService } from '../../services/autenticacion.service';
import * as QRCode from 'qrcode';

interface Tenant {
  id: string;
  codigo: string;
  nombre: string;
  logo_url?: string;
}

/**
 * Login de GeoASG: pre-login en la master para saber a qué empresas tiene acceso
 * el usuario y luego usuario y clave contra la base del tenant escogido.
 * Si el usuario tiene segundo factor (o la empresa lo exige) se pide el código
 * de la app autenticadora. El botón Entrar con Microsoft aparece si la última
 * empresa (o la que viene en la dirección) lo tiene activo.
 */
@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class LoginComponent implements OnInit {
  public usuario: string = '';
  public password: string = '';
  public showPassword: boolean = false;
  public isLoading: boolean = false;

  public mostrarSelectorTenant: boolean = false;
  public tenantsDisponibles: Tenant[] = [];
  public tenantSeleccionado: Tenant | null = null;

  public logoGenialisis: string = '/assets/images/logo-geoasg.png';
  public currentYear: number = new Date().getFullYear();

  public logoBasicoUrl: string = '';
  public nombreInstitucion: string = 'GeoASG';

  public fondoUrl: string = '';

  // Segundo factor
  public pasoMfa: boolean = false;
  public mfaToken: string = '';
  public mfaConfigurado: boolean = true;
  public mfaSecreto: string = '';
  public mfaQr: string = '';
  public codigoMfa: string = '';

  // Inicio con Microsoft
  public tenantSso: string = '';

  constructor(
    private usuariosService: UsuariosService,
    private authMasterService: AuthMasterService,
    private router: Router,
    private institucionConfigService: InstitucionConfigService,
    private authService: AuthService,
    private aparienciaService: AparienciaService,
    private autenticacionService: AutenticacionService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.authService.limpiarSesion();
    this.cargarFondoUltimoTenant();
    const q = this.route.snapshot.queryParamMap;
    const tenantUrl = (q.get('tenant') || '').replace(/[^a-z0-9_-]/gi, '');
    if (q.get('sso') && tenantUrl) {
      this.canjearSso(q.get('sso') as string, tenantUrl);
    } else if (q.get('sso_error')) {
      this.aviso('No se pudo entrar con Microsoft', q.get('sso_error') as string, 'warning');
    }
    this.revisarSso(tenantUrl || this.institucionConfigService.getUltimoTenantCodigo() || '');
  }

  /** Muestra el botón de Microsoft si esa empresa lo tiene activo. */
  private revisarSso(tenant: string): void {
    if (!tenant) return;
    this.autenticacionService.estadoSso(tenant).subscribe({
      next: (r: any) => (this.tenantSso = r?.activo == 1 ? tenant : ''),
      error: () => (this.tenantSso = '')
    });
  }

  entrarConMicrosoft(): void {
    window.location.href = this.autenticacionService.urlInicioSso(this.tenantSso);
  }

  private canjearSso(codigo: string, tenant: string): void {
    this.isLoading = true;
    this.institucionConfigService.setTenantManual(tenant, tenant);
    this.autenticacionService.canjearSso(codigo).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.completarIngreso(response[0]);
      },
      error: () => {
        this.isLoading = false;
        this.aviso('No se pudo entrar con Microsoft', 'El ingreso venció. Intenta de nuevo.', 'warning');
      }
    });
  }

  // Logo básico de una empresa de la lista (el suyo o el general): lo sirve el back.
  logoBasicoDe(codigo: string): string {
    return this.aparienciaService.urlLogo(codigo, 'logo_basico');
  }

  // Fondo de la última empresa que entró en este equipo; sin empresa, el general.
  private cargarFondoUltimoTenant(): void {
    const ultimoCodigo = this.institucionConfigService.getUltimoTenantCodigo();
    this.aparienciaService.fondoDeInstitucion(ultimoCodigo).then((url) => (this.fondoUrl = url));
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  ingresar(): void {
    if (!this.usuario || !this.password) {
      this.aviso('Campos incompletos', 'Por favor ingresa tu usuario y contraseña', 'warning');
      return;
    }

    this.isLoading = true;

    this.authMasterService.preLogin(this.usuario).subscribe({
      next: (response) => {
        if (response.cantidad === 0) {
          this.isLoading = false;
          this.aviso('Usuario no encontrado', 'No existe una cuenta asociada a este usuario', 'error');
          return;
        }

        if (response.cantidad === 1) {
          this.seleccionarTenantYContinuar(response.tenants[0]);
        } else {
          this.isLoading = false;
          this.tenantsDisponibles = response.tenants;
          this.mostrarSelectorTenant = true;
        }
      },
      error: () => {
        this.isLoading = false;
        this.aviso('Error de conexión', 'No se pudo conectar con el servidor', 'error');
      }
    });
  }

  seleccionarTenant(tenant: Tenant): void {
    this.tenantSeleccionado = tenant;
  }

  confirmarSeleccionTenant(): void {
    if (this.tenantSeleccionado) {
      this.mostrarSelectorTenant = false;
      this.isLoading = true;
      this.seleccionarTenantYContinuar(this.tenantSeleccionado);
    }
  }

  cerrarSelectorTenant(): void {
    this.mostrarSelectorTenant = false;
    this.tenantsDisponibles = [];
    this.tenantSeleccionado = null;
  }

  private seleccionarTenantYContinuar(tenant: Tenant): void {
    this.institucionConfigService.setTenantManual(tenant.codigo, tenant.nombre);
    this.nombreInstitucion = tenant.nombre;
    this.logoBasicoUrl = this.aparienciaService.urlLogo(tenant.codigo, 'logo_basico');

    this.usuariosService.autenticacion({ usuario: this.usuario, clave: this.password }).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        const data = response[0];

        if (data?.error && data?.code === 'USER_INACTIVE') {
          this.aviso('Usuario inactivo', 'Tu cuenta no está activa en esta empresa. Contacta al administrador.', 'warning');
          return;
        }

        if (!data) {
          this.aviso('Contraseña incorrecta', 'La contraseña ingresada no es válida', 'error');
          return;
        }

        if (data.requiere_mfa) {
          this.iniciarPasoMfa(data);
          return;
        }

        this.completarIngreso(data);
      },
      error: () => {
        this.isLoading = false;
        this.aviso('Error de conexión', 'No se pudo conectar con el servidor', 'error');
      }
    });
  }

  /** Pide el código; si aún no lo tiene configurado, muestra el QR para escanearlo. */
  private iniciarPasoMfa(data: any): void {
    this.pasoMfa = true;
    this.mfaToken = data.mfa_token;
    this.mfaConfigurado = !!data.mfa_configurado;
    this.codigoMfa = '';
    this.mfaSecreto = data.secreto || '';
    this.mfaQr = '';
    if (data.uri) {
      QRCode.toDataURL(data.uri, { width: 220, margin: 1 }).then((url: string) => (this.mfaQr = url));
    }
  }

  verificarMfa(): void {
    const codigo = (this.codigoMfa || '').replace(/\D/g, '');
    if (codigo.length !== 6) {
      this.aviso('Código incompleto', 'Escribe los 6 números que muestra la app autenticadora', 'warning');
      return;
    }
    this.isLoading = true;
    this.autenticacionService.verificarMfaLogin(this.mfaToken, codigo).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.completarIngreso(response[0]);
      },
      error: (e: any) => {
        this.isLoading = false;
        const vencido = e?.status === 401 && /venci|intentos/i.test(e?.error?.error || '');
        this.aviso(vencido ? 'Vuelve a ingresar' : 'Código incorrecto', e?.error?.error || 'No se pudo validar el código', 'error');
        if (vencido) this.cancelarMfa();
      }
    });
  }

  cancelarMfa(): void {
    this.pasoMfa = false;
    this.mfaToken = '';
    this.codigoMfa = '';
    this.password = '';
  }

  private completarIngreso(data: any): void {
    if (!data?.token) {
      this.aviso('No se pudo ingresar', 'Intenta de nuevo', 'error');
      return;
    }
    this.authService.reemplazarToken(data.token);
    this.authService.guardarSesion(data);
    this.entrarAlMenu();
  }

  mostrarAyudaContrasena(): void {
    Swal.fire({
      title: '¿Olvidaste tu contraseña?',
      text: 'Para recuperar tu contraseña contacta al administrador de GeoASG de tu empresa; él puede restablecerla.',
      icon: 'info',
      iconColor: 'var(--color-principal, #667eea)',
      confirmButtonText: 'Entendido',
      confirmButtonColor: 'var(--color-principal, #667eea)',
    });
  }

  private aviso(titulo: string, texto: string, icono: 'warning' | 'error' | 'info'): void {
    Swal.fire({
      title: titulo,
      text: texto,
      icon: icono,
      confirmButtonText: 'Entendido',
      confirmButtonColor: 'var(--color-principal, #667eea)',
    });
  }

  private entrarAlMenu(): void {
    this.institucionConfigService
      .cargarConfiguracionTenant()
      .then(() => this.router.navigate(['/menu']))
      .catch(() => this.router.navigate(['/menu']));
  }
}

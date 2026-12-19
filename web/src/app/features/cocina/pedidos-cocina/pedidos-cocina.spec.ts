import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { UsuarioSesion } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { CocinaApi } from '../cocina-api';
import { PedidoCocina } from '../cocina.models';
import { crearPedidosCocinaDePrueba } from '../datos-prueba';
import { PedidosCocina } from './pedidos-cocina';

/** CocinaApi de pruebas: devuelve lo que se configure en `respuesta` y cuenta las llamadas. */
class CocinaApiFalsa extends CocinaApi {
  llamadas = 0;
  respuesta: () => Observable<PedidoCocina[]> = () => of([]);

  override pedidosActivos(): Observable<PedidoCocina[]> {
    this.llamadas++;
    return this.respuesta();
  }
}

/** Chef de la sesión en las pruebas (mismo id que la chef de los datos de prueba). */
const chefSesion: UsuarioSesion = {
  idEmpleado: 3,
  nombre: 'Chef de prueba',
  correo: 'chef@resttec.test',
  rol: 'CHEF',
  idRestaurante: 1,
};

describe('PedidosCocina', () => {
  let fixture: ComponentFixture<PedidosCocina>;
  let api: CocinaApiFalsa;
  let dom: HTMLElement;

  async function iniciar(respuesta: () => Observable<PedidoCocina[]>): Promise<void> {
    api = new CocinaApiFalsa();
    api.respuesta = respuesta;
    TestBed.configureTestingModule({
      imports: [PedidosCocina],
      providers: [
        { provide: CocinaApi, useValue: api },
        { provide: AuthService, useValue: { usuario: signal(chefSesion) } },
      ],
    });
    fixture = TestBed.createComponent(PedidosCocina);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const textos = (selector: string, raiz: ParentNode = dom) =>
    Array.from(raiz.querySelectorAll(selector)).map((e) => e.textContent?.replace(/\s+/g, ' ').trim() ?? '');

  const grupo = (tipo: string) => dom.querySelector(`.grupo[data-tipo="${tipo}"]`) as HTMLElement;

  it('muestra los grupos sin asignar, mis pedidos y los del otro chef, con su cantidad', async () => {
    await iniciar(() => of(crearPedidosCocinaDePrueba(Date.now())));
    expect(textos('.grupo__titulo')).toEqual(['Sin asignar 2', 'Mis pedidos 2', 'Carlos Solano 1']);
    expect(textos('.resumen')[0]).toContain('5 pedidos activos');
  });

  it('ordena los pedidos de cada grupo del primero al último solicitado', async () => {
    await iniciar(() => of(crearPedidosCocinaDePrueba(Date.now())));
    expect(textos('.pedido-numero', grupo('SIN_ASIGNAR'))).toEqual(['#1041', '#1045']);
    expect(textos('.pedido-numero', grupo('MIOS'))).toEqual(['#1043', '#1044']);
    expect(textos('.pedido-numero', grupo('OTRO_CHEF'))).toEqual(['#1042']);
  });

  it('muestra en cada tarjeta la mesa, los comensales, el estado y los platos', async () => {
    await iniciar(() => of(crearPedidosCocinaDePrueba(Date.now())));
    const tarjeta = grupo('MIOS').querySelectorAll('.tarjeta')[1];
    expect(textos('.tarjeta__datos', tarjeta)).toEqual(['Mesa 2 · 2 comensales']);
    expect(textos('.estado-pedido', tarjeta)).toEqual(['En preparación']);
    expect(textos('.tarjeta__hora .hace', tarjeta)).toEqual(['hace 12 min']);
    expect(textos('.plato > span:first-child', tarjeta)).toEqual([
      '1 × Casado',
      '1 × Arroz con pollo',
      '2 × Cerveza nacional',
    ]);
    // Solo la cerveza está marcada como lista.
    expect(textos('.plato--listo > span:first-child', tarjeta)).toEqual(['2 × Cerveza nacional']);
    expect(textos('.plato__listo', tarjeta)).toEqual(['Listo']);
  });

  it('muestra el nombre del chef de la sesión debajo de "Mis pedidos"', async () => {
    await iniciar(() => of(crearPedidosCocinaDePrueba(Date.now())));
    expect(textos('.grupo__chef', grupo('MIOS'))).toEqual(['María Fernández']);
  });

  it('avisa cuando un grupo está vacío sin ocultarlo', async () => {
    await iniciar(() => of([]));
    expect(textos('.grupo__vacio')).toEqual([
      'No hay pedidos esperando chef.',
      'No tienes pedidos asignados.',
    ]);
    expect(dom.querySelectorAll('.tarjeta')).toHaveLength(0);
    expect(textos('.resumen')[0]).toContain('0 pedidos activos');
  });

  it('muestra un aviso mientras carga', async () => {
    const pendiente = new Subject<PedidoCocina[]>();
    await iniciar(() => pendiente);
    expect(dom.querySelector('[role="status"]')?.textContent).toContain('Cargando');
    pendiente.next([]);
    pendiente.complete();
    await fixture.whenStable();
    expect(dom.querySelector('[role="status"]')).toBeNull();
  });

  it('si falla la carga, muestra un mensaje amigable y permite reintentar', async () => {
    let falla = true;
    await iniciar(() =>
      falla ? throwError(() => new Error('500')) : of(crearPedidosCocinaDePrueba(Date.now())),
    );
    const alerta = dom.querySelector('[role="alert"]');
    expect(alerta?.textContent).toContain('No se pudieron cargar los pedidos de la cocina');
    expect(alerta?.textContent).not.toContain('500');

    falla = false;
    (alerta?.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(api.llamadas).toBe(2);
    expect(dom.querySelector('[role="alert"]')).toBeNull();
    expect(dom.querySelectorAll('.tarjeta')).toHaveLength(5);
  });
});

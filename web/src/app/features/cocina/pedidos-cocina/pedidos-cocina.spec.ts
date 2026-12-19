import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { UsuarioSesion } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { CocinaApi, ErrorCocina } from '../cocina-api';
import { PedidoCocina } from '../cocina.models';
import { CHEF_SESION_PRUEBA, OTRO_CHEF_PRUEBA, crearPedidosCocinaDePrueba } from '../datos-prueba';
import { PedidosCocina } from './pedidos-cocina';

/** CocinaApi de pruebas: devuelve lo que se configure y cuenta las llamadas. */
class CocinaApiFalsa extends CocinaApi {
  llamadas = 0;
  tomados: number[] = [];
  respuesta: () => Observable<PedidoCocina[]> = () => of([]);
  tomar: (idPedido: number) => Observable<PedidoCocina> = () =>
    throwError(() => new Error('sin configurar'));

  override pedidosActivos(): Observable<PedidoCocina[]> {
    this.llamadas++;
    return this.respuesta();
  }

  override tomarPedido(idPedido: number): Observable<PedidoCocina> {
    this.tomados.push(idPedido);
    return this.tomar(idPedido);
  }
}

/** Un pedido de los datos de prueba, ya asignado a la chef de la sesión. */
function tomadoPorMi(lista: PedidoCocina[], idPedido: number): PedidoCocina {
  const pedido = lista.find((p) => p.idPedido === idPedido)!;
  return { ...pedido, chef: { ...CHEF_SESION_PRUEBA }, estado: 'EN_PREPARACION' };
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

  describe('tomar pedido (AB#88)', () => {
    const botones = () =>
      Array.from(dom.querySelectorAll<HTMLButtonElement>('button.tomar'));

    it('solo los pedidos sin asignar tienen el botón "Tomar pedido"', async () => {
      await iniciar(() => of(crearPedidosCocinaDePrueba(Date.now())));
      expect(botones()).toHaveLength(2);
      expect(grupo('SIN_ASIGNAR').querySelectorAll('button.tomar')).toHaveLength(2);
      expect(grupo('MIOS').querySelector('button.tomar')).toBeNull();
      expect(grupo('OTRO_CHEF').querySelector('button.tomar')).toBeNull();
      expect(botones()[1].getAttribute('aria-label')).toBe('Tomar el pedido 1045');
    });

    it('al tomarlo, el pedido pasa a "Mis pedidos" en preparación y se muestra un aviso', async () => {
      const datos = crearPedidosCocinaDePrueba(Date.now());
      await iniciar(() => of(datos));
      api.tomar = (id) => of(tomadoPorMi(datos, id));

      botones()[1].click();
      await fixture.whenStable();

      expect(api.tomados).toEqual([1045]);
      expect(textos('.pedido-numero', grupo('SIN_ASIGNAR'))).toEqual(['#1041']);
      expect(textos('.pedido-numero', grupo('MIOS'))).toEqual(['#1043', '#1044', '#1045']);
      const tarjeta = grupo('MIOS').querySelectorAll('.tarjeta')[2];
      expect(textos('.estado-pedido', tarjeta)).toEqual(['En preparación']);
      expect(textos('.alert-success')).toEqual(['Tomaste el pedido #1045. Ya está en tus pedidos.']);
    });

    it('mientras toma un pedido bloquea los botones y no permite tomar dos a la vez', async () => {
      const datos = crearPedidosCocinaDePrueba(Date.now());
      await iniciar(() => of(datos));
      const pendiente = new Subject<PedidoCocina>();
      api.tomar = () => pendiente;

      const [primero, segundo] = botones();
      primero.click();
      fixture.detectChanges();
      expect(primero.textContent).toContain('Tomando…');
      expect(botones().every((b) => b.disabled)).toBe(true);

      segundo.click();
      expect(api.tomados).toEqual([1041]);

      pendiente.next(tomadoPorMi(datos, 1041));
      pendiente.complete();
      await fixture.whenStable();
      expect(botones()).toHaveLength(1);
      expect(botones()[0].disabled).toBe(false);
    });

    it('si otro chef lo tomó primero, lo dice y recarga la lista', async () => {
      const datos = crearPedidosCocinaDePrueba(Date.now());
      let actual = datos;
      await iniciar(() => of(actual));
      api.tomar = (id) => {
        // Mientras tanto, Carlos tomó el pedido.
        actual = datos.map((p) =>
          p.idPedido === id ? { ...p, chef: { ...OTRO_CHEF_PRUEBA }, estado: 'EN_PREPARACION' } : p,
        );
        return throwError(() => new ErrorCocina(`Carlos Solano ya tomó el pedido #${id}.`));
      };

      botones()[0].click();
      await fixture.whenStable();

      expect(textos('.alert-warning')).toEqual(['Carlos Solano ya tomó el pedido #1041.']);
      expect(api.llamadas).toBe(2);
      expect(textos('.pedido-numero', grupo('SIN_ASIGNAR'))).toEqual(['#1045']);
      expect(textos('.pedido-numero', grupo('OTRO_CHEF'))).toEqual(['#1041', '#1042']);
      expect(botones().every((b) => !b.disabled)).toBe(true);
    });

    it('ante un error inesperado muestra un mensaje amigable, sin detalles técnicos', async () => {
      await iniciar(() => of(crearPedidosCocinaDePrueba(Date.now())));
      api.tomar = () => throwError(() => new Error('HTTP 500 Internal Server Error'));

      botones()[0].click();
      await fixture.whenStable();

      const mensaje = textos('.alert-warning')[0];
      expect(mensaje).toBe('No se pudo tomar el pedido #1041. Intenta de nuevo.');
      expect(mensaje).not.toContain('500');
      expect(dom.querySelector('.alert-success')).toBeNull();
    });
  });
});

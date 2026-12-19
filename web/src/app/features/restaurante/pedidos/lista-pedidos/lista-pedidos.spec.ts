import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { crearPedidosDePrueba } from '../datos-prueba';
import { PedidosApi } from '../pedidos-api';
import { Factura, PedidoActivo } from '../pedidos.models';
import { ListaPedidos } from './lista-pedidos';

/** PedidosApi de pruebas: devuelve lo que se configure en `respuesta` y cuenta las llamadas. */
class PedidosApiFalsa extends PedidosApi {
  llamadas = 0;
  respuesta: () => Observable<PedidoActivo[]> = () => of([]);

  override pedidosActivos(): Observable<PedidoActivo[]> {
    this.llamadas++;
    return this.respuesta();
  }

  override pedido(): Observable<PedidoActivo> {
    throw new Error('No se usa en esta vista');
  }

  override generarFactura(): Observable<Factura> {
    throw new Error('No se usa en esta vista');
  }

  override factura(): Observable<Factura> {
    throw new Error('No se usa en esta vista');
  }

  override facturasDelPedido(): Observable<Factura[]> {
    throw new Error('No se usa en esta vista');
  }
}

describe('ListaPedidos', () => {
  let fixture: ComponentFixture<ListaPedidos>;
  let api: PedidosApiFalsa;
  let dom: HTMLElement;

  async function iniciar(respuesta: () => Observable<PedidoActivo[]>): Promise<void> {
    api = new PedidosApiFalsa();
    api.respuesta = respuesta;
    TestBed.configureTestingModule({
      imports: [ListaPedidos],
      providers: [provideRouter([]), { provide: PedidosApi, useValue: api }],
    });
    fixture = TestBed.createComponent(ListaPedidos);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const textos = (selector: string) =>
    Array.from(dom.querySelectorAll(selector)).map((e) => e.textContent?.trim() ?? '');

  it('muestra los pedidos del primero al último solicitado', async () => {
    await iniciar(() => of(crearPedidosDePrueba(Date.now())));
    expect(textos('.pedido-numero')).toEqual([
      '#1038',
      '#1039',
      '#1040',
      '#1041',
      '#1042',
      '#1043',
      '#1044',
      '#1045',
    ]);
    expect(dom.querySelector('.resumen')?.textContent).toContain('8');
  });

  it('muestra "Sin asignar" cuando ningún chef tomó el pedido y el nombre del estado', async () => {
    await iniciar(() => of(crearPedidosDePrueba(Date.now())));
    expect(textos('.sin-asignar')).toHaveLength(2);
    expect(textos('.estado-pedido')).toContain('En preparación');
    expect(textos('.estado-pedido')).toContain('Pendiente');
    expect(textos('.estado-pedido')).toContain('Listo');
  });

  it('muestra cuánto falta por facturar si el pedido ya tiene una factura parcial', async () => {
    await iniciar(() => of(crearPedidosDePrueba(Date.now())));
    const fila = Array.from(dom.querySelectorAll('tbody tr')).find((tr) =>
      tr.textContent?.includes('#1038'),
    )!;
    expect(fila.textContent).toContain('Falta');
  });

  it('solo los pedidos entregados tienen el botón Facturar, con el enlace a su pedido', async () => {
    await iniciar(() => of(crearPedidosDePrueba(Date.now())));
    const enlaces = Array.from(dom.querySelectorAll<HTMLAnchorElement>('tbody a'));
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual([
      '/restaurante/pedidos/1038/facturar',
      '/restaurante/pedidos/1039/facturar',
      '/restaurante/pedidos/1040/facturar',
    ]);
    expect(textos('tbody .sin-entregar')).toContain('Sin entregar');
  });

  it('muestra un mensaje cuando no hay pedidos activos', async () => {
    await iniciar(() => of([]));
    expect(dom.textContent).toContain('No hay pedidos activos');
    expect(dom.querySelector('table')).toBeNull();
  });

  it('muestra el estado de carga mientras la API no responde', async () => {
    const pendiente = new Subject<PedidoActivo[]>();
    await iniciar(() => pendiente);
    expect(dom.querySelector('[role=status]')?.textContent).toContain('Cargando');
    pendiente.next([]);
    await fixture.whenStable();
    expect(dom.querySelector('[role=status]')).toBeNull();
  });

  it('si la API falla muestra un error sin excepción y Reintentar vuelve a cargar', async () => {
    await iniciar(() => throwError(() => new Error('sin red')));
    expect(dom.querySelector('[role=alert]')?.textContent).toContain('No se pudieron cargar');

    api.respuesta = () => of(crearPedidosDePrueba(Date.now()));
    dom.querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    await fixture.whenStable();

    expect(api.llamadas).toBe(2);
    expect(dom.querySelector('[role=alert]')).toBeNull();
    expect(textos('.pedido-numero')).toHaveLength(8);
  });
});

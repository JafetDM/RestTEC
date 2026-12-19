import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { PedidosApi, PedidosApiPrueba } from '../../pedidos/pedidos-api';
import { Factura } from '../../pedidos/pedidos.models';
import { SeleccionFactura } from './seleccion-factura';

describe('SeleccionFactura', () => {
  let fixture: ComponentFixture<SeleccionFactura>;
  let api: PedidosApiPrueba;
  let dom: HTMLElement;

  async function iniciar(idPedido: string): Promise<void> {
    api = new PedidosApiPrueba();
    TestBed.configureTestingModule({
      imports: [SeleccionFactura],
      providers: [
        provideRouter([]),
        { provide: PedidosApi, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ idPedido }) } },
        },
      ],
    });
    fixture = TestBed.createComponent(SeleccionFactura);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const fila = (plato: string) =>
    Array.from(dom.querySelectorAll('tbody tr')).find((tr) => tr.textContent?.includes(plato))!;

  async function clic(elemento: Element | null): Promise<void> {
    (elemento as HTMLButtonElement).click();
    await fixture.whenStable();
  }

  const botonGenerar = () =>
    Array.from(dom.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes('Generar factura'),
    )!;

  const total = () => dom.querySelector('.total__monto')?.textContent?.replace(/\s/g, '');

  it('muestra los platos con lo pedido, lo facturado y lo pendiente', async () => {
    await iniciar('1038');
    expect(dom.querySelector('h1')?.textContent).toContain('#1038');
    expect(fila('Café chorreado').textContent).toContain('de 2 pendientes');
    expect(fila('Olla de carne').textContent).toContain('Ya facturado');
    expect(botonGenerar().disabled).toBe(true);
  });

  it('lista las facturas que ya tiene el pedido, con enlace a cada una', async () => {
    await iniciar('1038');
    const enlaces = Array.from(dom.querySelectorAll<HTMLAnchorElement>('.facturas a'));
    expect(enlaces.map((a) => a.textContent?.trim())).toEqual(['Factura N.º 57']);
    expect(enlaces[0].getAttribute('href')).toBe('/restaurante/facturas/300');
  });

  it('el + y el − cambian la cantidad sin pasarse de lo pendiente y actualizan el total', async () => {
    await iniciar('1038');
    const mas = fila('Café chorreado').querySelector('[aria-label^="Agregar"]')!;
    await clic(mas);
    await clic(mas);
    expect((mas as HTMLButtonElement).disabled).toBe(true);
    expect(total()).toBe('₡2000');

    await clic(fila('Café chorreado').querySelector('[aria-label^="Quitar"]'));
    expect(total()).toBe('₡1000');
    expect(botonGenerar().disabled).toBe(false);
  });

  it('si se escribe una cantidad mayor a lo pendiente la corrige', async () => {
    await iniciar('1038');
    const campo = fila('Arroz con pollo').querySelector<HTMLInputElement>('input')!;
    campo.value = '50';
    campo.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(campo.value).toBe('2');
    expect(total()).toBe('₡8400');
  });

  it('genera la factura, muestra el consecutivo y deja lo no elegido pendiente', async () => {
    await iniciar('1040');
    await clic(fila('Sopa de albóndigas').querySelector('[aria-label^="Agregar"]'));
    await clic(botonGenerar());

    expect(dom.querySelector('.alert-success')?.textContent).toContain('N.º 58');
    expect(dom.querySelector('.alert-success a')?.getAttribute('href')).toBe(
      '/restaurante/facturas/301',
    );
    expect(
      Array.from(dom.querySelectorAll('.facturas a')).map((a) => a.textContent?.trim()),
    ).toEqual(['Factura N.º 58']);
    expect(fila('Sopa de albóndigas').textContent).toContain('de 1 pendiente');
    expect(fila('Sopa de mondongo').textContent).toContain('de 1 pendiente');
    expect(total()).toBe('₡0');
  });

  it('Seleccionar todo lo pendiente y facturar deja el pedido completo', async () => {
    await iniciar('1040');
    await clic(
      Array.from(dom.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Seleccionar todo'),
      )!,
    );
    expect(total()).toBe('₡14000');
    await clic(botonGenerar());
    expect(dom.textContent).toContain('ya están facturados');
    expect(dom.querySelector('.total')).toBeNull();
  });

  it('no permite facturar un pedido que no se ha entregado', async () => {
    await iniciar('1042');
    expect(dom.querySelector('.alert-warning')?.textContent).toContain(
      'todavía no se ha entregado',
    );
    expect(dom.querySelector('tbody input')).toBeNull();
    expect(dom.querySelector('.total')).toBeNull();
  });

  it('muestra un error claro si el pedido no existe o el número no es válido', async () => {
    await iniciar('9999');
    expect(dom.querySelector('[role=alert]')?.textContent).toContain('No existe el pedido #9999');

    TestBed.resetTestingModule();
    await iniciar('abc');
    expect(dom.querySelector('[role=alert]')?.textContent).toContain('no es válido');
  });

  it('si falla la generación muestra el error y no cambia nada', async () => {
    await iniciar('1040');
    api.generarFactura = () => throwError(() => new Error('sin red'));
    await clic(fila('Sopa de mondongo').querySelector('[aria-label^="Agregar"]'));
    await clic(botonGenerar());
    expect(dom.querySelector('.pie [role=alert]')?.textContent).toContain(
      'No se pudo generar la factura',
    );
    expect(total()).toBe('₡4800');
  });

  it('mientras se genera, el botón se deshabilita para evitar facturas dobles', async () => {
    await iniciar('1040');
    const respuesta = new Subject<Factura>();
    let llamadas = 0;
    api.generarFactura = () => {
      llamadas++;
      return respuesta;
    };
    await clic(fila('Sopa de mondongo').querySelector('[aria-label^="Agregar"]'));
    const boton = botonGenerar();
    await clic(boton);
    await clic(boton);
    expect(llamadas).toBe(1);
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Generando');
  });
});

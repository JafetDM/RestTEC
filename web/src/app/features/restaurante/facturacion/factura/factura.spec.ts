import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PedidosApi, PedidosApiPrueba } from '../../pedidos/pedidos-api';
import { FacturaVista } from './factura';

describe('FacturaVista', () => {
  let fixture: ComponentFixture<FacturaVista>;
  let api: PedidosApiPrueba;
  let dom: HTMLElement;

  /** `idFactura` puede ser una función para leerlo después de `preparar` (facturas recién generadas). */
  async function iniciar(
    idFactura: string | (() => string),
    preparar?: (api: PedidosApiPrueba) => Promise<void>,
  ): Promise<void> {
    api = new PedidosApiPrueba();
    await preparar?.(api);
    const id = typeof idFactura === 'function' ? idFactura() : idFactura;
    TestBed.configureTestingModule({
      imports: [FacturaVista],
      providers: [
        provideRouter([]),
        { provide: PedidosApi, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ idFactura: id }) } },
        },
      ],
    });
    fixture = TestBed.createComponent(FacturaVista);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const texto = (selector: string) =>
    dom.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  it('muestra el consecutivo, el restaurante, la fecha, la hora, el cliente y la mesa', async () => {
    await iniciar('300');
    expect(texto('h1')).toBe('Factura N.º 57');
    expect(texto('.tiquete__restaurante')).toBe('RestTEC Cartago Centro');
    expect(texto('.tiquete__datos')).toMatch(/Fecha\s*\d{2}\/\d{2}\/\d{4}/);
    expect(texto('.tiquete__datos')).toMatch(/Hora\s*\d{2}:\d{2}/);
    expect(texto('.tiquete__datos')).toContain('#1038 · Mesa 7');
    expect(texto('.tiquete__datos')).toContain('Andrés Quesada Rojas · 3-0456-0789');
  });

  it('muestra los platos incluidos con su subtotal y el monto total', async () => {
    await iniciar('300');
    const filas = Array.from(dom.querySelectorAll('tbody tr')).map((tr) =>
      tr.textContent?.replace(/\s+/g, ''),
    );
    expect(filas).toEqual(['2Olladecarne₡5200₡10400', '2Caféchorreado₡1000₡2000']);
    expect(texto('.tiquete__total')?.replace(/\s/g, '')).toBe('₡12400');
  });

  it('muestra una factura recién generada', async () => {
    let id = '';
    await iniciar(
      () => id,
      async (a) => {
        id = String(
          (await firstValueFrom(a.generarFactura(1040, [{ idPlato: 6, cantidad: 1 }]))).idFactura,
        );
      },
    );
    expect(texto('h1')).toBe('Factura N.º 58');
    expect(texto('.tiquete__total')?.replace(/\s/g, '')).toBe('₡4800');
  });

  it('el botón Imprimir abre la impresión del navegador', async () => {
    await iniciar('300');
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    Array.from(dom.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('Imprimir'))!
      .click();
    expect(imprimir).toHaveBeenCalledOnce();
  });

  it('muestra un error claro si la factura no existe o el número no es válido', async () => {
    await iniciar('999');
    expect(texto('[role=alert]')).toContain('No existe la factura 999');

    TestBed.resetTestingModule();
    await iniciar('abc');
    expect(texto('[role=alert]')).toContain('no es válido');
  });
});

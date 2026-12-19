import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, throwError } from 'rxjs';
import { ErrorPlatos, PlatosApi, PlatosApiPrueba } from '../platos-api';
import { AvisosPlatos } from '../platos-avisos';
import { Plato } from '../platos.models';
import { FormularioPlato } from './formulario-plato';

describe('FormularioPlato', () => {
  let fixture: ComponentFixture<FormularioPlato>;
  let api: PlatosApiPrueba;
  let dom: HTMLElement;
  let navegar: ReturnType<typeof vi.spyOn>;

  async function iniciar(idPlato: string | null = null, configurar?: (api: PlatosApiPrueba) => void): Promise<void> {
    api = new PlatosApiPrueba();
    configurar?.(api);
    TestBed.configureTestingModule({
      imports: [FormularioPlato],
      providers: [
        provideRouter([]),
        { provide: PlatosApi, useValue: api },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(idPlato ? { idPlato } : {}) } },
        },
      ],
    });
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(FormularioPlato);
    dom = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const campo = <T extends HTMLElement = HTMLInputElement>(sel: string) => dom.querySelector<T>(sel)!;
  const texto = (sel: string) => dom.querySelector(sel)?.textContent?.trim() ?? null;
  const casilla = (grupo: string, nombre: string) =>
    [...dom.querySelectorAll<HTMLLabelElement>(`${grupo} .opcion`)]
      .find((l) => l.textContent!.trim() === nombre)!
      .querySelector('input')!;

  async function escribir(sel: string, valor: string): Promise<void> {
    const el = campo<HTMLInputElement | HTMLTextAreaElement>(sel);
    el.value = valor;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function marcar(grupo: string, nombre: string, valor = true): Promise<void> {
    const c = casilla(grupo, nombre);
    c.checked = valor;
    c.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function guardar(): Promise<void> {
    campo<HTMLButtonElement>('button[type=submit]').click();
    await fixture.whenStable();
  }

  async function llenarValido(nombre = 'Arroz con camarones'): Promise<void> {
    await escribir('#nombre', nombre);
    await escribir('#descripcion', 'Arroz con camarones y papas tostadas.');
    await escribir('#calorias', '650');
    await escribir('#tiempoPreparacion', '25');
    await marcar('.hoja__categorias', 'Almuerzos');
    await marcar('.hoja__ingredientes', 'Arroz');
    await marcar('.hoja__ingredientes', 'Papas tostadas');
  }

  describe('crear', () => {
    it('muestra el formulario vacío con las 11 categorías y los ingredientes', async () => {
      await iniciar();
      expect(texto('h1')).toBe('Nuevo plato');
      expect(dom.querySelectorAll('.hoja__categorias .opcion')).toHaveLength(11);
      expect(dom.querySelectorAll('.hoja__ingredientes .opcion').length).toBeGreaterThan(30);
      expect(texto('button[type=submit]')).toBe('Crear plato');
      expect(texto('#ingredientes-resumen')).toBe('Todavía no elegiste ingredientes.');
    });

    it('guardar vacío marca todos los campos y no llama a la API', async () => {
      await iniciar();
      const crear = vi.spyOn(api, 'crear');
      await guardar();
      expect(texto('[role=alert]')).toContain('Revisa los campos marcados');
      expect(texto('#nombre-error')).toBe('Escribe el nombre del plato.');
      expect(texto('#descripcion-error')).toBe('Escribe qué lleva el plato.');
      expect(texto('#calorias-error')).toBe('Escribe las calorías.');
      expect(texto('#tiempo-error')).toBe('Escribe el tiempo de preparación.');
      expect(texto('#categorias-error')).toBe('Elige al menos una categoría.');
      expect(texto('#ingredientes-error')).toBe('Elige al menos un ingrediente.');
      expect(crear).not.toHaveBeenCalled();
    });

    it.each([
      ['#calorias', '-5', '#calorias-error', 'entero entre 0 y 5000'],
      ['#calorias', '12.5', '#calorias-error', 'entero entre 0 y 5000'],
      ['#tiempoPreparacion', '0', '#tiempo-error', 'entre 1 y 240'],
      ['#tiempoPreparacion', '500', '#tiempo-error', 'entre 1 y 240'],
      ['#nombre', '   ', '#nombre-error', 'Escribe el nombre'],
    ])('valida %s = "%s"', async (sel, valor, error, mensaje) => {
      await iniciar();
      await escribir(sel, valor);
      expect(texto(error)).toContain(mensaje);
    });

    it('elegir y quitar ingredientes actualiza el resumen (cantidad derivada)', async () => {
      await iniciar();
      await marcar('.hoja__ingredientes', 'Arroz');
      await marcar('.hoja__ingredientes', 'Huevo');
      expect(texto('#ingredientes-resumen')).toBe('2 ingredientes elegidos');
      expect([...dom.querySelectorAll('.elegidos li')].map((li) => li.textContent!.replace('×', '').trim())).toEqual([
        'Arroz',
        'Huevo',
      ]);
      campo<HTMLButtonElement>('button[aria-label="Quitar Arroz"]').click();
      await fixture.whenStable();
      expect(texto('#ingredientes-resumen')).toBe('1 ingrediente elegido');
      expect(casilla('.hoja__ingredientes', 'Arroz').checked).toBe(false);
    });

    it('busca ingredientes sin importar tildes', async () => {
      await iniciar();
      await escribir('#buscar-ingrediente', 'platano');
      const visibles = [...dom.querySelectorAll('.hoja__ingredientes .opcion')].map((l) => l.textContent!.trim());
      expect(visibles).toEqual(['Plátano maduro', 'Plátano verde']);
      await escribir('#buscar-ingrediente', 'pizza');
      expect(texto('.opciones--lista')).toContain('Ningún ingrediente coincide');
    });

    it('crea el plato, deja el aviso y vuelve a la lista', async () => {
      await iniciar();
      await llenarValido();
      await guardar();
      const creado = (await new Promise<Plato[]>((r) => api.platos().subscribe(r))).find(
        (p) => p.nombre === 'Arroz con camarones',
      );
      expect(creado?.ingredientes.map((i) => i.nombre)).toEqual(['Arroz', 'Papas tostadas']);
      expect(navegar).toHaveBeenCalledWith('/restaurante/platos');
      expect(TestBed.inject(AvisosPlatos).tomar()).toBe('Se creó «Arroz con camarones».');
    });

    it('muestra el error de negocio de la API y conserva lo escrito', async () => {
      await iniciar();
      await llenarValido('Chifrijo');
      await guardar();
      expect(texto('[role=alert]')).toBe('Ya existe un plato llamado «Chifrijo».');
      expect(campo('#nombre').value).toBe('Chifrijo');
      expect(campo('#nombre').disabled).toBe(false);
      expect(navegar).not.toHaveBeenCalled();
    });

    it('un error inesperado muestra un mensaje genérico', async () => {
      await iniciar(null, (a) => vi.spyOn(a, 'crear').mockReturnValue(throwError(() => new TypeError('boom'))));
      await llenarValido();
      await guardar();
      expect(texto('[role=alert]')).toBe('No se pudo guardar el plato. Intenta de nuevo.');
    });

    it('mientras guarda bloquea el formulario y evita el doble envío', async () => {
      const pendiente = new Subject<Plato>();
      await iniciar(null, (a) => vi.spyOn(a, 'crear').mockReturnValue(pendiente));
      await llenarValido();
      await guardar();
      expect(texto('button[type=submit]')).toBe('Guardando…');
      expect(campo('#nombre').disabled).toBe(true);
      expect(casilla('.hoja__categorias', 'Cenas').disabled).toBe(true);
      await guardar();
      expect(api.crear).toHaveBeenCalledTimes(1);
      pendiente.error(new ErrorPlatos('falló'));
      await fixture.whenStable();
      expect(campo('#nombre').disabled).toBe(false);
    });
  });

  describe('editar', () => {
    it('carga los datos del plato', async () => {
      await iniciar('8');
      expect(texto('h1')).toBe('Editar plato');
      expect(campo('#nombre').value).toBe('Chifrijo');
      expect(campo('#calorias').value).toBe('720');
      expect(casilla('.hoja__categorias', 'Aperitivos').checked).toBe(true);
      expect(texto('#ingredientes-resumen')).toBe('5 ingredientes elegidos');
      expect(texto('button[type=submit]')).toBe('Guardar cambios');
    });

    it('guarda los cambios y vuelve a la lista con el aviso', async () => {
      await iniciar('8');
      await escribir('#calorias', '700');
      await marcar('.hoja__categorias', 'Cenas');
      await guardar();
      const plato = await new Promise<Plato>((r) => api.plato(8).subscribe(r));
      expect(plato.calorias).toBe(700);
      expect(plato.categorias.map((c) => c.nombre)).toEqual(['Cenas', 'Aperitivos']);
      expect(TestBed.inject(AvisosPlatos).tomar()).toBe('Se guardaron los cambios de «Chifrijo».');
    });

    it('un predeterminado se edita con el nombre bloqueado', async () => {
      await iniciar('3');
      expect(campo('#nombre').disabled).toBe(true);
      expect(texto('#nombre-ayuda')).toContain('su nombre no se puede cambiar');
      await escribir('#tiempoPreparacion', '18');
      await guardar();
      const plato = await new Promise<Plato>((r) => api.plato(3).subscribe(r));
      expect(plato.nombre).toBe('Gallo pinto');
      expect(plato.tiempoPreparacion).toBe(18);
    });

    it.each([['999'], ['abc'], ['0']])('un id inválido o inexistente (%s) muestra un error con reintento', async (id) => {
      await iniciar(id);
      expect(texto('[role=alert]')).toContain('no existe');
      expect(dom.querySelector('form')).toBeNull();
    });
  });
});

using RestTEC.Api.Datos;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Tests.Integracion;

/// <summary>Empleados de prueba en memoria: reemplazan a <see cref="EmpleadoRepository"/> en las pruebas sin BD.</summary>
public sealed class EmpleadosEnMemoria(IEnumerable<Empleado> empleados) : IEmpleadoRepository
{
    private readonly Dictionary<string, Empleado> _porCorreo = empleados.ToDictionary(e => e.Correo);

    public Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default) =>
        Task.FromResult(_porCorreo.GetValueOrDefault(correo));
}

/// <summary>Clientes de prueba en memoria: reemplazan a <see cref="ClienteRepository"/> en las pruebas sin BD.</summary>
public sealed class ClientesEnMemoria(IEnumerable<Cliente> clientes) : IClienteRepository
{
    private readonly Dictionary<string, Cliente> _porCorreo = clientes.ToDictionary(c => c.Correo);

    public Task<Cliente?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default) =>
        Task.FromResult(_porCorreo.GetValueOrDefault(correo));
}

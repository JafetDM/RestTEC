using System.ComponentModel.DataAnnotations;
using Microsoft.Extensions.Options;
using RestTEC.Api.Dominio;

namespace RestTEC.Api.Datos;

/// <summary>
/// Repositorio temporal: carga los empleados de prueba desde configuración.
/// Se reemplaza por la implementación de SQL Server cuando exista la BD.
/// </summary>
public sealed class EmpleadoRepositoryEnMemoria : IEmpleadoRepository
{
    private readonly Dictionary<string, Empleado> _porCorreo;

    public EmpleadoRepositoryEnMemoria(IOptions<List<UsuarioPruebaOptions>> opciones)
    {
        foreach (var usuario in opciones.Value)
        {
            // Falla al arrancar si un usuario de prueba está mal configurado.
            Validator.ValidateObject(usuario, new ValidationContext(usuario), validateAllProperties: true);
        }

        _porCorreo = opciones.Value
            .Select(u => new Empleado
            {
                IdEmpleado = u.IdEmpleado,
                Nombre = u.Nombre,
                Correo = NormalizadorCorreo.Normalizar(u.Correo),
                ContrasenaHash = u.ContrasenaHash,
                Rol = u.Rol,
                IdRestaurante = u.IdRestaurante,
            })
            .ToDictionary(e => e.Correo);
    }

    public Task<Empleado?> BuscarPorCorreoAsync(string correo, CancellationToken cancelacion = default) =>
        Task.FromResult(_porCorreo.GetValueOrDefault(correo));
}

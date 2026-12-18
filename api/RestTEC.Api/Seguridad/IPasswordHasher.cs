namespace RestTEC.Api.Seguridad;

/// <summary>Calcula y verifica hashes de contraseñas. Las contraseñas nunca se guardan en texto plano.</summary>
public interface IPasswordHasher
{
    /// <summary>Genera un hash con sal aleatoria, listo para guardarse en configuración o en la BD.</summary>
    string Hash(string contrasena);

    /// <summary>Indica si <paramref name="contrasena"/> corresponde al <paramref name="hashGuardado"/>.</summary>
    bool Verificar(string contrasena, string hashGuardado);
}

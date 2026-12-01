export const AuthRepository = () => {
  const findCredentialByEmail = async (email) => {
    const result = await this.pool.query(
      `SELECT p.id, u.id AS usuario_id, p.email,
              (p.ativo AND u.ativo) AS ativo,
              p.nome,
              u.senha AS senha_hash,
              u.mfa_habilitado, u.mfa_segredo_cifrado, u.falhas_login,
              u.bloqueado_ate, u.email_verificado, u.mfa_metodo
       FROM pessoa p
       JOIN usuario u ON u.pessoa_id = p.id
       WHERE LOWER(p.email) = LOWER($1)`,
      [email.trim()],
    );

    return result.rows[0] ?? null;
  };
};

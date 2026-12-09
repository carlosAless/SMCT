import type { Pool } from "pg";

export interface Pessoa {
  id: string;
  nome: string;
  email: string;
  active: boolean;
  passwordHash: string;
}

export interface PessoaAuthRepository {
  buscarPorEmail(email: string): Promise<Pessoa | null>;
}

export default class PessoaRepository implements PessoaAuthRepository {
  private readonly database: Pool;

  constructor(database: Pool) {
    this.database = database;
  }

  async buscarPorEmail(email: string): Promise<Pessoa | null> {
    const result = await this.database.query<Pessoa>(
      `SELECT "user".id::text AS id,
              person.name AS nome,
              "user".login AS email,
              person.active AND "user".active AS active,
              "user".password AS "passwordHash"
       FROM person
       INNER JOIN "user" ON "user".person_id = person.id
       WHERE LOWER("user".login) = LOWER($1)
       LIMIT 1`,
      [email],
    );

    return result.rows[0] ?? null;
  }
}

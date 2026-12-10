import type { Pool, PoolClient } from "pg";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  active: boolean;
  municipalities: string[];
}

export interface NewUserRecord {
  name: string;
  email: string;
  passwordHash: string;
  mobile: string;
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    zipCode: string;
    stateCode: string;
    stateName: string;
    cityName: string;
  };
}

export interface UserStore {
  listar(): Promise<UserRecord[]>;
  contar(): Promise<number>;
  criar(user: NewUserRecord): Promise<UserRecord | null>;
}

export default class UserRepository implements UserStore {
  private readonly database: Pool;

  constructor(database: Pool) {
    this.database = database;
  }

  async listar(): Promise<UserRecord[]> {
    const result = await this.database.query<UserRecord>(
      `SELECT "user".id::text AS id,
              person.name AS name,
              "user".login AS email,
              person.active AND "user".active AS active,
              COALESCE(
                ARRAY_AGG(DISTINCT city.name) FILTER (WHERE city.id IS NOT NULL),
                ARRAY[]::text[]
              ) AS municipalities
       FROM person
       INNER JOIN "user" ON "user".person_id = person.id
       LEFT JOIN person_address ON person_address.person_id = person.id
       LEFT JOIN address ON address.id = person_address.address_id
       LEFT JOIN city ON city.id = address.city_id
       GROUP BY person.id, "user".id
       ORDER BY person.name, "user".id`,
    );

    return result.rows;
  }

  async contar(): Promise<number> {
    const result = await this.database.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM "user"`,
    );

    return result.rows[0]?.count ?? 0;
  }

  async criar(user: NewUserRecord): Promise<UserRecord | null> {
    const client = await this.database.connect();
    let transactionStarted = false;

    try {
      await client.query("BEGIN");
      transactionStarted = true;
      await client.query("SELECT pg_advisory_xact_lock(hashtext(LOWER($1)))", [
        user.email,
      ]);

      const duplicate = await client.query<{ exists: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM person WHERE LOWER(email) = LOWER($1)
         ) OR EXISTS (
           SELECT 1 FROM "user" WHERE LOWER(login) = LOWER($1)
         ) AS exists`,
        [user.email],
      );

      if (duplicate.rows[0]?.exists) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return null;
      }

      const location = await this.getOrCreateLocation(client, user.address);
      const personResult = await client.query<{
        id: string;
        name: string;
        email: string;
        active: boolean;
      }>(
        `INSERT INTO person (name, email, active)
         VALUES ($1, $2, TRUE)
         RETURNING id::text AS id, name, email, active`,
        [user.name, user.email],
      );
      const person = personResult.rows[0];

      const userResult = await client.query<{
        id: string;
        login: string;
        active: boolean;
      }>(
        `INSERT INTO "user" (login, password, person_id, active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING id::text AS id, login, active`,
        [user.email, user.passwordHash, person.id],
      );
      const account = userResult.rows[0];

      const personContactResult = await client.query<{ id: string }>(
        `INSERT INTO person_contact (person_id)
         VALUES ($1)
         RETURNING id::text AS id`,
        [person.id],
      );
      const personContactId = personContactResult.rows[0].id;

      await client.query(
        `INSERT INTO contact (person_contact_id, type, value, is_primary)
         VALUES ($1, 'email', $2, TRUE)`,
        [personContactId, user.email],
      );

      if (user.mobile) {
        await client.query(
          `INSERT INTO contact (person_contact_id, type, value, is_primary)
           VALUES ($1, 'mobile', $2, FALSE)`,
          [personContactId, user.mobile],
        );
      }

      const addressResult = await client.query<{ id: string }>(
        `INSERT INTO address
           (city_id, street, "number", complement, neighborhood, zip_code)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id::text AS id`,
        [
          location.cityId,
          user.address.street,
          user.address.number,
          user.address.complement ?? null,
          user.address.neighborhood,
          user.address.zipCode,
        ],
      );

      await client.query(
        `INSERT INTO person_address (person_id, address_id, is_primary)
         VALUES ($1, $2, TRUE)`,
        [person.id, addressResult.rows[0].id],
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return {
        id: account.id,
        name: person.name,
        email: account.login,
        active: person.active && account.active,
        municipalities: [user.address.cityName],
      };
    } catch (error) {
      if (transactionStarted) {
        await client.query("ROLLBACK");
      }
      throw error;
    } finally {
      client.release();
    }
  }

  private async getOrCreateLocation(
    client: PoolClient,
    address: NewUserRecord["address"],
  ): Promise<{ cityId: string }> {
    const countryResult = await client.query<{ id: string }>(
      `INSERT INTO country (name, code)
       VALUES ('Brasil', 'BR')
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
       RETURNING id::text AS id`,
    );
    const countryId = countryResult.rows[0].id;

    const stateResult = await client.query<{ id: string }>(
      `INSERT INTO state (country_id, name, code)
       VALUES ($1, $2, $3)
       ON CONFLICT (country_id, code) DO UPDATE SET name = EXCLUDED.name
       RETURNING id::text AS id`,
      [countryId, address.stateName, address.stateCode],
    );
    const stateId = stateResult.rows[0].id;

    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext($1), hashtext(LOWER($2)))",
      [`address-city:${stateId}`, address.cityName],
    );

    const existingCity = await client.query<{ id: string }>(
      `SELECT id::text AS id
       FROM city
       WHERE state_id = $1 AND LOWER(name) = LOWER($2)
       LIMIT 1`,
      [stateId, address.cityName],
    );
    const cityId =
      existingCity.rows[0]?.id ??
      (
        await client.query<{ id: string }>(
          `INSERT INTO city (state_id, name)
           VALUES ($1, $2)
           RETURNING id::text AS id`,
          [stateId, address.cityName],
        )
      ).rows[0].id;

    return { cityId };
  }
}

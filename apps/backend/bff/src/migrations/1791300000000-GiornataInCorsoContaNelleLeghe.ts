import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Retroattivo della nuova regola di ingresso nelle leghe (join-week.ts): chi
 * è entrato a giornata già cominciata ora conta da quella giornata, non dalla
 * successiva.
 *
 * Con la regola vecchia questi membri hanno `joined_from_week = W` pur essendo
 * entrati mentre si giocava la giornata W-1. Li riconosce così: la giornata
 * W-1 (della stagione della lega) aveva già visto un fischio d'inizio prima
 * del loro ingresso, e la sua ultima partita non era ancora finita (calcio
 * d'inizio da meno di 3 ore). Chi è entrato fra un turno e l'altro non cambia:
 * anche con la regola nuova la giornata conclusa non conta.
 *
 * Il caso che l'ha fatta nascere: "I CiucciaPuppi", creata venerdì 18/12/2026
 * alle 19:07, un'ora dopo l'inizio della giornata 16, con i pronostici di
 * tutti già fatti.
 */
export class GiornataInCorsoContaNelleLeghe1791300000000
  implements MigrationInterface
{
  name = 'GiornataInCorsoContaNelleLeghe1791300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "league_members" m
         SET "joined_from_week" = m."joined_from_week" - 1
        FROM "leagues" l
       WHERE l."id" = m."league_id"
         AND m."joined_from_week" > 1
         AND EXISTS (
               SELECT 1 FROM "fixtures" f
                WHERE f."season" = l."season"
                  AND f."week" = m."joined_from_week" - 1
                  AND f."match_date" <= m."joined_at")
         AND EXISTS (
               SELECT 1 FROM "fixtures" f
                WHERE f."season" = l."season"
                  AND f."week" = m."joined_from_week" - 1
                  AND f."match_date" + INTERVAL '3 hours' > m."joined_at")
    `);
  }

  public async down(): Promise<void> {
    // Non si torna indietro: dopo l'up non si distingue più chi è stato
    // spostato da chi è entrato con la regola nuova.
  }
}

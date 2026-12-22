package org.openmetadata.service.jdbi3;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.jdbi.v3.core.mapper.RowMapper;
import org.jdbi.v3.core.statement.StatementContext;
import org.jdbi.v3.sqlobject.config.RegisterRowMapper;
import org.jdbi.v3.sqlobject.customizer.Bind;
import org.jdbi.v3.sqlobject.statement.SqlBatch;
import org.jdbi.v3.sqlobject.statement.SqlQuery;
import org.jdbi.v3.sqlobject.statement.SqlUpdate;
import org.jdbi.v3.sqlobject.transaction.Transaction;

/**
 * KB Custom: account/table access grants, deliberately kept as a plain lookup table instead of
 * being folded into User or Table entity extension JSON. A single employee can hold grants on
 * tens of thousands of tables, and the inverse (a table granted to many accounts) is just as
 * large — materializing either side into the owning entity's extension turns every HRIS
 * re-ingest or single-user access revoke into thousands of per-entity writes. Here both are a
 * single set-based SQL statement.
 */
public interface KbAccountTableAccessDaoKbCust {

  @SqlUpdate("DELETE FROM kb_account_table_access_kb_cust WHERE empId = :empId")
  void deleteByEmpId(@Bind("empId") String empId);

  @SqlUpdate("TRUNCATE TABLE kb_account_table_access_kb_cust")
  void deleteAll();

  // ON DUPLICATE KEY UPDATE (not plain INSERT) so the ingestion side can stream grant rows in
  // fixed-size chunks without first deduplicating the whole result set in memory — an
  // exact-duplicate (empId, accountId, tableFqnHash) becomes a harmless no-op update instead of
  // failing the batch. (INSERT IGNORE was tried first but throws a BatchUpdateException when two
  // duplicate rows land in the same multi-value INSERT the MySQL driver's batch rewrite
  // produces — ON DUPLICATE KEY UPDATE has no such failure mode since it is never an error path.)
  @SqlBatch(
      "INSERT INTO kb_account_table_access_kb_cust (empId, accountId, tableFqn, tableFqnHash) "
          + "VALUES (:empId, :accountId, :tableFqn, MD5(:tableFqn)) "
          + "ON DUPLICATE KEY UPDATE tableFqn = VALUES(tableFqn)")
  @Transaction
  void insertBatch(
      @Bind("empId") List<String> empIds,
      @Bind("accountId") List<String> accountIds,
      @Bind("tableFqn") List<String> tableFqns);

  @SqlQuery(
      "SELECT DISTINCT accountId, tableFqn FROM kb_account_table_access_kb_cust "
          + "WHERE empId = :empId ORDER BY accountId, tableFqn LIMIT :limit OFFSET :offset")
  @RegisterRowMapper(AccessGrantRowMapper.class)
  List<AccessGrant> listByEmpId(
      @Bind("empId") String empId, @Bind("limit") int limit, @Bind("offset") int offset);

  @SqlQuery(
      "SELECT COUNT(DISTINCT tableFqn) FROM kb_account_table_access_kb_cust WHERE empId = :empId")
  int countByEmpId(@Bind("empId") String empId);

  // KB Custom: search box on the "조회 가능 테이블" (accessible tables) page. Matches on the raw
  // tableFqn/accountId stored here only (the table's Korean displayName lives on the Table
  // entity itself and is resolved separately in KbAccountTableAccessResourceKbCust after this
  // query returns a page of FQNs).
  @SqlQuery(
      "SELECT DISTINCT accountId, tableFqn FROM kb_account_table_access_kb_cust "
          + "WHERE empId = :empId "
          + "AND (tableFqn LIKE CONCAT('%', :search, '%') OR accountId LIKE CONCAT('%', :search, '%')) "
          + "ORDER BY accountId, tableFqn LIMIT :limit OFFSET :offset")
  @RegisterRowMapper(AccessGrantRowMapper.class)
  List<AccessGrant> listByEmpIdAndSearch(
      @Bind("empId") String empId,
      @Bind("search") String search,
      @Bind("limit") int limit,
      @Bind("offset") int offset);

  @SqlQuery(
      "SELECT COUNT(DISTINCT tableFqn) FROM kb_account_table_access_kb_cust "
          + "WHERE empId = :empId "
          + "AND (tableFqn LIKE CONCAT('%', :search, '%') OR accountId LIKE CONCAT('%', :search, '%'))")
  int countByEmpIdAndSearch(@Bind("empId") String empId, @Bind("search") String search);

  @SqlQuery(
      "SELECT EXISTS("
          + "SELECT 1 FROM kb_account_table_access_kb_cust "
          + "WHERE empId = :empId AND tableFqnHash = MD5(:tableFqn))")
  boolean hasAccess(@Bind("empId") String empId, @Bind("tableFqn") String tableFqn);

  record AccessGrant(String accountId, String tableFqn) {}

  class AccessGrantRowMapper implements RowMapper<AccessGrant> {
    @Override
    public AccessGrant map(ResultSet rs, StatementContext ctx) throws SQLException {
      return new AccessGrant(rs.getString("accountId"), rs.getString("tableFqn"));
    }
  }
}

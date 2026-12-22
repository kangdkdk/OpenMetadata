package org.openmetadata.service.resources.teams;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.Getter;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.jdbi.v3.core.Jdbi;
import org.openmetadata.common.utils.CommonUtil;
import org.openmetadata.schema.entity.data.Table;
import org.openmetadata.service.Entity;
import org.openmetadata.service.jdbi3.KbAccountTableAccessDaoKbCust;
import org.openmetadata.service.jdbi3.KbAccountTableAccessDaoKbCust.AccessGrant;
import org.openmetadata.schema.type.Include;
import org.openmetadata.service.jdbi3.TableRepository;
import org.openmetadata.service.resources.Collection;
import org.openmetadata.service.security.Authorizer;
import org.openmetadata.service.util.EntityUtil.Fields;

/**
 * KB Custom: read/write access for the account/table access grant lookup table. See {@link
 * KbAccountTableAccessDaoKbCust} for why this is a dedicated table rather than User/Table
 * extension JSON.
 */
@Slf4j
@Path("/v1/kbAccountTableAccess")
@Tag(
    name = "KB Account Table Access",
    description = "Lookup of which DB accounts/tables an employee has been granted access to.")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Collection(name = "kbAccountTableAccess")
public class KbAccountTableAccessResourceKbCust {
  private static final int MAX_PAGE_SIZE = 200;

  private final KbAccountTableAccessDaoKbCust dao;
  private final Authorizer authorizer;

  public KbAccountTableAccessResourceKbCust(Jdbi jdbi, Authorizer authorizer) {
    this.dao = jdbi.onDemand(KbAccountTableAccessDaoKbCust.class);
    this.authorizer = authorizer;
  }

  @Getter
  @Setter
  public static class GrantRow {
    @NotEmpty private String empId;
    @NotEmpty private String accountId;
    @NotEmpty private String tableFqn;
  }

  @Getter
  @Setter
  public static class SyncRequest {
    private boolean resetBeforeInsert;
    @Valid private List<GrantRow> grants = new ArrayList<>();
  }

  @PUT
  @Path("/sync")
  @Operation(
      operationId = "syncKbAccountTableAccess",
      summary = "Bulk-load account/table access grants",
      description =
          "Admin-only. Inserts the given grant rows in a single batch. Pass "
              + "`resetBeforeInsert=true` on the first chunk of a full refresh to clear the "
              + "table before loading, then send subsequent chunks with it set to false.")
  public Response sync(@Context SecurityContext securityContext, @Valid SyncRequest request) {
    authorizer.authorizeAdmin(securityContext);
    if (request.isResetBeforeInsert()) {
      dao.deleteAll();
    }
    insertGrants(request.getGrants());
    // KB Custom: every other PUT in this pipeline's client (users, policies, roles) returns a
    // JSON body, and the shared Python OMClient.put() unconditionally calls r.json() on any
    // 2xx response — an empty body here (as Response.ok().build() used to send) makes that
    // raise JSONDecodeError on an otherwise-successful call.
    return Response.ok(new SyncResponse(request.getGrants().size())).build();
  }

  public record SyncResponse(int received) {}

  private void insertGrants(List<GrantRow> grants) {
    if (grants.isEmpty()) {
      return;
    }
    List<String> empIds = new ArrayList<>(grants.size());
    List<String> accountIds = new ArrayList<>(grants.size());
    List<String> tableFqns = new ArrayList<>(grants.size());
    for (GrantRow grant : grants) {
      empIds.add(grant.getEmpId());
      accountIds.add(grant.getAccountId());
      tableFqns.add(grant.getTableFqn());
    }
    dao.insertBatch(empIds, accountIds, tableFqns);
  }

  @GET
  @Path("/user/{empId}")
  @Operation(
      operationId = "listKbAccountTableAccessForUser",
      summary = "List tables an employee has been granted access to")
  public Response listForUser(
      @Context SecurityContext securityContext,
      @PathParam("empId") String empId,
      @QueryParam("search") String search,
      @QueryParam("limit") @DefaultValue("50") int limit,
      @QueryParam("offset") @DefaultValue("0") int offset) {
    int boundedLimit = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);
    boolean hasSearch = !CommonUtil.nullOrEmpty(search);
    List<AccessGrant> grants =
        hasSearch
            ? dao.listByEmpIdAndSearch(empId, search, boundedLimit, offset)
            : dao.listByEmpId(empId, boundedLimit, offset);
    int total = hasSearch ? dao.countByEmpIdAndSearch(empId, search) : dao.countByEmpId(empId);
    return Response.ok(new AccessListResponse(withTableDisplayNames(grants), total)).build();
  }

  // KB Custom: the grant table only stores the raw FQN - resolve each table's Korean
  // displayName in one batch call rather than one lookup per row, since this always runs over
  // a bounded page (<= MAX_PAGE_SIZE), not the full result set.
  private List<AccessGrantWithDisplayName> withTableDisplayNames(List<AccessGrant> grants) {
    if (grants.isEmpty()) {
      return List.of();
    }
    List<String> fqns = grants.stream().map(AccessGrant::tableFqn).distinct().toList();
    TableRepository tableRepository = (TableRepository) Entity.getEntityRepository(Entity.TABLE);
    Fields fields = tableRepository.getFields("displayName");
    Map<String, String> fqnToDisplayName = new HashMap<>();
    for (Table table : tableRepository.getByNames(null, fqns, fields, Include.ALL)) {
      if (table != null && table.getDisplayName() != null) {
        fqnToDisplayName.put(table.getFullyQualifiedName(), table.getDisplayName());
      }
    }
    return grants.stream()
        .map(
            grant ->
                new AccessGrantWithDisplayName(
                    grant.accountId(),
                    grant.tableFqn(),
                    fqnToDisplayName.get(grant.tableFqn())))
        .toList();
  }

  public record AccessGrantWithDisplayName(
      String accountId, String tableFqn, String tableDisplayName) {}

  @GET
  @Path("/check")
  @Operation(
      operationId = "checkKbAccountTableAccess",
      summary = "Check whether an employee has been granted access to a specific table")
  public Response check(
      @Context SecurityContext securityContext,
      @QueryParam("empId") String empId,
      @QueryParam("tableFqn") String tableFqn) {
    return Response.ok(new AccessCheckResponse(dao.hasAccess(empId, tableFqn))).build();
  }

  public record AccessListResponse(List<AccessGrantWithDisplayName> data, int total) {}

  public record AccessCheckResponse(boolean hasAccess) {}
}

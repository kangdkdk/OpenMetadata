package org.openmetadata.service.resources.teams;

import org.openmetadata.schema.api.teams.CreateUser;
import org.openmetadata.schema.entity.teams.User;
import org.openmetadata.service.mapper.EntityMapper;
import org.openmetadata.service.util.UserUtil;

/**
 * KB Custom: adapts {@link UserUtil#getUser(String, CreateUser)} (the conversion UserResource's
 * single-user PUT already uses) to the generic {@link EntityMapper} interface, so {@code
 * PUT /users/bulk} (see UserResource) can reuse EntityResource.processBulkRequest the same way
 * every other bulk-capable entity type does.
 */
public class UserMapperKbCust implements EntityMapper<User, CreateUser> {
  @Override
  public User createToEntity(CreateUser create, String user) {
    return UserUtil.getUser(user, create);
  }
}

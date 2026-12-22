/*
 *  Copyright 2021 Collate
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *  http://www.apache.org/licenses/LICENSE-2.0
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */
package org.openmetadata.service.security.auth;

import static org.openmetadata.common.utils.CommonUtil.nullOrEmpty;
import static org.openmetadata.service.security.SecurityUtil.writeJsonResponse;
import static org.openmetadata.service.util.UserUtil.getRoleListFromUser;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.openmetadata.schema.auth.JWTAuthMechanism;
import org.openmetadata.schema.auth.RefreshToken;
import org.openmetadata.schema.auth.ServiceTokenType;
import org.openmetadata.schema.entity.teams.User;
import org.openmetadata.schema.type.Include;
import org.openmetadata.schema.utils.JsonUtils;
import org.openmetadata.service.Entity;
import org.openmetadata.service.audit.AuditLogRepository;
import org.openmetadata.service.auth.JwtResponse;
import org.openmetadata.service.config.KbApcSsoConfigurationKbCust;
import org.openmetadata.service.exception.AuthenticationException;
import org.openmetadata.service.exception.EntityNotFoundException;
import org.openmetadata.service.security.AuthServeletHandler;
import org.openmetadata.service.security.jwt.JWTTokenGenerator;
import org.openmetadata.service.util.TokenUtil;

/**
 * Validates KB's internal APC SSO ({@code secureToken}) and logs the matching, already-provisioned
 * {@code User} into OpenMetadata. See {@link KbApcSsoConfigurationKbCust} for the protocol shape
 * (사전 "그림 3-1 Web SSO 동작 흐름도" — steps ①~⑩: ①~④ redirect the browser to APC; ⑤~⑥ APC issues an
 * 인증 검증 티켓 and redirects back with it as {@code secureToken}; ⑦ lands here ({@link
 * #handleCallback}); ⑧~⑨ this class POSTs the token back to APC server-to-server to validate it and
 * retrieve the authenticated user's attributes; ⑩ the browser is sent back to the SPA already
 * logged in).
 *
 * <p>No self-signup: the employee id APC returns must already exist as a {@code User} (provisioned
 * by {@code datahub/hris_user_to_openmetadata.py}) — unknown employee ids are rejected rather than
 * auto-created, since this is the only login path in a closed network with no public registration.
 */
@Slf4j
public class KbApcSsoAuthServletHandlerKbCust implements AuthServeletHandler {
  private static final String SESSION_REDIRECT_URI = "kbApcSsoRedirectUri";
  private static final String SESSION_REFRESH_TOKEN = "refreshToken";
  private static final String SESSION_USER_ID = "userId";
  private static final String SESSION_USERNAME = "username";

  private static final HttpClient HTTP_CLIENT =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

  private final KbApcSsoConfigurationKbCust config;

  /**
   * KB Custom: /api/v1/auth/{login,refresh,logout} are shared across every provider — Basic/LDAP
   * login itself POSTs to /api/v1/auth/login (see AuthLoginServlet's "Basic and LDAP auth use
   * POST" comment). Anything that isn't our own SSO flow (POST login, or refresh/logout for a
   * session we didn't create) is delegated here instead of being redirected to APC.
   */
  private final AuthServeletHandler fallbackHandler;

  private static class Holder {
    private static volatile KbApcSsoAuthServletHandlerKbCust instance;
  }

  public static KbApcSsoAuthServletHandlerKbCust getInstance(
      KbApcSsoConfigurationKbCust config, AuthServeletHandler fallbackHandler) {
    if (Holder.instance == null) {
      synchronized (KbApcSsoAuthServletHandlerKbCust.class) {
        if (Holder.instance == null) {
          Holder.instance = new KbApcSsoAuthServletHandlerKbCust(config, fallbackHandler);
        }
      }
    }
    return Holder.instance;
  }

  private KbApcSsoAuthServletHandlerKbCust(
      KbApcSsoConfigurationKbCust config, AuthServeletHandler fallbackHandler) {
    this.config = config;
    this.fallbackHandler = fallbackHandler;
  }

  /** ①~④ — redirect the browser to APC's login page, remembering where to return to afterwards. */
  @Override
  public void handleLogin(HttpServletRequest req, HttpServletResponse resp) {
    if (!"GET".equalsIgnoreCase(req.getMethod())) {
      // Basic/LDAP login POSTs here too — only our own SSO tab issues a GET
      // (window.location.assign).
      fallbackHandler.handleLogin(req, resp);
      return;
    }
    try {
      String redirectUri = req.getParameter("redirectUri");
      if (redirectUri == null) {
        redirectUri = req.getParameter("callback");
      }
      if (redirectUri != null) {
        req.getSession(true).setAttribute(SESSION_REDIRECT_URI, redirectUri);
      }

      String target =
          stripTrailingSlash(config.getAuthUrl())
              + config.getAuthLoginPagePath()
              + "?agentId="
              + URLEncoder.encode(config.getAgentId(), StandardCharsets.UTF_8);
      resp.sendRedirect(target);
    } catch (Exception e) {
      LOG.error("Error initiating KB APC SSO login", e);
      sendError(
          resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "KB APC SSO login initiation failed");
    }
  }

  /** ⑦~⑩ — APC's callback: validate the ticket server-to-server, then log the matched user in. */
  @Override
  public void handleCallback(HttpServletRequest req, HttpServletResponse resp) {
    try {
      String resultCode = req.getParameter("resultCode");
      String secureToken = req.getParameter("secureToken");

      if (!config.getSuccessResultCode().equals(resultCode) || nullOrEmpty(secureToken)) {
        LOG.warn("KB APC SSO callback called directly or with a failed resultCode: {}", resultCode);
        sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "KB APC SSO authentication failed");
        return;
      }

      Map<String, Object> userMap;
      String empId;
      if (config.isSkipServerValidationTemporaryTestOnly()) {
        LOG.warn(
            "KB APC SSO: skipServerValidationTemporaryTestOnly=true — step 8 (server-to-server"
                + " token re-validation) is SKIPPED. Trusting secureToken from the browser as-is."
                + " This is insecure and must only be used for interim testing — turn it off once"
                + " a real agentId/callback is registered with APC.");
        empId = parseEmpIdFromTokenTemporaryTestOnly(secureToken);
        userMap = Map.of();
      } else {
        userMap = validateTokenWithApc(req, secureToken);
        empId = (String) userMap.get(config.getEmpIdField());
      }
      if (nullOrEmpty(empId)) {
        sendError(
            resp,
            HttpServletResponse.SC_UNAUTHORIZED,
            "KB APC SSO response did not contain an employee id");
        return;
      }

      User user = getProvisionedUser(empId);

      JWTAuthMechanism jwtAuthMechanism =
          JWTTokenGenerator.getInstance()
              .generateJWTToken(
                  user.getName(),
                  getRoleListFromUser(user),
                  !nullOrEmpty(user.getIsAdmin()) && user.getIsAdmin(),
                  user.getEmail(),
                  config.getTokenValiditySeconds(),
                  false,
                  ServiceTokenType.OM_USER);

      RefreshToken refreshToken = TokenUtil.getRefreshToken(user.getId(), UUID.randomUUID());
      Entity.getTokenRepository().insertToken(refreshToken);

      HttpSession session = req.getSession(true);
      session.setAttribute(SESSION_REFRESH_TOKEN, refreshToken.getToken().toString());
      session.setAttribute(SESSION_USER_ID, user.getId().toString());
      session.setAttribute(SESSION_USERNAME, user.getName());

      Entity.getUserRepository().updateUserLastLoginTime(user, System.currentTimeMillis());
      if (Entity.getAuditLogRepository() != null) {
        Entity.getAuditLogRepository()
            .writeAuthEvent(AuditLogRepository.AUTH_EVENT_LOGIN, user.getName(), user.getId());
      }

      String redirectUri = (String) session.getAttribute(SESSION_REDIRECT_URI);
      String nameParam =
          (String) userMap.getOrDefault(config.getNameField(), user.getDisplayName());
      String callbackUrl =
          (redirectUri != null ? redirectUri : "/auth/callback")
              + "?id_token="
              + URLEncoder.encode(jwtAuthMechanism.getJWTToken(), StandardCharsets.UTF_8)
              + "&name="
              + URLEncoder.encode(nullOrEmpty(nameParam) ? "" : nameParam, StandardCharsets.UTF_8)
              + "&email="
              + URLEncoder.encode(user.getEmail(), StandardCharsets.UTF_8);
      resp.sendRedirect(callbackUrl);
    } catch (AuthenticationException e) {
      LOG.warn("KB APC SSO login rejected: {}", e.getMessage());
      sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, e.getMessage());
    } catch (Exception e) {
      LOG.error("Error processing KB APC SSO callback", e);
      sendError(
          resp,
          HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
          "KB APC SSO callback processing failed");
    }
  }

  /** ⑧~⑨ — server-to-server: hand the ticket back to APC and get the authenticated user's attributes. */
  private Map<String, Object> validateTokenWithApc(HttpServletRequest req, String secureToken)
      throws IOException, InterruptedException {
    String form =
        "secureToken="
            + URLEncoder.encode(secureToken, StandardCharsets.UTF_8)
            + "&secureSessionId="
            + URLEncoder.encode(req.getSession(true).getId(), StandardCharsets.UTF_8)
            + "&requestData="
            + URLEncoder.encode(config.getRequestData(), StandardCharsets.UTF_8)
            + "&agentId="
            + URLEncoder.encode(config.getAgentId(), StandardCharsets.UTF_8)
            + "&clientIp="
            + URLEncoder.encode(
                nullOrEmpty(req.getRemoteAddr()) ? "" : req.getRemoteAddr(),
                StandardCharsets.UTF_8);

    HttpRequest httpRequest =
        HttpRequest.newBuilder()
            .uri(
                URI.create(
                    stripTrailingSlash(config.getAuthUrl()) + config.getTokenAuthorizationPath()))
            .timeout(Duration.ofSeconds(10))
            .header("Content-Type", "application/x-www-form-urlencoded")
            .POST(HttpRequest.BodyPublishers.ofString(form))
            .build();

    HttpResponse<String> httpResponse =
        HTTP_CLIENT.send(httpRequest, HttpResponse.BodyHandlers.ofString());

    Map<String, Object> respMap = JsonUtils.readValue(httpResponse.body(), Map.class);
    String resultCode = String.valueOf(respMap.get("resultCode"));
    if (!config.getSuccessResultCode().equals(resultCode)) {
      throw new AuthenticationException(
          "KB APC SSO token validation failed with resultCode " + resultCode);
    }

    @SuppressWarnings("unchecked")
    Map<String, Object> userMap = (Map<String, Object>) respMap.get("user");
    if (userMap == null) {
      throw new AuthenticationException("KB APC SSO token validation response had no user data");
    }
    return userMap;
  }

  /**
   * ⚠️ TEMPORARY TEST-ONLY — see {@link
   * org.openmetadata.service.config.KbApcSsoConfigurationKbCust#skipServerValidationTemporaryTestOnly}.
   * Pulls the employee id directly out of the {@code secureToken} string (format {@code
   * sso:<mode>:<empId>:<uuid>}) without ever confirming with APC that the token is real.
   */
  private String parseEmpIdFromTokenTemporaryTestOnly(String secureToken) {
    String[] segments = secureToken.split(":");
    int index = config.getTokenEmpIdSegmentIndex();
    if (index < 0 || index >= segments.length) {
      LOG.warn(
          "KB APC SSO: secureToken did not have a segment at index {} (token had {} segments)",
          index,
          segments.length);
      return null;
    }
    return segments[index];
  }

  /** Reject unknown employee ids instead of auto-creating a user — no self-signup, closed network. */
  private User getProvisionedUser(String empId) {
    try {
      return Entity.getEntityByName(
          Entity.USER, empId, "id,roles,isAdmin,email,displayName", Include.NON_DELETED);
    } catch (EntityNotFoundException e) {
      throw new AuthenticationException(
          "Employee id "
              + empId
              + " authenticated via KB APC SSO but has no matching OpenMetadata user."
              + " Run the HRIS ingestion to provision this user first.");
    }
  }

  @Override
  public void handleRefresh(HttpServletRequest req, HttpServletResponse resp) {
    HttpSession existingSession = req.getSession(false);
    boolean isOurSsoSession =
        existingSession != null && existingSession.getAttribute(SESSION_USERNAME) != null;
    if (!isOurSsoSession) {
      // Not a session we created via handleCallback (e.g. a Basic/LDAP-authenticated user) —
      // let the normal provider handler deal with it instead of returning a hard 401 here.
      fallbackHandler.handleRefresh(req, resp);
      return;
    }
    try {
      HttpSession session = req.getSession(false);
      String refreshToken = (String) session.getAttribute(SESSION_REFRESH_TOKEN);
      String username = (String) session.getAttribute(SESSION_USERNAME);
      if (refreshToken == null || username == null) {
        sendError(resp, HttpServletResponse.SC_UNAUTHORIZED, "No refresh token in session");
        return;
      }

      User user =
          Entity.getEntityByName(
              Entity.USER, username, "id,roles,isAdmin,email", Include.NON_DELETED);

      JWTAuthMechanism jwtAuthMechanism =
          JWTTokenGenerator.getInstance()
              .generateJWTToken(
                  username,
                  getRoleListFromUser(user),
                  !nullOrEmpty(user.getIsAdmin()) && user.getIsAdmin(),
                  user.getEmail(),
                  config.getTokenValiditySeconds(),
                  false,
                  ServiceTokenType.OM_USER);

      JwtResponse responseToClient = new JwtResponse();
      responseToClient.setAccessToken(jwtAuthMechanism.getJWTToken());
      responseToClient.setTokenType("Bearer");
      responseToClient.setExpiryDuration(jwtAuthMechanism.getJWTTokenExpiresAt());

      resp.setStatus(HttpServletResponse.SC_OK);
      resp.setContentType("application/json");
      writeJsonResponse(resp, JsonUtils.pojoToJson(responseToClient));
    } catch (Exception e) {
      LOG.error("Error handling KB APC SSO refresh", e);
      sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
    }
  }

  @Override
  public void handleLogout(HttpServletRequest req, HttpServletResponse resp) {
    HttpSession existingSession = req.getSession(false);
    boolean isOurSsoSession =
        existingSession != null && existingSession.getAttribute(SESSION_USERNAME) != null;
    if (!isOurSsoSession) {
      fallbackHandler.handleLogout(req, resp);
      return;
    }
    try {
      HttpSession session = req.getSession(false);
      if (session != null) {
        String userId = (String) session.getAttribute(SESSION_USER_ID);
        String username = (String) session.getAttribute(SESSION_USERNAME);
        if (userId != null && username != null && Entity.getAuditLogRepository() != null) {
          try {
            Entity.getAuditLogRepository()
                .writeAuthEvent(
                    AuditLogRepository.AUTH_EVENT_LOGOUT, username, UUID.fromString(userId));
          } catch (Exception e) {
            LOG.debug("Could not write logout audit event for user {}", username, e);
          }
        }
        session.invalidate();
      }
      resp.setStatus(HttpServletResponse.SC_OK);
    } catch (Exception e) {
      LOG.error("Error handling KB APC SSO logout", e);
      sendError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
    }
  }

  private static String stripTrailingSlash(String url) {
    return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
  }

  private void sendError(HttpServletResponse resp, int status, String message) {
    try {
      resp.setStatus(status);
      writeJsonResponse(resp, String.format("{\"error\":\"%s\"}", message));
    } catch (IOException e) {
      LOG.error("Error writing error response", e);
    }
  }
}

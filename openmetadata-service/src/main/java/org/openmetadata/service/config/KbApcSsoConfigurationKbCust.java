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
package org.openmetadata.service.config;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.Setter;

/**
 * Configuration for KB's internal APC SSO integration (KB Custom addition).
 *
 * <p>This is a proprietary redirect-and-ticket SSO protocol, not standard OIDC/SAML, so it cannot
 * reuse {@code AuthenticationCodeFlowHandler}. The flow: ① browser hits our login endpoint, which
 * redirects to {@code authUrl + authLoginPagePath}; ② APC authenticates the user and redirects
 * back to our callback with a {@code secureToken}; ③ our callback POSTs that token to {@code
 * authUrl + tokenAuthorizationPath} (server-to-server) to validate it and retrieve the user's
 * attributes as JSON; ④ the configured {@link #empIdField} key is used to pull the employee id out
 * of that JSON and match it against a pre-provisioned OpenMetadata {@code User} by name.
 */
@Getter
@Setter
public class KbApcSsoConfigurationKbCust {

  /** Master switch — when false, {@code AuthServeletHandlerFactory} ignores this config entirely. */
  @JsonProperty private boolean enabled = false;

  /** Base URL of the APC SSO server, e.g. {@code http://kbpkiapc.kbstar.com:9080}. */
  @JsonProperty private String authUrl;

  /** Agent id registered with APC for this application, e.g. {@code SAL_Data_Dev}. */
  @JsonProperty private String agentId;

  /** Path (under {@link #authUrl}) that starts the APC login page, e.g. {@code /sso/signin}. */
  @JsonProperty private String authLoginPagePath = "/sso/signin";

  /**
   * Path (under {@link #authUrl}) that validates a {@code secureToken} server-to-server and
   * returns the authenticated user's attributes as JSON, e.g. {@code /sso/load-token}.
   */
  @JsonProperty private String tokenAuthorizationPath = "/sso/load-token";

  /**
   * Comma-separated list of attribute keys to request from APC in the validated {@code user}
   * JSON object (sent to APC as the {@code requestData} form field), e.g. {@code "id,name"}.
   */
  @JsonProperty private String requestData = "id,name";

  /** Key inside the returned {@code user} JSON object that holds the employee id (사번). */
  @JsonProperty private String empIdField = "id";

  /** Key inside the returned {@code user} JSON object that holds the display name, if present. */
  @JsonProperty private String nameField = "name";

  /** APC result code that indicates success, e.g. {@code "S200.000"}. */
  @JsonProperty private String successResultCode = "S200.000";

  /** How long (seconds) the JWT minted after a successful SSO login stays valid. */
  @JsonProperty private long tokenValiditySeconds = 3600L;

  /**
   * ⚠️ TEMPORARY TEST-ONLY SHORTCUT — do not enable in production. ⚠️
   *
   * <p>When {@code true}, step ⑧ (the server-to-server POST to {@link #tokenAuthorizationPath}
   * that actually asks APC "is this token real?") is skipped entirely. Instead the employee id is
   * parsed directly out of the {@code secureToken} string the browser is carrying (observed format
   * {@code sso:<mode>:<empId>:<uuid>}, see {@link #tokenEmpIdSegmentIndex}), and a successful {@code
   * resultCode} on the callback request alone is treated as proof of login.
   *
   * <p>This exists only because, as of this writing, APC has no agentId registered with a callback
   * pointing at this OpenMetadata server yet (the existing {@code SAL_Data_Dev} agentId's callback
   * still points at the old datahub app) — so the real step ⑧ call can't be exercised end-to-end
   * yet. Testing today works by copying the {@code secureToken}+{@code resultCode} out of the
   * browser URL bar after a real login against the already-working datahub redirect, and pasting
   * them onto this server's {@code /callback} directly.
   *
   * <p><b>This is NOT a substitute for step ⑧ — it does not verify the token was actually issued by
   * APC, so anyone who can reach {@code /callback} could forge a {@code secureToken} string for any
   * employee id and log in as them.</b> Turn this back to {@code false} (the default) once a
   * dedicated agentId with a callback pointing at this server is registered with APC.
   */
  @JsonProperty private boolean skipServerValidationTemporaryTestOnly = false;

  /**
   * 0-based position of the employee id inside the colon-separated {@code secureToken} string
   * (e.g. index 2 in {@code sso:DEFAULT:3900117:uuid}). Only used when {@link
   * #skipServerValidationTemporaryTestOnly} is {@code true}.
   */
  @JsonProperty private int tokenEmpIdSegmentIndex = 2;
}

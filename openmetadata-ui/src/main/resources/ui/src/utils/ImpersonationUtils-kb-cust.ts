/*
 *  Copyright 2026 Collate.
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
import { impersonateUser } from '../rest/kbImpersonationAPI-kb-cust';
import { getOidcToken, setOidcToken } from './SwTokenStorageUtils';

// sessionStorage (not the secure token store) just to remember "who was the real
// admin" so the banner can offer a one-click way back - cleared automatically when
// the tab closes, and never holds the admin's actual token in plain text long-term
// beyond the single swap below.
const ORIGIN_TOKEN_KEY = 'kb_impersonation_origin_token';
const ORIGIN_ADMIN_NAME_KEY = 'kb_impersonation_origin_admin_name';
const TARGET_NAME_KEY = 'kb_impersonation_target_name';

export const isImpersonating = (): boolean =>
  sessionStorage.getItem(ORIGIN_TOKEN_KEY) !== null;

export const getImpersonationOriginAdminName = (): string | null =>
  sessionStorage.getItem(ORIGIN_ADMIN_NAME_KEY);

export const getImpersonationTargetName = (): string | null =>
  sessionStorage.getItem(TARGET_NAME_KEY);

export const startImpersonation = async (
  adminName: string,
  targetName: string
): Promise<void> => {
  const currentToken = await getOidcToken();
  const { JWTToken } = await impersonateUser(targetName);

  if (!JWTToken) {
    throw new Error('Impersonation token was not returned by the server');
  }

  sessionStorage.setItem(ORIGIN_TOKEN_KEY, currentToken);
  sessionStorage.setItem(ORIGIN_ADMIN_NAME_KEY, adminName);
  sessionStorage.setItem(TARGET_NAME_KEY, targetName);

  await setOidcToken(JWTToken);
  window.location.href = '/';
};

export const stopImpersonation = async (): Promise<void> => {
  const originToken = sessionStorage.getItem(ORIGIN_TOKEN_KEY);
  sessionStorage.removeItem(ORIGIN_TOKEN_KEY);
  sessionStorage.removeItem(ORIGIN_ADMIN_NAME_KEY);
  sessionStorage.removeItem(TARGET_NAME_KEY);

  if (originToken) {
    await setOidcToken(originToken);
  }
  window.location.href = '/';
};

/*
 *  Copyright 2025 Collate.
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
import APIClient from './index';

export interface KbAccessGrant {
  accountId: string;
  tableFqn: string;
  tableDisplayName?: string;
}

export interface KbAccessListResponse {
  data: KbAccessGrant[];
  total: number;
}

export const getUserAccessibleTables = async (
  empId: string,
  limit: number,
  offset: number,
  search?: string
) => {
  const response = await APIClient.get<KbAccessListResponse>(
    `/kbAccountTableAccess/user/${empId}`,
    { params: { limit, offset, search: search || undefined } }
  );

  return response.data;
};

export const checkTableAccess = async (empId: string, tableFqn: string) => {
  const response = await APIClient.get<{ hasAccess: boolean }>(
    '/kbAccountTableAccess/check',
    { params: { empId, tableFqn } }
  );

  return response.data.hasAccess;
};

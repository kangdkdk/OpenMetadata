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
import { Typography } from 'antd';
import { FC, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NO_DATA } from '../../../constants/constants';
import { User } from '../../../generated/entity/teams/user';
import { getUserByName } from '../../../rest/userAPI';
import { getEntityName } from '../../../utils/EntityNameUtils';
import { getUserPath } from '../../../utils/RouterUtils';
import UserPopOverCard from '../PopOverCard/UserPopOverCard';
import ProfilePicture from '../ProfilePicture/ProfilePicture';

interface ReportProjectPersonListProps {
  value?: string;
}

/**
 * ReportProject's requestEmployeeKbCust/itOwnerEmployeeKbCust are plain
 * strings (comma-separated for more than one) that may or may not match a
 * real, still-existing OpenMetadata username - itOwnerEmployeeKbCust is
 * meant to (see load_report_projects.py's validation), requestEmployeeKbCust
 * isn't required to. Rather than let a stale/deleted/non-username value
 * break the link or hide the name entirely, this looks each one up and
 * falls back to showing the raw text with a generic avatar when the lookup
 * fails - the name always renders either way.
 */
const ReportProjectPersonList: FC<ReportProjectPersonListProps> = ({
  value,
}) => {
  const names = (value ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

  const [users, setUsers] = useState<Record<string, User | null>>({});

  useEffect(() => {
    let cancelled = false;
    names.forEach((name) => {
      getUserByName(name)
        .then((user) => {
          if (!cancelled) {
            setUsers((prev) => ({ ...prev, [name]: user }));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setUsers((prev) => ({ ...prev, [name]: null }));
          }
        });
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (names.length === 0) {
    return <Typography.Text type="secondary">{NO_DATA}</Typography.Text>;
  }

  return (
    <div className="d-flex items-center flex-wrap" style={{ gap: 10 }}>
      {names.map((name) => {
        const user = users[name];
        const displayName = user ? getEntityName(user) : name;

        if (user) {
          return (
            <UserPopOverCard key={name} userName={name}>
              <Link
                className="d-flex items-center no-underline"
                style={{ gap: 6 }}
                to={getUserPath(name)}>
                <ProfilePicture name={name} width="24" />
                <Typography.Text>{displayName}</Typography.Text>
              </Link>
            </UserPopOverCard>
          );
        }

        return (
          <div className="d-flex items-center" key={name} style={{ gap: 6 }}>
            <ProfilePicture name={name} width="24" />
            <Typography.Text>{displayName}</Typography.Text>
          </div>
        );
      })}
    </div>
  );
};

export default ReportProjectPersonList;

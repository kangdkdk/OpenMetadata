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
import { Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApplicationStore } from '../../hooks/useApplicationStore';
import { checkTableAccess } from '../../rest/kbAccountTableAccessAPI-kb-cust';

interface TableAccessIndicatorProps {
  tableFqn: string;
}

const TableAccessIndicator = ({ tableFqn }: TableAccessIndicatorProps) => {
  const { t } = useTranslation();
  const { currentUser } = useApplicationStore();
  const [hasAccess, setHasAccess] = useState<boolean>(false);

  useEffect(() => {
    if (!currentUser?.name) {
      return;
    }
    if (currentUser.isAdmin) {
      setHasAccess(true);

      return;
    }
    let cancelled = false;
    checkTableAccess(currentUser.name, tableFqn)
      .then((granted) => {
        if (!cancelled) {
          setHasAccess(granted);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHasAccess(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.name, currentUser?.isAdmin, tableFqn]);

  return (
    <div className="d-flex align-start extra-info-container">
      <Typography.Text
        className="text-sm d-flex flex-col gap-2 w-full"
        data-testid="view-permission-label">
        <Typography.Text className="extra-info-label-heading">
          {t('label.view-permission')}
        </Typography.Text>
        <Typography.Text
          className={`font-medium extra-info-value ${
            hasAccess ? 'text-success' : 'text-grey-muted'
          }`}
          data-testid={
            hasAccess ? 'table-access-granted' : 'table-access-denied'
          }>
          {hasAccess ? t('label.yes') : t('label.no')}
        </Typography.Text>
      </Typography.Text>
    </div>
  );
};

export default TableAccessIndicator;

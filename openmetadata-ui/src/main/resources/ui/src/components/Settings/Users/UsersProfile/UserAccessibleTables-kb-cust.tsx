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
import { Input, Table, Typography } from 'antd';
import { ColumnsType } from 'antd/lib/table';
import { debounce } from 'lodash';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EntityType } from '../../../../enums/entity.enum';
import { getUserAccessibleTables } from '../../../../rest/kbAccountTableAccessAPI-kb-cust';
import { getEntityDetailsPath } from '../../../../utils/RouterUtils';

const PAGE_SIZE = 20;

interface UserAccessibleTablesProps {
  empId?: string;
}

interface AccessibleTableRow {
  key: string;
  accountId: string;
  tableFqn: string;
  tableDisplayName?: string;
}

const UserAccessibleTables = ({ empId }: UserAccessibleTablesProps) => {
  const { t } = useTranslation();
  const [rows, setRows] = useState<AccessibleTableRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const debouncedSetSearch = useMemo(
    () =>
      debounce((value: string) => {
        setPage(1);
        setSearchText(value);
      }, 300),
    []
  );

  useEffect(() => {
    if (!empId) {
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    getUserAccessibleTables(
      empId,
      PAGE_SIZE,
      (page - 1) * PAGE_SIZE,
      searchText
    )
      .then((res) => {
        if (cancelled) {
          return;
        }
        setRows(
          res.data.map((grant) => ({
            key: `${grant.accountId}::${grant.tableFqn}`,
            accountId: grant.accountId,
            tableFqn: grant.tableFqn,
            tableDisplayName: grant.tableDisplayName,
          }))
        );
        setTotal(res.total);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [empId, page, searchText]);

  const columns: ColumnsType<AccessibleTableRow> = [
    {
      title: t('label.account'),
      dataIndex: 'accountId',
      key: 'accountId',
      width: 200,
    },
    {
      title: t('label.table'),
      dataIndex: 'tableFqn',
      key: 'tableFqn',
      render: (tableFqn: string, record: AccessibleTableRow) => (
        <Link to={getEntityDetailsPath(EntityType.TABLE, tableFqn)}>
          {record.tableDisplayName ? (
            <>
              <Typography.Text>{record.tableDisplayName}</Typography.Text>
              <Typography.Text className="text-xs text-grey-muted m-l-xs">
                ({tableFqn})
              </Typography.Text>
            </>
          ) : (
            tableFqn
          )}
        </Link>
      ),
    },
  ];

  return (
    <div className="d-flex flex-col gap-3">
      <Input.Search
        allowClear
        data-testid="accessible-tables-search-input"
        placeholder={t('label.search-entity', { entity: t('label.table') })}
        style={{ maxWidth: 320 }}
        onChange={(e) => debouncedSetSearch(e.target.value)}
      />
      {!isLoading && rows.length === 0 ? (
        <Typography.Text type="secondary">
          {t('server.no-records-found')}
        </Typography.Text>
      ) : (
        <Table
          bordered
          columns={columns}
          dataSource={rows}
          loading={isLoading}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            showSizeChanger: false,
            total,
            onChange: setPage,
          }}
          size="small"
        />
      )}
    </div>
  );
};

export default UserAccessibleTables;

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
import {
  Badge,
  Box,
  Button,
  Card,
  Table,
  Typography,
} from '@openmetadata/ui-core-components';
import { Copy01 } from '@untitledui/icons';
import { Button as AntdButton } from 'antd';
import { AxiosError } from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useBreadcrumbs } from '../../components/common/atoms/navigation/useBreadcrumbs';
import ErrorPlaceHolder from '../../components/common/ErrorWithPlaceholder/ErrorPlaceHolder';
import Loader from '../../components/common/Loader/Loader';
import OwnerAvatarGroup from '../../components/common/OwnerAvatarGroup/OwnerAvatarGroup-kb-cust';
import { NO_DATA } from '../../constants/constants';
import { ERROR_PLACEHOLDER_TYPE } from '../../enums/common.enum';
import { EntityType } from '../../enums/entity.enum';
import { SearchIndex } from '../../enums/search.enum';
import { InstanceCode } from '../../generated/entity/data/instanceCode-kb-cust';
import { Table as TableEntity } from '../../generated/entity/data/table';
import { useClipboard } from '../../hooks/useClipBoard';
import { useFqn } from '../../hooks/useFqn';
import { getInstanceCodeByFqn } from '../../rest/instanceCodeAPI-kb-cust';
import { searchQuery } from '../../rest/searchAPI';
import entityUtilClassBase from '../../utils/EntityUtilClassBase';
import {
  parseInstanceCodeDefinition,
  parseInstanceCodeOwners,
  parseInstanceCodeStandardClassification,
} from '../../utils/InstanceCodeOwnerUtils-kb-cust';
import { showErrorToast, showSuccessToast } from '../../utils/ToastUtils';
import { ReactComponent as InstanceCodeIcon } from '../../assets/svg/codeOutline.svg';

interface RelatedTableMatch {
  table: TableEntity;
  columnName: string;
}

const InstanceCodeGroupDetailsPage = () => {
  const { t } = useTranslation();
  // The route param is the entity's own unique `name` (not `codeGroup` -
  // codeGroup/업무인스턴스식별자 isn't always unique, since the same
  // codeGroup can have multiple entities when 인스턴스표준구분 differs).
  const { fqn: instanceCodeFqn } = useFqn();

  const [instanceCode, setInstanceCode] = useState<InstanceCode>();
  const [loading, setLoading] = useState(true);
  const [relatedTables, setRelatedTables] = useState<RelatedTableMatch[]>([]);
  const [relatedTablesLoading, setRelatedTablesLoading] = useState(true);
  const [showAllRelatedTables, setShowAllRelatedTables] = useState(false);

  const { onCopyToClipBoard } = useClipboard('');

  const fetchInstanceCode = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getInstanceCodeByFqn(instanceCodeFqn);
      setInstanceCode(response);
    } catch (error) {
      showErrorToast(error as AxiosError);
    } finally {
      setLoading(false);
    }
  }, [instanceCodeFqn]);

  useEffect(() => {
    fetchInstanceCode();
  }, [fetchInstanceCode]);

  useEffect(() => {
    const fetchRelatedTables = async () => {
      if (!instanceCode?.id) {
        setRelatedTables([]);
        setRelatedTablesLoading(false);

        return;
      }
      setRelatedTablesLoading(true);
      try {
        // Column-level custom properties (instanceCodeName included) are
        // indexed for search as columns.customPropertiesTyped - filtering
        // there server-side means only the handful of tables that actually
        // link to this InstanceCode come back, instead of paging through
        // and scanning every column of every table in the instance
        // client-side (what this used to do, and why opening this page
        // could take a very long time on a large itmeta dataset).
        const response = await searchQuery({
          query: '*',
          pageNumber: 1,
          pageSize: 100,
          searchIndex: SearchIndex.TABLE,
          queryFilter: {
            query: {
              bool: {
                must: [
                  {
                    nested: {
                      path: 'columns.customPropertiesTyped',
                      query: {
                        bool: {
                          must: [
                            {
                              term: {
                                'columns.customPropertiesTyped.name':
                                  'instanceCodeName',
                              },
                            },
                            {
                              term: {
                                'columns.customPropertiesTyped.refId':
                                  instanceCode.id,
                              },
                            },
                          ],
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        });

        const matches: RelatedTableMatch[] = [];
        response.hits.hits.forEach((hit) => {
          const table = hit._source as unknown as TableEntity;
          (table.columns ?? []).forEach((column) => {
            const linkedInstanceCode = column.extension?.instanceCodeName as
              | { id?: string }
              | undefined;
            if (linkedInstanceCode?.id === instanceCode.id) {
              matches.push({ table, columnName: column.name });
            }
          });
        });
        setRelatedTables(matches);
      } catch (error) {
        showErrorToast(error as AxiosError);
      } finally {
        setRelatedTablesLoading(false);
      }
    };

    fetchRelatedTables();
  }, [instanceCode?.id]);

  const codes = useMemo(
    () =>
      [...(instanceCode?.codes ?? [])].sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      ),
    [instanceCode]
  );

  const ownersByType = useMemo(() => {
    const owners = parseInstanceCodeOwners(instanceCode?.description);
    const grouped = new Map<string, typeof owners>();
    owners.forEach((owner) => {
      const key = owner.type || t('label.owner-kb-cust');
      grouped.set(key, [...(grouped.get(key) ?? []), owner]);
    });

    return Array.from(grouped.entries());
  }, [instanceCode, t]);

  const codeGroup = instanceCode?.codeGroup ?? instanceCodeFqn;

  const { breadcrumbs } = useBreadcrumbs({
    items: [
      {
        name: t('label.instance-code-plural-kb-cust'),
        url: '/instanceCodes',
      },
      {
        name: instanceCode?.codeGroupName
          ? `${codeGroup} | ${instanceCode.codeGroupName}`
          : codeGroup,
        url: '',
        isActive: true,
      },
    ],
  });

  const handleCopyTable = useCallback(() => {
    const header = [
      t('label.business-instance-code-kb-cust'),
      t('label.business-instance-content-kb-cust'),
      t('label.registered-date-kb-cust'),
    ].join('\t');
    const rows = codes.map((code) =>
      [code.codeValue, code.codeName ?? '', code.registeredDate ?? ''].join(
        '\t'
      )
    );
    onCopyToClipBoard([header, ...rows].join('\n'));
    showSuccessToast(t('message.copied-to-clipboard'));
  }, [codes, onCopyToClipBoard, t]);

  const content = useMemo(() => {
    if (loading) {
      return <Loader />;
    }

    if (!instanceCode) {
      return (
        <ErrorPlaceHolder
          className="tw:border-none"
          heading={t('message.no-data-message', {
            entity: t('label.instance-code-plural-kb-cust'),
          })}
          type={ERROR_PLACEHOLDER_TYPE.NO_DATA}
        />
      );
    }

    return (
      <>
        <Box
          align="center"
          className="tw:px-6 tw:py-4 tw:border-b tw:border-secondary"
          justify="between">
          <Typography size="text-md" weight="semibold">
            {t('label.instance-code-plural-kb-cust')}
          </Typography>
          <Button
            color="secondary"
            iconLeading={Copy01}
            size="sm"
            onClick={handleCopyTable}>
            {t('label.copy-table')}
          </Button>
        </Box>
        <Table aria-label={t('label.instance-code-plural-kb-cust')} size="md">
          <Table.Header
            columns={[
              {
                id: 'codeValue',
                label: t('label.business-instance-code-kb-cust'),
              },
              {
                id: 'codeName',
                label: t('label.business-instance-content-kb-cust'),
              },
              {
                id: 'registeredDate',
                label: t('label.registered-date-kb-cust'),
              },
            ]}>
            {(col) => <Table.Head id={col.id} key={col.id} label={col.label} />}
          </Table.Header>
          <Table.Body items={codes}>
            {(code) => (
              <Table.Row
                columns={[
                  { id: 'codeValue' },
                  { id: 'codeName' },
                  { id: 'registeredDate' },
                ]}
                id={code.codeValue}
                key={code.codeValue}>
                {(col) => (
                  <Table.Cell key={col.id}>
                    {col.id === 'codeValue' && (
                      <Typography size="text-sm" weight="medium">
                        {code.codeValue}
                      </Typography>
                    )}
                    {col.id === 'codeName' && (
                      <Typography size="text-sm">
                        {code.codeName || NO_DATA}
                      </Typography>
                    )}
                    {col.id === 'registeredDate' && (
                      <Typography
                        className="tw:text-secondary tw:font-mono"
                        size="text-sm">
                        {code.registeredDate || NO_DATA}
                      </Typography>
                    )}
                  </Table.Cell>
                )}
              </Table.Row>
            )}
          </Table.Body>
        </Table>
      </>
    );
  }, [loading, instanceCode, codes, handleCopyTable, t]);

  const infoBox = useMemo(() => {
    const description = instanceCode?.description;
    const definition = parseInstanceCodeDefinition(description);
    const standardClassification =
      parseInstanceCodeStandardClassification(description);

    const items = [
      {
        term: t('label.instance-identifier-kb-cust'),
        value: codeGroup,
      },
      {
        term: t('label.instance-definition-kb-cust'),
        value: definition || NO_DATA,
      },
      {
        term: t('label.standard-classification-kb-cust'),
        value: standardClassification || NO_DATA,
      },
    ];

    return (
      <Card style={{ padding: 20 }} variant="elevated">
        <Box direction="col" gap={3}>
          {items.map((item) => (
            <Box direction="row" gap={3} key={item.term}>
              <Typography
                className="tw:w-36 tw:shrink-0"
                size="text-sm"
                weight="semibold">
                {item.term}
              </Typography>
              <Typography className="tw:text-tertiary" size="text-sm">
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Card>
    );
  }, [instanceCode, codeGroup, t]);

  const uniqueRelatedTables = useMemo(() => {
    const byId = new Map<string, TableEntity>();
    relatedTables.forEach((match) => {
      if (match.table.id) {
        byId.set(match.table.id, match.table);
      }
    });

    return Array.from(byId.values());
  }, [relatedTables]);

  const RELATED_TABLE_PREVIEW_COUNT = 10;
  const visibleRelatedTables = showAllRelatedTables
    ? uniqueRelatedTables
    : uniqueRelatedTables.slice(0, RELATED_TABLE_PREVIEW_COUNT);

  const relatedTablesPanel = useMemo(
    () => (
      <Card style={{ padding: 20 }} variant="elevated">
        <Typography className="tw:mb-3" size="text-md" weight="semibold">
          {t('label.related-table-plural-kb-cust')}
        </Typography>
        <div className="tw:border-b tw:border-secondary tw:mb-3" />
        {relatedTablesLoading ? (
          <Loader size="small" />
        ) : uniqueRelatedTables.length === 0 ? (
          <Typography className="tw:text-tertiary" size="text-sm">
            {t('message.no-data-message', {
              entity: t('label.related-table-plural-kb-cust'),
            })}
          </Typography>
        ) : (
          <>
            <Box direction="col" gap={3}>
              {visibleRelatedTables.map((table) => (
                <Link
                  className="no-underline hover:tw:underline"
                  key={table.id}
                  to={entityUtilClassBase.getEntityLink(
                    EntityType.TABLE,
                    table.fullyQualifiedName ?? ''
                  )}>
                  <Typography
                    className="tw:text-blue-600"
                    size="text-sm"
                    weight="medium">
                    {table.displayName || table.name}
                  </Typography>
                </Link>
              ))}
            </Box>
            {uniqueRelatedTables.length > RELATED_TABLE_PREVIEW_COUNT && (
              <div className="tw:mt-6 tw:pt-4 tw:border-t tw:border-secondary">
                <AntdButton
                  className="p-0"
                  data-testid="related-tables-toggle"
                  size="small"
                  type="link"
                  onClick={() => setShowAllRelatedTables((prev) => !prev)}>
                  {showAllRelatedTables
                    ? t('label.show-less')
                    : t('label.more')}
                </AntdButton>
              </div>
            )}
          </>
        )}
      </Card>
    ),
    [
      uniqueRelatedTables,
      visibleRelatedTables,
      relatedTablesLoading,
      showAllRelatedTables,
      t,
    ]
  );

  const ownersPanel = useMemo(
    () => (
      <Card style={{ padding: 20 }} variant="elevated">
        <Typography className="tw:mb-3" size="text-md" weight="semibold">
          {t('label.owner-kb-cust')}
        </Typography>
        <div className="tw:border-b tw:border-secondary tw:mb-3" />
        {ownersByType.length === 0 ? (
          <Typography className="tw:text-tertiary" size="text-sm">
            {t('message.no-data-message', {
              entity: t('label.owner-kb-cust'),
            })}
          </Typography>
        ) : (
          <Box direction="col" gap={4}>
            {ownersByType.map(([type, owners]) => (
              <Box direction="col" gap={2} key={type}>
                <Typography
                  className="tw:text-tertiary"
                  size="text-xs"
                  weight="semibold">
                  {type}
                </Typography>
                <OwnerAvatarGroup owners={owners} />
              </Box>
            ))}
          </Box>
        )}
      </Card>
    ),
    [ownersByType, t]
  );

  return (
    <Box className="tw:p-6" direction="col" gap={5}>
      {breadcrumbs}
      <Card style={{ padding: 24 }} variant="elevated">
        <Box align="center" direction="row" gap={4}>
          <Box
            align="center"
            className="tw:bg-brand-50 tw:rounded-xl tw:shrink-0"
            justify="center"
            style={{ width: 48, height: 48 }}>
            <InstanceCodeIcon
              className="tw:text-brand"
              height={24}
              width={24}
            />
          </Box>
          <Box direction="col" gap={1}>
            <Box align="center" direction="row" gap={3}>
              <Typography size="text-xl" weight="semibold">
                {instanceCode?.codeGroupName || codeGroup}
              </Typography>
              <Badge color="brand" size="md">
                {codeGroup}
              </Badge>
            </Box>
            <Typography className="tw:text-tertiary" size="text-sm">
              {t('label.instance-code-kb-cust')}
            </Typography>
          </Box>
        </Box>
      </Card>
      {infoBox}
      <div className="tw:grid tw:grid-cols-1 tw:gap-5 tw:lg:grid-cols-3">
        <div className="tw:lg:col-span-2">
          <Card variant="elevated">{content}</Card>
        </div>
        <Box direction="col" gap={5}>
          {relatedTablesPanel}
          {ownersPanel}
        </Box>
      </div>
    </Box>
  );
};

export default InstanceCodeGroupDetailsPage;

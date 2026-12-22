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
import { Box, Card, Typography } from '@openmetadata/ui-core-components';
import { AxiosError } from 'axios';
import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useBreadcrumbs } from '../../components/common/atoms/navigation/useBreadcrumbs';
import { usePageHeader } from '../../components/common/atoms/navigation/usePageHeader';
import { useTitleAndCount } from '../../components/common/atoms/navigation/useTitleAndCount';
import EntityListingTable from '../../components/common/EntityListingTable/EntityListingTable.component';
import { ColumnDef } from '../../components/common/EntityListingTable/EntityListingTable.interface';
import ErrorPlaceHolder from '../../components/common/ErrorWithPlaceholder/ErrorPlaceHolder';
import NextPrevious from '../../components/common/NextPrevious/NextPrevious';
import { PagingHandlerParams } from '../../components/common/NextPrevious/NextPrevious.interface';
import OwnerAvatarGroup from '../../components/common/OwnerAvatarGroup/OwnerAvatarGroup-kb-cust';
import {
  PAGE_SIZE_BASE,
  PAGE_SIZE_LARGE,
  PAGE_SIZE_MEDIUM,
} from '../../constants/constants';
import { ERROR_PLACEHOLDER_TYPE } from '../../enums/common.enum';
import { CursorType } from '../../enums/pagination.enum';
import { InstanceCode } from '../../generated/entity/data/instanceCode-kb-cust';
import { Paging } from '../../generated/type/paging';
import { getInstanceCodes } from '../../rest/instanceCodeAPI-kb-cust';
import { parseInstanceCodeOwners } from '../../utils/InstanceCodeOwnerUtils-kb-cust';
import { getInstanceCodeGroupPath } from '../../utils/RouterUtils';
import { showErrorToast } from '../../utils/ToastUtils';

const INITIAL_PAGING: Paging = { total: 0 };

const InstanceCodeListPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [instanceCodes, setInstanceCodes] = useState<InstanceCode[]>([]);
  const [paging, setPaging] = useState<Paging>(INITIAL_PAGING);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_MEDIUM);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchInstanceCodes = useCallback(
    async (cursorParams?: { after?: string; before?: string }) => {
      setLoading(true);
      try {
        const response = await getInstanceCodes({
          limit: pageSize,
          after: cursorParams?.after,
          before: cursorParams?.before,
        });
        setInstanceCodes(response.data);
        setPaging(response.paging ?? INITIAL_PAGING);
      } catch (error) {
        showErrorToast(error as AxiosError);
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  useEffect(() => {
    setCurrentPage(1);
    fetchInstanceCodes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageSize]);

  const handlePaging = useCallback(
    ({ cursorType, currentPage: requestedPage }: PagingHandlerParams) => {
      if (cursorType === CursorType.AFTER && paging?.after) {
        setCurrentPage(requestedPage);
        fetchInstanceCodes({ after: paging.after });
      }
      if (cursorType === CursorType.BEFORE && paging?.before) {
        setCurrentPage(requestedPage);
        fetchInstanceCodes({ before: paging.before });
      }
    },
    [fetchInstanceCodes, paging]
  );

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
  }, []);

  const { breadcrumbs } = useBreadcrumbs({
    items: [
      {
        name: t('label.instance-code-plural-kb-cust'),
        url: '',
        isActive: true,
      },
    ],
  });

  const { pageHeader } = usePageHeader({
    titleKey: 'label.instance-code-plural-kb-cust',
    descriptionMessageKey: 'message.instance-code-description-kb-cust',
  });

  const { titleAndCount } = useTitleAndCount({
    titleKey: 'label.instance-code-plural-kb-cust',
    count: paging.total,
    loading,
  });

  const handleRowClick = useCallback(
    (instanceCode: InstanceCode) => {
      // codeGroup (업무인스턴스식별자) is not always unique - the same
      // codeGroup can have multiple entities when 인스턴스표준구분 differs.
      // Only `name` is guaranteed unique, and that's what the detail page
      // looks the entity up by (getInstanceCodeByFqn).
      navigate(getInstanceCodeGroupPath(instanceCode.name));
    },
    [navigate]
  );

  const columns: ColumnDef[] = useMemo(
    () => [
      { id: 'codeGroupName', label: t('label.instance-code-group-name-kb-cust') },
      { id: 'codeGroupId', label: t('label.instance-code-group-id-kb-cust') },
      { id: 'owners', label: t('label.owner-kb-cust') },
    ],
    [t]
  );

  const renderCell = useCallback(
    (instanceCode: InstanceCode, columnId: string): ReactNode => {
      switch (columnId) {
        case 'codeGroupName':
          return (
            <Typography size="text-sm" weight="medium">
              {instanceCode.codeGroupName || instanceCode.codeGroup}
            </Typography>
          );
        case 'codeGroupId':
          return (
            <Typography className="tw:font-mono" size="text-sm">
              {instanceCode.codeGroup}
            </Typography>
          );
        case 'owners':
          return (
            <OwnerAvatarGroup
              owners={parseInstanceCodeOwners(instanceCode.description)}
            />
          );
        default:
          return null;
      }
    },
    []
  );

  const content = useMemo(() => {
    if (!loading && instanceCodes.length === 0) {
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
      <EntityListingTable
        ariaLabel={t('label.instance-code-plural-kb-cust')}
        columns={columns}
        disableSelection={true}
        entities={instanceCodes}
        loading={loading}
        renderCell={renderCell}
        selectedEntities={[]}
        onEntityClick={handleRowClick}
        onSelect={() => {}}
        onSelectAll={() => {}}
      />
    );
  }, [loading, instanceCodes, columns, renderCell, handleRowClick, t]);

  return (
    <Box className="tw:p-6" direction="col" gap={4}>
      {breadcrumbs}
      {pageHeader}
      <Card style={{ marginBottom: 20 }} variant="elevated">
        <Box
          className="tw:px-6 tw:py-4 tw:border-b tw:border-secondary"
          direction="row"
          gap={5}>
          {titleAndCount}
        </Box>
        {content}
        {instanceCodes.length > 0 && (
          <Box className="tw:px-6 tw:py-4 tw:border-t tw:border-secondary">
            <NextPrevious
              currentPage={currentPage}
              isLoading={loading}
              pageSize={pageSize}
              pageSizeOptions={[
                PAGE_SIZE_BASE,
                PAGE_SIZE_MEDIUM,
                PAGE_SIZE_LARGE,
              ]}
              paging={paging}
              pagingHandler={handlePaging}
              onShowSizeChange={handlePageSizeChange}
            />
          </Box>
        )}
      </Card>
    </Box>
  );
};

export default InstanceCodeListPage;

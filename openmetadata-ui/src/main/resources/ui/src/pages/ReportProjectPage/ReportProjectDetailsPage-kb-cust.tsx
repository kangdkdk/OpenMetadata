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
  Box,
  Button,
  Card,
  Typography,
} from '@openmetadata/ui-core-components';
import { Edit01 } from '@untitledui/icons';
import { AxiosError } from 'axios';
import { compare } from 'fast-json-patch';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBreadcrumbs } from '../../components/common/atoms/navigation/useBreadcrumbs';
import CopyToClipboardButton from '../../components/common/CopyToClipboardButton/CopyToClipboardButton';
import ErrorPlaceHolder from '../../components/common/ErrorWithPlaceholder/ErrorPlaceHolder';
import Loader from '../../components/common/Loader/Loader';
import ReportProjectPersonList from '../../components/common/ReportProjectPersonList/ReportProjectPersonList-kb-cust';
import RichTextEditorPreviewerV1 from '../../components/common/RichTextEditor/RichTextEditorPreviewerV1';
import SchemaEditor from '../../components/Database/SchemaEditor/SchemaEditor';
import { NO_DATA_PLACEHOLDER } from '../../constants/constants';
import { CSMode } from '../../enums/codemirror.enum';
import { ERROR_PLACEHOLDER_TYPE } from '../../enums/common.enum';
import { ReportProject } from '../../generated/entity/data/reportProject_kb_cust';
import { useFqn } from '../../hooks/useFqn';
import {
  getReportProjectByFqn,
  patchReportProject,
} from '../../rest/reportProjectAPI-kb-cust';
import { getEntityName } from '../../utils/EntityNameUtils';
import { showErrorToast, showSuccessToast } from '../../utils/ToastUtils';
import { ReactComponent as ReportProjectIcon } from '../../assets/svg/ic-reports.svg';
import ReportProjectQueryModal, {
  ReportProjectQuerySubmitValue,
} from './ReportProjectQueryModal-kb-cust';

const QUERY_PREVIEW_LINE_COUNT = 30;

const ReportProjectDetailsPage = () => {
  const { t } = useTranslation();
  const { fqn: reportProjectFqn } = useFqn();
  const [reportProject, setReportProject] = useState<ReportProject>();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isQueryModalOpen, setIsQueryModalOpen] = useState<boolean>(false);
  const [isQueryExpanded, setIsQueryExpanded] = useState<boolean>(false);

  const fetchReportProject = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getReportProjectByFqn(reportProjectFqn);
      setReportProject(data);
    } catch (error) {
      setIsError(true);
      showErrorToast(error as AxiosError);
    } finally {
      setIsLoading(false);
    }
  }, [reportProjectFqn]);

  useEffect(() => {
    if (reportProjectFqn) {
      fetchReportProject();
    }
  }, [reportProjectFqn]);

  const queryText = reportProject?.queries?.[0]?.query;

  useEffect(() => {
    setIsQueryExpanded(false);
  }, [queryText]);

  const queryLines = useMemo(
    () => (queryText ? queryText.split('\n') : []),
    [queryText]
  );
  const isQueryTruncatable = queryLines.length > QUERY_PREVIEW_LINE_COUNT;
  const displayedQuery = useMemo(() => {
    if (!isQueryTruncatable || isQueryExpanded) {
      return queryText ?? '';
    }

    return queryLines.slice(0, QUERY_PREVIEW_LINE_COUNT).join('\n');
  }, [queryText, queryLines, isQueryTruncatable, isQueryExpanded]);

  const handleQuerySubmit = async (value: ReportProjectQuerySubmitValue) => {
    if (!reportProject) {
      return;
    }
    setIsSaving(true);
    try {
      const jsonPatch = compare(reportProject, {
        ...reportProject,
        displayName: value.displayName,
        description: value.description,
        queries: [value.query],
      });
      const updated = await patchReportProject(
        reportProject.id ?? '',
        jsonPatch
      );
      setReportProject(updated);
      showSuccessToast(
        t('message.entity-saved-successfully', {
          entity: t('label.report-project-kb-cust'),
        })
      );
      setIsQueryModalOpen(false);
    } catch (error) {
      showErrorToast(error as AxiosError);
    } finally {
      setIsSaving(false);
    }
  };

  const { breadcrumbs } = useBreadcrumbs({
    items: [
      {
        name: t('label.report-project-plural-kb-cust'),
        url: '/reportProjects',
      },
      {
        name: reportProject ? getEntityName(reportProject) : '',
        url: '',
        isActive: true,
      },
    ],
  });

  if (isLoading) {
    return <Loader />;
  }

  if (isError || !reportProject) {
    return <ErrorPlaceHolder type={ERROR_PLACEHOLDER_TYPE.CUSTOM} />;
  }

  const query = reportProject.queries?.[0];

  return (
    <Box className="tw:gap-4 tw:p-6" direction="col">
      {breadcrumbs}
      <Card style={{ padding: 24 }} variant="elevated">
        <Box align="center" direction="row" gap={4}>
          <Box
            align="center"
            className="tw:bg-brand-50 tw:rounded-xl tw:shrink-0"
            justify="center"
            style={{ width: 48, height: 48 }}>
            <ReportProjectIcon
              className="tw:text-brand"
              height={24}
              width={24}
            />
          </Box>
          <Box direction="col" gap={1}>
            <Typography size="text-xl" weight="semibold">
              {getEntityName(reportProject)}
            </Typography>
            <Typography className="tw:text-tertiary" size="text-sm">
              {t('label.report-project-kb-cust')}
            </Typography>
          </Box>
        </Box>
      </Card>

      {reportProject.description && (
        <Card className="tw:p-5" variant="elevated">
          <Typography className="tw:mb-2" size="text-md" weight="semibold">
            {t('label.description')}
          </Typography>
          <RichTextEditorPreviewerV1 markdown={reportProject.description} />
        </Card>
      )}

      <Card className="tw:p-5" variant="elevated">
        <div className="tw:grid tw:grid-cols-1 tw:gap-4 tw:md:grid-cols-3">
          <div>
            <Typography
              className="tw:text-tertiary tw:mb-1"
              size="text-xs"
              weight="medium">
              {t('label.request-dept-employee-kb-cust')}
            </Typography>
            <Typography className="tw:mb-1" size="text-sm">
              {reportProject.requestDeptKbCust || NO_DATA_PLACEHOLDER}
            </Typography>
            <ReportProjectPersonList value={reportProject.requestEmployeeKbCust} />
          </div>
          <div>
            <Typography
              className="tw:text-tertiary tw:mb-1"
              size="text-xs"
              weight="medium">
              {t('label.it-owner-dept-employee-kb-cust')}
            </Typography>
            <Typography className="tw:mb-1" size="text-sm">
              {reportProject.itOwnerDeptKbCust || NO_DATA_PLACEHOLDER}
            </Typography>
            <ReportProjectPersonList value={reportProject.itOwnerEmployeeKbCust} />
          </div>
          <div>
            <Typography
              className="tw:text-tertiary tw:mb-1"
              size="text-xs"
              weight="medium">
              {t('label.request-date-kb-cust')}
            </Typography>
            <Typography size="text-sm">
              {reportProject.requestDateKbCust ?? NO_DATA_PLACEHOLDER}
            </Typography>
          </div>
        </div>
      </Card>

      <Card className="tw:p-5" variant="elevated">
        <Box align="center" className="tw:mb-3" justify="between">
          <Typography size="text-md" weight="semibold">
            {t('label.query')}
          </Typography>
          {query && (
            <Box className="tw:gap-1">
              <CopyToClipboardButton copyText={query.query} />
              <Button
                color="tertiary"
                data-testid="edit-query-button"
                iconLeading={Edit01}
                size="sm"
                onClick={() => setIsQueryModalOpen(true)}>
                {t('label.edit')}
              </Button>
            </Box>
          )}
        </Box>
        {query ? (
          <>
            <SchemaEditor
              className="report-project-query-editor-kb-cust"
              data-testid="query-display"
              mode={{ name: CSMode.SQL }}
              options={{ readOnly: 'nocursor' }}
              showCopyButton={false}
              value={displayedQuery}
            />
            {isQueryTruncatable && (
              <Box className="tw:mt-2" justify="center">
                <Button
                  color="tertiary"
                  data-testid="query-toggle-expand-button"
                  size="sm"
                  onClick={() => setIsQueryExpanded((prev) => !prev)}>
                  {isQueryExpanded
                    ? t('label.collapse')
                    : t('label.view-all')}
                </Button>
              </Box>
            )}
          </>
        ) : (
          <Box align="center" className="tw:gap-3" direction="col">
            <Typography className="tw:text-tertiary" size="text-sm">
              {t('label.no-entity', { entity: t('label.query') })}
            </Typography>
            <Button
              color="primary"
              data-testid="add-query-button"
              size="sm"
              onClick={() => setIsQueryModalOpen(true)}>
              {t('label.add-entity', { entity: t('label.query') })}
            </Button>
          </Box>
        )}
      </Card>

      <ReportProjectQueryModal
        initialDescription={reportProject.description ?? ''}
        initialDisplayName={
          reportProject.displayName ?? reportProject.name
        }
        initialQuery={query ?? null}
        isSaving={isSaving}
        open={isQueryModalOpen}
        onCancel={() => setIsQueryModalOpen(false)}
        onSubmit={handleQuerySubmit}
      />
    </Box>
  );
};

export default ReportProjectDetailsPage;

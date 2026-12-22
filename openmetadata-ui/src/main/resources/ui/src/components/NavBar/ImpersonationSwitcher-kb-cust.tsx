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
import { SwapOutlined } from '@ant-design/icons';
import { Button, Dropdown, Input, List, Spin, Typography } from 'antd';
import { AxiosError } from 'axios';
import { debounce } from 'lodash';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SearchIndex } from '../../enums/search.enum';
import { useApplicationStore } from '../../hooks/useApplicationStore';
import { searchQuery } from '../../rest/searchAPI';
import { startImpersonation } from '../../utils/ImpersonationUtils-kb-cust';
import { showErrorToast } from '../../utils/ToastUtils';

interface SearchedUser {
  name: string;
  displayName?: string;
  isAdmin?: boolean;
  isBot?: boolean;
}

const ImpersonationSwitcher = () => {
  const { t } = useTranslation();
  const { currentUser } = useApplicationStore();
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [results, setResults] = useState<SearchedUser[]>([]);

  const runSearch = useMemo(
    () =>
      debounce(async (text: string) => {
        if (!text.trim()) {
          setResults([]);
          setIsSearching(false);

          return;
        }
        setIsSearching(true);
        try {
          const res = await searchQuery({
            query: `*${text}*`,
            pageNumber: 1,
            pageSize: 10,
            searchIndex: SearchIndex.USER,
          });
          const users = res.hits.hits
            .map(({ _source }) => _source as SearchedUser)
            .filter((user) => !user.isBot);
          setResults(users);
        } catch (error) {
          showErrorToast(error as AxiosError);
        } finally {
          setIsSearching(false);
        }
      }, 300),
    []
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchText(value);
      runSearch(value);
    },
    [runSearch]
  );

  const handleSwitch = useCallback(
    async (targetName: string) => {
      if (!currentUser?.name) {
        return;
      }
      setIsSwitching(true);
      try {
        await startImpersonation(currentUser.name, targetName);
      } catch (error) {
        showErrorToast(error as AxiosError);
        setIsSwitching(false);
      }
    },
    [currentUser?.name]
  );

  return (
    <Dropdown
      destroyPopupOnHide
      dropdownRender={() => (
        <div
          className="user-profile-dropdown-overlay"
          style={{
            width: 320,
            background: 'var(--color-bg-primary, #fff)',
            border: '1px solid var(--color-border-primary, #d9d9d9)',
            borderRadius: 8,
            padding: 12,
            boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          }}>
          <Typography.Text
            className="font-medium"
            style={{ display: 'block', marginBottom: 8 }}>
            {t('label.kb-impersonation-title-kb-cust')}
          </Typography.Text>
          <Input.Search
            allowClear
            data-testid="impersonation-search-input"
            placeholder={t('label.kb-impersonation-search-placeholder-kb-cust')}
            value={searchText}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <div style={{ maxHeight: 280, overflowY: 'auto', marginTop: 8 }}>
            {isSearching ? (
              <div style={{ textAlign: 'center', padding: 16 }}>
                <Spin size="small" />
              </div>
            ) : (
              <List
                dataSource={results}
                locale={{
                  emptyText: searchText
                    ? t('label.no-data-found')
                    : t('label.kb-impersonation-search-hint-kb-cust'),
                }}
                renderItem={(user) => (
                  <List.Item
                    className="cursor-pointer"
                    data-testid={`impersonation-result-${user.name}`}
                    onClick={() => handleSwitch(user.name)}>
                    <div className="d-flex flex-col">
                      <Typography.Text className="font-medium">
                        {user.displayName || user.name}
                      </Typography.Text>
                      <Typography.Text className="text-xs text-grey-muted">
                        {user.name}
                      </Typography.Text>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </div>
        </div>
      )}
      open={isOpen}
      placement="bottomRight"
      trigger={['click']}
      onOpenChange={setIsOpen}>
      <Button
        className="flex-center"
        data-testid="impersonation-switch-icon"
        icon={<SwapOutlined />}
        loading={isSwitching}
        title={t('label.kb-impersonation-title-kb-cust')}
        type="text"
      />
    </Dropdown>
  );
};

export default ImpersonationSwitcher;

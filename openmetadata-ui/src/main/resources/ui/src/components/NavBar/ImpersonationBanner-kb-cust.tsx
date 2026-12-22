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
import { Button } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getImpersonationOriginAdminName,
  getImpersonationTargetName,
  isImpersonating,
  stopImpersonation,
} from '../../utils/ImpersonationUtils-kb-cust';

const ImpersonationBanner = () => {
  const { t } = useTranslation();
  const [isStopping, setIsStopping] = useState(false);

  if (!isImpersonating()) {
    return null;
  }

  const adminName = getImpersonationOriginAdminName();
  const targetName = getImpersonationTargetName();

  const handleStop = async () => {
    setIsStopping(true);
    await stopImpersonation();
  };

  return (
    <div
      data-testid="impersonation-banner"
      style={{
        background: '#fa8c16',
        color: '#fff',
        padding: '6px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        fontSize: 13,
      }}>
      <span>
        {t('message.kb-impersonation-banner-kb-cust', {
          targetName,
          adminName,
        })}
      </span>
      <Button
        data-testid="impersonation-stop-button"
        loading={isStopping}
        size="small"
        onClick={handleStop}>
        {t('label.kb-impersonation-stop-kb-cust')}
      </Button>
    </div>
  );
};

export default ImpersonationBanner;

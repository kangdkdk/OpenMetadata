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
import { AxiosError } from 'axios';
import { FC, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { InstanceCode } from '../../../generated/entity/data/instanceCode-kb-cust';
import { EntityReference } from '../../../generated/entity/type';
import { getInstanceCodeById } from '../../../rest/instanceCodeAPI-kb-cust';
import { getEntityName } from '../../../utils/EntityNameUtils';
import { getInstanceCodeGroupPath } from '../../../utils/RouterUtils';
import { showErrorToast } from '../../../utils/ToastUtils';

interface InstanceCodePopoverValueProps {
  item: EntityReference;
}

const InstanceCodePopoverValue: FC<InstanceCodePopoverValueProps> = ({
  item,
}) => {
  const navigate = useNavigate();
  const [instanceCode, setInstanceCode] = useState<InstanceCode>();

  useEffect(() => {
    if (!item.id) {
      return;
    }
    getInstanceCodeById(item.id)
      .then(setInstanceCode)
      .catch((error) => showErrorToast(error as AxiosError));
  }, [item.id]);

  const triggerLabel = instanceCode ? getEntityName(instanceCode) : item.id;

  const handleClick = () => {
    if (instanceCode?.name) {
      navigate(getInstanceCodeGroupPath(instanceCode.name));
    }
  };

  return (
    <Typography.Text
      className="cursor-pointer text-primary truncate w-max-full"
      data-testid="instance-code-popover-trigger"
      ellipsis={{ tooltip: false }}
      onClick={handleClick}>
      {triggerLabel}
    </Typography.Text>
  );
};

export default InstanceCodePopoverValue;

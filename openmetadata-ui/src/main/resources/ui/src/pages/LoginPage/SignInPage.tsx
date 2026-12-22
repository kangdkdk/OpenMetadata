/*
 *  Copyright 2022 Collate.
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

import { Button, Form, Input, Tabs, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import AlertBar from '../../components/AlertBar/AlertBar';
import { useBasicAuth } from '../../components/Auth/AuthProviders/BasicAuthProvider';
import BrandImage from '../../components/common/BrandImage/BrandImage';
import Loader from '../../components/common/Loader/Loader';
import LoginButton from '../../components/common/LoginButton/LoginButton';
import { CarouselLayout } from '../../components/Layout/CarouselLayout/CarouselLayout';
import { ROUTES, VALIDATION_MESSAGES } from '../../constants/constants';
import { AuthProvider } from '../../generated/settings/settings';
import { useAlertStore } from '../../hooks/useAlertStore';
import { useApplicationStore } from '../../hooks/useApplicationStore';
import './login.style.less';

// KB Custom: KB APC SSO runs alongside Basic Auth rather than replacing it, so this tab is
// always offered regardless of authConfig.provider — the redirect/callback handshake itself is
// handled entirely server-side by KbApcSsoAuthServletHandlerKbCust (/api/v1/auth/login →
// .../callback), the same generic entry point GenericAuthenticator uses for confidential-client
// SSO, so no authenticatorRef/onLoginHandler plumbing is needed here.
const KB_SSO_LOGIN_PATH = '/api/v1/auth/login';

const SignInPage = () => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const navigate = useNavigate();
  const { authConfig, isAuthenticated } = useApplicationStore();
  const { alert, resetAlert } = useAlertStore();

  const { t } = useTranslation();

  const brandName = t('label.brand-name');

  const isAuthProviderLDAP = authConfig?.provider === AuthProvider.LDAP;

  const { handleLogin } = useBasicAuth();

  const handleKbSsoSignIn = () => {
    const redirectUri = `${window.location.origin}${ROUTES.AUTH_CALLBACK}`;
    window.location.assign(
      `${KB_SSO_LOGIN_PATH}?redirectUri=${encodeURIComponent(redirectUri)}`
    );
  };

  const kbSsoTabContent = useMemo(
    () => (
      <div className="login-form sso-container">
        <Typography.Text className="text-xl text-grey-muted m-t-lg">
          {t('message.om-description')}
        </Typography.Text>
        <div className="sso-signup">
          <LoginButton
            ssoBrandName={authConfig?.providerName || 'KB SSO'}
            onClick={handleKbSsoSignIn}
          />
        </div>
      </div>
    ),
    [authConfig?.providerName]
  );

  useEffect(() => {
    // If the user is already logged in or if security is disabled
    // redirect the user to the home page.
    if (isAuthenticated) {
      navigate(ROUTES.HOME);
    }
  }, [isAuthenticated]);

  if (!authConfig) {
    return <Loader fullScreen />;
  }

  if (isAuthenticated) {
    return <Loader fullScreen />;
  }

  const handleSubmit = async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) => {
    setLoading(true);
    await Promise.resolve(handleLogin(email, password));
    setLoading(false);
  };

  const onClickSignUp = () => {
    navigate(ROUTES.REGISTER);
    resetAlert();
  };

  const onClickForgotPassword = () => {
    navigate(ROUTES.FORGOT_PASSWORD);
    resetAlert();
  };

  const basicTabContent = (
    <div className="login-form">
      <Form
        className="w-full"
        form={form}
        layout="vertical"
        validateMessages={VALIDATION_MESSAGES}
        onFinish={handleSubmit}>
        <Form.Item
          data-testid="email"
          label={t('label.employee-id')}
          name="email"
          rules={[{ required: true }]}>
          <Input
            autoFocus
            className="input-field"
            placeholder={t('label.employee-id')}
          />
        </Form.Item>
        <Form.Item
          data-testid="password"
          label={
            <>
              <Typography.Text className="mr-1">
                {t('label.password')}
              </Typography.Text>
              <Typography.Link
                className="forgot-password-link"
                data-testid="forgot-password"
                onClick={onClickForgotPassword}>
                {t('label.forgot-password')}
              </Typography.Link>
            </>
          }
          name="password"
          rules={[{ required: true }]}>
          <Input.Password
            autoComplete="off"
            className="input-field"
            placeholder={t('label.password')}
          />
        </Form.Item>

        <Button
          block
          className="login-btn"
          data-testid="login"
          disabled={loading}
          htmlType="submit"
          loading={loading}
          size="large"
          type="primary">
          {t('label.sign-in')}
        </Button>
      </Form>
      {!isAuthProviderLDAP && (
        <>
          {authConfig?.enableSelfSignup && (
            <div className="mt-4 d-flex flex-center signup-text">
              <Typography.Text>
                {t('message.new-to-the-platform')}
              </Typography.Text>
              <Button
                className="link-btn"
                data-testid="signup"
                type="link"
                onClick={onClickSignUp}>
                {t('label.create-entity', {
                  entity: t('label.account'),
                })}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <CarouselLayout pageTitle={t('label.sign-in')}>
      <div className="login-form-container" data-testid="login-form-container">
        <div className="login-box">
          <BrandImage isMonoGram height="auto" width={90} />
          <Typography.Title className="header-text display-sm" level={3}>
            {brandName}
          </Typography.Title>
          {alert && (
            <div className="login-alert">
              <AlertBar
                defaultExpand
                message={alert?.message}
                type={alert?.type}
              />
            </div>
          )}

          <Tabs
            centered
            className="login-tabs"
            defaultActiveKey="basic"
            items={[
              {
                key: 'basic',
                label: t('label.id-password'),
                children: basicTabContent,
              },
              {
                key: 'sso',
                label: t('label.sso-uppercase'),
                children: kbSsoTabContent,
              },
            ]}
          />
        </div>
      </div>
    </CarouselLayout>
  );
};

export default SignInPage;

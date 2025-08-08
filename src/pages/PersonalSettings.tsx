import React, { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import {
  Card,
  Form,
  Input,
  Button,
  message,
  Typography,
  Avatar,
  Divider,
  Row,
  Col,
  Tag
} from 'antd';
import {
  UserOutlined,
  LockOutlined,
  SaveOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

interface ProfileForm {
  username: string;
  email?: string;
  phone?: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const PersonalSettings: React.FC = () => {
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  
  const { user, updateUser } = useAuthStore();

  // 初始化表单数据
  React.useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        username: user.username,
        email: user.email || '',
        phone: user.phone || ''
      });
    }
  }, [user, profileForm]);

  const handleProfileSubmit = async (values: ProfileForm) => {
    setProfileLoading(true);
    try {
      // TODO: 实现实际的更新个人信息API调用
      await updateUser({
        ...user!,
        username: values.username,
        email: values.email,
        phone: values.phone
      });
      message.success('个人信息更新成功');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '更新失败，请重试';
      message.error(errorMessage);
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (values: PasswordForm) => {
    setPasswordLoading(true);
    try {
      // TODO: 实现实际的修改密码API调用
      console.log('修改密码:', values);
      
      // 模拟API调用
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      message.success('密码修改成功');
      passwordForm.resetFields();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '密码修改失败，请重试';
      message.error(errorMessage);
    } finally {
      setPasswordLoading(false);
    }
  };

  const validateConfirmPassword = (_: any, value: string) => {
    if (!value || passwordForm.getFieldValue('newPassword') === value) {
      return Promise.resolve();
    }
    return Promise.reject(new Error('两次输入的密码不一致'));
  };

  if (!user) {
    return (
      <div className="p-6">
        <Card>
          <div className="text-center py-8">
            <Text type="secondary">用户信息加载中...</Text>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6">
      <Row gutter={24}>
        {/* 个人信息卡片 */}
        <Col xs={24} lg={8}>
          <Card title="个人信息" className="mb-6">
            <div className="text-center mb-6">
              <Avatar size={80} icon={<UserOutlined />} className="mb-4" />
              <div>
                <Title level={4} className="mb-1">{user.username}</Title>
                <div className="mb-2">
                  {user.role === 'admin' ? (
                    <Tag color="red">管理员</Tag>
                  ) : (
                    <Tag color="blue">普通用户</Tag>
                  )}
                </div>
                <Text type="secondary">
                  注册时间: {dayjs(user.createdAt).format('YYYY-MM-DD')}
                </Text>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <Text type="secondary">用户ID:</Text>
                <Text>{user.id}</Text>
              </div>
              <div className="flex justify-between">
                <Text type="secondary">用户名:</Text>
                <Text>{user.username}</Text>
              </div>
              <div className="flex justify-between">
                <Text type="secondary">邮箱:</Text>
                <Text>{user.email || '未设置'}</Text>
              </div>
              <div className="flex justify-between">
                <Text type="secondary">手机:</Text>
                <Text>{user.phone || '未设置'}</Text>
              </div>
              <div className="flex justify-between">
                <Text type="secondary">最后登录:</Text>
                <Text>
                  {user.lastLoginAt 
                    ? dayjs(user.lastLoginAt).format('YYYY-MM-DD HH:mm')
                    : '从未登录'
                  }
                </Text>
              </div>
            </div>
          </Card>
        </Col>
        
        {/* 设置表单 */}
        <Col xs={24} lg={16}>
          {/* 基本信息设置 */}
          <Card title="基本信息设置" className="mb-6">
            <Form
              form={profileForm}
              layout="vertical"
              onFinish={handleProfileSubmit}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="用户名"
                    name="username"
                    rules={[
                      { required: true, message: '请输入用户名' },
                      { min: 3, max: 20, message: '用户名长度为3-20个字符' },
                      { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含字母、数字和下划线' }
                    ]}
                  >
                    <Input placeholder="请输入用户名" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="邮箱"
                    name="email"
                    rules={[
                      { type: 'email', message: '请输入正确的邮箱格式' }
                    ]}
                  >
                    <Input placeholder="请输入邮箱" />
                  </Form.Item>
                </Col>
              </Row>
              
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="手机号"
                    name="phone"
                    rules={[
                      { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号格式' }
                    ]}
                  >
                    <Input placeholder="请输入手机号" />
                  </Form.Item>
                </Col>
              </Row>
              
              <Form.Item>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={profileLoading}
                  icon={<SaveOutlined />}
                >
                  保存基本信息
                </Button>
              </Form.Item>
            </Form>
          </Card>
          
          {/* 密码修改 */}
          <Card title="密码修改">
            <Form
              form={passwordForm}
              layout="vertical"
              onFinish={handlePasswordSubmit}
            >
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="当前密码"
                    name="currentPassword"
                    rules={[
                      { required: true, message: '请输入当前密码' }
                    ]}
                  >
                    <Input.Password placeholder="请输入当前密码" />
                  </Form.Item>
                </Col>
              </Row>
              
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="新密码"
                    name="newPassword"
                    rules={[
                      { required: true, message: '请输入新密码' },
                      { min: 6, message: '密码长度至少6个字符' }
                    ]}
                  >
                    <Input.Password placeholder="请输入新密码" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="确认新密码"
                    name="confirmPassword"
                    dependencies={['newPassword']}
                    rules={[
                      { required: true, message: '请确认新密码' },
                      { validator: validateConfirmPassword }
                    ]}
                  >
                    <Input.Password placeholder="请再次输入新密码" />
                  </Form.Item>
                </Col>
              </Row>
              
              <Form.Item>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={passwordLoading}
                  icon={<LockOutlined />}
                >
                  修改密码
                </Button>
              </Form.Item>
            </Form>
            
            <div className="mt-4 p-3 bg-blue-50 rounded">
              <Text type="secondary" className="text-sm">
                <strong>密码安全提示：</strong>
                <br />• 密码长度至少6个字符
                <br />• 建议包含字母、数字和特殊字符
                <br />• 定期更换密码以保证账户安全
              </Text>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default PersonalSettings;
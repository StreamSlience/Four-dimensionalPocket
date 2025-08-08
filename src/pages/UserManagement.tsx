import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Space,
  message,
  Popconfirm,
  Tag,
  Typography,
  Select,
  Avatar,
  Tooltip
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
  LockOutlined,
  UnlockOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser as deleteUserApi,
  toggleUserStatus as toggleUserStatusApi,
  resetPassword as resetPasswordApi,
  User,
  CreateUserRequest,
  UpdateUserRequest
} from '../api/users';

const { Title, Text } = Typography;
const { Option } = Select;

// User interface is now imported from API

interface UserForm {
  username: string;
  password: string;
  role: 'admin' | 'user';
  status: 'active' | 'disabled';
}

const UserManagement: React.FC = () => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { user: currentUser } = useAuthStore();

  // 模拟用户数据
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const usersData = await getAllUsers();
      setUsers(usersData);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '加载用户列表失败';
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingUser(null);
    form.resetFields();
    form.setFieldsValue({ role: 'user', status: 'active' });
    setIsModalVisible(true);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue({
      username: user.username,
      role: user.role,
      status: user.status
    });
    setIsModalVisible(true);
  };

  const handleDelete = async (userId: number) => {
    try {
      await deleteUserApi(userId);
      message.success('用户删除成功');
      await loadUsers(); // 重新加载用户列表
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '删除用户失败';
      message.error(errorMessage);
    }
  };

  const handleToggleStatus = async (userId: number, newStatus: 'active' | 'disabled') => {
    try {
      await toggleUserStatusApi(userId);
      message.success(`用户已${newStatus === 'active' ? '启用' : '禁用'}`);
      await loadUsers(); // 重新加载用户列表
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '操作失败';
      message.error(errorMessage);
    }
  };

  const handleResetPassword = async (userId: number) => {
    try {
      const newPassword = '123456'; // 默认密码
      await resetPasswordApi(userId, newPassword);
      message.success(`密码已重置为: ${newPassword}`);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '密码重置失败';
      message.error(errorMessage);
    }
  };

  const handleSubmit = async (values: UserForm) => {
    try {
      if (editingUser) {
          const updateData: UpdateUserRequest = {
            username: values.username,
            role: values.role,
            status: values.status
          };
          await updateUser(editingUser.id, updateData);
        message.success('用户更新成功');
      } else {
        const createData: CreateUserRequest = {
          username: values.username,
          password: values.password,
          role: values.role,
          status: values.status
        };
        await createUser(createData);
        message.success('用户创建成功');
      }
      setIsModalVisible(false);
      form.resetFields();
      await loadUsers(); // 重新加载用户列表
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '操作失败，请重试';
      message.error(errorMessage);
    }
  };

  const getRoleTag = (role: string) => {
    return role === 'admin' 
      ? <Tag color="red">管理员</Tag>
      : <Tag color="blue">普通用户</Tag>;
  };

  const getStatusTag = (status: string) => {
    return status === 'active'
      ? <Tag color="green">正常</Tag>
      : <Tag color="red">禁用</Tag>;
  };

  const columns: ColumnsType<User> = [
    {
      title: '用户',
      key: 'user',
      width: 200,
      render: (_, record) => (
        <Space>
          <Avatar icon={<UserOutlined />} />
          <div>
            <div>{record.username}</div>
            <div className="text-xs text-gray-500">
              ID: {record.id}
            </div>
          </div>
        </Space>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 100,
      render: (role: string) => getRoleTag(role),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => getStatusTag(status),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (date: Date) => dayjs(date).format('YYYY-MM-DD'),
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(),
    },
    {
      title: '最后登录',
      dataIndex: 'lastLoginAt',
      key: 'lastLoginAt',
      width: 150,
      render: (date?: Date) => (
        date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '从未登录'
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      render: (_, record) => {
        const isCurrentUser = currentUser?.username === record.username;
        const canDelete = !isCurrentUser && record.role !== 'admin';
        
        return (
          <Space size="small">
            <Tooltip title={record.status === 'active' ? '禁用用户' : '启用用户'}>
              <Button
                type="link"
                size="small"
                icon={record.status === 'active' ? <LockOutlined /> : <UnlockOutlined />}
                onClick={() => handleToggleStatus(
                  record.id, 
                  record.status === 'active' ? 'disabled' : 'active'
                )}
                disabled={isCurrentUser}
              />
            </Tooltip>
            
            <Tooltip title="重置密码">
              <Button
                type="link"
                size="small"
                onClick={() => handleResetPassword(record.id)}
              >
                重置密码
              </Button>
            </Tooltip>
            
            <Tooltip title="编辑">
              <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
            </Tooltip>
            
            {canDelete && (
              <Popconfirm
                title="确定要删除这个用户吗？"
                onConfirm={() => handleDelete(record.id)}
                okText="确定"
                cancelText="取消"
              >
                <Tooltip title="删除">
                  <Button
                    type="link"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                  />
                </Tooltip>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  // 检查当前用户是否为管理员
  if (currentUser?.role !== 'admin') {
    return (
      <div className="p-6">
        <Card>
          <div className="text-center py-8">
            <Text type="secondary">您没有权限访问此页面</Text>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ padding: '24px' }}>
      {/* 页面标题区域 */}
      <div style={{
        marginBottom: 32,
        textAlign: 'center',
        padding: '24px 0'
      }}>
        <Title 
          level={2} 
          style={{ 
            margin: 0,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            fontSize: '32px',
            fontWeight: 700,
            letterSpacing: '-1px'
          }}
        >
          用户管理
        </Title>
        <div style={{
          fontSize: '16px',
          color: '#6b7280',
          marginTop: 8,
          fontWeight: 500
        }}>
          管理系统用户账户，控制权限和状态
        </div>
      </div>

      <Card 
        className="slide-up"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '16px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
        }}
      >
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: 24,
          padding: '16px 0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <UserOutlined style={{ 
              fontSize: '24px', 
              color: '#667eea',
              padding: '8px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              borderRadius: '8px'
            }} />
            <div>
              <Title level={4} style={{ margin: 0, color: '#374151', fontWeight: 600 }}>用户列表</Title>
              <Text type="secondary" style={{ fontSize: '14px' }}>共 {users.length} 个用户</Text>
            </div>
          </div>
          <Space size="middle">
            <Button
              icon={<ReloadOutlined />}
              onClick={loadUsers}
              loading={loading}
              size="large"
              style={{
                borderRadius: '8px',
                fontWeight: 600,
                borderColor: '#667eea',
                color: '#667eea'
              }}
            >
              刷新
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
              size="large"
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
            >
              添加用户
            </Button>
          </Space>
        </div>
        
        <Table
          columns={columns}
          dataSource={users}
          rowKey="id"
          loading={loading}
          className="custom-table"
          style={{
            background: 'rgba(255, 255, 255, 0.8)',
            borderRadius: '12px',
            overflow: 'hidden'
          }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => (
              <span style={{ 
                color: '#6b7280', 
                fontWeight: 500,
                fontSize: '14px'
              }}>
                共 {total} 个用户
              </span>
            ),
            style: {
              padding: '16px 24px',
              background: 'rgba(255, 255, 255, 0.5)',
              borderTop: '1px solid rgba(102, 126, 234, 0.1)'
            }
          }}
        />
      </Card>

      <Modal
        title={
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '12px',
            padding: '8px 0'
          }}>
            <UserOutlined style={{ 
              fontSize: '20px', 
              color: '#667eea',
              padding: '8px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              borderRadius: '6px'
            }} />
            <span style={{ 
              fontSize: '18px', 
              fontWeight: 600, 
              color: '#374151' 
            }}>
              {editingUser ? '编辑用户' : '添加用户'}
            </span>
          </div>
        }
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={520}
        style={{
          top: '10vh'
        }}
        styles={{
          content: {
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.9) 100%)',
            backdropFilter: 'blur(10px)',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.3)'
          },
          header: {
            background: 'transparent',
            borderBottom: '1px solid rgba(102, 126, 234, 0.1)',
            paddingBottom: '16px'
          }
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          style={{ padding: '24px 0' }}
        >
          <Form.Item
            label={
              <span style={{ fontWeight: 600, color: '#374151', fontSize: '14px' }}>用户名</span>
            }
            name="username"
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 3, max: 20, message: '用户名长度为3-20个字符' },
              { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含字母、数字和下划线' }
            ]}
          >
            <Input 
              placeholder="请输入用户名" 
              size="large"
              style={{
                borderRadius: '8px',
                border: '1px solid rgba(102, 126, 234, 0.2)',
                background: 'rgba(255, 255, 255, 0.8)'
              }}
            />
          </Form.Item>

          {!editingUser && (
            <Form.Item
              label={
                <span style={{ fontWeight: 600, color: '#374151', fontSize: '14px' }}>密码</span>
              }
              name="password"
              rules={[
                { required: true, message: '请输入密码' },
                { min: 6, message: '密码长度至少6个字符' }
              ]}
            >
              <Input.Password 
                placeholder="请输入密码" 
                size="large"
                style={{
                  borderRadius: '8px',
                  border: '1px solid rgba(102, 126, 234, 0.2)',
                  background: 'rgba(255, 255, 255, 0.8)'
                }}
              />
            </Form.Item>
          )}

          <Form.Item
            label={
              <span style={{ fontWeight: 600, color: '#374151', fontSize: '14px' }}>角色</span>
            }
            name="role"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select 
              placeholder="选择用户角色"
              size="large"
              style={{
                borderRadius: '8px'
              }}
            >
              <Option value="user">普通用户</Option>
              <Option value="admin">管理员</Option>
            </Select>
          </Form.Item>

          <Form.Item
            label={
              <span style={{ fontWeight: 600, color: '#374151', fontSize: '14px' }}>状态</span>
            }
            name="status"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select 
              placeholder="选择用户状态"
              size="large"
              style={{
                borderRadius: '8px'
              }}
            >
              <Option value="active">正常</Option>
              <Option value="disabled">禁用</Option>
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: '32px' }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: '12px',
              paddingTop: '16px',
              borderTop: '1px solid rgba(102, 126, 234, 0.1)'
            }}>
              <Button 
                onClick={() => {
                  setIsModalVisible(false);
                  form.resetFields();
                }}
                size="large"
                style={{
                  borderRadius: '8px',
                  fontWeight: 600,
                  borderColor: '#d1d5db',
                  color: '#6b7280',
                  minWidth: '80px'
                }}
              >
                取消
              </Button>
              <Button 
                type="primary" 
                htmlType="submit"
                size="large"
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                  minWidth: '80px'
                }}
              >
                {editingUser ? '更新' : '添加'}
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserManagement;
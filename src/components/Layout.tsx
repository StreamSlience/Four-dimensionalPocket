import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import {
  Layout as AntLayout,
  Menu,
  Button,
  Avatar,
  Dropdown,
  Space,
  Typography,
  Badge
} from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  HomeOutlined,
  SettingOutlined,
  FileTextOutlined,
  HistoryOutlined,
  TeamOutlined,
  UserOutlined,
  LogoutOutlined,
  ThunderboltOutlined,
  ToolOutlined,
  CodeOutlined,
  AppstoreOutlined
} from '@ant-design/icons';

const { Header, Sider, Content } = AntLayout;
const { Title } = Typography;

const Layout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  const menuItems = [
    {
      key: 'kafka-tools',
      icon: <ThunderboltOutlined />,
      label: 'Kafka工具',
      type: 'group' as const,
      children: [
        {
          key: '/',
          icon: <HomeOutlined />,
          label: '消息发送',
        },
        {
          key: '/config',
          icon: <SettingOutlined />,
          label: '配置管理',
        },
        {
          key: '/template',
          icon: <FileTextOutlined />,
          label: '模板管理',
        },
        {
          key: '/history',
          icon: <HistoryOutlined />,
          label: '消息历史',
        },
      ]
    },
    {
      key: 'dev-tools',
      icon: <ToolOutlined />,
      label: '开发工具',
      type: 'group' as const,
      children: [
        {
          key: '/regex',
          icon: <CodeOutlined />,
          label: '正则测试',
        },
      ]
    },
    {
      key: 'system',
      icon: <AppstoreOutlined />,
      label: '系统管理',
      type: 'group' as const,
      children: [
        ...(user?.role === 'admin' ? [{
          key: '/users',
          icon: <TeamOutlined />,
          label: '用户管理',
        }] : []),
        {
          key: '/settings',
          icon: <UserOutlined />,
          label: '个人设置',
        },
      ]
    },
  ];

  const userMenuItems = [
    {
      key: 'settings',
      icon: <UserOutlined />,
      label: '个人设置',
      onClick: () => navigate('/settings')
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        logout();
        navigate('/login');
      }
    },
  ];

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  return (
    <AntLayout style={{ minHeight: '100vh', background: 'transparent' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        style={{
          background: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          boxShadow: '4px 0 20px rgba(0, 0, 0, 0.1)',
          borderRight: '1px solid rgba(255, 255, 255, 0.1)'
        }}
      >
        <div style={{ 
          height: 64, 
          margin: '16px 12px', 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%)',
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: collapsed ? '18px' : '16px',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          transition: 'all 0.3s ease',
          cursor: 'pointer'
        }}>
          {collapsed ? (
            <AppstoreOutlined style={{ fontSize: '20px', color: '#667eea' }} />
          ) : (
            <Space>
              <AppstoreOutlined style={{ fontSize: '20px', color: '#667eea' }} />
              <span className="gradient-text" style={{ color: 'white' }}>工具集合</span>
            </Space>
          )}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          style={{
            background: 'transparent',
            border: 'none'
          }}
          className="custom-menu"
        />
      </Sider>
      <AntLayout>
        <Header style={{ 
          padding: '0 24px', 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.9) 100%)',
          backdropFilter: 'blur(20px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
          height: 72
        }}>
          <Space size={16}>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{
                fontSize: '18px',
                width: 48,
                height: 48,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
              }}
            />
            <div>
              <Title level={3} style={{ 
                margin: 0, 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                fontWeight: 700,
                letterSpacing: '-0.5px'
              }}>
开发者工具集合
              </Title>
              <div style={{ 
                fontSize: '12px', 
                color: '#6b7280',
                marginTop: '-4px',
                fontWeight: 500
              }}>
多功能 · 高效 · 便捷
              </div>
            </div>
          </Space>
          <Dropdown 
            menu={{ items: userMenuItems }} 
            placement="bottomRight"
            trigger={['click']}
          >
            <div style={{ 
              cursor: 'pointer',
              padding: '8px 16px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0.6) 100%)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              transition: 'all 0.3s ease',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.05)';
            }}>
              <Space size={12}>
                <Avatar 
                  icon={<UserOutlined />} 
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: '2px solid white',
                    boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
                  }}
                  size={36}
                />
                <div>
                  <div style={{ 
                    fontWeight: 600, 
                    color: '#374151',
                    fontSize: '14px'
                  }}>
                    {user?.username || '当前用户'}
                  </div>
                  {user?.role === 'admin' && (
                    <Badge 
                      count="管理员" 
                      style={{ 
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        fontSize: '10px',
                        height: '18px',
                        lineHeight: '18px',
                        borderRadius: '9px',
                        marginTop: '2px'
                      }} 
                    />
                  )}
                </div>
              </Space>
            </div>
          </Dropdown>
        </Header>
        <Content
          style={{
            margin: '20px',
            padding: 0,
            minHeight: 'calc(100vh - 112px)',
            background: 'transparent',
            borderRadius: 16,
            overflow: 'hidden'
          }}
        >
          <div 
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.8) 100%)',
              backdropFilter: 'blur(20px)',
              borderRadius: 16,
              padding: 32,
              minHeight: '100%',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
              position: 'relative',
              overflow: 'auto'
            }}
            className="fade-in"
          >
            <Outlet />
          </div>
        </Content>
      </AntLayout>
    </AntLayout>
  );
};

export default Layout;
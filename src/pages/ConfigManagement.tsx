import React, { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import { kafkaApi } from '@/lib/api';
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
  Alert
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ApiOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

interface ConfigForm {
  name: string;
  brokers: string;
  topic: string;
  defaultTopic?: string;
  description?: string;
}

const ConfigManagement: React.FC = () => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingConfig, setEditingConfig] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [testingConnection, setTestingConnection] = useState<string | null>(null);
  const [connectionTested, setConnectionTested] = useState(false);
  const [availableTopics, setAvailableTopics] = useState<string[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  
  const { 
    kafkaConfigs, 
    addKafkaConfig, 
    updateKafkaConfig, 
    deleteKafkaConfig,
    currentConfig,
    setCurrentConfig
  } = useAppStore();

  const handleAdd = () => {
    setEditingConfig(null);
    form.resetFields();
    setConnectionTested(false);
    setAvailableTopics([]);
    setIsModalVisible(true);
  };

  const handleEdit = (configId: string) => {
    const config = kafkaConfigs.find(c => c.id === configId);
    if (config) {
      setEditingConfig(configId);
      form.setFieldsValue({
        name: config.name,
        brokers: config.brokers,
        topic: config.topic,
        defaultTopic: config.defaultTopic,
        description: config.description
      });
      setConnectionTested(true);
      setAvailableTopics([]);
      setIsModalVisible(true);
    }
  };

  const handleDelete = (configId: string) => {
    deleteKafkaConfig(configId);
    if (currentConfig === configId) {
      setCurrentConfig(kafkaConfigs.length > 1 ? kafkaConfigs.find(c => c.id !== configId)?.id || null : null);
    }
    message.success('配置删除成功');
  };

  const handleSubmit = async (values: ConfigForm) => {
    try {
      if (editingConfig) {
        updateKafkaConfig(editingConfig, values);
        message.success('配置更新成功');
      } else {
        addKafkaConfig(values);
        message.success('配置添加成功');
      }
      setIsModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error('操作失败，请重试');
    }
  };

  const handleTestConnection = async (configId: string) => {
    setTestingConnection(configId);
    try {
      const config = kafkaConfigs.find(c => c.id === configId);
      if (!config) {
        throw new Error('配置不存在');
      }
      
      const response = await kafkaApi.testConnection(config.brokers);
      if (response.success) {
        message.success('连接测试成功');
      } else {
        message.error(response.message || '连接测试失败');
      }
    } catch (error: any) {
      console.error('连接测试失败:', error);
      
      // 根据错误类型显示不同的提示信息
      let errorMessage = '连接测试失败';
      let messageType: 'error' | 'warning' = 'error';
      
      if (error.errorType === 'KAFKA_CONNECTION_ERROR') {
        errorMessage = error.message;
        messageType = 'warning';
      } else if (error.errorType === 'NETWORK_ERROR') {
        errorMessage = error.message;
        messageType = 'error';
      } else if (error.errorType === 'KAFKA_UNAVAILABLE') {
        errorMessage = 'Kafka服务暂时不可用，当前为开发模式';
        messageType = 'warning';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      if (messageType === 'warning') {
        message.warning(errorMessage);
      } else {
        message.error(errorMessage);
      }
    } finally {
      setTestingConnection(null);
    }
  };

  // 在Modal中测试连接并获取topics
  const handleTestConnectionInModal = async () => {
    const brokers = form.getFieldValue('brokers');
    if (!brokers) {
      message.error('请先输入Broker地址');
      return;
    }

    setTestingConnection('modal');
    setLoadingTopics(true);
    try {
      const response = await kafkaApi.testConnection(brokers);
      
      if (response.success) {
        // 连接成功，获取Topic列表
        const topics = response.topics || [];
        setAvailableTopics(topics);
        setConnectionTested(true);
        message.success(`连接测试成功，已获取${topics.length}个Topic`);
      } else {
        throw new Error(response.message || '连接失败');
      }
    } catch (error: any) {
      console.error('连接测试失败:', error);
      
      // 根据错误类型显示不同的提示信息
      let errorMessage = '连接测试失败';
      let messageType: 'error' | 'warning' = 'error';
      
      if (error.errorType === 'KAFKA_CONNECTION_ERROR') {
        errorMessage = error.message;
        messageType = 'warning';
      } else if (error.errorType === 'NETWORK_ERROR') {
        errorMessage = error.message;
        messageType = 'error';
      } else if (error.errorType === 'KAFKA_UNAVAILABLE') {
        errorMessage = 'Kafka服务暂时不可用，当前为开发模式，可以继续使用模拟数据进行测试';
        messageType = 'warning';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      if (messageType === 'warning') {
        message.warning(errorMessage);
      } else {
        message.error(errorMessage);
      }
      
      setConnectionTested(false);
      setAvailableTopics([]);
    } finally {
      setTestingConnection(null);
      setLoadingTopics(false);
    }
  };

  const handleRefreshTopics = async () => {
    if (!connectionTested) {
      message.warning('请先测试连接');
      return;
    }
    await handleTestConnectionInModal();
  };

  const handleSetDefault = (configId: string) => {
    setCurrentConfig(configId);
    message.success('默认配置设置成功');
  };

  const columns: ColumnsType<any> = [
    {
      title: '配置名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: any) => (
        <Space>
          <span>{text}</span>
          {currentConfig === record.id && (
            <Tag color="green" icon={<CheckCircleOutlined />}>默认</Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Broker地址',
      dataIndex: 'brokers',
      key: 'brokers',
    },
    {
      title: '默认Topic',
      dataIndex: 'defaultTopic',
      key: 'defaultTopic',
      render: (text: string) => text || '-',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button
            type="link"
            size="small"
            loading={testingConnection === record.id}
            onClick={() => handleTestConnection(record.id)}
          >
            测试连接
          </Button>
          {currentConfig !== record.id && (
            <Button
              type="link"
              size="small"
              onClick={() => handleSetDefault(record.id)}
            >
              设为默认
            </Button>
          )}
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record.id)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个配置吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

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
          Kafka配置管理
        </Title>
        <div style={{
          fontSize: '16px',
          color: '#6b7280',
          marginTop: 8,
          fontWeight: 500
        }}>
          管理Kafka集群连接配置，支持多环境切换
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
            <ApiOutlined style={{ 
              fontSize: '24px', 
              color: '#667eea',
              padding: '8px',
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              borderRadius: '8px'
            }} />
            <div>
              <Title level={4} style={{ margin: 0, color: '#374151', fontWeight: 600 }}>配置列表</Title>
              <Typography.Text type="secondary" style={{ fontSize: '14px' }}>共 {kafkaConfigs.length} 个配置</Typography.Text>
            </div>
          </div>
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
            添加配置
          </Button>
        </div>
        
        <Table
          columns={columns}
          dataSource={kafkaConfigs}
          rowKey="id"
          className="custom-table"
          style={{
            background: 'rgba(255, 255, 255, 0.6)',
            borderRadius: '12px',
            overflow: 'hidden'
          }}
          pagination={{
            showTotal: (total, range) => (
              <span style={{ 
                color: '#6b7280', 
                fontWeight: 500,
                background: 'rgba(255, 255, 255, 0.8)',
                padding: '4px 12px',
                borderRadius: '6px',
                borderTop: '1px solid rgba(0, 0, 0, 0.06)'
              }}>
                显示 {range[0]}-{range[1]} 条，共 {total} 条记录
              </span>
            ),
            showSizeChanger: true,
            showQuickJumper: true,
            style: {
              background: 'rgba(255, 255, 255, 0.8)',
              borderTop: '1px solid rgba(0, 0, 0, 0.06)',
              padding: '16px 24px'
            }
          }}
        />
      </Card>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ApiOutlined style={{ color: '#667eea', fontSize: '18px' }} />
            <span style={{ color: '#374151', fontWeight: 600 }}>
              {editingConfig ? '编辑配置' : '添加配置'}
            </span>
          </div>
        }
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
          setConnectionTested(false);
          setAvailableTopics([]);
        }}
        footer={null}
        width={700}
        centered
        styles={{
          content: {
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.85) 100%)',
            backdropFilter: 'blur(10px)',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.3)'
          },
          header: {
            background: 'transparent',
            borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
            paddingBottom: '16px'
          }
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label={<span style={{ fontWeight: 600, color: '#374151' }}>配置名称</span>}
            name="name"
            rules={[
              { required: true, message: '请输入配置名称' },
              { min: 2, max: 50, message: '配置名称长度为2-50个字符' }
            ]}
          >
            <Input 
              placeholder="例如：开发环境" 
              size="large"
              style={{
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'rgba(255, 255, 255, 0.8)'
              }}
            />
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 600, color: '#374151' }}>Broker地址</span>}
            rules={[
              { required: true, message: '请输入Broker地址' },
              { pattern: /^[\w\.-]+:\d+(,[\w\.-]+:\d+)*$/, message: '请输入正确的Broker地址格式' }
            ]}
          >
            <Space.Compact style={{ width: '100%' }}>
              <Form.Item name="brokers" noStyle>
                <Input 
                  style={{ 
                    width: 'calc(100% - 100px)',
                    borderRadius: '8px 0 0 8px',
                    border: '1px solid #d1d5db',
                    background: 'rgba(255, 255, 255, 0.8)',
                    fontFamily: 'Monaco, Consolas, monospace',
                    fontSize: '14px'
                  }}
                  placeholder="例如：localhost:9092 或 broker1:9092,broker2:9092" 
                  onChange={() => {
                    setConnectionTested(false);
                    setAvailableTopics([]);
                  }}
                />
              </Form.Item>
              <Button 
                style={{ 
                  width: '100px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  border: 'none',
                  borderRadius: '0 8px 8px 0',
                  fontWeight: 600,
                  color: 'white'
                }}
                icon={<ApiOutlined />}
                loading={testingConnection === 'modal'}
                onClick={handleTestConnectionInModal}
              >测试连接</Button>
            </Space.Compact>
          </Form.Item>

          {connectionTested && (
            <Alert
              message="连接测试成功"
              description="已成功连接到Kafka集群，可以选择Topic"
              type="success"
              showIcon
              style={{ marginBottom: 16 }}
            />
          )}

          <Form.Item
            label={
              <Space>
                <span style={{ fontWeight: 600, color: '#374151' }}>主题名称</span>
                {connectionTested && (
                  <Button
                    type="link"
                    size="small"
                    icon={<ReloadOutlined />}
                    loading={loadingTopics}
                    onClick={handleRefreshTopics}
                    style={{ 
                      padding: 0,
                      color: '#667eea',
                      fontWeight: 500
                    }}
                  >
                    刷新
                  </Button>
                )}
              </Space>
            }
            name="topic"
            rules={[
              { required: true, message: '请选择或输入主题名称' }
            ]}
          >
            {connectionTested && availableTopics.length > 0 ? (
              <Select
                placeholder="请选择Topic"
                showSearch
                allowClear
                loading={loadingTopics}
                size="large"
                style={{
                  borderRadius: '8px'
                }}
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
                options={availableTopics.map(topic => ({
                  value: topic,
                  label: topic
                }))}
              />
            ) : (
              <Input 
                placeholder={connectionTested ? "未获取到Topic，请手动输入" : "请先测试连接或手动输入"}
                disabled={!connectionTested && !editingConfig}
                size="large"
                style={{
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: !connectionTested && !editingConfig ? 'rgba(243, 244, 246, 0.8)' : 'rgba(255, 255, 255, 0.8)'
                }}
              />
            )}
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 600, color: '#374151' }}>默认Topic</span>}
            name="defaultTopic"
          >
            {connectionTested && availableTopics.length > 0 ? (
              <Select
                placeholder="请选择默认Topic（可选）"
                showSearch
                allowClear
                loading={loadingTopics}
                size="large"
                style={{
                  borderRadius: '8px'
                }}
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
                options={availableTopics.map(topic => ({
                  value: topic,
                  label: topic
                }))}
              />
            ) : (
              <Input 
                placeholder="例如：user-events（可选）"
                size="large"
                style={{
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: 'rgba(255, 255, 255, 0.8)'
                }}
              />
            )}
          </Form.Item>

          <Form.Item
            label={<span style={{ fontWeight: 600, color: '#374151' }}>描述</span>}
            name="description"
          >
            <Input.TextArea 
              placeholder="配置描述信息" 
              rows={3}
              maxLength={200}
              style={{
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'rgba(255, 255, 255, 0.8)',
                resize: 'none'
              }}
            />
          </Form.Item>

          <Form.Item className="mb-0">
            <div style={{ 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: '12px',
              paddingTop: '24px',
              borderTop: '1px solid rgba(0, 0, 0, 0.06)'
            }}>
              <Button 
                onClick={() => {
                  setIsModalVisible(false);
                  form.resetFields();
                  setConnectionTested(false);
                  setAvailableTopics([]);
                }}
                size="large"
                style={{
                  borderRadius: '8px',
                  fontWeight: 500,
                  border: '1px solid #d1d5db',
                  background: 'rgba(255, 255, 255, 0.8)'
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
                {editingConfig ? '更新' : '添加'}
              </Button>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ConfigManagement;
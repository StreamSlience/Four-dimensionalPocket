import React, { useState, useEffect } from 'react';
import { useAppStore } from '@/store/appStore';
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
  Tooltip
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  EyeOutlined,
  InfoCircleOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface TemplateForm {
  name: string;
  content: string;
  description?: string;
  variables?: string;
}

const TemplateManagement: React.FC = () => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<any>(null);
  const [form] = Form.useForm();
  const { 
    messageTemplates, 
    addMessageTemplate, 
    updateMessageTemplate, 
    deleteMessageTemplate,
    currentTemplate,
    setCurrentTemplate
  } = useAppStore();

  const handleAdd = () => {
    setEditingTemplate(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleEdit = (templateId: string) => {
    const template = messageTemplates.find(t => t.id === templateId);
    if (template) {
      setEditingTemplate(templateId);
      form.setFieldsValue({
        name: template.name,
        content: template.content,
        description: template.description,
        variables: template.variables?.join(', ')
      });
      setIsModalVisible(true);
    }
  };

  // 监听模板数据变化，更新编辑表单
  useEffect(() => {
    if (editingTemplate && isModalVisible) {
      const template = messageTemplates.find(t => t.id === editingTemplate);
      if (template) {
        form.setFieldsValue({
          name: template.name,
          content: template.content,
          description: template.description,
          variables: template.variables?.join(', ')
        });
      }
    }
  }, [messageTemplates, editingTemplate, isModalVisible, form]);

  const handleDelete = (templateId: string) => {
    deleteMessageTemplate(templateId);
    if (currentTemplate === templateId) {
      setCurrentTemplate(null);
    }
    message.success('模板删除成功');
  };

  const handleCopy = (templateId: string) => {
    const template = messageTemplates.find(t => t.id === templateId);
    if (template) {
      const newTemplate = {
        ...template,
        name: `${template.name} - 副本`,
        id: undefined
      };
      form.setFieldsValue({
        name: newTemplate.name,
        content: newTemplate.content,
        description: newTemplate.description,
        variables: newTemplate.variables?.join(', ')
      });
      setEditingTemplate(null);
      setIsModalVisible(true);
    }
  };

  const handlePreview = (templateId: string) => {
    const template = messageTemplates.find(t => t.id === templateId);
    if (template) {
      setPreviewTemplate(template);
      setIsPreviewVisible(true);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const variables = values.variables 
        ? values.variables.split(',').map((v: string) => v.trim()).filter((v: string) => v)
        : [];
      
      const templateData = {
        name: values.name,
        content: values.content,
        description: values.description,
        variables
      };

      if (editingTemplate) {
        updateMessageTemplate(editingTemplate, templateData);
        message.success('模板更新成功');
      } else {
        addMessageTemplate(templateData);
        message.success('模板添加成功');
      }
      
      setIsModalVisible(false);
      form.resetFields();
      setEditingTemplate(null);
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  };

  const extractVariables = (content: string): string[] => {
    const matches = content.match(/\$\{([^}]+)\}/g);
    return matches ? matches.map(match => match.slice(2, -1)) : [];
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const content = e.target.value;
    const variables = extractVariables(content);
    form.setFieldsValue({ variables: variables.join(', ') });
  };

  const columns: ColumnsType<any> = [
    {
      title: '模板名称',
      dataIndex: 'name',
      key: 'name',
      width: 250,
    },
    {
      title: '变量',
      dataIndex: 'variables',
      key: 'variables',
      width: 250,
      render: (variables: string[]) => (
        <div>
          {variables && variables.length > 0 ? (
            variables.slice(0, 3).map(variable => (
              <Tag key={variable} color="orange" style={{ marginBottom: 2 }}>
                ${variable}
              </Tag>
            ))
          ) : (
            <Text type="secondary">无变量</Text>
          )}
          {variables && variables.length > 3 && (
            <Tag color="default">+{variables.length - 3}</Tag>
          )}
        </div>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="预览">
            <Button
              type="link"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handlePreview(record.id)}
            />
          </Tooltip>
          <Tooltip title="复制">
            <Button
              type="link"
              size="small"
              icon={<CopyOutlined />}
              onClick={() => handleCopy(record.id)}
            />
          </Tooltip>
          <Tooltip title="编辑">
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record.id)}
            />
          </Tooltip>
          <Popconfirm
            title="确定要删除这个模板吗？"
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
        </Space>
      ),
    },
  ];

  return (
    <div className="fade-in" style={{ padding: '24px', minHeight: '100vh' }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <Title 
          level={1} 
          style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontSize: '48px',
            fontWeight: 700,
            marginBottom: '8px'
          }}
        >
          消息模板管理
        </Title>
        <Text 
          style={{ 
            fontSize: '16px', 
            color: '#6b7280',
            fontWeight: 500
          }}
        >
          创建和管理Kafka消息模板，支持变量替换和分类管理
        </Text>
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
          marginBottom: '24px',
          padding: '16px 0'
        }}>
          <Space>
            <FileTextOutlined style={{ color: '#667eea', fontSize: '20px' }} />
            <span style={{ fontWeight: 600, color: '#374151', fontSize: '18px' }}>模板列表</span>
            <span style={{ 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 600
            }}>
              {messageTemplates.length} 个模板
            </span>
          </Space>
          <Space size="middle">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
              size="large"
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                height: '48px',
                fontSize: '16px',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                minWidth: '140px'
              }}
            >
              添加模板
            </Button>
          </Space>
        </div>
        
        <Table
          columns={columns}
          dataSource={messageTemplates}
          rowKey="id"
          className="custom-table"
          style={{
            background: 'rgba(255, 255, 255, 0.6)',
            borderRadius: '12px',
            overflow: 'hidden'
          }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => (
              <span style={{ 
                fontWeight: 600, 
                color: '#374151',
                background: 'rgba(255, 255, 255, 0.8)',
                padding: '4px 12px',
                borderRadius: '6px',
                borderTop: '1px solid rgba(102, 126, 234, 0.2)'
              }}>
                共 {total} 条记录
              </span>
            )
          }}
        />
      </Card>

      {/* 编辑/添加模板弹窗 */}
      <Modal
        title={
          <Space>
            <FileTextOutlined style={{ color: '#667eea' }} />
            <span style={{ fontWeight: 600, color: '#374151' }}>
              {editingTemplate ? '编辑模板' : '添加模板'}
            </span>
          </Space>
        }
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={800}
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
            borderBottom: '1px solid rgba(102, 126, 234, 0.2)'
          }
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label={
              <span style={{ fontWeight: 600, color: '#374151' }}>模板名称</span>
            }
            name="name"
            rules={[
              { required: true, message: '请输入模板名称' },
              { min: 2, max: 50, message: '模板名称长度为2-50个字符' }
            ]}
          >
            <Input 
              placeholder="例如：用户注册事件" 
              size="large"
              style={{
                borderRadius: '8px',
                border: '1px solid rgba(102, 126, 234, 0.2)',
                background: 'rgba(255, 255, 255, 0.8)'
              }}
            />
          </Form.Item>

          <Form.Item
            label={
              <Space>
                <span style={{ fontWeight: 600, color: '#374151' }}>消息内容</span>
                <Tooltip title="使用 ${变量名} 格式定义变量，例如：${userId}、${timestamp}">
                  <InfoCircleOutlined style={{ color: '#667eea' }} />
                </Tooltip>
              </Space>
            }
            name="content"
            rules={[{ required: true, message: '请输入消息内容' }]}
          >
            <TextArea 
              placeholder={`例如：\n{\n  "eventType": "USER_REGISTER",\n  "userId": "\${userId}",\n  "timestamp": "\${timestamp}",\n  "email": "\${email}"\n}`}
              rows={8}
              onChange={handleContentChange}
              style={{
                fontFamily: 'Monaco, Consolas, monospace',
                borderRadius: '8px',
                border: '1px solid rgba(102, 126, 234, 0.2)',
                background: 'rgba(255, 255, 255, 0.8)',
                fontSize: '14px'
              }}
            />
          </Form.Item>



          <Form.Item
            label={
              <span style={{ fontWeight: 600, color: '#374151' }}>描述</span>
            }
            name="description"
          >
            <TextArea 
              placeholder="模板描述信息" 
              rows={2}
              maxLength={200}
              style={{
                borderRadius: '8px',
                border: '1px solid rgba(102, 126, 234, 0.2)',
                background: 'rgba(255, 255, 255, 0.8)'
              }}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: '24px' }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }} size="middle">
              <Button 
                onClick={() => {
                  setIsModalVisible(false);
                  form.resetFields();
                }}
                size="large"
                style={{
                  borderRadius: '8px',
                  fontWeight: 600,
                  height: '48px',
                  fontSize: '16px',
                  borderColor: '#d1d5db',
                  color: '#6b7280',
                  minWidth: '120px'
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
                  height: '48px',
                  fontSize: '16px',
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                  minWidth: '120px'
                }}
              >
                {editingTemplate ? '更新' : '添加'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 预览模板弹窗 */}
      <Modal
        title={
          <Space>
            <EyeOutlined style={{ color: '#667eea' }} />
            <span style={{ fontWeight: 600, color: '#374151' }}>模板预览</span>
          </Space>
        }
        open={isPreviewVisible}
        onCancel={() => setIsPreviewVisible(false)}
        footer={[
          <Button 
            key="close" 
            onClick={() => setIsPreviewVisible(false)}
            size="large"
            style={{
              borderRadius: '8px',
              fontWeight: 600,
              height: '48px',
              fontSize: '16px',
              borderColor: '#d1d5db',
              color: '#6b7280',
              minWidth: '120px'
            }}
          >
            关闭
          </Button>
        ]}
        width={600}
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
            borderBottom: '1px solid rgba(102, 126, 234, 0.2)'
          }
        }}
      >
        {previewTemplate && (
          <div style={{ padding: '8px' }}>
            <div style={{ marginBottom: '20px' }}>
              <Text strong style={{ color: '#374151', fontSize: '14px' }}>模板名称：</Text>
              <Text style={{ marginLeft: '8px', fontSize: '14px' }}>{previewTemplate.name}</Text>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <Text strong style={{ color: '#374151', fontSize: '14px' }}>分类：</Text>
              <Tag 
                color="blue" 
                style={{ 
                  marginLeft: '8px',
                  borderRadius: '6px',
                  fontWeight: 500
                }}
              >
                {previewTemplate.category}
              </Tag>
            </div>
            {previewTemplate.variables && previewTemplate.variables.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <Text strong style={{ color: '#374151', fontSize: '14px', marginBottom: '8px', display: 'block' }}>变量：</Text>
                <div style={{ marginTop: '8px' }}>
                  {previewTemplate.variables.map((variable: string) => (
                    <Tag 
                      key={variable} 
                      color="orange"
                      style={{ 
                        marginBottom: '4px',
                        borderRadius: '6px',
                        fontWeight: 500,
                        fontFamily: 'Monaco, Consolas, monospace'
                      }}
                    >
                      ${variable}
                    </Tag>
                  ))}
                </div>
              </div>
            )}
            <div style={{ marginBottom: '20px' }}>
              <Text strong style={{ color: '#374151', fontSize: '14px', marginBottom: '8px', display: 'block' }}>消息内容：</Text>
              <div style={{ 
                marginTop: '8px', 
                padding: '16px', 
                background: 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.8) 100%)',
                borderRadius: '8px', 
                border: '1px solid rgba(102, 126, 234, 0.2)'
              }}>
                <pre style={{ 
                  whiteSpace: 'pre-wrap', 
                  fontSize: '13px',
                  fontFamily: 'Monaco, Consolas, monospace',
                  margin: 0,
                  color: '#374151'
                }}>
                  {previewTemplate.content}
                </pre>
              </div>
            </div>
            {previewTemplate.description && (
              <div>
                <Text strong style={{ color: '#374151', fontSize: '14px' }}>描述：</Text>
                <div style={{ marginTop: '8px' }}>
                  <Text 
                    type="secondary" 
                    style={{ 
                      fontSize: '14px',
                      lineHeight: '1.6'
                    }}
                  >
                    {previewTemplate.description}
                  </Text>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TemplateManagement;
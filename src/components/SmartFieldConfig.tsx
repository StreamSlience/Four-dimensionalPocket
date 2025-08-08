import React, { useState } from 'react';
import { Button, Select, Input, InputNumber, Switch, Space, Card, Typography, Popconfirm, Tooltip } from 'antd';
import { PlusOutlined, DeleteOutlined, SettingOutlined } from '@ant-design/icons';
import { SmartFieldConfig, FieldGeneratorType, SmartFieldState } from '@/types/smartFields';
import { getFieldTypeDisplayName } from '@/utils/smartFieldGenerators';

const { Text } = Typography;
const { Option } = Select;

interface SmartFieldConfigProps {
  smartFieldState: SmartFieldState;
  onStateChange: (state: SmartFieldState) => void;
}

const SmartFieldConfigComponent: React.FC<SmartFieldConfigProps> = ({
  smartFieldState,
  onStateChange
}) => {
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());

  // 添加新字段
  const addNewField = () => {
    const newField: SmartFieldConfig = {
      id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: '新字段',
      type: 'random_string',
      placeholder: 'placeholder',
      enabled: true,
      config: {
        randomString: {
          length: 8,
          charset: 'alphanumeric'
        }
      }
    };
    
    onStateChange({
      ...smartFieldState,
      fields: [...smartFieldState.fields, newField]
    });
  };

  // 删除字段
  const deleteField = (fieldId: string) => {
    onStateChange({
      ...smartFieldState,
      fields: smartFieldState.fields.filter(field => field.id !== fieldId)
    });
  };

  // 更新字段
  const updateField = (fieldId: string, updates: Partial<SmartFieldConfig>) => {
    onStateChange({
      ...smartFieldState,
      fields: smartFieldState.fields.map(field => 
        field.id === fieldId ? { ...field, ...updates } : field
      )
    });
  };

  // 切换字段展开状态
  const toggleFieldExpanded = (fieldId: string) => {
    const newExpanded = new Set(expandedFields);
    if (newExpanded.has(fieldId)) {
      newExpanded.delete(fieldId);
    } else {
      newExpanded.add(fieldId);
    }
    setExpandedFields(newExpanded);
  };

  // 获取字段类型选项
  const getFieldTypeOptions = (): FieldGeneratorType[] => [
    'random_number',
    'random_string', 
    'timestamp',
    'uuid',
    'ip_address',
    'username',
    'email',
    'phone',
    'content_variant',
    'sequence',
    'boolean',
    'date_format',
    'custom_list'
  ];

  // 渲染字段配置
  const renderFieldConfig = (field: SmartFieldConfig) => {
    const isExpanded = expandedFields.has(field.id);
    
    return (
      <Card
        key={field.id}
        size="small"
        style={{ marginBottom: 8 }}
        styles={{ body: { padding: '12px' } }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <Switch
              size="small"
              checked={field.enabled}
              onChange={(enabled) => updateField(field.id, { enabled })}
              style={{ marginRight: 8 }}
            />
            <Input
              size="small"
              value={field.name}
              onChange={(e) => updateField(field.id, { name: e.target.value })}
              style={{ width: 120, marginRight: 8 }}
              placeholder="字段名称"
            />
            <Select
              size="small"
              value={field.type}
              onChange={(type: FieldGeneratorType) => {
                // 重置配置为默认值
                const defaultConfigs = {
                  random_number: { randomNumber: { min: 1, max: 1000 } },
                  random_string: { randomString: { length: 8, charset: 'alphanumeric' as const } },
                  timestamp: { timestamp: { format: 'iso' as const } },
                  uuid: { uuid: { version: 'v4' as const } },
                  ip_address: { ipAddress: { type: 'ipv4' as const } },
                  username: { username: { pattern: 'realistic' as const } },
                  email: { email: { domains: ['example.com'], usernamePattern: 'realistic' as const } },
                  phone: { phone: { country: 'cn' as const } },
                  content_variant: { contentVariant: { baseContent: '', variationType: 'suffix' as const } },
                  sequence: { sequence: { start: 1, step: 1 } },
                  boolean: { boolean: { trueValue: 'true', falseValue: 'false', probability: 0.5 } },
                  date_format: { dateFormat: { format: 'YYYY-MM-DD' } },
                  custom_list: { customList: { values: [], random: true } }
                };
                
                updateField(field.id, { 
                  type, 
                  config: defaultConfigs[type] || {} 
                });
              }}
              style={{ width: 120, marginRight: 8 }}
            >
              {getFieldTypeOptions().map(type => (
                <Option key={type} value={type}>
                  {getFieldTypeDisplayName(type)}
                </Option>
              ))}
            </Select>
            <Input
              size="small"
              value={field.placeholder}
              onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
              style={{ width: 120, marginRight: 8 }}
              placeholder="占位符"
            />
          </div>
          <Space>
            <Tooltip title="配置">
              <Button
                type="text"
                size="small"
                icon={<SettingOutlined />}
                onClick={() => toggleFieldExpanded(field.id)}
              />
            </Tooltip>
            <Popconfirm
              title="确定删除此字段？"
              onConfirm={() => deleteField(field.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button
                type="text"
                size="small"
                icon={<DeleteOutlined />}
                danger
              />
            </Popconfirm>
          </Space>
        </div>
        
        {isExpanded && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
            {renderAdvancedConfig(field)}
          </div>
        )}
      </Card>
    );
  };

  // 渲染高级配置
  const renderAdvancedConfig = (field: SmartFieldConfig) => {
    switch (field.type) {
      case 'random_number':
        return (
          <Space>
            <Text>范围:</Text>
            <InputNumber
              size="small"
              value={field.config.randomNumber?.min || 1}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  randomNumber: { ...field.config.randomNumber, min: value || 1 }
                }
              })}
              placeholder="最小值"
              style={{ width: 80 }}
            />
            <Text>-</Text>
            <InputNumber
              size="small"
              value={field.config.randomNumber?.max || 1000}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  randomNumber: { ...field.config.randomNumber, max: value || 1000 }
                }
              })}
              placeholder="最大值"
              style={{ width: 80 }}
            />
            <Text>小数位:</Text>
            <InputNumber
              size="small"
              value={field.config.randomNumber?.decimals || 0}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  randomNumber: { ...field.config.randomNumber, decimals: value || 0 }
                }
              })}
              min={0}
              max={10}
              style={{ width: 60 }}
            />
          </Space>
        );
        
      case 'random_string':
        return (
          <Space>
            <Text>长度:</Text>
            <InputNumber
              size="small"
              value={field.config.randomString?.length || 8}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  randomString: { ...field.config.randomString, length: value || 8 }
                }
              })}
              min={1}
              max={100}
              style={{ width: 60 }}
            />
            <Text>字符集:</Text>
            <Select
              size="small"
              value={field.config.randomString?.charset || 'alphanumeric'}
              onChange={(charset) => updateField(field.id, {
                config: {
                  ...field.config,
                  randomString: { ...field.config.randomString, charset }
                }
              })}
              style={{ width: 100 }}
            >
              <Option value="numeric">数字</Option>
              <Option value="alphabetic">字母</Option>
              <Option value="alphanumeric">字母数字</Option>
              <Option value="custom">自定义</Option>
            </Select>
            {field.config.randomString?.charset === 'custom' && (
              <Input
                size="small"
                value={field.config.randomString?.customChars || ''}
                onChange={(e) => updateField(field.id, {
                  config: {
                    ...field.config,
                    randomString: { ...field.config.randomString, customChars: e.target.value }
                  }
                })}
                placeholder="自定义字符"
                style={{ width: 120 }}
              />
            )}
          </Space>
        );
        
      case 'timestamp':
        return (
          <Space>
            <Text>格式:</Text>
            <Select
              size="small"
              value={field.config.timestamp?.format || 'iso'}
              onChange={(format) => updateField(field.id, {
                config: {
                  ...field.config,
                  timestamp: { ...field.config.timestamp, format }
                }
              })}
              style={{ width: 100 }}
            >
              <Option value="unix">Unix时间戳</Option>
              <Option value="iso">ISO格式</Option>
              <Option value="custom">自定义</Option>
            </Select>
            {field.config.timestamp?.format === 'custom' && (
              <Input
                size="small"
                value={field.config.timestamp?.customFormat || ''}
                onChange={(e) => updateField(field.id, {
                  config: {
                    ...field.config,
                    timestamp: { ...field.config.timestamp, customFormat: e.target.value }
                  }
                })}
                placeholder="格式字符串"
                style={{ width: 150 }}
              />
            )}
            <Text>偏移(秒):</Text>
            <InputNumber
              size="small"
              value={field.config.timestamp?.offset || 0}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  timestamp: { ...field.config.timestamp, offset: value || 0 }
                }
              })}
              style={{ width: 80 }}
            />
          </Space>
        );
        
      case 'sequence':
        return (
          <Space>
            <Text>起始值:</Text>
            <InputNumber
              size="small"
              value={field.config.sequence?.start || 1}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  sequence: { ...field.config.sequence, start: value || 1 }
                }
              })}
              style={{ width: 80 }}
            />
            <Text>步长:</Text>
            <InputNumber
              size="small"
              value={field.config.sequence?.step || 1}
              onChange={(value) => updateField(field.id, {
                config: {
                  ...field.config,
                  sequence: { ...field.config.sequence, step: value || 1 }
                }
              })}
              min={1}
              style={{ width: 60 }}
            />
            <Text>前缀:</Text>
            <Input
              size="small"
              value={field.config.sequence?.prefix || ''}
              onChange={(e) => updateField(field.id, {
                config: {
                  ...field.config,
                  sequence: { ...field.config.sequence, prefix: e.target.value }
                }
              })}
              style={{ width: 80 }}
            />
            <Text>后缀:</Text>
            <Input
              size="small"
              value={field.config.sequence?.suffix || ''}
              onChange={(e) => updateField(field.id, {
                config: {
                  ...field.config,
                  sequence: { ...field.config.sequence, suffix: e.target.value }
                }
              })}
              style={{ width: 80 }}
            />
          </Space>
        );
        
      case 'custom_list':
        return (
          <div>
            <div style={{ marginBottom: 8 }}>
              <Text>值列表 (每行一个):</Text>
            </div>
            <Input.TextArea
              size="small"
              value={field.config.customList?.values?.join('\n') || ''}
              onChange={(e) => updateField(field.id, {
                config: {
                  ...field.config,
                  customList: {
                    ...field.config.customList,
                    values: e.target.value.split('\n').filter(v => v.trim())
                  }
                }
              })}
              rows={3}
              placeholder="值1\n值2\n值3"
            />
            <div style={{ marginTop: 8 }}>
              <Switch
                size="small"
                checked={field.config.customList?.random !== false}
                onChange={(random) => updateField(field.id, {
                  config: {
                    ...field.config,
                    customList: { ...field.config.customList, random }
                  }
                })}
              />
              <Text style={{ marginLeft: 8 }}>随机选择</Text>
            </div>
          </div>
        );
        
      default:
        return <Text type="secondary">此字段类型暂无高级配置</Text>;
    }
  };

  if (!smartFieldState.enabled) {
    return null;
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text strong style={{ fontSize: '14px' }}>字段配置</Text>
        <Button
          type="dashed"
          size="small"
          icon={<PlusOutlined />}
          onClick={addNewField}
        >
          添加字段
        </Button>
      </div>
      
      {smartFieldState.fields.length === 0 ? (
        <div style={{
          padding: '20px',
          textAlign: 'center',
          background: '#fafafa',
          borderRadius: '6px',
          border: '1px dashed #d9d9d9'
        }}>
          <Text type="secondary">暂无字段配置，点击"添加字段"开始配置</Text>
        </div>
      ) : (
        <div>
          {smartFieldState.fields.map(renderFieldConfig)}
        </div>
      )}
      
      {smartFieldState.fields.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            提示：占位符支持 &#123;&#123;placeholder&#125;&#125; 和 $&#123;placeholder&#125; 格式
          </Text>
        </div>
      )}
    </div>
  );
};

export default SmartFieldConfigComponent;
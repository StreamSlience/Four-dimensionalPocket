import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '@/store/appStore';
import { kafkaApi } from '@/lib/api';
import { useProgressManager } from '@/hooks/useProgressManager';
import { MessageHistory } from '@/store/appStore';
import { SmartFieldConfig, SmartFieldState } from '@/types/smartFields';
import { analyzeMessageContent, processMessageWithSmartFields } from '@/utils/smartFieldGenerators';
import SmartFieldConfigComponent from '@/components/SmartFieldConfig';
import {
  Row,
  Col,
  Card,
  Form,
  Input,
  Button,
  Select,
  message,
  Space,
  Typography,
  Badge,
  Spin,
  InputNumber,
  Progress
} from 'antd';
import {
  SendOutlined,
  ClearOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LoadingOutlined,
   SettingOutlined,
   FileTextOutlined,
   MessageOutlined,
   DashboardOutlined,
   ThunderboltOutlined,
   ClockCircleOutlined,
   FormatPainterOutlined,
   SortAscendingOutlined,
   StopOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { generateSnowflakeId } from '@/utils/snowflake';

const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

// Progress组件的稳定配置，避免每次渲染重新创建
const progressStrokeColor = {
  '0%': '#6366f1',
  '25%': '#8b5cf6',
  '50%': '#a855f7',
  '75%': '#c084fc',
  '100%': '#ec4899',
};

const progressStyle = {
  filter: 'drop-shadow(0 2px 8px rgba(99, 102, 241, 0.3))'
};

const formatProgress = (percent?: number) => (
  <span style={{
    color: 'transparent',
    backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    fontWeight: 700,
    fontSize: '14px'
  }}>
    {percent}%
  </span>
);

// 状态徽章渲染函数，避免每次渲染重新创建
const getStatusBadge = (connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error') => {
  switch (connectionStatus) {
    case 'connected':
      return <Badge status="success" text="已连接" />;
    case 'connecting':
      return <Badge status="processing" text="连接中..." />;
    case 'error':
      return <Badge status="error" text="连接失败" />;
    default:
      return <Badge status="default" text="未连接" />;
  }
};

interface KafkaConfig {
  brokers: string;
  topic: string;
  key?: string;
}

interface MessageTemplate {
  id: string;
  name: string;
  content: string;
}

const Home: React.FC = () => {
  const [form] = Form.useForm();
  const [sending, setSending] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [lastSendResult, setLastSendResult] = useState<{ success: boolean; message?: string } | null>(null);
  const [lastSendCount, setLastSendCount] = useState<number>(0);
  const [customTimeInput, setCustomTimeInput] = useState<string>('');
  
  // 智能字段生成状态
  const [smartFieldState, setSmartFieldState] = useState<SmartFieldState>({
    enabled: false,
    fields: [],
    globalCounters: {}
  });
  const [topics, setTopics] = useState<string[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [batchSending, setBatchSending] = useState(false);
  const [stopBatchSending, setStopBatchSending] = useState(false);
  const stopBatchSendingRef = useRef(false);
  
  // 使用解耦的进度管理器
  const {
    current,
    total,
    percentage,
    isActive,
    message: progressMessage,
    increment,
    complete,
    reset,
    init,
    updateMessage
  } = useProgressManager();
  
  // 创建兼容的progressState对象
  const progressState = {
    percent: percentage,
    message: progressMessage,
    isVisible: isActive
  };
  const { 
    kafkaConfigs, 
    messageTemplates, 
    currentConfig, 
    currentTemplate,
    messageHistory,
    setCurrentConfig,
    setCurrentTemplate,
    addMessageHistory,
    addBatchMessageHistory 
  } = useAppStore();

  useEffect(() => {
    // 设置默认配置和模板
    if (kafkaConfigs && kafkaConfigs.length > 0 && !currentConfig) {
      const defaultConfig = kafkaConfigs[0];
      setCurrentConfig(defaultConfig.id);
      // 设置表单的默认值
      form.setFieldsValue({
        config: defaultConfig.id,
        topic: defaultConfig.defaultTopic || defaultConfig.topic
      });
      // 自动获取默认配置的主题列表
      fetchTopics(defaultConfig.brokers);
    }
  }, [kafkaConfigs, currentConfig, setCurrentConfig]); // 移除form依赖，避免不必要的重新渲染

  // 处理消息内容，压缩JSON格式去掉所有换行符和缩进，并动态更新时间戳和事件ID
  const processMessageContent = (messageContent: string, messageIndex: number = 0): string => {
    if (!messageContent) {
      return messageContent;
    }
    
    let processedContent = messageContent;
    
    // 如果启用了智能字段生成，先处理智能字段
    if (smartFieldState.enabled && smartFieldState.fields.length > 0) {
      console.log('🔧 智能字段处理开始:', {
        enabled: smartFieldState.enabled,
        fieldsCount: smartFieldState.fields.length,
        fields: smartFieldState.fields,
        originalMessage: messageContent
      });
      
      const result = processMessageWithSmartFields(messageContent, smartFieldState.fields, messageIndex);
      
      console.log('🔧 智能字段处理结果:', {
        success: result.success,
        originalMessage: messageContent,
        processedMessage: result.processedMessage,
        appliedFields: result.appliedFields
      });
      
      if (result.success) {
        processedContent = result.processedMessage;
      }
    } else {
      console.log('🔧 智能字段未启用或无字段配置:', {
        enabled: smartFieldState.enabled,
        fieldsCount: smartFieldState.fields.length
      });
    }
    
    try {
      // 尝试解析为JSON
      const parsed = JSON.parse(processedContent);
      
      // 动态更新时间戳和事件ID字段
      let timeString: string;
      
      if (customTimeInput.trim()) {
        // 如果有自定义时间输入，使用输入的时间
        timeString = customTimeInput.trim();
      } else {
        // 否则使用当前时间
        const now = new Date();
        timeString = now.getFullYear() + '-' + 
          String(now.getMonth() + 1).padStart(2, '0') + '-' + 
          String(now.getDate()).padStart(2, '0') + ' ' + 
          String(now.getHours()).padStart(2, '0') + ':' + 
          String(now.getMinutes()).padStart(2, '0') + ':' + 
          String(now.getSeconds()).padStart(2, '0');
      }
      
      if (parsed.hasOwnProperty('startTime')) {
        parsed.startTime = timeString;
      }
      
      if (parsed.hasOwnProperty('endTime')) {
        parsed.endTime = timeString;
      }
      
      if (parsed.hasOwnProperty('eventId')) {
        parsed.eventId = generateSnowflakeId();
      }
      
      // 如果解析成功，压缩成一行（去掉所有换行符、缩进和多余空格）
      return JSON.stringify(parsed);
    } catch (error) {
      // 如果不是有效的JSON，直接返回原始内容
      return processedContent;
    }
  };

  // 发送单条消息
  const sendSingleMessage = async (values: any, messageIndex: number = 0): Promise<boolean> => {
    const selectedConfig = kafkaConfigs?.find(c => c.id === values.config);
    
    if (!selectedConfig) {
      throw new Error('请选择Kafka配置');
    }
    
    const processedMessage = processMessageContent(values.message, messageIndex);
    
    // 调用真实的Kafka发送API
    const response = await kafkaApi.sendMessage(
      selectedConfig.brokers,
      values.topic,
      values.key || '',
      processedMessage
    );
    
    if (response.success) {
      // 添加到消息历史
      addMessageHistory({
        topic: values.topic,
        key: values.key,
        content: processedMessage,
        timestamp: new Date(),
        status: 'success',
        configName: selectedConfig.name
      });
      return true;
    } else {
      // 添加失败记录到历史
      addMessageHistory({
        topic: values.topic || '',
        key: values.key || '',
        content: processedMessage || '',
        timestamp: new Date(),
        status: 'failed',
        configName: selectedConfig?.name || '未知配置'
      });
      throw new Error(response.message || '消息发送失败');
    }
  };

  const handleSendMessage = async (values: any) => {
    setSending(true);
    setConnectionStatus('connecting');
    
    try {
      await sendSingleMessage(values, 0);
      
      setConnectionStatus('connected');
      setLastSendResult({ success: true, message: '消息发送成功！' });
      setLastSendCount(1); // 记录单条消息发送
      message.success('消息发送成功！');
    } catch (error: any) {
      console.error('发送消息失败:', error);
      setConnectionStatus('error');
      let errorMessage = '消息发送失败';
      
      // 使用api.ts中统一处理的错误信息
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      setLastSendResult({ success: false, message: errorMessage });
      message.error(errorMessage);
    } finally {
      setSending(false);
    }
  };

  // 批量发送消息（优化性能版本）
  const handleBatchSend = async () => {
    const values = form.getFieldsValue();
    if (!values.config || !values.topic || !values.message) {
      message.error('请填写完整的配置信息和消息内容');
      return;
    }

    const batchCount = values.batchCount || 1;
    const sendInterval = values.sendInterval || 100; // 批次间隔，默认100ms
    const config = kafkaConfigs?.find(c => c.id === values.config);
    
    if (!config) {
      message.error('未找到选中的Kafka配置');
      return;
    }

    setBatchSending(true);
    setStopBatchSending(false);
    stopBatchSendingRef.current = false;
    
    // 初始化进度管理器
    init(batchCount);
    updateMessage(`开始批量发送: 0/${batchCount}条，成功: 0条，失败: 0条`);
    
    let successCount = 0;
    let failCount = 0;
    
    // 优化批次大小计算：提高并发度，减少批次数量
    const batchSize = sendInterval === 0 ? Math.min(1000, batchCount) : Math.min(100, Math.max(50, Math.ceil(batchCount / 5))); // 无延迟时大批次，有延迟时中等批次
    const totalBatches = Math.ceil(batchCount / batchSize);
    
    console.log(`开始批量发送: 总计 ${batchCount} 条消息，分 ${totalBatches} 个批次，每批次 ${batchSize} 条`);
    
    // 立即显示初始状态
    setLastSendResult({ 
      success: true, 
      message: `开始批量发送: 0/${batchCount}条，成功: 0条，失败: 0条` 
    });

    try {
      // 分批次发送消息
      for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
        // 检查是否需要停止发送
        if (stopBatchSendingRef.current) {
          const processedCount = batchIndex * batchSize;
          const stopMessage = `发送已停止，已发送: ${processedCount}条，成功: ${successCount}条，失败: ${failCount}条`;
          updateMessage(stopMessage);
          message.info(`发送已停止！已发送: ${processedCount}条，成功: ${successCount}条，失败: ${failCount}条`);
          setLastSendResult({ 
            success: successCount > 0, 
            message: stopMessage
          });
          break;
        }
        
        // 计算当前批次的消息数量
        const startIndex = batchIndex * batchSize;
        const endIndex = Math.min(startIndex + batchSize, batchCount);
        const currentBatchSize = endIndex - startIndex;
        
        // 并行发送当前批次的所有消息
        const batchPromises = [];
        const batchMessageHistory = []; // 批量收集消息历史
        
        for (let i = startIndex; i < endIndex; i++) {
          // 为每条消息生成独立的时间戳和eventId
          const processedMessage = processMessageContent(values.message, i);
          const messageData = {
            key: values.key || `message-${i + 1}`,
            value: processedMessage
          };
          
          // 创建发送Promise
          const sendPromise = kafkaApi.sendMessage(
            config.brokers,
            values.topic,
            messageData.key,
            messageData.value
          ).then(response => {
            if (response && response.success) {
              // 收集成功的消息历史，不立即更新状态
              batchMessageHistory.push({
                topic: values.topic,
                key: messageData.key,
                content: messageData.value,
                timestamp: new Date(),
                status: 'success',
                configName: config.name
              });
              return { success: true, index: i + 1 };
            } else {
              const errorMessage = response?.message || '消息发送失败，未知错误';
              console.error(`第${i + 1}条消息发送失败:`, errorMessage);
              return { success: false, index: i + 1, error: errorMessage };
            }
          }).catch((error: any) => {
            console.error(`第${i + 1}条消息发送异常:`, error);
            
            // 根据错误类型提供更友好的错误信息
            if (error.errorType === 'REQUEST_ABORTED') {
              console.warn(`第${i + 1}条消息发送请求被取消或超时`);
            } else if (error.errorType === 'TIMEOUT_ERROR') {
              console.warn(`第${i + 1}条消息发送请求超时`);
            }
            return { success: false, index: i + 1, error: error.message || '发送异常' };
          });
          
          batchPromises.push(sendPromise);
        }
        
        // 等待当前批次所有消息发送完成
        const batchResults = await Promise.all(batchPromises);
        
        // 批量添加成功的消息历史（一次性更新状态）
        if (batchMessageHistory.length > 0) {
          addBatchMessageHistory(batchMessageHistory);
        }
        
        // 统计当前批次结果
        const batchSuccessCount = batchResults.filter(r => r.success).length;
        const batchFailCount = batchResults.filter(r => !r.success).length;
        
        successCount += batchSuccessCount;
        failCount += batchFailCount;
        
        // 优化进度更新：减少频繁的状态更新
        const processedCount = endIndex;
        for (let i = 0; i < currentBatchSize; i++) {
          increment();
        }
        
        console.log(`第${batchIndex + 1}批次发送完成，进度: ${Math.round((processedCount / batchCount) * 100)}%，本批次成功: ${batchSuccessCount}条，失败: ${batchFailCount}条`);
        
        // 只在特定条件下更新状态，减少渲染频率
        if (batchIndex % Math.max(1, Math.floor(totalBatches / 10)) === 0 || batchIndex === totalBatches - 1) {
          const statusMessage = `发送中: ${processedCount}/${batchCount}条，成功: ${successCount}条，失败: ${failCount}条`;
          updateMessage(statusMessage);
          setLastSendResult({ 
            success: successCount > 0, 
            message: statusMessage
          });
        }
        
        // 在批次之间添加延迟（除了最后一个批次）
        if (batchIndex < totalBatches - 1 && sendInterval > 0) {
          await new Promise(resolve => setTimeout(resolve, sendInterval));
        }
      }
      
      // 只有在没有被停止的情况下才显示完成消息
      if (!stopBatchSendingRef.current) {
        const completeMessage = `批量发送完成，成功: ${successCount}条，失败: ${failCount}条`;
        updateMessage(completeMessage);
        complete();
        message.success(`批量发送完成！成功: ${successCount}条，失败: ${failCount}条`);
        setLastSendResult({ 
          success: successCount > 0, 
          message: completeMessage
        });
        // 记录本次发送的条数
        setLastSendCount(batchCount);
      }
    } catch (error: any) {
      console.error('批量发送过程中出现错误:', error);
      
      let errorMessage = '批量发送失败';
      if (error.errorType === 'REQUEST_ABORTED') {
        errorMessage = '发送请求超时，但部分消息可能已成功发送';
      } else if (error.errorType === 'TIMEOUT_ERROR') {
        errorMessage = '发送超时，请检查网络连接后重试';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      message.error(errorMessage);
      setLastSendResult({ success: false, message: errorMessage });
    } finally {
      // 只重置发送状态，保持进度条显示
      setBatchSending(false);
      setStopBatchSending(false);
      stopBatchSendingRef.current = false;
    }
   };
  
  // 停止批量发送
  const handleStopBatchSend = () => {
    setStopBatchSending(true);
    stopBatchSendingRef.current = true;
    message.warning('正在停止批量发送...');
  };



  const handleClearForm = () => {
    form.resetFields(['message']);
    setLastSendResult(null);
    reset(); // 使用进度管理器重置进度条
  };

  // JSON格式化
  const handleFormatJson = () => {
    const messageContent = form.getFieldValue('message');
    if (!messageContent) {
      message.warning('请先输入消息内容');
      return;
    }

    try {
      const parsed = JSON.parse(messageContent);
      const formatted = JSON.stringify(parsed, null, 2);
      form.setFieldsValue({ message: formatted });
      message.success('JSON格式化成功');
    } catch (error) {
      message.error('消息内容不是有效的JSON格式');
    }
  };

  // 按字母排序JSON对象的键
  const handleSortJsonKeys = () => {
    const messageContent = form.getFieldValue('message');
    if (!messageContent) {
      message.warning('请先输入消息内容');
      return;
    }

    try {
      const parsed = JSON.parse(messageContent);
      const sortedObj = sortObjectKeys(parsed);
      const formatted = JSON.stringify(sortedObj, null, 2);
      form.setFieldsValue({ message: formatted });
      message.success('JSON键排序成功');
    } catch (error) {
      message.error('消息内容不是有效的JSON格式');
    }
  };

  // 递归排序对象键
  const sortObjectKeys = (obj: any): any => {
    if (Array.isArray(obj)) {
      return obj.map(item => sortObjectKeys(item));
    } else if (obj !== null && typeof obj === 'object') {
      const sortedKeys = Object.keys(obj).sort();
      const sortedObj: any = {};
      sortedKeys.forEach(key => {
        sortedObj[key] = sortObjectKeys(obj[key]);
      });
      return sortedObj;
    }
    return obj;
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = messageTemplates?.find(t => t.id === templateId);
    if (template) {
      setCurrentTemplate(templateId);
      form.setFieldsValue({ message: template.content });
    }
  };

  const handleConfigSelect = (configId: string) => {
    setCurrentConfig(configId);
    const config = kafkaConfigs?.find(c => c.id === configId);
    if (config) {
      form.setFieldsValue({
        config: configId,
        topic: config.defaultTopic || config.topic || ''
      });
      // 获取该配置下的主题列表
      fetchTopics(config.brokers);
    }
  };

  const fetchTopics = async (brokers: string) => {
    setLoadingTopics(true);
    try {
      // 调用真实的Kafka Topic获取API
      const response = await kafkaApi.getTopics(brokers);
      
      if (response.success) {
        const topics = response.topics || [];
        setTopics(topics);
        console.log(`获取到${topics.length}个主题:`, topics);
      } else {
        throw new Error(response.message || '获取主题列表失败');
      }
    } catch (error: any) {
      console.error('获取主题列表失败:', error);
      let errorMessage = '获取主题列表失败';
      
      // 使用api.ts中统一处理的错误信息
      if (error.message) {
        errorMessage = error.message;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      
      message.error(errorMessage);
      setTopics([]);
    } finally {
      setLoadingTopics(false);
    }
  };

  const getTodayMessageCount = () => {
    const today = dayjs().format('YYYY-MM-DD');
    return messageHistory?.filter(msg => 
      dayjs(msg.timestamp).format('YYYY-MM-DD') === today && msg.status === 'success'
    ).length || 0;
  };

  const getTotalMessageCount = () => {
    return messageHistory?.filter(msg => msg.status === 'success').length || 0;
  };



  return (
    <div className="fade-in">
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
          Kafka消息发送
        </Title>
        <div style={{
          fontSize: '16px',
          color: '#6b7280',
          marginTop: 8,
          fontWeight: 500
        }}>
          快速发送消息到Kafka集群，支持模板和实时监控
        </div>
      </div>
      
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSendMessage}
        initialValues={{
          config: kafkaConfigs?.[0]?.id || '',
          topic: kafkaConfigs?.[0]?.defaultTopic || kafkaConfigs?.[0]?.topic || 'test-topic'
        }}
      >
        <Row gutter={[16, 16]}>
          {/* 服务器配置区域 */}
          <Col span={24}>
            <Card 
              title={
                <Space>
                  <SettingOutlined style={{ color: '#667eea' }} />
                  <span style={{ fontWeight: 600, color: '#374151' }}>服务器配置</span>
                </Space>
              }
              className="slide-up"
              style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                marginBottom: 20
              }}
            >
              <Row gutter={[20, 16]}>
                <Col span={12}>
                  <Form.Item
                    label={
                      <span style={{ fontWeight: 600, color: '#374151' }}>Kafka配置</span>
                    }
                    name="config"
                    rules={[{ required: true, message: '请选择Kafka配置' }]}
                  >
                    <Select 
                      placeholder="选择Kafka配置" 
                      value={currentConfig}
                      onChange={handleConfigSelect}
                      size="large"
                      style={{ borderRadius: '8px' }}
                    >
                      {kafkaConfigs?.map(config => (
                        <Option key={config.id} value={config.id}>
                          <Space>
                            <Badge status="success" />
                            <span style={{ fontWeight: 500 }}>{config.name}</span>
                            <span style={{ color: '#6b7280', fontSize: '12px' }}>({config.brokers})</span>
                          </Space>
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    label={
                      <span style={{ fontWeight: 600, color: '#374151' }}>主题名称</span>
                    }
                    name="topic"
                    rules={[{ required: true, message: '请选择主题名称' }]}
                  >
                    <Select 
                      placeholder="选择主题"
                      loading={loadingTopics}
                      showSearch
                      allowClear
                      size="large"
                      style={{ borderRadius: '8px' }}
                      filterOption={(input, option) =>
                        (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                      }
                      notFoundContent={loadingTopics ? <Spin size="small" /> : '暂无主题'}
                    >
                      {topics.map(topic => (
                        <Option key={topic} value={topic}>
                          <Space>
                            <FileTextOutlined style={{ color: '#667eea', fontSize: '12px' }} />
                            <span>{topic}</span>
                          </Space>
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </Card>
          </Col>

        {/* 模板选择和批量发送配置区域 */}
        <Col span={24}>
          <Card 
            title={
              <Space>
                <FileTextOutlined style={{ color: '#667eea' }} />
                <span style={{ fontWeight: 600, color: '#374151' }}>消息模板与批量配置</span>
              </Space>
            }
            className="slide-up"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              marginBottom: 20
            }}
          >
            <Row gutter={[20, 16]}>
              <Col span={8}>
                <Form.Item 
                  label={
                    <span style={{ fontWeight: 600, color: '#374151' }}>选择模板</span>
                  }
                  name="template"
                >
                  <Select
                    placeholder="选择消息模板"
                    value={currentTemplate}
                    onChange={handleTemplateSelect}
                    allowClear
                    size="large"
                    style={{ borderRadius: '8px' }}
                    showSearch
                    filterOption={(input, option) =>
                      (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {messageTemplates?.map(template => (
                      <Option key={template.id} value={template.id}>
                        <Space>
                          <FileTextOutlined style={{ color: '#667eea', fontSize: '12px' }} />
                          <span style={{ fontWeight: 500 }}>{template.name}</span>
                        </Space>
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item 
                  label={
                    <span style={{ fontWeight: 600, color: '#374151' }}>批量发送数量</span>
                  }
                  name="batchCount"
                  initialValue={1}
                >
                  <InputNumber
                    min={1}
                    max={1000}
                    placeholder="发送数量"
                    size="large"
                    style={{ width: '100%', borderRadius: '8px' }}
                  />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item 
                  label={
                    <span style={{ fontWeight: 600, color: '#374151' }}>发送间隔(ms)</span>
                  }
                  name="sendInterval"
                  initialValue={100}
                >
                  <InputNumber
                    min={0}
                    max={10000}
                    placeholder="间隔时间"
                    size="large"
                    style={{ width: '100%', borderRadius: '8px' }}
                  />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Col>

          {/* 消息输入和发送区域 */}
          <Col span={16}>
            <Card 
              title={
                <Space>
                  <MessageOutlined style={{ color: '#667eea' }} />
                  <span style={{ fontWeight: 600, color: '#374151' }}>消息内容</span>
                </Space>
              }
              className="slide-up"
              style={{
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                marginBottom: 20
              }}
            >
              <Form.Item
                name="message"
                rules={[{ required: true, message: '请输入消息内容' }]}
              >
                <TextArea
                  rows={12}
                  placeholder="请输入要发送的消息内容...\n\n支持JSON格式，可使用模板变量如：${userId}, ${timestamp}等"
                  style={{ 
                    fontFamily: 'Monaco, Consolas, monospace',
                    borderRadius: '8px',
                    fontSize: '14px',
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: '1px solid rgba(102, 126, 234, 0.2)'
                  }}
                />
              </Form.Item>
              
              {/* 时间输入框 */}
              <div style={{ marginBottom: '16px' }}>
                <Text strong style={{ color: '#374151', fontSize: '14px', marginBottom: '8px', display: 'block' }}>自定义时间 (可选)</Text>
                <Input
                  value={customTimeInput}
                  onChange={(e) => setCustomTimeInput(e.target.value)}
                  placeholder="输入时间字符串，如：2024-01-15 10:30:00 (留空则使用当前时间)"
                  style={{
                    borderRadius: '6px',
                    fontSize: '14px',
                    background: 'rgba(255, 255, 255, 0.8)',
                    border: '1px solid rgba(102, 126, 234, 0.2)'
                  }}
                  prefix={<ClockCircleOutlined style={{ color: '#667eea' }} />}
                />
                <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  此时间将用于设置消息中的 startTime 和 endTime 字段
                </Text>
              </div>
              
              {/* 智能字段生成配置 */}
              <div style={{ marginBottom: '16px' }}>
                <Text strong style={{ color: '#374151', fontSize: '14px', marginBottom: '8px', display: 'block' }}>智能字段生成</Text>
                <div style={{
                  padding: '12px',
                  background: 'rgba(102, 126, 234, 0.05)',
                  borderRadius: '6px',
                  border: '1px solid rgba(102, 126, 234, 0.1)'
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={smartFieldState.enabled}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        setSmartFieldState(prev => ({ ...prev, enabled }));
                        
                        // 如果启用且消息内容不为空，自动分析内容
                        const messageContent = form.getFieldValue('message');
                        if (enabled && messageContent && messageContent.trim()) {
                          const analysis = analyzeMessageContent(messageContent);
                          if (analysis.suggestedFields.length > 0) {
                            setSmartFieldState(prev => ({
                              ...prev,
                              fields: analysis.suggestedFields.map(field => ({
                                id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                                name: field.name || field.placeholder || 'unnamed_field',
                                type: field.type || 'random_string',
                                enabled: field.enabled !== undefined ? field.enabled : true,
                                placeholder: field.placeholder || 'placeholder',
                                config: field.config || { randomString: { length: 8, charset: 'alphanumeric' } }
                              }))
                            }));
                          }
                        }
                      }}
                      style={{ marginRight: '8px' }}
                    />
                    <span style={{ fontSize: '14px', color: '#374151' }}>启用智能字段生成</span>
                  </label>
                  <Text type="secondary" style={{ fontSize: '12px', marginTop: '4px', display: 'block' }}>
                     自动识别消息中的动态字段并生成随机值
                   </Text>
                 </div>
                 
                 {/* 智能字段配置界面 */}
                 <SmartFieldConfigComponent
                   smartFieldState={smartFieldState}
                   onStateChange={setSmartFieldState}
                 />
               </div>
              
              {/* JSON操作按钮 */}
              <div style={{ marginBottom: '16px' }}>
                <Space size="middle">
                  <Button
                    icon={<FormatPainterOutlined />}
                    onClick={handleFormatJson}
                    size="small"
                    style={{
                      borderRadius: '6px',
                      fontWeight: 500,
                      borderColor: '#667eea',
                      color: '#667eea'
                    }}
                  >
                    JSON格式化
                  </Button>
                  <Button
                    icon={<SortAscendingOutlined />}
                    onClick={handleSortJsonKeys}
                    size="small"
                    style={{
                      borderRadius: '6px',
                      fontWeight: 500,
                      borderColor: '#10b981',
                      color: '#10b981'
                    }}
                  >
                    按字母排序
                  </Button>
                </Space>
              </div>
              
              <Space size="large" wrap>
                <Button
                  type="primary"
                  icon={sending ? <LoadingOutlined /> : <SendOutlined />}
                  loading={sending}
                  htmlType="submit"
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
                  发送消息
                </Button>
                <Button
                  type="primary"
                  icon={batchSending ? <LoadingOutlined /> : <ThunderboltOutlined />}
                  loading={batchSending}
                  onClick={handleBatchSend}
                  disabled={sending || batchSending}
                  size="large"
                  style={{
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 600,
                    height: '48px',
                    fontSize: '16px',
                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                    minWidth: '140px'
                  }}
                >
                  批量发送
                </Button>

                {/* 停止批量发送按钮 */}
                {batchSending && (
                  <Button
                    type="primary"
                    danger
                    icon={<StopOutlined />}
                    onClick={handleStopBatchSend}
                    size="large"
                    style={{
                      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 600,
                      height: '48px',
                      fontSize: '16px',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                      minWidth: '120px'
                    }}
                  >
                    停止发送
                  </Button>
                )}

                <Button
                  icon={<ClearOutlined />}
                  onClick={handleClearForm}
                  disabled={sending || batchSending}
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
                  清空内容
                </Button>
              </Space>
              
              {/* 批量发送进度 */}
              {(batchSending || progressState.isVisible) && (
                <div style={{ 
                  marginTop: '20px',
                  padding: '24px',
                  background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(168, 85, 247, 0.08) 50%, rgba(236, 72, 153, 0.08) 100%)',
                  border: '2px solid transparent',
                  borderImage: 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899) 1',
                  borderRadius: '16px',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 8px 32px rgba(99, 102, 241, 0.15), 0 4px 16px rgba(168, 85, 247, 0.1)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* 背景装饰 */}
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(45deg, rgba(99, 102, 241, 0.03) 25%, transparent 25%, transparent 75%, rgba(168, 85, 247, 0.03) 75%), linear-gradient(45deg, rgba(168, 85, 247, 0.03) 25%, transparent 25%, transparent 75%, rgba(236, 72, 153, 0.03) 75%)',
                    backgroundSize: '20px 20px',
                    backgroundPosition: '0 0, 10px 10px',
                    opacity: 0.3
                  }} />
                  
                  <div style={{ position: 'relative', zIndex: 1 }}>
                    <Text strong style={{ 
                      color: 'transparent',
                      backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      fontSize: '16px', 
                      marginBottom: '16px', 
                      display: 'block',
                      fontWeight: 700,
                      letterSpacing: '0.5px'
                    }}>批量发送进度</Text>
                    
                    <Progress 
                      percent={progressState.percent} 
                      status={progressState.percent === 100 ? 'success' : 'active'}
                      strokeColor={progressStrokeColor}
                      showInfo={true}
                      format={formatProgress}
                      size={14}
                      trailColor="rgba(148, 163, 184, 0.2)"
                      style={progressStyle}
                    />
                    
                    <div style={{ 
                      marginTop: '16px', 
                      fontSize: '15px', 
                      color: 'transparent',
                      backgroundImage: batchSending 
                        ? 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)'
                        : progressState.percent === 100 
                        ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                        : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      textAlign: 'center',
                      fontWeight: 600,
                      letterSpacing: '0.3px',
                      textShadow: batchSending ? '0 0 20px rgba(99, 102, 241, 0.5)' : 'none'
                    }}>
                      {progressState.message || (batchSending ? '🚀 正在发送中...' : progressState.percent === 100 ? '✅ 发送完成' : '⏳ 准备发送')}
                    </div>
                  </div>
                </div>
              )}
              

            </Card>
          </Col>

        {/* 状态显示区域 */}
        <Col span={8}>
          <Card 
            title={
              <Space>
                <DashboardOutlined style={{ color: '#667eea' }} />
                <span style={{ fontWeight: 600, color: '#374151' }}>状态信息</span>
              </Space>
            }
            className="slide-up"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              marginBottom: 20
            }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div style={{
                padding: '16px',
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
                borderRadius: '8px',
                border: '1px solid rgba(102, 126, 234, 0.2)'
              }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  marginBottom: '8px'
                }}>
                  <Text strong style={{ color: '#374151', fontSize: '14px' }}>连接状态</Text>
                  {getStatusBadge(connectionStatus)}
                </div>
              </div>
              
              <div style={{
                padding: '16px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)',
                borderRadius: '8px',
                border: '1px solid rgba(16, 185, 129, 0.2)'
              }}>
                <Text strong style={{ color: '#374151', fontSize: '14px', marginBottom: '12px', display: 'block' }}>发送统计</Text>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ color: '#6b7280', fontSize: '13px' }}>上次发送</span>
                    <span style={{ 
                      fontWeight: 600, 
                      color: '#f59e0b',
                      fontSize: '16px'
                    }}>{lastSendCount} 条</span>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ color: '#6b7280', fontSize: '13px' }}>今日发送</span>
                    <span style={{ 
                      fontWeight: 600, 
                      color: '#10b981',
                      fontSize: '16px'
                    }}>{getTodayMessageCount()} 条</span>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{ color: '#6b7280', fontSize: '13px' }}>总计发送</span>
                    <span style={{ 
                      fontWeight: 600, 
                      color: '#667eea',
                      fontSize: '16px'
                    }}>{getTotalMessageCount()} 条</span>
                  </div>
                </div>
              </div>
              
              {lastSendResult && (
                <div style={{
                  padding: '16px',
                  background: lastSendResult.success 
                    ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)'
                    : 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.1) 100%)',
                  borderRadius: '8px',
                  border: lastSendResult.success 
                    ? '1px solid rgba(16, 185, 129, 0.2)'
                    : '1px solid rgba(239, 68, 68, 0.2)'
                }}>
                  <Text strong style={{ color: '#374151', fontSize: '14px', marginBottom: '8px', display: 'block' }}>最后发送结果</Text>
                  <div>
                    {lastSendResult.success ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircleOutlined style={{ color: '#10b981', fontSize: '16px' }} />
                        <Text style={{ color: '#10b981', fontWeight: 600 }}>发送成功</Text>
                      </div>
                    ) : (
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                          <ExclamationCircleOutlined style={{ color: '#ef4444', fontSize: '16px' }} />
                          <Text style={{ color: '#ef4444', fontWeight: 600 }}>发送失败</Text>
                        </div>
                        <Text style={{ fontSize: '12px', color: '#6b7280' }}>{lastSendResult.message}</Text>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Space>
          </Card>
        </Col>
      </Row>
    </Form>
    </div>
  );
};

export default Home;
import React, { useState } from 'react';
import { useAppStore } from '@/store/appStore';
import {
  Card,
  Table,
  Button,
  Space,
  Tag,
  Typography,
  Select,
  DatePicker,
  Input,
  Modal,
  Tooltip,
  Popconfirm,
  message
} from 'antd';
import {
  EyeOutlined,
  DeleteOutlined,
  ReloadOutlined,
  ClearOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';

dayjs.extend(isBetween);

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Search } = Input;

interface FilterState {
  status: string;
  configName: string;
  dateRange: [dayjs.Dayjs, dayjs.Dayjs] | null;
  searchText: string;
}

const MessageHistory: React.FC = () => {
  const [isDetailVisible, setIsDetailVisible] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [filters, setFilters] = useState<FilterState>({
    status: 'all',
    configName: 'all',
    dateRange: null,
    searchText: ''
  });
  
  const { messageHistory, clearMessageHistory, deleteMessageHistory } = useAppStore();

  // 获取所有配置名称
  const configNames = Array.from(new Set(messageHistory.map(m => m.configName)));

  // 过滤消息历史
  const filteredHistory = messageHistory.filter(message => {
    // 状态过滤
    if (filters.status !== 'all' && message.status !== filters.status) {
      return false;
    }
    
    // 配置名称过滤
    if (filters.configName !== 'all' && message.configName !== filters.configName) {
      return false;
    }
    
    // 日期范围过滤
    if (filters.dateRange) {
      const messageDate = dayjs(message.timestamp);
      if (!messageDate.isBetween(filters.dateRange[0], filters.dateRange[1], 'day', '[]')) {
        return false;
      }
    }
    
    // 搜索文本过滤
    if (filters.searchText) {
      const searchLower = filters.searchText.toLowerCase();
      return (
        message.topic.toLowerCase().includes(searchLower) ||
        message.key.toLowerCase().includes(searchLower) ||
        message.content.toLowerCase().includes(searchLower)
      );
    }
    
    return true;
  });

  const handleViewDetail = (messageId: string) => {
    const message = messageHistory.find(m => m.id === messageId);
    if (message) {
      setSelectedMessage(message);
      setIsDetailVisible(true);
    }
  };

  const handleDeleteMessage = (messageId: string) => {
    deleteMessageHistory(messageId);
    message.success('消息记录删除成功');
  };

  const handleClearAll = () => {
    clearMessageHistory();
    message.success('消息历史已清空');
  };

  const handleResetFilters = () => {
    setFilters({
      status: 'all',
      configName: 'all',
      dateRange: null,
      searchText: ''
    });
  };

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'success':
        return <Tag color="green">发送成功</Tag>;
      case 'failed':
        return <Tag color="red">发送失败</Tag>;
      case 'pending':
        return <Tag color="orange">发送中</Tag>;
      default:
        return <Tag color="default">{status}</Tag>;
    }
  };

  const columns: ColumnsType<any> = [
    {
      title: '发送时间',
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 180,
      render: (timestamp: Date) => (
        <div>
          <div>{dayjs(timestamp).format('YYYY-MM-DD')}</div>
          <div className="text-gray-500 text-xs">
            {dayjs(timestamp).format('HH:mm:ss')}
          </div>
        </div>
      ),
      sorter: (a, b) => dayjs(a.timestamp).unix() - dayjs(b.timestamp).unix(),
      defaultSortOrder: 'descend',
    },
    {
      title: '配置',
      dataIndex: 'configName',
      key: 'configName',
      width: 120,
      render: (configName: string) => (
        <Tag color="blue">{configName}</Tag>
      ),
    },
    {
      title: 'Topic',
      dataIndex: 'topic',
      key: 'topic',
      width: 150,
      ellipsis: true,
    },
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      width: 120,
      ellipsis: true,
      render: (key: string) => key || '-',
    },
    {
      title: '消息内容',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      render: (content: string) => (
        <Tooltip title={content}>
          <div className="max-w-xs truncate">
            {content.length > 50 ? `${content.substring(0, 50)}...` : content}
          </div>
        </Tooltip>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => getStatusTag(status),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button
              type="link"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleViewDetail(record.id)}
            />
          </Tooltip>
          <Popconfirm
            title="确定要删除这条记录吗？"
            onConfirm={() => handleDeleteMessage(record.id)}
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
    <div className="p-6">
      <Card>
        <div className="flex justify-between items-center mb-6">
          <Title level={3}>消息历史</Title>
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={() => window.location.reload()}
            >
              刷新
            </Button>
            <Popconfirm
              title="确定要清空所有消息历史吗？"
              onConfirm={handleClearAll}
              okText="确定"
              cancelText="取消"
            >
              <Button
                danger
                icon={<ClearOutlined />}
                disabled={messageHistory.length === 0}
              >
                清空历史
              </Button>
            </Popconfirm>
          </Space>
        </div>
        
        {/* 过滤器 */}
        <div className="mb-4 p-4 bg-gray-50 rounded">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Text className="block mb-2">状态筛选</Text>
              <Select
                value={filters.status}
                onChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
                style={{ width: '100%' }}
              >
                <Select.Option value="all">全部状态</Select.Option>
                <Select.Option value="success">发送成功</Select.Option>
                <Select.Option value="failed">发送失败</Select.Option>
                <Select.Option value="pending">发送中</Select.Option>
              </Select>
            </div>
            
            <div>
              <Text className="block mb-2">配置筛选</Text>
              <Select
                value={filters.configName}
                onChange={(value) => setFilters(prev => ({ ...prev, configName: value }))}
                style={{ width: '100%' }}
              >
                <Select.Option value="all">全部配置</Select.Option>
                {configNames.map(name => (
                  <Select.Option key={name} value={name}>{name}</Select.Option>
                ))}
              </Select>
            </div>
            
            <div>
              <Text className="block mb-2">时间范围</Text>
              <RangePicker
                value={filters.dateRange}
                onChange={(dates) => setFilters(prev => ({ ...prev, dateRange: dates }))}
                style={{ width: '100%' }}
                format="YYYY-MM-DD"
              />
            </div>
            
            <div>
              <Text className="block mb-2">搜索</Text>
              <Search
                placeholder="搜索Topic、Key或内容"
                value={filters.searchText}
                onChange={(e) => setFilters(prev => ({ ...prev, searchText: e.target.value }))}
                allowClear
              />
            </div>
          </div>
          
          <div className="mt-4">
            <Button
              icon={<ClearOutlined />}
              onClick={handleResetFilters}
            >
              重置筛选
            </Button>
            <Text className="ml-4 text-gray-500">
              共找到 {filteredHistory.length} 条记录
            </Text>
          </div>
        </div>
        
        <Table
          columns={columns}
          dataSource={filteredHistory}
          rowKey="id"
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条记录`
          }}
          scroll={{ x: 1000 }}
        />
      </Card>

      {/* 消息详情弹窗 */}
      <Modal
        title="消息详情"
        open={isDetailVisible}
        onCancel={() => setIsDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setIsDetailVisible(false)}>
            关闭
          </Button>
        ]}
        width={700}
      >
        {selectedMessage && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Text strong>发送时间：</Text>
                <div>{dayjs(selectedMessage.timestamp).format('YYYY-MM-DD HH:mm:ss')}</div>
              </div>
              <div>
                <Text strong>状态：</Text>
                <div>{getStatusTag(selectedMessage.status)}</div>
              </div>
              <div>
                <Text strong>配置：</Text>
                <div><Tag color="blue">{selectedMessage.configName}</Tag></div>
              </div>
              <div>
                <Text strong>Topic：</Text>
                <div>{selectedMessage.topic}</div>
              </div>
            </div>
            
            <div>
              <Text strong>Key：</Text>
              <div className="mt-1 p-2 bg-gray-50 rounded border">
                {selectedMessage.key || '(无Key)'}
              </div>
            </div>
            
            <div>
              <Text strong>消息内容：</Text>
              <div className="mt-1 p-3 bg-gray-50 rounded border">
                <pre className="whitespace-pre-wrap text-sm max-h-60 overflow-y-auto">
                  {selectedMessage.content}
                </pre>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MessageHistory;
import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  timeout: 30000, // 增加到30秒，适应批量发送需求
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 可以在这里添加认证token等
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error('API请求错误:', error);
    
    // 处理网络错误
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK' || error.code === 'NETWORK_ERROR') {
      error.message = '无法连接到服务器，请检查后端服务是否启动';
      error.errorType = 'NETWORK_ERROR';
    } else if (error.code === 'ERR_ABORTED' || error.message?.includes('ERR_ABORTED')) {
      // 处理请求被取消或超时的情况
      error.message = '请求超时或被取消，请稍后重试';
      error.errorType = 'REQUEST_ABORTED';
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      // 处理超时错误
      error.message = '请求超时，请检查网络连接或稍后重试';
      error.errorType = 'TIMEOUT_ERROR';
    } else if (error.message?.includes('ERR_FAILED') || error.message?.includes('net::ERR_FAILED')) {
      error.message = '网络请求失败，请检查网络连接和服务器状态';
      error.errorType = 'NETWORK_ERROR';
    } else if (error.response?.status === 0 || !error.response) {
      error.message = '无法连接到后端服务，请确认服务是否正常运行';
      error.errorType = 'NETWORK_ERROR';
    } else if (error.response?.data) {
      // 处理后端返回的错误信息
      const responseData = error.response.data;
      
      if (responseData.error_type === 'CONNECTION_FAILED') {
        error.message = responseData.message || 'Kafka连接失败';
        error.errorType = 'KAFKA_CONNECTION_ERROR';
      } else if (responseData.error_type === 'FETCH_TOPICS_ERROR') {
        error.message = responseData.message || '获取Topic列表失败';
        error.errorType = 'KAFKA_TOPICS_ERROR';
      } else if (responseData.error_type === 'SEND_MESSAGE_ERROR') {
        error.message = responseData.message || '消息发送失败';
        error.errorType = 'KAFKA_SEND_ERROR';
      } else if (responseData.error_type === 'BATCH_SEND_ERROR') {
        error.message = responseData.message || '批量发送失败';
        error.errorType = 'KAFKA_BATCH_ERROR';
      } else if (responseData.error_type === 'SYSTEM_ERROR') {
        error.message = responseData.message || '系统错误';
        error.errorType = 'SYSTEM_ERROR';
      } else if (error.response.status === 500 && responseData.message?.includes('Broker may not be available')) {
        error.message = 'Kafka服务不可用，请检查Kafka集群是否正常运行';
        error.errorType = 'KAFKA_UNAVAILABLE';
      } else if (error.response.status === 500) {
        error.message = responseData.message || '服务器内部错误';
        error.errorType = 'SERVER_ERROR';
      } else if (error.response.status === 404) {
        error.message = '请求的资源不存在';
        error.errorType = 'NOT_FOUND';
      } else if (error.response.status === 401) {
        error.message = '未授权访问，请重新登录';
        error.errorType = 'UNAUTHORIZED';
      } else {
        error.message = responseData.message || '请求失败';
        error.errorType = 'UNKNOWN_ERROR';
      }
    } else {
      error.message = '未知错误';
      error.errorType = 'UNKNOWN_ERROR';
    }
    
    return Promise.reject(error);
  }
);

// Kafka配置相关API
export const kafkaConfigApi = {
  // 获取所有配置
  getAllConfigs: () => api.get('/kafka-config'),
  
  // 根据ID获取配置
  getConfigById: (id: string) => api.get(`/kafka-config/${id}`),
  
  // 获取默认配置
  getDefaultConfig: () => api.get('/kafka-config/default'),
  
  // 创建配置
  createConfig: (config: any) => api.post('/kafka-config', config),
  
  // 更新配置
  updateConfig: (id: string, config: any) => api.put(`/kafka-config/${id}`, config),
  
  // 删除配置
  deleteConfig: (id: string) => api.delete(`/kafka-config/${id}`),
  
  // 设置默认配置
  setDefaultConfig: (id: string) => api.post(`/kafka-config/${id}/set-default`),
  
  // 测试配置连接
  testConfigConnection: (id: string) => api.post(`/kafka-config/${id}/test-connection`),
  
  // 获取配置的Topic列表
  getConfigTopics: (id: string) => api.get(`/kafka-config/${id}/topics`),
};

// API响应类型定义
interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  topics?: string[];
}

// Kafka操作相关API
export const kafkaApi = {
  // 测试连接
  testConnection: (brokers: string): Promise<ApiResponse> => 
    api.post('/kafka/test-connection', { brokers }),
  
  // 获取Topic列表
  getTopics: (brokers: string): Promise<ApiResponse> => 
    api.post('/kafka/topics', { brokers }),
  
  // 发送单条消息
  sendMessage: (brokers: string, topic: string, key: string, message: string): Promise<ApiResponse> => 
    api.post('/kafka/send-message', { brokers, topic, key, message }),
  
  // 批量发送消息 - 使用更长的超时时间
  sendBatchMessages: (brokers: string, topic: string, messages: Array<{key: string, value: string}>): Promise<ApiResponse> => 
    api.post('/kafka/send-batch', { brokers, topic, messages }, { timeout: 60000 }), // 批量发送使用60秒超时
};

// 用户相关API
export const userApi = {
  // 登录
  login: (username: string, password: string) => 
    api.post('/user/login', { username, password }),
  
  // 注册
  register: (username: string, password: string, email: string) => 
    api.post('/user/register', { username, password, email }),
  
  // 获取用户信息
  getUserInfo: () => api.get('/user/info'),
};

export default api;
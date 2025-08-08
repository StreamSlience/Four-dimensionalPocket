// 智能字段生成系统的类型定义

// 字段生成器类型
export type FieldGeneratorType = 
  | 'random_number'      // 随机数字
  | 'random_string'      // 随机字符串
  | 'timestamp'          // 时间戳
  | 'uuid'               // UUID
  | 'ip_address'         // IP地址
  | 'username'           // 用户名
  | 'email'              // 邮箱
  | 'phone'              // 手机号
  | 'content_variant'    // 基于内容的变体
  | 'sequence'           // 序列号
  | 'boolean'            // 布尔值
  | 'date_format'        // 格式化日期
  | 'custom_list';       // 自定义列表

// 字段配置接口
export interface SmartFieldConfig {
  id: string;
  name: string;
  type: FieldGeneratorType;
  enabled: boolean;
  placeholder: string; // 在消息中的占位符，如 {{userId}}
  config: FieldGeneratorConfig;
}

// 不同类型字段的配置
export interface FieldGeneratorConfig {
  // 随机数字配置
  randomNumber?: {
    min: number;
    max: number;
    decimals?: number; // 小数位数
  };
  
  // 随机字符串配置
  randomString?: {
    length: number;
    charset: 'alphanumeric' | 'alphabetic' | 'numeric' | 'custom';
    customChars?: string;
    prefix?: string;
    suffix?: string;
  };
  
  // 时间戳配置
  timestamp?: {
    format: 'unix' | 'iso' | 'custom';
    customFormat?: string; // 如 'YYYY-MM-DD HH:mm:ss'
    offset?: number; // 时间偏移（秒）
  };
  
  // UUID配置
  uuid?: {
    version: 'v1' | 'v4';
    uppercase?: boolean;
  };
  
  // IP地址配置
  ipAddress?: {
    type: 'ipv4' | 'ipv6';
    private?: boolean; // 是否生成私有IP
  };
  
  // 用户名配置
  username?: {
    pattern: 'realistic' | 'simple' | 'custom';
    prefix?: string;
    suffix?: string;
    length?: number;
  };
  
  // 邮箱配置
  email?: {
    domains: string[]; // 邮箱域名列表
    usernamePattern: 'realistic' | 'simple';
  };
  
  // 手机号配置
  phone?: {
    country: 'cn' | 'us' | 'custom';
    format?: string; // 如 '1##-####-####'
  };
  
  // 内容变体配置
  contentVariant?: {
    baseContent: string;
    variationType: 'suffix' | 'prefix' | 'replace' | 'increment';
    pattern?: string; // 替换模式
  };
  
  // 序列号配置
  sequence?: {
    start: number;
    step: number;
    prefix?: string;
    suffix?: string;
    padLength?: number; // 补零长度
  };
  
  // 布尔值配置
  boolean?: {
    trueValue: string;
    falseValue: string;
    probability?: number; // true的概率 (0-1)
  };
  
  // 格式化日期配置
  dateFormat?: {
    format: string; // 如 'YYYY年MM月DD日'
    locale?: string;
    offset?: number; // 天数偏移
  };
  
  // 自定义列表配置
  customList?: {
    values: string[];
    random: boolean; // 是否随机选择，否则按顺序
  };
}

// 智能字段生成器状态
export interface SmartFieldState {
  enabled: boolean;
  fields: SmartFieldConfig[];
  globalCounters: Record<string, number>; // 全局计数器，用于序列号等
}

// 字段生成结果
export interface FieldGenerationResult {
  placeholder: string;
  value: string;
  success: boolean;
  error?: string;
}

// 消息处理结果
export interface MessageProcessResult {
  originalMessage: string;
  processedMessage: string;
  appliedFields: FieldGenerationResult[];
  success: boolean;
  error?: string;
}

// 预设字段模板
export interface FieldTemplate {
  id: string;
  name: string;
  description: string;
  fields: Omit<SmartFieldConfig, 'id'>[];
}

// 内容分析结果
export interface ContentAnalysis {
  hasJson: boolean;
  jsonFields: string[];
  placeholders: string[];
  suggestedFields: Partial<SmartFieldConfig>[];
}